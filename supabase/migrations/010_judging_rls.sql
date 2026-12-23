-- 010_judging_rls.sql
-- Hyfe 2.0 — P5 Judging & Reports RLS policies

-- ============================================================
-- rubrics
-- Authorized:
--   event owner: full CRUD on own event rubrics
--   public: read active rubrics for published events
--   judges: read rubrics for events they're invited to (accepted)
-- ============================================================
ALTER TABLE public.rubrics ENABLE ROW LEVEL SECURITY;

-- Event owner full access
CREATE POLICY rubrics_owner_all ON public.rubrics
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = rubrics.event_id
              AND e.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = rubrics.event_id
              AND e.owner_id = auth.uid()
        )
    );

-- Public read: active rubrics for published events
CREATE POLICY rubrics_public_read ON public.rubrics
    FOR SELECT
    TO authenticated
    USING (
        is_active = true
        AND EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = rubrics.event_id
              AND e.published_at IS NOT NULL
              AND e.cancelled_at IS NULL
        )
    );

-- Accepted judges can read rubrics for their events
CREATE POLICY rubrics_judge_read ON public.rubrics
    FOR SELECT
    TO authenticated
    USING (
        is_active = true
        AND EXISTS (
            SELECT 1 FROM public.judge_invitations ji
            WHERE ji.event_id = rubrics.event_id
              AND ji.invitee_id = auth.uid()
              AND ji.status = 'accepted'
        )
    );

-- ============================================================
-- rubric_criteria
-- Authorized:
--   event owner: full CRUD on own event criteria
--   public: read criteria for active rubrics of published events
--   judges: read criteria for rubrics of events they judge
-- ============================================================
ALTER TABLE public.rubric_criteria ENABLE ROW LEVEL SECURITY;

-- Event owner full access
CREATE POLICY rubric_criteria_owner_all ON public.rubric_criteria
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.rubrics r
            JOIN public.events e ON e.id = r.event_id
            WHERE r.id = rubric_criteria.rubric_id
              AND e.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.rubrics r
            JOIN public.events e ON e.id = r.event_id
            WHERE r.id = rubric_criteria.rubric_id
              AND e.owner_id = auth.uid()
        )
    );

-- Public read: criteria for active rubrics of published events
CREATE POLICY rubric_criteria_public_read ON public.rubric_criteria
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.rubrics r
            JOIN public.events e ON e.id = r.event_id
            WHERE r.id = rubric_criteria.rubric_id
              AND r.is_active = true
              AND e.published_at IS NOT NULL
              AND e.cancelled_at IS NULL
        )
    );

-- Accepted judges can read criteria
CREATE POLICY rubric_criteria_judge_read ON public.rubric_criteria
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.rubrics r
            JOIN public.judge_invitations ji ON ji.event_id = r.event_id
            WHERE r.id = rubric_criteria.rubric_id
              AND r.is_active = true
              AND ji.invitee_id = auth.uid()
              AND ji.status = 'accepted'
        )
    );

-- ============================================================
-- judge_invitations
-- Authorized:
--   inviter: read own invites (sent), create, revoke pending
--   invitee: read own invites (received), accept/decline (via RPC)
--   event owner: read all invites for own events
-- ============================================================
ALTER TABLE public.judge_invitations ENABLE ROW LEVEL SECURITY;

CREATE POLICY judge_invitations_inviter_read ON public.judge_invitations
    FOR SELECT
    TO authenticated
    USING (auth.uid() = inviter_id);

CREATE POLICY judge_invitations_invitee_read ON public.judge_invitations
    FOR SELECT
    TO authenticated
    USING (auth.uid() = invitee_id);

CREATE POLICY judge_invitations_owner_read ON public.judge_invitations
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = judge_invitations.event_id
              AND e.owner_id = auth.uid()
        )
    );

CREATE POLICY judge_invitations_inviter_insert ON public.judge_invitations
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = inviter_id
        AND EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = judge_invitations.event_id
              AND e.owner_id = auth.uid()
        )
    );

CREATE POLICY judge_invitations_inviter_revoke ON public.judge_invitations
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = inviter_id AND status = 'pending')
    WITH CHECK (
        auth.uid() = inviter_id
        AND status IN ('revoked', 'declined')
    );

CREATE POLICY judge_invitations_invitee_decide ON public.judge_invitations
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = invitee_id AND status = 'pending')
    WITH CHECK (
        auth.uid() = invitee_id
        AND status IN ('accepted', 'declined')
    );

-- ============================================================
-- scores
-- Authorized:
--   judge: read/write own scores for submissions of events they judge
--   event owner: read all scores for own events
--   public: no read of individual scores (only via published reports)
-- ============================================================
ALTER TABLE public.scores ENABLE ROW LEVEL SECURITY;

-- Judge can read own scores
CREATE POLICY scores_judge_read ON public.scores
    FOR SELECT
    TO authenticated
    USING (auth.uid() = judge_id);

-- Judge can insert/update own scores
CREATE POLICY scores_judge_write ON public.scores
    FOR ALL
    TO authenticated
    USING (auth.uid() = judge_id)
    WITH CHECK (auth.uid() = judge_id);

-- Event owner can read all scores for their events
CREATE POLICY scores_owner_read ON public.scores
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.submissions s
            JOIN public.events e ON e.id = s.event_id
            WHERE s.id = scores.submission_id
              AND e.owner_id = auth.uid()
        )
    );

-- ============================================================
-- score_reviews
-- Authorized:
--   event owner: full CRUD on own event score reviews
--   reviewer: read own reviews
-- ============================================================
ALTER TABLE public.score_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY score_reviews_owner_all ON public.score_reviews
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.scores s
            JOIN public.submissions sub ON sub.id = s.submission_id
            JOIN public.events e ON e.id = sub.event_id
            WHERE s.id = score_reviews.score_id
              AND e.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.scores s
            JOIN public.submissions sub ON sub.id = s.submission_id
            JOIN public.events e ON e.id = sub.event_id
            WHERE s.id = score_reviews.score_id
              AND e.owner_id = auth.uid()
        )
    );

CREATE POLICY score_reviews_reviewer_read ON public.score_reviews
    FOR SELECT
    TO authenticated
    USING (auth.uid() = reviewer_id);

-- ============================================================
-- event_reports
-- Authorized:
--   event owner: full CRUD on own event reports
--   public: read published reports
-- ============================================================
ALTER TABLE public.event_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY event_reports_owner_all ON public.event_reports
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = event_reports.event_id
              AND e.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = event_reports.event_id
              AND e.owner_id = auth.uid()
        )
    );

CREATE POLICY event_reports_public_read ON public.event_reports
    FOR SELECT
    TO authenticated
    USING (
        published = true
        AND EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = event_reports.event_id
              AND e.published_at IS NOT NULL
              AND e.cancelled_at IS NULL
        )
    );

-- ============================================================
-- event_report_entries
-- Authorized:
--   event owner: read entries for own event reports
--   public: read entries for published reports
-- ============================================================
ALTER TABLE public.event_report_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY event_report_entries_owner_read ON public.event_report_entries
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.event_reports er
            JOIN public.events e ON e.id = er.event_id
            WHERE er.id = event_report_entries.report_id
              AND e.owner_id = auth.uid()
        )
    );

CREATE POLICY event_report_entries_public_read ON public.event_report_entries
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.event_reports er
            JOIN public.events e ON e.id = er.event_id
            WHERE er.id = event_report_entries.report_id
              AND er.published = true
              AND e.published_at IS NOT NULL
              AND e.cancelled_at IS NULL
        )
    );
