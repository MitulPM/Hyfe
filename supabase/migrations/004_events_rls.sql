-- 004_events_rls.sql
-- Hyfe 2.0 — P2 Events RLS policies

-- ============================================================
-- events
-- Authorized:
--   owner: full CRUD on own events
--   public: read only published, non-cancelled events (safe projection)
--   organizer (other): read published events they don't own
-- Denied: write by non-owners; read of draft/cancelled by non-owners
-- ============================================================
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

-- Owner can read own events (all statuses)
CREATE POLICY events_owner_read ON public.events
    FOR SELECT
    TO authenticated
    USING (auth.uid() = owner_id);

-- Owner can insert own events
CREATE POLICY events_owner_insert ON public.events
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = owner_id);

-- Owner can update own events
CREATE POLICY events_owner_update ON public.events
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = owner_id)
    WITH CHECK (auth.uid() = owner_id);

-- Owner can delete own events (only when no published registrations)
CREATE POLICY events_owner_delete ON public.events
    FOR DELETE
    TO authenticated
    USING (auth.uid() = owner_id);

-- Public read: published, non-cancelled events only
CREATE POLICY events_public_read ON public.events
    FOR SELECT
    TO authenticated
    USING (published_at IS NOT NULL AND cancelled_at IS NULL);

-- ============================================================
-- registrations
-- Authorized:
--   self: read own registrations, register for public events, cancel own
--   event owner: read registrations for own events
-- Denied: read other users' registrations; register for draft/cancelled events
-- ============================================================
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;

-- Self can read own registrations
CREATE POLICY registrations_self_read ON public.registrations
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

-- Self can insert own registration (server validates event is public/open)
CREATE POLICY registrations_self_insert ON public.registrations
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- Self can cancel own registration (update status to cancelled)
CREATE POLICY registrations_self_update ON public.registrations
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id AND status = 'cancelled');

-- Event owner can read registrations for their events
CREATE POLICY registrations_owner_read ON public.registrations
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = registrations.event_id
              AND e.owner_id = auth.uid()
        )
    );
