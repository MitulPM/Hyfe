-- Staging-only until reviewed. No existing profile, privilege or business record
-- is deleted or implicitly approved. New eligibility must be self-attested.
BEGIN;
CREATE TABLE public.adult_attestations (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 adult_confirmed boolean NOT NULL CHECK(adult_confirmed),
 policy_version text NOT NULL CHECK(policy_version='adult-18-v1'),
 attested_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.workspace_role_requests (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 requested_role text NOT NULL CHECK(requested_role IN ('organizer','recruiter','sponsor')),
 requested_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,requested_role)
);
ALTER TABLE public.adult_attestations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_role_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.adult_attestations,public.workspace_role_requests FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.adult_attestations,public.workspace_role_requests TO authenticated;
CREATE POLICY adult_attestations_self_read ON public.adult_attestations FOR SELECT TO authenticated USING (user_id=(SELECT auth.uid()));
CREATE POLICY role_requests_self_or_operator_read ON public.workspace_role_requests FOR SELECT TO authenticated USING(user_id=(SELECT auth.uid()) OR (SELECT hyfe_private.current_user_is_operator()));

CREATE OR REPLACE FUNCTION hyfe_private.adult_attested() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT EXISTS(SELECT 1 FROM public.adult_attestations a WHERE a.user_id=(SELECT auth.uid()) AND a.adult_confirmed AND a.policy_version='adult-18-v1');
$$;
CREATE OR REPLACE FUNCTION hyfe_private.adult_student() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT hyfe_private.adult_attested() AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=(SELECT auth.uid()) AND p.identity_kind IN ('student','organizer'));
$$;
CREATE OR REPLACE FUNCTION hyfe_private.active_role(p_role text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT hyfe_private.adult_attested() AND EXISTS(SELECT 1 FROM public.role_grants r WHERE r.user_id=(SELECT auth.uid()) AND r.role=p_role AND r.revoked_at IS NULL) AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=(SELECT auth.uid()) AND ((p_role='organizer' AND p.identity_kind IN ('student','organizer')) OR p.identity_kind=p_role OR p_role='operator'));
$$;
REVOKE ALL ON FUNCTION hyfe_private.adult_attested(),hyfe_private.adult_student(),hyfe_private.active_role(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION hyfe_private.adult_attested(),hyfe_private.adult_student(),hyfe_private.active_role(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.attest_my_adult_status(p_confirm boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); inserted uuid;
BEGIN
 IF actor IS NULL OR p_confirm IS DISTINCT FROM true THEN RAISE EXCEPTION 'Explicit adult confirmation required' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=actor) THEN RAISE EXCEPTION 'Account profile unavailable' USING ERRCODE='42501'; END IF;
 INSERT INTO public.adult_attestations(user_id,adult_confirmed,policy_version) VALUES(actor,true,'adult-18-v1') ON CONFLICT (user_id) DO NOTHING RETURNING user_id INTO inserted;
 IF inserted IS NOT NULL THEN
  INSERT INTO public.consent_events(user_id,purpose,version,granted) VALUES(actor,'adult_self_attestation','adult-18-v1',true);
 END IF;
 RETURN true;
END; $$;
CREATE OR REPLACE FUNCTION public.request_my_workspace_role(p_role text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); kind text;
BEGIN
 IF actor IS NULL OR NOT hyfe_private.adult_attested() THEN RAISE EXCEPTION 'Adult confirmation required' USING ERRCODE='42501'; END IF;
 SELECT identity_kind INTO kind FROM public.profiles WHERE id=actor;
 IF p_role IS NULL OR NOT ((p_role='organizer' AND kind IN ('student','organizer')) OR (p_role IN ('recruiter','sponsor') AND kind=p_role)) THEN RAISE EXCEPTION 'This identity cannot request that workspace' USING ERRCODE='42501'; END IF;
 IF EXISTS(SELECT 1 FROM public.role_grants r WHERE r.user_id=actor AND r.role=p_role AND r.revoked_at IS NULL) THEN RETURN 'approved'; END IF;
 INSERT INTO public.workspace_role_requests(user_id,requested_role) VALUES(actor,p_role) ON CONFLICT DO NOTHING;
 RETURN 'pending';
END; $$;
REVOKE ALL ON FUNCTION public.attest_my_adult_status(boolean),public.request_my_workspace_role(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.attest_my_adult_status(boolean),public.request_my_workspace_role(text) TO authenticated;

-- Identity chosen only on initial self insert. Existing legacy organizer kinds
-- keep student treatment. Only an authorized operator/DB owner can correct kind.
REVOKE INSERT,UPDATE ON public.profiles FROM authenticated,anon;
GRANT INSERT(id,display_name,headline,identity_kind),UPDATE(display_name,headline) ON public.profiles TO authenticated;
ALTER POLICY profiles_self_insert ON public.profiles WITH CHECK(auth.uid()=id AND identity_kind IN ('student','recruiter','sponsor'));

-- Manual role grant is the authority. Legacy self-reported verification fields
-- cannot be written through client credentials and do not confer a grant.
REVOKE INSERT,UPDATE,DELETE ON public.recruiter_profiles,public.sponsors FROM authenticated,anon;
GRANT INSERT(user_id,company_name,company_website,company_size,industry,bio,hiring_intent),UPDATE(company_name,company_website,company_size,industry,bio,hiring_intent) ON public.recruiter_profiles TO authenticated;
GRANT INSERT(user_id,company_name,company_website,company_size,industry,bio,sponsorship_intent),UPDATE(company_name,company_website,company_size,industry,bio,sponsorship_intent) ON public.sponsors TO authenticated;
ALTER POLICY recruiter_profiles_self_all ON public.recruiter_profiles USING(auth.uid()=user_id AND (SELECT hyfe_private.active_role('recruiter'))) WITH CHECK(auth.uid()=user_id AND (SELECT hyfe_private.active_role('recruiter')));
ALTER POLICY sponsors_self_all ON public.sponsors USING(auth.uid()=user_id AND (SELECT hyfe_private.active_role('sponsor'))) WITH CHECK(auth.uid()=user_id AND (SELECT hyfe_private.active_role('sponsor')));
CREATE OR REPLACE FUNCTION hyfe_private.approved_organizer() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$ SELECT hyfe_private.adult_student() AND hyfe_private.active_role('organizer'); $$;
CREATE OR REPLACE FUNCTION hyfe_private.verified_recruiter() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$ SELECT hyfe_private.active_role('recruiter') AND EXISTS(SELECT 1 FROM public.recruiter_profiles r WHERE r.user_id=(SELECT auth.uid()) AND r.verified); $$;
CREATE OR REPLACE FUNCTION hyfe_private.verified_sponsor() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$ SELECT hyfe_private.active_role('sponsor') AND EXISTS(SELECT 1 FROM public.sponsors s WHERE s.user_id=(SELECT auth.uid()) AND s.verified); $$;
ALTER POLICY registrations_self_insert ON public.registrations WITH CHECK(auth.uid()=user_id AND status='registered' AND (SELECT hyfe_private.adult_student()) AND EXISTS(SELECT 1 FROM public.events e WHERE e.id=registrations.event_id AND e.owner_id<>auth.uid() AND e.published_at IS NOT NULL AND e.cancelled_at IS NULL));

-- Preserve legacy rows for controlled recovery, but retire out-of-scope writes.
-- Future stage-B consented proposals/interest use fresh constrained contracts.
REVOKE ALL ON public.job_postings,public.sponsor_leads,public.sponsor_roi FROM PUBLIC,anon,authenticated;
REVOKE INSERT,UPDATE,DELETE ON public.interviews,public.candidate_pipeline,public.sponsor_booths FROM PUBLIC,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.schedule_interview(uuid,uuid,uuid,uuid,timestamptz,integer,text),public.register_sponsor_for_event(uuid,uuid,uuid,text),public.confirm_sponsor_booth(uuid,uuid),public.capture_sponsor_lead(uuid,uuid,uuid,text,uuid),public.cancel_interview(uuid,uuid) FROM PUBLIC,anon,authenticated;
COMMIT;
