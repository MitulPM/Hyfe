-- 002_rls_policies.sql
-- Hyfe 2.0 RLS policies — P1 Identity & Privacy
-- All tables: ENABLE ROW LEVEL SECURITY, default deny.
-- Actor matrix: anon, authenticated user (self), other participant, organizer-owner,
-- other organizer, recruiter, sponsor, operator.

-- ============================================================
-- profiles
-- Authorized: self (read/write own), public (read limited columns for published organizers)
-- Denied: all other actors for writes; other users cannot read email-level data
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Self can read own full profile
CREATE POLICY profiles_self_read ON public.profiles
    FOR SELECT
    TO authenticated
    USING (auth.uid() = id);

-- Self can write own profile (display_name, headline only)
CREATE POLICY profiles_self_write ON public.profiles
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Self can insert own profile (created via auth trigger)
CREATE POLICY profiles_self_insert ON public.profiles
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = id);

-- ============================================================
-- role_grants
-- Authorized: operator (read/write), self (read own grants only)
-- Denied: everyone else for writes; non-operators cannot see other users' grants
-- ============================================================
ALTER TABLE public.role_grants ENABLE ROW LEVEL SECURITY;

CREATE POLICY role_grants_operator_all ON public.role_grants
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.role_grants rg
            WHERE rg.user_id = auth.uid()
              AND rg.role = 'operator'
              AND (rg.revoked_at IS NULL)
        )
    );

CREATE POLICY role_grants_self_read ON public.role_grants
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

-- ============================================================
-- privacy_settings
-- Authorized: self (read/write), operator (read)
-- Denied: all other actors
-- ============================================================
ALTER TABLE public.privacy_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY privacy_settings_self_read ON public.privacy_settings
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

CREATE POLICY privacy_settings_self_write ON public.privacy_settings
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY privacy_settings_self_insert ON public.privacy_settings
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY privacy_settings_operator_read ON public.privacy_settings
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.role_grants rg
            WHERE rg.user_id = auth.uid()
              AND rg.role = 'operator'
              AND (rg.revoked_at IS NULL)
        )
    );

-- ============================================================
-- consent_events
-- Authorized: self (read/write own), operator (read)
-- Denied: all other actors
-- ============================================================
ALTER TABLE public.consent_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY consent_events_self_all ON public.consent_events
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY consent_events_operator_read ON public.consent_events
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.role_grants rg
            WHERE rg.user_id = auth.uid()
              AND rg.role = 'operator'
              AND (rg.revoked_at IS NULL)
        )
    );

-- ============================================================
-- user_blocks
-- Authorized: self as blocker (write), self as blocked (read), operator (read/write)
-- Denied: cannot see who blocked you beyond your own rows; cannot block others' blocks
-- ============================================================
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_blocks_blocker_write ON public.user_blocks
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = blocker_id);

CREATE POLICY user_blocks_self_read ON public.user_blocks
    FOR SELECT
    TO authenticated
    USING (auth.uid() = blocker_id OR auth.uid() = blocked_id);

CREATE POLICY user_blocks_blocker_delete ON public.user_blocks
    FOR DELETE
    TO authenticated
    USING (auth.uid() = blocker_id);

CREATE POLICY user_blocks_operator_all ON public.user_blocks
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.role_grants rg
            WHERE rg.user_id = auth.uid()
              AND rg.role = 'operator'
              AND (rg.revoked_at IS NULL)
        )
    );
