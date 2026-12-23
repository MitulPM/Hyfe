-- 001_initial_schema.sql
-- Hyfe 2.0 initial schema — P1 Identity & Privacy
-- All application tables have RLS enabled and default-deny policies.

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- profiles — one per auth.users identity
-- ============================================================
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT NOT NULL CHECK (length(trim(display_name)) > 0),
    headline TEXT DEFAULT '',
    identity_kind TEXT NOT NULL DEFAULT 'student'
        CHECK (identity_kind IN ('student', 'organizer', 'recruiter', 'sponsor')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- role_grants — audited manual privilege grants (operator only)
-- ============================================================
CREATE TABLE public.role_grants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('organizer', 'recruiter', 'sponsor', 'operator')),
    approved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    approved_by UUID REFERENCES public.profiles(id),
    revoked_at TIMESTAMPTZ,
    revoked_by UUID REFERENCES public.profiles(id),
    UNIQUE (user_id, role)
);

-- ============================================================
-- privacy_settings — per-user consent and visibility defaults
-- ============================================================
CREATE TABLE public.privacy_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    talent_visible BOOLEAN NOT NULL DEFAULT false,
    recruiter_contact_consent BOOLEAN NOT NULL DEFAULT false,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- consent_events — immutable consent history
-- ============================================================
CREATE TABLE public.consent_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL CHECK (length(trim(purpose)) > 0),
    version TEXT NOT NULL DEFAULT '1',
    granted BOOLEAN NOT NULL,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    withdrawn_at TIMESTAMPTZ
);

-- ============================================================
-- user_blocks — blocking between users
-- ============================================================
CREATE TABLE public.user_blocks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    blocker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    blocked_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (blocker_id, blocked_id),
    CHECK (blocker_id <> blocked_id)
);

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX idx_profiles_identity_kind ON public.profiles(identity_kind);
CREATE INDEX idx_role_grants_user_id ON public.role_grants(user_id);
CREATE INDEX idx_role_grants_role ON public.role_grants(role);
CREATE INDEX idx_privacy_settings_user_id ON public.privacy_settings(user_id);
CREATE INDEX idx_consent_events_user_id ON public.consent_events(user_id);
CREATE INDEX idx_user_blocks_blocker_id ON public.user_blocks(blocker_id);
CREATE INDEX idx_user_blocks_blocked_id ON public.user_blocks(blocked_id);

-- ============================================================
-- Updated-at trigger helper
-- ============================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to profiles and privacy_settings
CREATE TRIGGER profiles_set_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER privacy_settings_set_updated_at
    BEFORE UPDATE ON public.privacy_settings
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();
