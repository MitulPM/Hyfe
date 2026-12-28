-- Resolve recursive policy graphs. All membership checks derive the caller from auth.uid().
BEGIN;
CREATE SCHEMA IF NOT EXISTS hyfe_private;

CREATE OR REPLACE FUNCTION hyfe_private.is_team_member(p_team uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
 SELECT EXISTS (SELECT 1 FROM public.team_members m WHERE m.team_id=p_team AND m.user_id=(SELECT auth.uid()) AND m.left_at IS NULL);
$$;
CREATE OR REPLACE FUNCTION hyfe_private.owns_team_event(p_team uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
 SELECT EXISTS (SELECT 1 FROM public.teams t JOIN public.events e ON e.id=t.event_id WHERE t.id=p_team AND e.owner_id=(SELECT auth.uid()));
$$;
CREATE OR REPLACE FUNCTION hyfe_private.in_conversation(p_conversation uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
 SELECT EXISTS (SELECT 1 FROM public.conversation_participants p WHERE p.conversation_id=p_conversation AND p.user_id=(SELECT auth.uid()) AND p.left_at IS NULL);
$$;
CREATE OR REPLACE FUNCTION hyfe_private.verified_recruiter() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
 SELECT EXISTS (SELECT 1 FROM public.recruiter_profiles r WHERE r.user_id=(SELECT auth.uid()) AND r.verified);
$$;
CREATE OR REPLACE FUNCTION hyfe_private.owns_recruiter_interview_event(p_recruiter uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
 SELECT EXISTS (SELECT 1 FROM public.interviews i JOIN public.events e ON e.id=i.event_id WHERE i.recruiter_id=p_recruiter AND e.owner_id=(SELECT auth.uid()));
$$;
CREATE OR REPLACE FUNCTION hyfe_private.has_recruiter_interview(p_recruiter uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
 SELECT EXISTS (SELECT 1 FROM public.interviews i WHERE i.recruiter_id=p_recruiter AND i.participant_id=(SELECT auth.uid()));
$$;
CREATE OR REPLACE FUNCTION hyfe_private.verified_sponsor() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
 SELECT EXISTS (SELECT 1 FROM public.sponsors s WHERE s.user_id=(SELECT auth.uid()) AND s.verified);
$$;
CREATE OR REPLACE FUNCTION hyfe_private.owns_sponsor_booth_event(p_sponsor uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
 SELECT EXISTS (SELECT 1 FROM public.sponsor_booths b JOIN public.events e ON e.id=b.event_id WHERE b.sponsor_id=p_sponsor AND e.owner_id=(SELECT auth.uid()));
$$;
CREATE OR REPLACE FUNCTION hyfe_private.approved_organizer() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
 SELECT EXISTS (SELECT 1 FROM public.role_grants g WHERE g.user_id=(SELECT auth.uid()) AND g.role='organizer' AND g.revoked_at IS NULL);
$$;
REVOKE ALL ON FUNCTION hyfe_private.is_team_member(uuid), hyfe_private.owns_team_event(uuid), hyfe_private.in_conversation(uuid), hyfe_private.verified_recruiter(), hyfe_private.owns_recruiter_interview_event(uuid), hyfe_private.has_recruiter_interview(uuid), hyfe_private.verified_sponsor(), hyfe_private.owns_sponsor_booth_event(uuid), hyfe_private.approved_organizer() FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA hyfe_private TO authenticated;
GRANT EXECUTE ON FUNCTION hyfe_private.is_team_member(uuid), hyfe_private.owns_team_event(uuid), hyfe_private.in_conversation(uuid), hyfe_private.verified_recruiter(), hyfe_private.owns_recruiter_interview_event(uuid), hyfe_private.has_recruiter_interview(uuid), hyfe_private.verified_sponsor(), hyfe_private.owns_sponsor_booth_event(uuid), hyfe_private.approved_organizer() TO authenticated;

ALTER POLICY team_members_team_read ON public.team_members USING (hyfe_private.is_team_member(team_id));
ALTER POLICY team_members_owner_read ON public.team_members USING (hyfe_private.owns_team_event(team_id));
ALTER POLICY conversation_participants_read ON public.conversation_participants USING (hyfe_private.in_conversation(conversation_id));
ALTER POLICY recruiter_profiles_verified_read ON public.recruiter_profiles USING (verified AND (SELECT hyfe_private.verified_recruiter()));
DROP POLICY IF EXISTS recruiter_profiles_organizer_read ON public.recruiter_profiles;
ALTER POLICY recruiter_profiles_organizer_read_v2 ON public.recruiter_profiles USING (hyfe_private.owns_recruiter_interview_event(id));
ALTER POLICY recruiter_profiles_participant_read ON public.recruiter_profiles USING (hyfe_private.has_recruiter_interview(id));
ALTER POLICY sponsors_verified_read ON public.sponsors USING (verified AND (SELECT hyfe_private.verified_sponsor()));
ALTER POLICY sponsors_organizer_read ON public.sponsors USING (hyfe_private.owns_sponsor_booth_event(id));

-- Keep direct event mutations restricted to active approved organizers.
ALTER POLICY events_owner_insert ON public.events WITH CHECK (auth.uid()=owner_id AND (SELECT hyfe_private.approved_organizer()));
ALTER POLICY events_owner_update ON public.events USING (auth.uid()=owner_id AND (SELECT hyfe_private.approved_organizer())) WITH CHECK (auth.uid()=owner_id AND (SELECT hyfe_private.approved_organizer()));
ALTER POLICY events_owner_delete ON public.events USING (auth.uid()=owner_id AND (SELECT hyfe_private.approved_organizer()));

-- Public discovery is limited to published, non-cancelled events.
ALTER POLICY events_public_read ON public.events TO anon, authenticated USING (published_at IS NOT NULL AND cancelled_at IS NULL);

-- Membership cannot be manufactured by inserting or changing one's own row.
DROP POLICY IF EXISTS conversation_participants_self_write ON public.conversation_participants;
DROP POLICY IF EXISTS conversation_participants_self_read ON public.conversation_participants;
CREATE POLICY conversation_participants_self_read ON public.conversation_participants FOR SELECT TO authenticated USING (auth.uid()=user_id);
COMMIT;
