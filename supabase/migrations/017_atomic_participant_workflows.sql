-- Atomic participant team creation, invitation and response. Caller identity is never an argument.
BEGIN;
CREATE OR REPLACE FUNCTION public.create_event_team(p_event_id uuid, p_name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
DECLARE actor uuid := auth.uid(); event_row public.events%ROWTYPE; result uuid;
BEGIN
 IF actor IS NULL OR char_length(btrim(coalesce(p_name,''))) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Invalid team request'; END IF;
 SELECT * INTO event_row FROM public.events WHERE id=p_event_id FOR UPDATE;
 IF NOT FOUND OR event_row.published_at IS NULL OR event_row.cancelled_at IS NOT NULL OR (event_row.ends_at IS NOT NULL AND event_row.ends_at <= now()) THEN RAISE EXCEPTION 'Event is not open'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.registrations WHERE event_id=p_event_id AND user_id=actor AND status='registered') THEN RAISE EXCEPTION 'Register for the event first'; END IF;
 IF EXISTS (SELECT 1 FROM public.team_members WHERE event_id=p_event_id AND user_id=actor AND left_at IS NULL) THEN RAISE EXCEPTION 'You already belong to a team for this event'; END IF;
 INSERT INTO public.teams(event_id,name,created_by) VALUES(p_event_id,btrim(p_name),actor) RETURNING id INTO result;
 INSERT INTO public.team_members(team_id,event_id,user_id) VALUES(result,p_event_id,actor);
 RETURN result;
END; $$;

CREATE OR REPLACE FUNCTION public.list_team_invite_candidates(p_team_id uuid)
RETURNS TABLE(user_id uuid, display_name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
 SELECT p.id,p.display_name FROM public.teams t
 JOIN public.registrations r ON r.event_id=t.event_id AND r.status='registered'
 JOIN public.profiles p ON p.id=r.user_id
 WHERE t.id=p_team_id AND t.archived_at IS NULL AND hyfe_private.is_team_member(t.id)
 AND p.id<>(SELECT auth.uid())
 AND NOT EXISTS(SELECT 1 FROM public.team_members m WHERE m.event_id=t.event_id AND m.user_id=p.id AND m.left_at IS NULL)
 AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE (b.blocker_id=(SELECT auth.uid()) AND b.blocked_id=p.id) OR (b.blocked_id=(SELECT auth.uid()) AND b.blocker_id=p.id))
 ORDER BY p.display_name,p.id LIMIT 200;
$$;

CREATE OR REPLACE FUNCTION public.invite_event_team_member(p_team_id uuid,p_candidate_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
DECLARE actor uuid := auth.uid(); team_row public.teams%ROWTYPE; event_row public.events%ROWTYPE; result uuid;
BEGIN
 IF actor IS NULL OR p_candidate_id IS NULL OR actor=p_candidate_id THEN RAISE EXCEPTION 'Invalid invitation'; END IF;
 SELECT * INTO team_row FROM public.teams WHERE id=p_team_id FOR UPDATE;
 IF NOT FOUND OR team_row.archived_at IS NOT NULL OR NOT hyfe_private.is_team_member(p_team_id) THEN RAISE EXCEPTION 'Team unavailable'; END IF;
 SELECT * INTO event_row FROM public.events WHERE id=team_row.event_id;
 IF event_row.published_at IS NULL OR event_row.cancelled_at IS NOT NULL OR (event_row.ends_at IS NOT NULL AND event_row.ends_at<=now()) THEN RAISE EXCEPTION 'Event is not open'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.list_team_invite_candidates(p_team_id) c WHERE c.user_id=p_candidate_id) THEN RAISE EXCEPTION 'Participant is not eligible'; END IF;
 SELECT id INTO result FROM public.team_invites WHERE team_id=p_team_id AND invitee_id=p_candidate_id AND status='pending' ORDER BY created_at LIMIT 1;
 IF FOUND THEN RETURN result; END IF;
 IF (SELECT count(*) FROM public.team_members WHERE team_id=p_team_id AND left_at IS NULL)>=event_row.team_max THEN RAISE EXCEPTION 'Team is full'; END IF;
 INSERT INTO public.team_invites(event_id,team_id,inviter_id,invitee_id,status,idempotency_key) VALUES(team_row.event_id,p_team_id,actor,p_candidate_id,'pending',pg_catalog.gen_random_uuid()::text) RETURNING id INTO result;
 INSERT INTO public.notifications(user_id,type,resource_type,resource_id,dedupe_key) VALUES(p_candidate_id,'invite_received','team_invite',result::text,'team-invite:'||result::text) ON CONFLICT(dedupe_key) DO NOTHING;
 RETURN result;
END; $$;

CREATE OR REPLACE FUNCTION public.respond_event_team_invite(p_invite_id uuid,p_accept boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
DECLARE actor uuid := auth.uid(); invite_row public.team_invites%ROWTYPE; team_row public.teams%ROWTYPE; event_row public.events%ROWTYPE;
BEGIN
 IF actor IS NULL OR p_accept IS NULL THEN RAISE EXCEPTION 'Invalid invitation response'; END IF;
 SELECT * INTO invite_row FROM public.team_invites WHERE id=p_invite_id AND invitee_id=actor FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Invitation unavailable'; END IF;
 IF invite_row.status='accepted' AND p_accept AND EXISTS(SELECT 1 FROM public.team_members WHERE team_id=invite_row.team_id AND user_id=actor AND left_at IS NULL) THEN RETURN invite_row.team_id; END IF;
 IF invite_row.status='declined' AND NOT p_accept THEN RETURN NULL; END IF;
 IF invite_row.status<>'pending' THEN RAISE EXCEPTION 'Invitation is no longer pending'; END IF;
 IF NOT p_accept THEN
  UPDATE public.team_invites SET status='declined',decided_at=now(),decided_by=actor,version=version+1 WHERE id=p_invite_id;
  INSERT INTO public.notifications(user_id,type,resource_type,resource_id,dedupe_key) VALUES(invite_row.inviter_id,'invite_declined','team_invite',p_invite_id::text,'team-invite-declined:'||p_invite_id::text) ON CONFLICT(dedupe_key) DO NOTHING; RETURN NULL;
 END IF;
 SELECT * INTO team_row FROM public.teams WHERE id=invite_row.team_id FOR UPDATE;
 IF NOT FOUND OR team_row.archived_at IS NOT NULL OR team_row.event_id<>invite_row.event_id THEN RAISE EXCEPTION 'Team unavailable'; END IF;
 SELECT * INTO event_row FROM public.events WHERE id=team_row.event_id;
 IF event_row.published_at IS NULL OR event_row.cancelled_at IS NOT NULL OR (event_row.ends_at IS NOT NULL AND event_row.ends_at<=now()) THEN RAISE EXCEPTION 'Event is not open'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.registrations WHERE event_id=team_row.event_id AND user_id=actor AND status='registered') THEN RAISE EXCEPTION 'Register for the event first'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.team_members WHERE team_id=team_row.id AND user_id=invite_row.inviter_id AND left_at IS NULL) THEN RAISE EXCEPTION 'Inviter is no longer a member'; END IF;
 IF EXISTS(SELECT 1 FROM public.user_blocks b WHERE (b.blocker_id=actor AND b.blocked_id=invite_row.inviter_id) OR (b.blocked_id=actor AND b.blocker_id=invite_row.inviter_id)) THEN RAISE EXCEPTION 'Invitation unavailable'; END IF;
 IF EXISTS(SELECT 1 FROM public.team_members WHERE event_id=team_row.event_id AND user_id=actor AND left_at IS NULL) THEN RAISE EXCEPTION 'You already belong to an active team for this event'; END IF;
 IF (SELECT count(*) FROM public.team_members WHERE team_id=team_row.id AND left_at IS NULL)>=event_row.team_max THEN RAISE EXCEPTION 'Team is full'; END IF;
 INSERT INTO public.team_members(team_id,event_id,user_id) VALUES(team_row.id,team_row.event_id,actor);
 UPDATE public.team_invites SET status='accepted',decided_at=now(),decided_by=actor,version=version+1 WHERE id=p_invite_id;
 UPDATE public.team_invites SET status='revoked',decided_at=now(),decided_by=actor,version=version+1 WHERE event_id=team_row.event_id AND invitee_id=actor AND id<>p_invite_id AND status='pending';
 INSERT INTO public.notifications(user_id,type,resource_type,resource_id,dedupe_key) VALUES(invite_row.inviter_id,'invite_accepted','team_invite',p_invite_id::text,'team-invite-accepted:'||p_invite_id::text) ON CONFLICT(dedupe_key) DO NOTHING;
 RETURN team_row.id;
END; $$;

CREATE OR REPLACE FUNCTION public.list_my_team_invites()
RETURNS TABLE(id uuid,team_id uuid,event_id uuid,team_name text,event_title text,inviter_name text,idempotency_key text,created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
 SELECT i.id,i.team_id,i.event_id,t.name,e.title,p.display_name,i.idempotency_key,i.created_at
 FROM public.team_invites i JOIN public.teams t ON t.id=i.team_id JOIN public.events e ON e.id=i.event_id JOIN public.profiles p ON p.id=i.inviter_id
 WHERE i.invitee_id=(SELECT auth.uid()) AND i.status='pending'
 AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE (b.blocker_id=i.invitee_id AND b.blocked_id=i.inviter_id) OR (b.blocked_id=i.invitee_id AND b.blocker_id=i.inviter_id))
 ORDER BY i.created_at DESC;
$$;
REVOKE ALL ON FUNCTION public.list_my_team_invites() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.list_my_team_invites() TO authenticated;

REVOKE ALL ON FUNCTION public.create_event_team(uuid,text),public.list_team_invite_candidates(uuid),public.invite_event_team_member(uuid,uuid),public.respond_event_team_invite(uuid,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_event_team(uuid,text),public.list_team_invite_candidates(uuid),public.invite_event_team_member(uuid,uuid),public.respond_event_team_invite(uuid,boolean) TO authenticated;
-- These writes now occur only via validated atomic functions, not direct API mutations.
DROP POLICY IF EXISTS teams_owner_insert ON public.teams;
DROP POLICY IF EXISTS team_invites_inviter_insert ON public.team_invites;
DROP POLICY IF EXISTS team_invites_inviter_revoke ON public.team_invites;
DROP POLICY IF EXISTS team_invites_invitee_decide ON public.team_invites;
-- Disable the legacy invitation RPCs, which trusted caller-supplied actor IDs.
DO $$ BEGIN
 IF to_regprocedure('public.accept_team_invitation(uuid,uuid,text)') IS NOT NULL THEN REVOKE ALL ON FUNCTION public.accept_team_invitation(uuid,uuid,text) FROM PUBLIC,anon,authenticated; END IF;
 IF to_regprocedure('public.decline_team_invitation(uuid,uuid,text)') IS NOT NULL THEN REVOKE ALL ON FUNCTION public.decline_team_invitation(uuid,uuid,text) FROM PUBLIC,anon,authenticated; END IF;
END; $$;
-- Explicit owner-controlled privacy changes persist together with immutable consent evidence.
CREATE OR REPLACE FUNCTION public.set_my_privacy(p_visible boolean,p_contact boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' SET row_security = off AS $$
DECLARE actor uuid:=auth.uid(); old_row public.privacy_settings%ROWTYPE;
BEGIN
 IF actor IS NULL OR p_visible IS NULL OR p_contact IS NULL OR (p_contact AND NOT p_visible) THEN RAISE EXCEPTION 'Invalid privacy choice'; END IF;
 INSERT INTO public.privacy_settings(user_id,talent_visible,recruiter_contact_consent) VALUES(actor,false,false) ON CONFLICT(user_id) DO NOTHING;
 SELECT * INTO old_row FROM public.privacy_settings WHERE user_id=actor FOR UPDATE;
 IF old_row.talent_visible IS DISTINCT FROM p_visible THEN
  INSERT INTO public.consent_events(user_id,purpose,version,granted,withdrawn_at) VALUES(actor,'talent_visibility','1',p_visible,CASE WHEN p_visible THEN NULL ELSE now() END);
 END IF;
 IF old_row.recruiter_contact_consent IS DISTINCT FROM p_contact THEN
  INSERT INTO public.consent_events(user_id,purpose,version,granted,withdrawn_at) VALUES(actor,'recruiter_contact','1',p_contact,CASE WHEN p_contact THEN NULL ELSE now() END);
 END IF;
 UPDATE public.privacy_settings SET talent_visible=p_visible,recruiter_contact_consent=p_contact WHERE user_id=actor;
END; $$;
REVOKE ALL ON FUNCTION public.set_my_privacy(boolean,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.set_my_privacy(boolean,boolean) TO authenticated;
DROP POLICY IF EXISTS privacy_settings_self_write ON public.privacy_settings;
ALTER POLICY privacy_settings_self_insert ON public.privacy_settings WITH CHECK(auth.uid()=user_id AND NOT talent_visible AND NOT recruiter_contact_consent);
DROP POLICY IF EXISTS consent_events_self_all ON public.consent_events;
DROP POLICY IF EXISTS consent_events_self_read ON public.consent_events;
CREATE POLICY consent_events_self_read ON public.consent_events FOR SELECT TO authenticated USING(auth.uid()=user_id);
-- Only members and the event owner may see the active roster, without exposing profile records.
CREATE OR REPLACE FUNCTION public.list_event_team_roster(p_team_id uuid)
RETURNS TABLE(id uuid,user_id uuid,joined_at timestamptz,display_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT m.id,m.user_id,m.joined_at,p.display_name FROM public.team_members m
 JOIN public.profiles p ON p.id=m.user_id
 WHERE m.team_id=p_team_id AND m.left_at IS NULL
 AND (hyfe_private.is_team_member(p_team_id) OR hyfe_private.owns_team_event(p_team_id))
 ORDER BY m.joined_at,m.id;
$$;
REVOKE ALL ON FUNCTION public.list_event_team_roster(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.list_event_team_roster(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.revoke_my_team_invite(p_invite_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); i public.team_invites%ROWTYPE;
BEGIN
 SELECT * INTO i FROM public.team_invites WHERE id=p_invite_id AND inviter_id=actor FOR UPDATE;
 IF NOT FOUND OR NOT hyfe_private.is_team_member(i.team_id) THEN RAISE EXCEPTION 'Invitation unavailable'; END IF;
 IF i.status='revoked' THEN RETURN; END IF;
 IF i.status<>'pending' THEN RAISE EXCEPTION 'Invitation is no longer pending'; END IF;
 UPDATE public.team_invites SET status='revoked',decided_at=now(),decided_by=actor,version=version+1 WHERE id=p_invite_id;
END; $$;
REVOKE ALL ON FUNCTION public.revoke_my_team_invite(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_my_team_invite(uuid) TO authenticated;
DO $$ BEGIN
 IF to_regprocedure('public.revoke_team_invitation(uuid,uuid)') IS NOT NULL THEN REVOKE ALL ON FUNCTION public.revoke_team_invitation(uuid,uuid) FROM PUBLIC,anon,authenticated; END IF;
END; $$;
-- Ensure all task assignments belong to the active team.
ALTER POLICY team_tasks_team_insert ON public.team_tasks WITH CHECK
 (hyfe_private.is_team_member(team_id) AND completed_at IS NULL AND (assignee_id IS NULL OR
 EXISTS (SELECT 1 FROM public.team_members m WHERE m.team_id=team_tasks.team_id AND m.user_id=team_tasks.assignee_id AND m.left_at IS NULL)));
-- Prevent changing task scope or completing someone else's task with a direct API request.
ALTER POLICY team_tasks_assignee_update ON public.team_tasks USING
 (hyfe_private.is_team_member(team_id) AND (auth.uid()=assignee_id OR assignee_id IS NULL))
 WITH CHECK (hyfe_private.is_team_member(team_id) AND (auth.uid()=assignee_id OR assignee_id IS NULL));
REVOKE UPDATE ON public.team_tasks FROM authenticated,anon;
GRANT UPDATE(completed_at) ON public.team_tasks TO authenticated;
REVOKE UPDATE ON public.teams FROM authenticated,anon;
GRANT UPDATE(name,archived_at) ON public.teams TO authenticated;
COMMIT;
