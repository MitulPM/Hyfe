-- Stage A operational safety. All restrictions are explicitly scoped and
-- attributable to a privileged human, with existing historical data retained.
BEGIN;
-- Old teams had an update trigger but no updated_at column: preserve unknown
-- timestamps for old records, then set a real timestamp on subsequent writes.
ALTER TABLE public.teams ADD COLUMN updated_at timestamptz;
ALTER TABLE public.teams ALTER COLUMN updated_at SET DEFAULT now();
-- Pin known legacy routines' resolution paths; do not touch platform routines.
ALTER FUNCTION public.set_updated_at() SET search_path=pg_catalog,public,extensions;
ALTER FUNCTION public.guard_event_capacity() SET search_path=pg_catalog,public,extensions;
ALTER FUNCTION public.accept_judge_invitation(uuid,uuid,text) SET search_path=pg_catalog,public,extensions;
ALTER FUNCTION public.accept_team_invitation(uuid,uuid,text) SET search_path=pg_catalog,public,extensions;
ALTER FUNCTION public.cancel_interview(uuid,uuid) SET search_path=pg_catalog,public,extensions;
ALTER FUNCTION public.capture_sponsor_lead(uuid,uuid,uuid,text,uuid) SET search_path=pg_catalog,public,extensions;
ALTER FUNCTION public.confirm_sponsor_booth(uuid,uuid) SET search_path=pg_catalog,public,extensions;
ALTER FUNCTION public.decline_judge_invitation(uuid,uuid,text) SET search_path=pg_catalog,public,extensions;
ALTER FUNCTION public.decline_team_invitation(uuid,uuid,text) SET search_path=pg_catalog,public,extensions;
ALTER FUNCTION public.register_sponsor_for_event(uuid,uuid,uuid,text) SET search_path=pg_catalog,public,extensions;
ALTER FUNCTION public.revoke_judge_invitation(uuid,uuid) SET search_path=pg_catalog,public,extensions;
ALTER FUNCTION public.revoke_team_invitation(uuid,uuid) SET search_path=pg_catalog,public,extensions;
ALTER FUNCTION public.schedule_interview(uuid,uuid,uuid,uuid,timestamptz,integer,text) SET search_path=pg_catalog,public,extensions;
ALTER FUNCTION public.upsert_score(uuid,uuid,uuid,uuid,integer,text) SET search_path=pg_catalog,public,extensions;
REVOKE ALL ON FUNCTION public.set_updated_at(),public.guard_event_capacity() FROM PUBLIC,anon,authenticated;

CREATE TABLE public.account_suspensions(
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id),
 suspended boolean NOT NULL,version integer NOT NULL CHECK(version>0),updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.account_suspension_history(
 user_id uuid NOT NULL REFERENCES public.account_suspensions(user_id),version integer NOT NULL,
 suspended boolean NOT NULL,operator_id uuid NOT NULL REFERENCES public.profiles(id),
 reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 1 AND 500),recorded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,version));
CREATE TABLE public.moderation_reports(
 request_id uuid PRIMARY KEY REFERENCES public.support_requests(id),
 thread_id uuid NOT NULL REFERENCES public.conversations(id),
 message_id uuid NOT NULL REFERENCES public.messages(id),
 reported_user_id uuid NOT NULL REFERENCES public.profiles(id),
 message_excerpt text NOT NULL CHECK(length(message_excerpt)<=500),
 created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.account_suspensions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_suspension_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.account_suspensions,public.account_suspension_history,public.moderation_reports FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.account_suspensions,public.account_suspension_history,public.moderation_reports TO authenticated;
CREATE POLICY suspension_read ON public.account_suspensions FOR SELECT TO authenticated USING(user_id=auth.uid() OR hyfe_private.active_role('operator'));
CREATE POLICY suspension_history_operator ON public.account_suspension_history FOR SELECT TO authenticated USING(hyfe_private.active_role('operator'));
CREATE POLICY moderation_scoped_read ON public.moderation_reports FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.support_requests r WHERE r.id=request_id AND (r.reporter_id=auth.uid() OR hyfe_private.active_role('operator'))));

CREATE FUNCTION public.report_my_thread_message(p_thread uuid,p_message uuid,p_key uuid,p_reason text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE m public.messages%ROWTYPE; rid uuid; prior public.moderation_reports%ROWTYPE;
BEGIN
 IF NOT hyfe_private.current_conversation_member(p_thread) THEN RAISE EXCEPTION 'Message unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO m FROM public.messages WHERE id=p_message AND conversation_id=p_thread AND sender_id<>auth.uid();
 IF NOT FOUND THEN RAISE EXCEPTION 'Message unavailable' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.profiles WHERE id=auth.uid() FOR UPDATE;
 IF EXISTS(SELECT 1 FROM public.support_requests r WHERE r.reporter_id=auth.uid() AND r.request_key=p_key AND NOT EXISTS(SELECT 1 FROM public.moderation_reports mr WHERE mr.request_id=r.id)) THEN RAISE EXCEPTION 'Request already used' USING ERRCODE='40001'; END IF;
 rid:=public.submit_my_support_request(p_key,'safety',p_reason);
 INSERT INTO public.moderation_reports(request_id,thread_id,message_id,reported_user_id,message_excerpt)
 VALUES(rid,p_thread,m.id,m.sender_id,left(m.body,500)) ON CONFLICT(request_id) DO NOTHING;
 SELECT * INTO prior FROM public.moderation_reports WHERE request_id=rid;
 IF prior.message_id IS DISTINCT FROM m.id THEN RAISE EXCEPTION 'Report reference already used' USING ERRCODE='40001'; END IF;
 RETURN rid;
END; $$;

-- Exact lookups only, no browsable account directory or email export.
CREATE FUNCTION public.lookup_moderation_account(p_email text DEFAULT NULL,p_report uuid DEFAULT NULL)
RETURNS TABLE(user_id uuid,display_name text,identity_kind text,suspended boolean,version integer,protected_operator boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT p.id,p.display_name,p.identity_kind,coalesce(s.suspended,false),coalesce(s.version,0),
 EXISTS(SELECT 1 FROM public.role_grants r WHERE r.user_id=p.id AND r.role='operator' AND r.revoked_at IS NULL)
 FROM public.profiles p LEFT JOIN public.account_suspensions s ON s.user_id=p.id
 WHERE hyfe_private.active_role('operator') AND (
  (p_report IS NULL AND p_email IS NOT NULL AND EXISTS(SELECT 1 FROM auth.users u WHERE u.id=p.id AND lower(u.email)=lower(btrim(p_email))))
 OR (p_email IS NULL AND p_report IS NOT NULL AND EXISTS(SELECT 1 FROM public.moderation_reports m WHERE m.request_id=p_report AND m.reported_user_id=p.id)))
 LIMIT 2;
$$;
CREATE FUNCTION public.set_account_suspension(p_user uuid,p_version integer,p_suspended boolean,p_reason text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE current_state public.account_suspensions%ROWTYPE; v integer;
BEGIN
 IF NOT hyfe_private.active_role('operator') OR p_user IS NULL OR p_user=auth.uid() OR p_suspended IS NULL OR p_version IS NULL OR p_version<0 OR length(btrim(coalesce(p_reason,''))) NOT BETWEEN 1 AND 500 THEN
  RAISE EXCEPTION 'Independent authorized operator and explicit reason required' USING ERRCODE='42501';
 END IF;
 PERFORM 1 FROM public.profiles WHERE id=p_user FOR UPDATE;
 IF NOT FOUND OR EXISTS(SELECT 1 FROM public.role_grants r WHERE r.user_id=p_user AND r.role='operator' AND r.revoked_at IS NULL) THEN RAISE EXCEPTION 'Account unavailable or protected' USING ERRCODE='42501'; END IF;
 SELECT * INTO current_state FROM public.account_suspensions WHERE user_id=p_user;
 v:=coalesce(current_state.version,0);
 IF v<>p_version THEN RAISE EXCEPTION 'Account restriction changed. Reload' USING ERRCODE='40001'; END IF;
 IF coalesce(current_state.suspended,false)=p_suspended THEN RETURN v; END IF;
 INSERT INTO public.account_suspensions(user_id,suspended,version) VALUES(p_user,p_suspended,v+1)
 ON CONFLICT(user_id) DO UPDATE SET suspended=EXCLUDED.suspended,version=EXCLUDED.version,updated_at=now();
 INSERT INTO public.account_suspension_history(user_id,version,suspended,operator_id,reason)
 VALUES(p_user,v+1,p_suspended,auth.uid(),btrim(p_reason));
 RETURN v+1;
END; $$;

-- Central guards at the mutation boundary (including definer RPCs), not solely
-- UI visibility. A profile row lock serializes new effects with suspension.
-- Withdrawal, cancellation, privacy withdrawal, support, block, read/history
-- remain available. No removal of role grants or past event participation.
CREATE FUNCTION hyfe_private.assert_account_interaction(p_user uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF p_user IS NULL THEN RETURN; END IF;
 PERFORM 1 FROM public.profiles WHERE id=p_user FOR NO KEY UPDATE;
 IF EXISTS(SELECT 1 FROM public.account_suspensions s WHERE s.user_id=p_user AND s.suspended) THEN
  RAISE EXCEPTION 'Account interactions are restricted. Contact support.' USING ERRCODE='42501';
 END IF;
END; $$;
CREATE FUNCTION hyfe_private.guard_account_interaction() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); target uuid;
BEGIN
 IF actor IS NULL THEN RETURN NEW; END IF; -- isolated/admin maintenance, not public client permission
 IF TG_TABLE_NAME='registrations' THEN
  IF NEW.status<>'registered' THEN RETURN NEW; END IF;
  IF TG_OP='INSERT' THEN
   PERFORM hyfe_private.assert_account_interaction(actor);
   IF (SELECT count(*) FROM public.registrations WHERE user_id=actor AND registered_at>now()-interval '1 hour')>=30 THEN RAISE EXCEPTION 'Too many registrations. Try again shortly' USING ERRCODE='23514'; END IF;
  END IF;
 ELSIF TG_TABLE_NAME='team_invites' THEN
  IF NEW.status NOT IN('pending','accepted') THEN RETURN NEW; END IF;
  target:=CASE WHEN TG_OP='INSERT' THEN NEW.invitee_id ELSE NEW.inviter_id END;
  -- Same lock order for a pair; guards both sides of new invitations.
  PERFORM hyfe_private.assert_account_interaction(least(actor,target));
  PERFORM hyfe_private.assert_account_interaction(greatest(actor,target));
  IF TG_OP='INSERT' AND (SELECT count(*) FROM public.team_invites WHERE inviter_id=actor AND created_at>now()-interval '1 hour')>=30 THEN RAISE EXCEPTION 'Too many invitations. Try again shortly' USING ERRCODE='23514'; END IF;
 ELSIF TG_TABLE_NAME='teams' AND TG_OP='UPDATE' THEN
  IF NEW.archived_at IS NOT NULL AND OLD.archived_at IS NULL AND NEW.name=OLD.name THEN RETURN NEW; END IF;
 ELSIF TG_TABLE_NAME='team_tasks' AND TG_OP='UPDATE' THEN
  IF NEW.assignee_id IS NULL AND OLD.assignee_id IS NOT NULL AND NEW.completed_at IS NOT DISTINCT FROM OLD.completed_at THEN RETURN NEW; END IF;
 ELSIF TG_TABLE_NAME='submissions' THEN
  IF NEW.status='withdrawn' THEN RETURN NEW; END IF;
 ELSIF TG_TABLE_NAME='events' AND TG_OP='UPDATE' THEN
  IF NEW.cancelled_at IS NOT NULL AND OLD.cancelled_at IS NULL THEN RETURN NEW; END IF;
 ELSIF TG_TABLE_NAME='event_judge_assignments' THEN
  IF NEW.status NOT IN('pending','accepted') THEN RETURN NEW; END IF;
  PERFORM hyfe_private.assert_account_interaction(least(actor,NEW.judge_id));
  PERFORM hyfe_private.assert_account_interaction(greatest(actor,NEW.judge_id));
 ELSIF TG_TABLE_NAME='role_grants' THEN
  IF NEW.revoked_at IS NOT NULL THEN RETURN NEW; END IF;
  PERFORM hyfe_private.assert_account_interaction(NEW.user_id);
 ELSIF TG_TABLE_NAME='workspace_role_requests' THEN
  IF NEW.state<>'pending' THEN RETURN NEW; END IF;
 ELSIF TG_TABLE_NAME='privacy_settings' THEN
  IF TG_OP='UPDATE' AND (NOT NEW.talent_visible OR OLD.talent_visible) AND (NOT NEW.recruiter_contact_consent OR OLD.recruiter_contact_consent) THEN RETURN NEW; END IF;
  IF TG_OP='INSERT' AND NOT NEW.talent_visible AND NOT NEW.recruiter_contact_consent THEN RETURN NEW; END IF;
 END IF;
 PERFORM hyfe_private.assert_account_interaction(actor);
 RETURN NEW;
END; $$;
CREATE INDEX registrations_actor_recent ON public.registrations(user_id,registered_at DESC);
CREATE INDEX team_invites_actor_recent ON public.team_invites(inviter_id,created_at DESC);
CREATE TRIGGER account_interaction BEFORE INSERT OR UPDATE ON public.registrations FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT OR UPDATE ON public.team_invites FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT OR UPDATE ON public.teams FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT OR UPDATE ON public.team_tasks FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT OR UPDATE ON public.submissions FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT OR UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT ON public.event_announcements FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT OR UPDATE ON public.event_judge_assignments FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT OR UPDATE ON public.event_judging_rubrics FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT ON public.judge_assessments FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT ON public.judged_result_publications FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT ON public.event_outcome_snapshots FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT OR UPDATE ON public.role_grants FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT OR UPDATE ON public.workspace_role_requests FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
CREATE TRIGGER account_interaction BEFORE INSERT OR UPDATE ON public.privacy_settings FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_account_interaction();
REVOKE ALL ON FUNCTION hyfe_private.assert_account_interaction(uuid),hyfe_private.guard_account_interaction(),public.report_my_thread_message(uuid,uuid,uuid,text),public.lookup_moderation_account(text,uuid),public.set_account_suspension(uuid,integer,boolean,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.report_my_thread_message(uuid,uuid,uuid,text),public.lookup_moderation_account(text,uuid),public.set_account_suspension(uuid,integer,boolean,text) TO authenticated;
COMMIT;
