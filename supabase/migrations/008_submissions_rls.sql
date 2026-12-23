-- 008_submissions_rls.sql
-- Hyfe 2.0 — P4 Submissions & Communications RLS policies

-- ============================================================
-- submissions
-- Authorized:
--   team members: read own team's submissions for own events
--   event owner: read all submissions for own events
--   team member: create/update own team's submission (draft only)
--   public: read submitted submissions for published events (safe projection)
-- ============================================================
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;

-- Team members can read their team's submissions
CREATE POLICY submissions_team_read ON public.submissions
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.team_members tm
            WHERE tm.team_id = submissions.team_id
              AND tm.user_id = auth.uid()
              AND tm.left_at IS NULL
        )
    );

-- Event owner can read all submissions for their events
CREATE POLICY submissions_owner_read ON public.submissions
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.teams t
            JOIN public.events e ON e.id = t.event_id
            WHERE t.id = submissions.team_id
              AND e.owner_id = auth.uid()
        )
    );

-- Public read: submitted submissions for published, non-cancelled events
CREATE POLICY submissions_public_read ON public.submissions
    FOR SELECT
    TO authenticated
    USING (
        status = 'submitted'
        AND EXISTS (
            SELECT 1 FROM public.teams t
            JOIN public.events e ON e.id = t.event_id
            WHERE t.id = submissions.team_id
              AND e.published_at IS NOT NULL
              AND e.cancelled_at IS NULL
        )
    );

-- Team member can insert submission for their team
CREATE POLICY submissions_team_insert ON public.submissions
    FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.team_members tm
            WHERE tm.team_id = submissions.team_id
              AND tm.user_id = auth.uid()
              AND tm.left_at IS NULL
        )
    );

-- Team member can update own team's submission (draft only)
CREATE POLICY submissions_team_update ON public.submissions
    FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.team_members tm
            WHERE tm.team_id = submissions.team_id
              AND tm.user_id = auth.uid()
              AND tm.left_at IS NULL
        )
        AND status = 'draft'
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.team_members tm
            WHERE tm.team_id = submissions.team_id
              AND tm.user_id = auth.uid()
              AND tm.left_at IS NULL
        )
    );

-- ============================================================
-- event_announcements
-- Authorized:
--   event owner: full CRUD on own event announcements
--   public (event participants): read announcements for published events
-- ============================================================
ALTER TABLE public.event_announcements ENABLE ROW LEVEL SECURITY;

-- Event owner full access
CREATE POLICY event_announcements_owner_all ON public.event_announcements
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = event_announcements.event_id
              AND e.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = event_announcements.event_id
              AND e.owner_id = auth.uid()
        )
    );

-- Public read: announcements for published events
CREATE POLICY event_announcements_public_read ON public.event_announcements
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = event_announcements.event_id
              AND e.published_at IS NOT NULL
              AND e.cancelled_at IS NULL
        )
    );

-- ============================================================
-- notifications
-- Authorized:
--   self: read own notifications, mark own as read
--   system (server): insert notifications via RPC
-- ============================================================
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Self can read own notifications
CREATE POLICY notifications_self_read ON public.notifications
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

-- Self can mark own notifications as read
CREATE POLICY notifications_self_update ON public.notifications
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- conversations
-- Authorized:
--   participants: read own conversations
--   event owner: read conversations for own events
-- ============================================================
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

-- Participants can read their conversations
CREATE POLICY conversations_participant_read ON public.conversations
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.conversation_participants cp
            WHERE cp.conversation_id = conversations.id
              AND cp.user_id = auth.uid()
              AND cp.left_at IS NULL
        )
    );

-- Event owner can read conversations for their events
CREATE POLICY conversations_owner_read ON public.conversations
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = conversations.event_id
              AND e.owner_id = auth.uid()
        )
    );

-- Event owner can create conversations for their events
CREATE POLICY conversations_owner_insert ON public.conversations
    FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = conversations.event_id
              AND e.owner_id = auth.uid()
        )
    );

-- ============================================================
-- conversation_participants
-- Authorized:
--   participants: read participants of own conversations
--   event owner: read participants for own events
--   self: insert/leave own participation
-- ============================================================
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;

-- Participants can read participants of their conversations
CREATE POLICY conversation_participants_read ON public.conversation_participants
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.conversation_participants cp
            WHERE cp.conversation_id = conversation_participants.conversation_id
              AND cp.user_id = auth.uid()
              AND cp.left_at IS NULL
        )
    );

-- Self can insert/leave own participation
CREATE POLICY conversation_participants_self_write ON public.conversation_participants
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- messages
-- Authorized:
--   participants: read messages of own conversations
--   participants: insert messages to own conversations
-- ============================================================
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Participants can read messages of their conversations
CREATE POLICY messages_participant_read ON public.messages
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.conversation_participants cp
            WHERE cp.conversation_id = messages.conversation_id
              AND cp.user_id = auth.uid()
              AND cp.left_at IS NULL
        )
    );

-- Participants can insert messages to their conversations
CREATE POLICY messages_participant_insert ON public.messages
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = sender_id
        AND EXISTS (
            SELECT 1 FROM public.conversation_participants cp
            WHERE cp.conversation_id = messages.conversation_id
              AND cp.user_id = auth.uid()
              AND cp.left_at IS NULL
        )
    );

-- ============================================================
-- read_markers
-- Authorized:
--   self: read/write own read markers
-- ============================================================
ALTER TABLE public.read_markers ENABLE ROW LEVEL SECURITY;

CREATE POLICY read_markers_self_all ON public.read_markers
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);
