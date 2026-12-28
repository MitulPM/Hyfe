-- 007_submissions.sql
-- Hyfe 2.0 — P4 Submissions & Communications
-- submissions: one per team per event, draft/submit lifecycle
-- announcements: organizer broadcast to event participants
-- notifications: per-user in-app notifications

-- ============================================================
-- submissions
-- ============================================================
CREATE TABLE public.submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    description TEXT DEFAULT '',
    repo_url TEXT DEFAULT '',
    demo_url TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'submitted', 'withdrawn')),
    submitted_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_submissions_one_per_team_event
    ON public.submissions(event_id, team_id)
    WHERE status IN ('draft', 'submitted');

CREATE INDEX idx_submissions_event_id ON public.submissions(event_id);
CREATE INDEX idx_submissions_team_id ON public.submissions(team_id);
CREATE INDEX idx_submissions_status ON public.submissions(status);

-- ============================================================
-- announcements
-- ============================================================
CREATE TABLE public.event_announcements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    body TEXT NOT NULL CHECK (length(trim(body)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_event_announcements_event_id ON public.event_announcements(event_id);
CREATE INDEX idx_event_announcements_owner_id ON public.event_announcements(owner_id);
CREATE INDEX idx_event_announcements_created_at ON public.event_announcements(created_at);

-- ============================================================
-- notifications
-- ============================================================
CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('invite_received', 'invite_accepted', 'invite_declined',
        'team_created', 'team_member_joined', 'submission_submitted', 'announcement',
        'interview_requested', 'interview_response', 'sponsor_interest')),
    resource_type TEXT NOT NULL,
    resource_id TEXT NOT NULL,
    dedupe_key TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    read_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX idx_notifications_dedupe ON public.notifications(dedupe_key);
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, read_at)
    WHERE read_at IS NULL;
CREATE INDEX idx_notifications_created_at ON public.notifications(created_at);

-- ============================================================
-- conversations
-- ============================================================
CREATE TABLE public.conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    type TEXT NOT NULL DEFAULT 'direct'
        CHECK (type IN ('direct', 'team', 'sponsor')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_conversations_event_id ON public.conversations(event_id);
CREATE INDEX idx_conversations_type ON public.conversations(type);

-- ============================================================
-- conversation_participants
-- ============================================================
CREATE TABLE public.conversation_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    left_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_conversation_participants_active ON public.conversation_participants(conversation_id,user_id) WHERE left_at IS NULL;

CREATE INDEX idx_conversation_participants_conversation_id ON public.conversation_participants(conversation_id);
CREATE INDEX idx_conversation_participants_user_id ON public.conversation_participants(user_id);

-- ============================================================
-- messages
-- ============================================================
CREATE TABLE public.messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    body TEXT NOT NULL CHECK (length(trim(body)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_messages_conversation_id ON public.messages(conversation_id);
CREATE INDEX idx_messages_sender_id ON public.messages(sender_id);
CREATE INDEX idx_messages_created_at ON public.messages(created_at);

-- ============================================================
-- read_markers
-- ============================================================
CREATE TABLE public.read_markers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    last_read_message_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, conversation_id)
);

CREATE INDEX idx_read_markers_user_id ON public.read_markers(user_id);

-- ============================================================
-- Triggers
-- ============================================================
CREATE TRIGGER submissions_set_updated_at
    BEFORE UPDATE ON public.submissions
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- Deadline enforcement trigger: reject submission after event ends_at.
CREATE OR REPLACE FUNCTION public.guard_submission_deadline()
RETURNS TRIGGER AS $$
DECLARE
    v_ends_at TIMESTAMPTZ;
BEGIN
    SELECT ends_at INTO v_ends_at
    FROM public.events
    WHERE id = NEW.event_id;

    IF v_ends_at IS NOT NULL AND NEW.status = 'submitted' AND NEW.submitted_at > v_ends_at THEN
        RAISE EXCEPTION 'Submission deadline passed for event %', NEW.event_id
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER submissions_guard_deadline
    BEFORE INSERT OR UPDATE ON public.submissions
    FOR EACH ROW
    EXECUTE FUNCTION public.guard_submission_deadline();
