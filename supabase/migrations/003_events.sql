-- 003_events.sql
-- Hyfe 2.0 — P2 Events
-- events: organizer-owned, draft/publish lifecycle
-- registrations: participant sign-up to an event

-- ============================================================
-- events
-- ============================================================
CREATE TABLE public.events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    slug TEXT NOT NULL UNIQUE CHECK (length(trim(slug)) > 0),
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    summary TEXT DEFAULT '',
    description TEXT DEFAULT '',
    mode TEXT NOT NULL DEFAULT 'in_person'
        CHECK (mode IN ('in_person', 'online', 'hybrid')),
    city TEXT DEFAULT '',
    venue TEXT DEFAULT '',
    timezone TEXT NOT NULL DEFAULT 'UTC',
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    capacity INTEGER NOT NULL DEFAULT 0 CHECK (capacity >= 0),
    team_min INTEGER NOT NULL DEFAULT 1 CHECK (team_min >= 1),
    team_max INTEGER NOT NULL DEFAULT 1 CHECK (team_max >= team_min),
    judging_enabled BOOLEAN NOT NULL DEFAULT false,
    published_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_events_owner_id ON public.events(owner_id);
CREATE INDEX idx_events_slug ON public.events(slug);
CREATE INDEX idx_events_published_at ON public.events(published_at);
CREATE INDEX idx_events_mode ON public.events(mode);
CREATE INDEX idx_events_city ON public.events(city);

-- ============================================================
-- registrations
-- ============================================================
CREATE TABLE public.registrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'registered'
        CHECK (status IN ('registered', 'cancelled')),
    registered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    cancelled_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_registrations_active ON public.registrations(event_id,user_id) WHERE status='registered';

CREATE INDEX idx_registrations_event_id ON public.registrations(event_id);
CREATE INDEX idx_registrations_user_id ON public.registrations(user_id);
CREATE INDEX idx_registrations_event_status ON public.registrations(event_id, status);

-- ============================================================
-- Triggers
-- ============================================================
CREATE TRIGGER events_set_updated_at
    BEFORE UPDATE ON public.events
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- Capacity guard: reject registration when event is at capacity.
-- Enforced server-side as well; this DB trigger is the final backstop.
CREATE OR REPLACE FUNCTION public.guard_event_capacity()
RETURNS TRIGGER AS $$
DECLARE
    cap INTEGER;
    reg_count INTEGER;
BEGIN
    SELECT capacity INTO cap FROM public.events WHERE id = NEW.event_id;
    IF cap IS NULL OR cap <= 0 THEN
        RETURN NEW; -- unlimited capacity
    END IF;

    SELECT COUNT(*) INTO reg_count
    FROM public.registrations
    WHERE event_id = NEW.event_id AND status = 'registered';

    IF reg_count >= cap THEN
        RAISE EXCEPTION 'Event % is at capacity', NEW.event_id USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER registrations_guard_capacity
    BEFORE INSERT ON public.registrations
    FOR EACH ROW
    EXECUTE FUNCTION public.guard_event_capacity();
