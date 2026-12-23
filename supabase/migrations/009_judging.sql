-- 009_judging.sql
-- Hyfe 2.0 — P5 Judging & Reports
-- rubrics: event scoring criteria
-- judge_invitations: organizer invites judges to an event
-- scores: judge scores submissions against rubric criteria
-- score_reviews: organizer review of scores
-- event_reports: published per-event judging results

-- ============================================================
-- rubrics
-- One rubric per event. Contains weighted criteria.
-- ============================================================
CREATE TABLE public.rubrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    description TEXT DEFAULT '',
    max_score INTEGER NOT NULL DEFAULT 100 CHECK (max_score > 0),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_rubrics_event_id ON public.rubrics(event_id);
CREATE INDEX idx_rubrics_is_active ON public.rubrics(is_active);

-- ============================================================
-- rubric_criteria
-- Individual criteria within a rubric, each with a weight and max score.
-- ============================================================
CREATE TABLE public.rubric_criteria (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rubric_id UUID NOT NULL REFERENCES public.rubrics(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    description TEXT DEFAULT '',
    weight INTEGER NOT NULL DEFAULT 1 CHECK (weight > 0),
    max_points INTEGER NOT NULL DEFAULT 10 CHECK (max_points > 0),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_rubric_criteria_rubric_id ON public.rubric_criteria(rubric_id);
CREATE INDEX idx_rubric_criteria_sort_order ON public.rubric_criteria(sort_order);

-- ============================================================
-- judge_invitations
-- Organizer invites a judge to evaluate submissions for an event.
-- Judge must accept before scoring.
-- ============================================================
CREATE TABLE public.judge_invitations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    inviter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    invitee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'accepted', 'declined', 'revoked')),
    idempotency_key TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    decided_at TIMESTAMPTZ,
    decided_by UUID REFERENCES public.profiles(id),
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE UNIQUE INDEX idx_judge_invitations_idempotency
    ON public.judge_invitations(idempotency_key);

CREATE INDEX idx_judge_invitations_event_id ON public.judge_invitations(event_id);
CREATE INDEX idx_judge_invitations_invitee_id ON public.judge_invitations(invitee_id);
CREATE INDEX idx_judge_invitations_inviter_id ON public.judge_invitations(inviter_id);
CREATE INDEX idx_judge_invitations_event_status ON public.judge_invitations(event_id, status);

-- ============================================================
-- scores
-- One score per judge per submission per criterion.
-- judge_id + submission_id + criterion_id must be unique.
-- ============================================================
CREATE TABLE public.scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
    judge_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    criterion_id UUID NOT NULL REFERENCES public.rubric_criteria(id) ON DELETE CASCADE,
    points INTEGER NOT NULL CHECK (points >= 0),
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_scores_unique_per_judge_submission_criterion
    ON public.scores(submission_id, judge_id, criterion_id);

CREATE INDEX idx_scores_event_id ON public.scores(event_id);
CREATE INDEX idx_scores_submission_id ON public.scores(submission_id);
CREATE INDEX idx_scores_judge_id ON public.scores(judge_id);
CREATE INDEX idx_scores_criterion_id ON public.scores(criterion_id);

-- ============================================================
-- score_reviews
-- Organizer reviews/adjusts scores (e.g. outlier detection).
-- ============================================================
CREATE TABLE public.score_reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    score_id UUID NOT NULL REFERENCES public.scores(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    original_points INTEGER NOT NULL,
    adjusted_points INTEGER NOT NULL CHECK (adjusted_points >= 0),
    reason TEXT NOT NULL CHECK (length(trim(reason)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_score_reviews_score_id ON public.score_reviews(score_id);
CREATE INDEX idx_score_reviews_reviewer_id ON public.score_reviews(reviewer_id);

-- ============================================================
-- event_reports
-- Published per-event judging results (summary per submission).
-- ============================================================
CREATE TABLE public.event_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    generated_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    report_type TEXT NOT NULL DEFAULT 'final'
        CHECK (report_type IN ('interim', 'final')),
    published BOOLEAN NOT NULL DEFAULT false,
    published_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX idx_event_reports_one_final_per_event
    ON public.event_reports(event_id)
    WHERE report_type = 'final' AND published = true;

CREATE INDEX idx_event_reports_event_id ON public.event_reports(event_id);
CREATE INDEX idx_event_reports_generated_by ON public.event_reports(generated_by);

-- ============================================================
-- event_report_entries
-- Per-submission entry within an event report.
-- ============================================================
CREATE TABLE public.event_report_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_id UUID NOT NULL REFERENCES public.event_reports(id) ON DELETE CASCADE,
    submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
    total_score INTEGER NOT NULL CHECK (total_score >= 0),
    max_possible_score INTEGER NOT NULL CHECK (max_possible_score > 0),
    rank INTEGER NOT NULL CHECK (rank > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_event_report_entries_report_id ON public.event_report_entries(report_id);
CREATE INDEX idx_event_report_entries_submission_id ON public.event_report_entries(submission_id);
CREATE INDEX idx_event_report_entries_rank ON public.event_report_entries(rank);

-- ============================================================
-- Triggers
-- ============================================================
CREATE TRIGGER rubrics_set_updated_at
    BEFORE UPDATE ON public.rubrics
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER scores_set_updated_at
    BEFORE UPDATE ON public.scores
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- Atomic scoring RPC: insert or update a score for a judge/submission/criterion.
-- Judge must have accepted invitation to the event. Submission must be submitted.
-- Points must not exceed criterion max_points * weight... actually just max_points.
CREATE OR REPLACE FUNCTION public.upsert_score(
    p_event_id UUID,
    p_submission_id UUID,
    p_judge_id UUID,
    p_criterion_id UUID,
    p_points INTEGER,
    p_notes TEXT
)
RETURNS TABLE (
    success BOOLEAN,
    error TEXT,
    score_id UUID
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_submission_status TEXT;
    v_invitation_status TEXT;
    v_criterion_max INTEGER;
    v_existing_score UUID;
BEGIN
    -- Verify submission is submitted
    SELECT status INTO v_submission_status
    FROM public.submissions
    WHERE id = p_submission_id AND event_id = p_event_id;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'submission_not_found', NULL;
    END IF;

    IF v_submission_status <> 'submitted' THEN
        RETURN QUERY SELECT false, 'submission_not_submitted', NULL;
    END IF;

    -- Verify judge has accepted invitation
    SELECT status INTO v_invitation_status
    FROM public.judge_invitations
    WHERE event_id = p_event_id AND invitee_id = p_judge_id AND status = 'accepted';

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'judge_not_invited', NULL;
    END IF;

    -- Verify criterion belongs to an active rubric for this event
    SELECT rc.max_points INTO v_criterion_max
    FROM public.rubric_criteria rc
    JOIN public.rubrics r ON r.id = rc.rubric_id
    WHERE rc.id = p_criterion_id
      AND r.event_id = p_event_id
      AND r.is_active = true;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'criterion_not_found', NULL;
    END IF;

    -- Validate points
    IF p_points < 0 OR p_points > v_criterion_max THEN
        RETURN QUERY SELECT false, 'points_out_of_range', NULL;
    END IF;

    -- Upsert score
    SELECT id INTO v_existing_score
    FROM public.scores
    WHERE submission_id = p_submission_id
      AND judge_id = p_judge_id
      AND criterion_id = p_criterion_id;

    IF v_existing_score IS NOT NULL THEN
        UPDATE public.scores
        SET points = p_points,
            notes = p_notes,
            updated_at = now()
        WHERE id = v_existing_score
        RETURNING id INTO v_existing_score;

        RETURN QUERY SELECT true, NULL, v_existing_score;
    ELSE
        INSERT INTO public.scores (event_id, submission_id, judge_id, criterion_id, points, notes)
        VALUES (p_event_id, p_submission_id, p_judge_id, p_criterion_id, p_points, p_notes)
        RETURNING id INTO v_existing_score;

        RETURN QUERY SELECT true, NULL, v_existing_score;
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RETURN QUERY SELECT false, SQLERRM, NULL;
END;
$$;

-- Accept judge invitation (atomic)
CREATE OR REPLACE FUNCTION public.accept_judge_invitation(
    p_invite_id UUID,
    p_invitee_id UUID,
    p_idempotency_key TEXT
)
RETURNS TABLE (
    success BOOLEAN,
    error TEXT,
    event_id UUID,
    event_title TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_invite RECORD;
    v_event RECORD;
BEGIN
    SELECT * INTO v_invite
    FROM public.judge_invitations
    WHERE id = p_invite_id
      AND invitee_id = p_invitee_id
      AND idempotency_key = p_idempotency_key
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'invite_not_found', NULL, NULL;
    END IF;

    IF v_invite.status <> 'pending' THEN
        RETURN QUERY SELECT false, 'invite_not_pending', v_invite.event_id, NULL;
    END IF;

    SELECT title INTO v_event
    FROM public.events
    WHERE id = v_invite.event_id;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'event_not_found', NULL, NULL;
    END IF;

    UPDATE public.judge_invitations
    SET status = 'accepted',
        decided_at = now(),
        decided_by = p_invitee_id,
        version = version + 1
    WHERE id = p_invite_id;

    RETURN QUERY SELECT true, NULL, v_invite.event_id, v_event;
EXCEPTION
    WHEN OTHERS THEN
        RETURN QUERY SELECT false, SQLERRM, NULL, NULL;
END;
$$;

-- Decline judge invitation
CREATE OR REPLACE FUNCTION public.decline_judge_invitation(
    p_invite_id UUID,
    p_invitee_id UUID,
    p_idempotency_key TEXT
)
RETURNS TABLE (
    success BOOLEAN,
    error TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_invite RECORD;
BEGIN
    SELECT * INTO v_invite
    FROM public.judge_invitations
    WHERE id = p_invite_id
      AND invitee_id = p_invitee_id
      AND idempotency_key = p_idempotency_key
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'invite_not_found';
    END IF;

    IF v_invite.status <> 'pending' THEN
        RETURN QUERY SELECT false, 'invite_not_pending';
    END IF;

    UPDATE public.judge_invitations
    SET status = 'declined',
        decided_at = now(),
        decided_by = p_invitee_id,
        version = version + 1
    WHERE id = p_invite_id;

    RETURN QUERY SELECT true, NULL;
EXCEPTION
    WHEN OTHERS THEN
        RETURN QUERY SELECT false, SQLERRM;
END;
$$;

-- Revoke judge invitation (inviter only)
CREATE OR REPLACE FUNCTION public.revoke_judge_invitation(
    p_invite_id UUID,
    p_inviter_id UUID
)
RETURNS TABLE (
    success BOOLEAN,
    error TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_invite RECORD;
BEGIN
    SELECT * INTO v_invite
    FROM public.judge_invitations
    WHERE id = p_invite_id
      AND inviter_id = p_inviter_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'invite_not_found';
    END IF;

    IF v_invite.status <> 'pending' THEN
        RETURN QUERY SELECT false, 'invite_not_pending';
    END IF;

    UPDATE public.judge_invitations
    SET status = 'revoked',
        decided_at = now(),
        decided_by = p_inviter_id,
        version = version + 1
    WHERE id = p_invite_id;

    RETURN QUERY SELECT true, NULL;
EXCEPTION
    WHEN OTHERS THEN
        RETURN QUERY SELECT false, SQLERRM;
END;
$$;
