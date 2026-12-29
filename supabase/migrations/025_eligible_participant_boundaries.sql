-- Legacy registrations cannot bypass the current adult/student eligibility gate.
BEGIN;
ALTER FUNCTION public.create_event_team(uuid,text) SET SCHEMA hyfe_private;
ALTER FUNCTION public.invite_event_team_member(uuid,uuid) SET SCHEMA hyfe_private;
ALTER FUNCTION public.respond_event_team_invite(uuid,boolean) SET SCHEMA hyfe_private;
ALTER FUNCTION public.list_team_invite_candidates(uuid) SET SCHEMA hyfe_private;
ALTER FUNCTION public.list_my_team_invites() SET SCHEMA hyfe_private;
ALTER FUNCTION public.set_my_privacy(boolean,boolean) SET SCHEMA hyfe_private;
REVOKE ALL ON FUNCTION hyfe_private.create_event_team(uuid,text),hyfe_private.invite_event_team_member(uuid,uuid),hyfe_private.respond_event_team_invite(uuid,boolean),hyfe_private.list_team_invite_candidates(uuid),hyfe_private.list_my_team_invites(),hyfe_private.set_my_privacy(boolean,boolean) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.create_event_team(p_event_id uuid,p_name text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN IF NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant required' USING ERRCODE='42501'; END IF; RETURN hyfe_private.create_event_team(p_event_id,p_name); END; $$;
CREATE FUNCTION public.invite_event_team_member(p_team_id uuid,p_candidate_id uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN IF NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant required' USING ERRCODE='42501'; END IF; RETURN hyfe_private.invite_event_team_member(p_team_id,p_candidate_id); END; $$;
CREATE FUNCTION public.respond_event_team_invite(p_invite_id uuid,p_accept boolean) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN IF NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant required' USING ERRCODE='42501'; END IF; RETURN hyfe_private.respond_event_team_invite(p_invite_id,p_accept); END; $$;
CREATE FUNCTION public.list_team_invite_candidates(p_team_id uuid) RETURNS TABLE(user_id uuid,display_name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT c.user_id,c.display_name FROM hyfe_private.list_team_invite_candidates(p_team_id) c JOIN public.adult_attestations a ON a.user_id=c.user_id JOIN public.profiles p ON p.id=c.user_id WHERE hyfe_private.adult_student() AND a.adult_confirmed AND p.identity_kind IN('student','organizer');
$$;
CREATE FUNCTION public.list_my_team_invites() RETURNS TABLE(id uuid,team_id uuid,event_id uuid,team_name text,event_title text,inviter_name text,idempotency_key text,created_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT i.* FROM hyfe_private.list_my_team_invites() i WHERE hyfe_private.adult_student();
$$;
CREATE FUNCTION public.set_my_privacy(p_visible boolean,p_contact boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN IF NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant required' USING ERRCODE='42501'; END IF; PERFORM hyfe_private.set_my_privacy(p_visible,p_contact); END; $$;
REVOKE ALL ON FUNCTION public.create_event_team(uuid,text),public.invite_event_team_member(uuid,uuid),public.respond_event_team_invite(uuid,boolean),public.list_team_invite_candidates(uuid),public.list_my_team_invites(),public.set_my_privacy(boolean,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_event_team(uuid,text),public.invite_event_team_member(uuid,uuid),public.respond_event_team_invite(uuid,boolean),public.list_team_invite_candidates(uuid),public.list_my_team_invites(),public.set_my_privacy(boolean,boolean) TO authenticated;
COMMIT;
