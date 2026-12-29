-- Server-side effective expiry, exact transitions and scoped history.
-- Preserve the historical revoked status as the existing representation of
-- withdrawal; never rewrite previously accepted/declined decisions.
BEGIN;
CREATE FUNCTION hyfe_private.effective_team_invite_status(p_invite uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT CASE
  WHEN i.status<>'pending' THEN i.status
  WHEN EXISTS(SELECT 1 FROM public.team_members m WHERE m.event_id=i.event_id AND m.user_id=i.invitee_id AND m.left_at IS NULL) THEN 'superseded'
  WHEN e.published_at IS NULL OR e.cancelled_at IS NOT NULL OR (e.ends_at IS NOT NULL AND e.ends_at<=now()) OR t.archived_at IS NOT NULL
    OR NOT EXISTS(SELECT 1 FROM public.registrations r WHERE r.event_id=i.event_id AND r.user_id=i.invitee_id AND r.status='registered')
    OR NOT EXISTS(SELECT 1 FROM public.team_members m WHERE m.team_id=i.team_id AND m.event_id=i.event_id AND m.user_id=i.inviter_id AND m.left_at IS NULL)
    OR EXISTS(SELECT 1 FROM public.user_blocks b WHERE (b.blocker_id=i.inviter_id AND b.blocked_id=i.invitee_id) OR (b.blocked_id=i.inviter_id AND b.blocker_id=i.invitee_id))
    OR EXISTS(SELECT 1 FROM public.account_suspensions s WHERE s.user_id IN(i.inviter_id,i.invitee_id) AND s.suspended)
    OR (SELECT count(*) FROM public.profiles p JOIN public.adult_attestations a ON a.user_id=p.id AND a.adult_confirmed AND a.policy_version='adult-18-v1' WHERE p.id IN(i.inviter_id,i.invitee_id) AND p.identity_kind IN('student','organizer'))<>2
  THEN 'expired'
  ELSE 'pending' END
 FROM public.team_invites i JOIN public.events e ON e.id=i.event_id JOIN public.teams t ON t.id=i.team_id AND t.event_id=i.event_id WHERE i.id=p_invite;
$$;

CREATE FUNCTION public.decide_my_team_invite(p_invite uuid,p_version integer,p_action text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); i public.team_invites%ROWTYPE; t public.teams%ROWTYPE; effective text; can_withdraw boolean; result uuid;
BEGIN
 IF actor IS NULL OR NOT hyfe_private.adult_student() OR p_version IS NULL OR p_version<1 OR p_action IS NULL OR p_action NOT IN('accept','decline','withdraw','dismiss') THEN RAISE EXCEPTION 'Invitation unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO i FROM public.team_invites WHERE id=p_invite;
 IF NOT FOUND THEN RAISE EXCEPTION 'Invitation unavailable' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.events WHERE id=i.event_id FOR UPDATE;
 SELECT * INTO i FROM public.team_invites WHERE id=p_invite FOR UPDATE;
 SELECT * INTO t FROM public.teams WHERE id=i.team_id FOR UPDATE;
 can_withdraw:=(i.inviter_id=actor OR t.created_by=actor) AND hyfe_private.is_team_member(t.id);
 IF (p_action IN('accept','decline') AND i.invitee_id<>actor) OR (p_action='withdraw' AND NOT can_withdraw) OR (p_action='dismiss' AND i.invitee_id<>actor AND NOT can_withdraw) THEN RAISE EXCEPTION 'Invitation unavailable' USING ERRCODE='42501'; END IF;
 -- Successful retry is idempotent, only a still-active accepted membership
 -- yields a navigation target. Never re-create a second membership.
 IF i.status='accepted' AND p_action='accept' THEN
  RETURN jsonb_build_object('status',i.status,'version',i.version,'team_id',CASE WHEN hyfe_private.is_team_member(i.team_id) THEN i.team_id END);
 END IF;
 IF (i.status='declined' AND p_action='decline') OR (i.status='revoked' AND p_action='withdraw') OR i.status IN('expired','superseded') THEN
  RETURN jsonb_build_object('status',i.status,'version',i.version,'team_id',NULL);
 END IF;
 IF i.version<>p_version THEN RAISE EXCEPTION 'Invitation changed. Reload' USING ERRCODE='40001'; END IF;
 IF i.status<>'pending' THEN RAISE EXCEPTION 'Invitation is no longer pending' USING ERRCODE='23514'; END IF;
 effective:=hyfe_private.effective_team_invite_status(i.id);
 IF effective IN('expired','superseded') THEN
  UPDATE public.team_invites SET status=effective,decided_at=now(),decided_by=actor,version=version+1 WHERE id=i.id RETURNING * INTO i;
  RETURN jsonb_build_object('status',i.status,'version',i.version,'team_id',NULL);
 END IF;
 IF p_action='dismiss' THEN RAISE EXCEPTION 'Invitation is still actionable' USING ERRCODE='23514'; END IF;
 IF p_action='accept' AND EXISTS(SELECT 1 FROM public.submissions s WHERE s.team_id=i.team_id AND s.status='submitted') THEN RAISE EXCEPTION 'Withdraw the submitted project before changing its team' USING ERRCODE='23514'; END IF;
 IF p_action='withdraw' THEN
  UPDATE public.team_invites SET status='revoked',decided_at=now(),decided_by=actor,version=version+1 WHERE id=i.id RETURNING * INTO i;
 ELSE
  result:=hyfe_private.respond_event_team_invite(i.id,p_action='accept');
  IF p_action='accept' AND result IS NOT NULL THEN PERFORM hyfe_private.sync_team_thread(result); END IF;
  SELECT * INTO i FROM public.team_invites WHERE id=p_invite;
 END IF;
 RETURN jsonb_build_object('status',i.status,'version',i.version,'team_id',result);
END; $$;

-- Legacy public contracts remain supported but cannot bypass effective expiry.
CREATE OR REPLACE FUNCTION public.respond_event_team_invite(p_invite_id uuid,p_accept boolean) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v integer; r jsonb;
BEGIN
 IF p_accept IS NULL THEN RAISE EXCEPTION 'Invitation unavailable' USING ERRCODE='42501'; END IF;
 SELECT version INTO v FROM public.team_invites WHERE id=p_invite_id AND invitee_id=auth.uid();
 IF NOT FOUND THEN RAISE EXCEPTION 'Invitation unavailable' USING ERRCODE='42501'; END IF;
 r:=public.decide_my_team_invite(p_invite_id,v,CASE WHEN p_accept THEN 'accept' ELSE 'decline' END);
 IF p_accept AND r->>'team_id' IS NULL THEN RAISE EXCEPTION 'Invitation is no longer pending' USING ERRCODE='23514'; END IF;
 RETURN (r->>'team_id')::uuid;
END; $$;
CREATE OR REPLACE FUNCTION public.revoke_my_team_invite(p_invite_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v integer;
BEGIN
 SELECT version INTO v FROM public.team_invites WHERE id=p_invite_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Invitation unavailable' USING ERRCODE='42501'; END IF;
 PERFORM public.decide_my_team_invite(p_invite_id,v,'withdraw');
END; $$;
CREATE OR REPLACE FUNCTION public.create_event_team(p_event_id uuid,p_name text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE tid uuid;
BEGIN
 IF NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant required' USING ERRCODE='42501'; END IF;
 tid:=hyfe_private.create_event_team(p_event_id,p_name);
 UPDATE public.team_invites SET status='superseded',decided_at=now(),decided_by=auth.uid(),version=version+1 WHERE event_id=p_event_id AND invitee_id=auth.uid() AND status='pending';
 PERFORM hyfe_private.sync_team_thread(tid);
 RETURN tid;
END; $$;

CREATE OR REPLACE FUNCTION public.list_my_team_invites() RETURNS TABLE(id uuid,team_id uuid,event_id uuid,team_name text,event_title text,inviter_name text,idempotency_key text,created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT i.* FROM hyfe_private.list_my_team_invites() i WHERE hyfe_private.adult_student() AND hyfe_private.effective_team_invite_status(i.id)='pending';
$$;
CREATE OR REPLACE FUNCTION public.list_team_invite_candidates(p_team_id uuid) RETURNS TABLE(user_id uuid,display_name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT c.user_id,c.display_name FROM hyfe_private.list_team_invite_candidates(p_team_id) c JOIN public.adult_attestations a ON a.user_id=c.user_id JOIN public.profiles p ON p.id=c.user_id
 WHERE hyfe_private.adult_student() AND a.adult_confirmed AND p.identity_kind IN('student','organizer') AND NOT EXISTS(SELECT 1 FROM public.submissions s WHERE s.team_id=p_team_id AND s.status='submitted') AND NOT EXISTS(SELECT 1 FROM public.account_suspensions s WHERE s.user_id IN(c.user_id,auth.uid()) AND s.suspended);
$$;

CREATE FUNCTION public.my_team_invitation_inbox(p_view text DEFAULT 'incoming',p_page integer DEFAULT 1,p_team uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); result jsonb;
BEGIN
 IF actor IS NULL OR NOT hyfe_private.adult_student() OR p_view IS NULL OR p_view NOT IN('incoming','sent','history') OR p_page IS NULL OR p_page NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'Invitations unavailable' USING ERRCODE='42501'; END IF;
 WITH scoped AS (
  SELECT i.id,i.event_id,i.team_id,t.name team_name,e.title event_title,
   CASE WHEN i.invitee_id=actor THEN 'received' WHEN i.inviter_id=actor THEN 'sent' ELSE 'team' END direction,
   CASE WHEN i.invitee_id=actor THEN inviter.display_name ELSE invitee.display_name END counterpart,
   i.status stored_status,hyfe_private.effective_team_invite_status(i.id) status,i.version,i.created_at,i.decided_at,
   (i.inviter_id=actor OR t.created_by=actor) AND hyfe_private.is_team_member(t.id) may_withdraw
  FROM public.team_invites i JOIN public.teams t ON t.id=i.team_id JOIN public.events e ON e.id=i.event_id
  JOIN public.profiles inviter ON inviter.id=i.inviter_id JOIN public.profiles invitee ON invitee.id=i.invitee_id
  WHERE (p_team IS NULL OR i.team_id=p_team) AND (i.inviter_id=actor OR i.invitee_id=actor OR (t.created_by=actor AND hyfe_private.is_team_member(t.id)))
 ), filtered AS (
  SELECT * FROM scoped WHERE (p_view='incoming' AND direction='received' AND status='pending') OR (p_view='sent' AND direction IN('sent','team') AND status='pending') OR (p_view='history' AND status<>'pending')
 ), page AS (SELECT * FROM filtered ORDER BY created_at DESC,id DESC LIMIT 25 OFFSET (p_page-1)*25)
 SELECT jsonb_build_object('total',(SELECT count(*) FROM filtered),'rows',coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY created_at DESC,id DESC) FROM page),'[]'::jsonb)) INTO result;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION hyfe_private.effective_team_invite_status(uuid),public.decide_my_team_invite(uuid,integer,text),public.my_team_invitation_inbox(text,integer,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.decide_my_team_invite(uuid,integer,text),public.my_team_invitation_inbox(text,integer,uuid) TO authenticated;
COMMIT;
