-- Stage A: preserve legacy professional data, but do not expose retired
-- marketplace/booth/interview/lead records until the reviewed Stage B contracts.
BEGIN;
REVOKE ALL ON public.interviews,public.candidate_pipeline,public.sponsor_tiers,public.sponsor_booths FROM PUBLIC,anon,authenticated;
DROP POLICY IF EXISTS recruiter_profiles_verified_read ON public.recruiter_profiles;
DROP POLICY IF EXISTS recruiter_profiles_organizer_read_v2 ON public.recruiter_profiles;
DROP POLICY IF EXISTS recruiter_profiles_participant_read ON public.recruiter_profiles;
DROP POLICY IF EXISTS sponsors_verified_read ON public.sponsors;
DROP POLICY IF EXISTS sponsors_organizer_read ON public.sponsors;
-- The self-profile policy installed in 018 remains the only direct professional
-- profile authorization; no historical relationship creates new discoverability.
COMMIT;
