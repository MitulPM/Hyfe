-- 013_sponsorship.sql
-- Hyfe 2.0 — P8 Sponsorship
-- sponsor_tiers: event sponsorship packages
-- sponsors: verified sponsor entities
-- sponsor_booths: booth assignments and configurations
-- sponsor_leads: leads captured by sponsors
-- sponsor_roi: ROI tracking per sponsor per event

-- ============================================================
-- sponsor_tiers
-- Per-event sponsorship packages (Platinum, Gold, Silver, etc.)
-- ============================================================
CREATE TABLE public.sponsor_tiers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    description TEXT DEFAULT '',
    price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
    currency TEXT NOT NULL DEFAULT 'USD',
    max_sponsors INTEGER CHECK (max_sponsors > 0),
    -- Benefits
    booth_size TEXT DEFAULT '',
    booth_location_priority INTEGER DEFAULT 0,
    logo_on_website BOOLEAN NOT NULL DEFAULT false,
    logo_on_signage BOOLEAN NOT NULL DEFAULT false,
    speaking_slot_minutes INTEGER DEFAULT 0,
    social_media_mentions INTEGER DEFAULT 0,
    attendee_list_access BOOLEAN NOT NULL DEFAULT false,
    lead_capture_access BOOLEAN NOT NULL DEFAULT false,
    dedicated_email_blast BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sponsor_tiers_event_id ON public.sponsor_tiers(event_id);

-- ============================================================
-- sponsors
-- Verified sponsor entities (can sponsor multiple events)
-- ============================================================
CREATE TABLE public.sponsors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    company_name TEXT NOT NULL CHECK (length(trim(company_name)) > 0),
    company_website TEXT DEFAULT '',
    company_size TEXT DEFAULT '',
    industry TEXT DEFAULT '',
    verified BOOLEAN NOT NULL DEFAULT false,
    verified_at TIMESTAMPTZ,
    verified_by UUID REFERENCES public.profiles(id),
    bio TEXT DEFAULT '',
    sponsorship_intent TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sponsors_user_id ON public.sponsors(user_id);
CREATE INDEX idx_sponsors_verified ON public.sponsors(verified);

-- ============================================================
-- sponsor_booths
-- Booth assignments for sponsors at events
-- ============================================================
CREATE TABLE public.sponsor_booths (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    sponsor_id UUID NOT NULL REFERENCES public.sponsors(id) ON DELETE CASCADE,
    tier_id UUID REFERENCES public.sponsor_tiers(id) ON DELETE SET NULL,
    booth_number TEXT DEFAULT '',
    booth_size TEXT DEFAULT '',
    location TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'requested'
        CHECK (status IN ('requested', 'confirmed', 'declined', 'cancelled')),
    special_requirements TEXT DEFAULT '',
    confirmed_at TIMESTAMPTZ,
    confirmed_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (event_id, sponsor_id),
    UNIQUE (event_id, booth_number)
);

CREATE INDEX idx_sponsor_booths_event_id ON public.sponsor_booths(event_id);
CREATE INDEX idx_sponsor_booths_sponsor_id ON public.sponsor_booths(sponsor_id);
CREATE INDEX idx_sponsor_booths_status ON public.sponsor_booths(status);

-- ============================================================
-- sponsor_leads
-- Leads captured by sponsors at events
-- ============================================================
CREATE TABLE public.sponsor_leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    sponsor_id UUID NOT NULL REFERENCES public.sponsors(id) ON DELETE CASCADE,
    booth_id UUID REFERENCES public.sponsor_booths(id) ON DELETE SET NULL,
    participant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    source TEXT NOT NULL DEFAULT 'booth'
        CHECK (source IN ('booth', 'scanner', 'manual', 'email_blast', 'referral')),
    status TEXT NOT NULL DEFAULT 'new'
        CHECK (status IN ('new', 'contacted', 'qualified', 'unqualified', 'converted')),
    notes TEXT DEFAULT '',
    captured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    converted_at TIMESTAMPTZ
);

CREATE INDEX idx_sponsor_leads_event_id ON public.sponsor_leads(event_id);
CREATE INDEX idx_sponsor_leads_sponsor_id ON public.sponsor_leads(sponsor_id);
CREATE INDEX idx_sponsor_leads_participant_id ON public.sponsor_leads(participant_id);
CREATE INDEX idx_sponsor_leads_status ON public.sponsor_leads(status);

-- ============================================================
-- sponsor_roi
-- ROI tracking per sponsor per event
-- ============================================================
CREATE TABLE public.sponsor_roi (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    sponsor_id UUID NOT NULL REFERENCES public.sponsors(id) ON DELETE CASCADE,
    tier_id UUID REFERENCES public.sponsor_tiers(id) ON DELETE SET NULL,
    investment_cents INTEGER NOT NULL CHECK (investment_cents >= 0),
    currency TEXT NOT NULL DEFAULT 'USD',
    leads_captured INTEGER NOT NULL DEFAULT 0,
    leads_qualified INTEGER NOT NULL DEFAULT 0,
    leads_converted INTEGER NOT NULL DEFAULT 0,
    estimated_revenue_cents INTEGER DEFAULT 0,
    actual_revenue_cents INTEGER DEFAULT 0,
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    calculated_by UUID REFERENCES public.profiles(id),
    UNIQUE (event_id, sponsor_id)
);

CREATE INDEX idx_sponsor_roi_event_id ON public.sponsor_roi(event_id);
CREATE INDEX idx_sponsor_roi_sponsor_id ON public.sponsor_roi(sponsor_id);

-- ============================================================
-- Triggers
-- ============================================================
CREATE TRIGGER sponsor_tiers_set_updated_at
    BEFORE UPDATE ON public.sponsor_tiers
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER sponsors_set_updated_at
    BEFORE UPDATE ON public.sponsors
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER sponsor_booths_set_updated_at
    BEFORE UPDATE ON public.sponsor_booths
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- Atomic sponsor registration RPC
CREATE OR REPLACE FUNCTION public.register_sponsor_for_event(
    p_event_id UUID,
    p_sponsor_id UUID,
    p_tier_id UUID,
    p_booth_preferences TEXT DEFAULT ''
)
RETURNS TABLE (
    success BOOLEAN,
    error TEXT,
    booth_id UUID
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_sponsor RECORD;
    v_tier RECORD;
    v_existing RECORD;
    v_booth_count INTEGER;
BEGIN
    -- Verify sponsor exists and is verified
    SELECT * INTO v_sponsor
    FROM public.sponsors
    WHERE id = p_sponsor_id
      AND verified = true;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'sponsor_not_verified', NULL;
    END IF;

    -- Verify tier exists for this event
    SELECT * INTO v_tier
    FROM public.sponsor_tiers
    WHERE id = p_tier_id
      AND event_id = p_event_id;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'tier_not_found', NULL;
    END IF;

    -- Check if sponsor already registered for this event
    SELECT * INTO v_existing
    FROM public.sponsor_booths
    WHERE event_id = p_event_id
      AND sponsor_id = p_sponsor_id;

    IF FOUND THEN
        RETURN QUERY SELECT false, 'already_registered', v_existing.id;
    END IF;

    -- Check tier capacity
    IF v_tier.max_sponsors IS NOT NULL THEN
        SELECT COUNT(*) INTO v_booth_count
        FROM public.sponsor_booths
        WHERE event_id = p_event_id
          AND tier_id = p_tier_id
          AND status = 'confirmed';

        IF v_booth_count >= v_tier.max_sponsors THEN
            RETURN QUERY SELECT false, 'tier_at_capacity', NULL;
        END IF;
    END IF;

    -- Create booth request
    INSERT INTO public.sponsor_booths (
        event_id, sponsor_id, tier_id, status
    ) VALUES (
        p_event_id, p_sponsor_id, p_tier_id, 'requested'
    )
    RETURNING id INTO v_existing;

    RETURN QUERY SELECT true, NULL, v_existing.id;
EXCEPTION
    WHEN unique_violation THEN
        RETURN QUERY SELECT false, 'already_registered', NULL;
    WHEN OTHERS THEN
        RETURN QUERY SELECT false, SQLERRM, NULL;
END;
$$;

-- Confirm booth (organizer only)
CREATE OR REPLACE FUNCTION public.confirm_sponsor_booth(
    p_booth_id UUID,
    p_organizer_id UUID
)
RETURNS TABLE (
    success BOOLEAN,
    error TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_booth RECORD;
    v_event RECORD;
BEGIN
    SELECT * INTO v_booth
    FROM public.sponsor_booths
    WHERE id = p_booth_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'booth_not_found';
    END IF;

    -- Verify organizer owns the event
    SELECT * INTO v_event
    FROM public.events
    WHERE id = v_booth.event_id
      AND owner_id = p_organizer_id;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'not_authorized';
    END IF;

    IF v_booth.status != 'requested' THEN
        RETURN QUERY SELECT false, 'booth_not_pending';
    END IF;

    UPDATE public.sponsor_booths
    SET status = 'confirmed',
        confirmed_at = now(),
        confirmed_by = p_organizer_id
    WHERE id = p_booth_id;

    RETURN QUERY SELECT true, NULL;
EXCEPTION
    WHEN OTHERS THEN
        RETURN QUERY SELECT false, SQLERRM;
END;
$$;

-- Capture lead (sponsor only)
CREATE OR REPLACE FUNCTION public.capture_sponsor_lead(
    p_event_id UUID,
    p_sponsor_id UUID,
    p_participant_id UUID,
    p_source TEXT,
    p_booth_id UUID
)
RETURNS TABLE (
    success BOOLEAN,
    error TEXT,
    lead_id UUID
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_sponsor RECORD;
    v_participant RECORD;
    v_booth RECORD;
BEGIN
    -- Verify sponsor has booth at this event
    SELECT * INTO v_booth
    FROM public.sponsor_booths
    WHERE id = p_booth_id
      AND event_id = p_event_id
      AND sponsor_id = p_sponsor_id
      AND status = 'confirmed';

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'booth_not_confirmed', NULL;
    END IF;

    -- Verify participant is registered for the event
    SELECT * INTO v_participant
    FROM public.registrations
    WHERE event_id = p_event_id
      AND user_id = p_participant_id
      AND status = 'registered';

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'participant_not_registered', NULL;
    END IF;

    -- Insert lead
    INSERT INTO public.sponsor_leads (
        event_id, sponsor_id, booth_id, participant_id, source
    ) VALUES (
        p_event_id, p_sponsor_id, p_booth_id, p_participant_id, p_source
    )
    RETURNING id INTO v_participant;

    RETURN QUERY SELECT true, NULL, v_participant.id;
EXCEPTION
    WHEN unique_violation THEN
        RETURN QUERY SELECT false, 'lead_already_exists', NULL;
    WHEN OTHERS THEN
        RETURN QUERY SELECT false, SQLERRM, NULL;
END;
$$;
