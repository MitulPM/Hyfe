-- 014_sponsorship_rls.sql
-- Hyfe 2.0 — P8 Sponsorship RLS policies

-- ============================================================
-- sponsor_tiers
-- Authorized:
--   event owner: full CRUD on own event tiers
--   public: read tiers for published events
--   sponsors: read tiers for events they're registered for
-- ============================================================
ALTER TABLE public.sponsor_tiers ENABLE ROW LEVEL SECURITY;

CREATE POLICY sponsor_tiers_owner_all ON public.sponsor_tiers
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = sponsor_tiers.event_id
              AND e.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = sponsor_tiers.event_id
              AND e.owner_id = auth.uid()
        )
    );

CREATE POLICY sponsor_tiers_public_read ON public.sponsor_tiers
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = sponsor_tiers.event_id
              AND e.published_at IS NOT NULL
              AND e.cancelled_at IS NULL
        )
    );

CREATE POLICY sponsor_tiers_sponsor_read ON public.sponsor_tiers
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.sponsor_booths sb
            WHERE sb.event_id = sponsor_tiers.event_id
              AND sb.sponsor_id IN (
                  SELECT id FROM public.sponsors WHERE user_id = auth.uid()
              )
              AND sb.status = 'confirmed'
        )
    );

-- ============================================================
-- sponsors
-- Authorized:
--   self: full CRUD on own sponsor profile
--   verified sponsors: read other verified sponsors
--   organizers: read sponsors for their events
-- ============================================================
ALTER TABLE public.sponsors ENABLE ROW LEVEL SECURITY;

CREATE POLICY sponsors_self_all ON public.sponsors
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY sponsors_verified_read ON public.sponsors
    FOR SELECT
    TO authenticated
    USING (
        verified = true
        AND EXISTS (
            SELECT 1 FROM public.sponsors s
            WHERE s.user_id = auth.uid()
              AND s.verified = true
        )
    );

CREATE POLICY sponsors_organizer_read ON public.sponsors
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.sponsor_booths sb
            JOIN public.events e ON e.id = sb.event_id
            WHERE sb.sponsor_id = sponsors.id
              AND e.owner_id = auth.uid()
        )
    );

-- ============================================================
-- sponsor_booths
-- Authorized:
--   sponsor: read/write own booths
--   event owner: full CRUD on booths for own events
-- ============================================================
ALTER TABLE public.sponsor_booths ENABLE ROW LEVEL SECURITY;

CREATE POLICY sponsor_booths_sponsor_all ON public.sponsor_booths
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.sponsors s
            WHERE s.id = sponsor_booths.sponsor_id
              AND s.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.sponsors s
            WHERE s.id = sponsor_booths.sponsor_id
              AND s.user_id = auth.uid()
        )
    );

CREATE POLICY sponsor_booths_owner_all ON public.sponsor_booths
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = sponsor_booths.event_id
              AND e.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = sponsor_booths.event_id
              AND e.owner_id = auth.uid()
        )
    );

-- ============================================================
-- sponsor_leads
-- Authorized:
--   sponsor: read/write own leads
--   event owner: read leads for own events
--   participant: read own leads
-- ============================================================
ALTER TABLE public.sponsor_leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY sponsor_leads_sponsor_all ON public.sponsor_leads
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.sponsors s
            WHERE s.id = sponsor_leads.sponsor_id
              AND s.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.sponsors s
            WHERE s.id = sponsor_leads.sponsor_id
              AND s.user_id = auth.uid()
        )
    );

CREATE POLICY sponsor_leads_owner_read ON public.sponsor_leads
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = sponsor_leads.event_id
              AND e.owner_id = auth.uid()
        )
    );

CREATE POLICY sponsor_leads_participant_read ON public.sponsor_leads
    FOR SELECT
    TO authenticated
    USING (sponsor_leads.participant_id = auth.uid());

-- ============================================================
-- sponsor_roi
-- Authorized:
--   sponsor: read own ROI
--   event owner: read ROI for own events
-- ============================================================
ALTER TABLE public.sponsor_roi ENABLE ROW LEVEL SECURITY;

CREATE POLICY sponsor_roi_sponsor_read ON public.sponsor_roi
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.sponsors s
            WHERE s.id = sponsor_roi.sponsor_id
              AND s.user_id = auth.uid()
        )
    );

CREATE POLICY sponsor_roi_owner_read ON public.sponsor_roi
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = sponsor_roi.event_id
              AND e.owner_id = auth.uid()
        )
    );

CREATE POLICY sponsor_roi_owner_write ON public.sponsor_roi
    FOR INSERT, UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = sponsor_roi.event_id
              AND e.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = sponsor_roi.event_id
              AND e.owner_id = auth.uid()
        )
    );
