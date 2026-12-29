-- Team transitions share the event lock, preserve exact invitation history,
-- and support leaving without rewriting submitted project evidence.
BEGIN;
ALTER TABLE public.team_invites DROP CONSTRAINT team_invites_status_check;
ALTER TABLE public.team_invites ADD CONSTRAINT team_invites_status_check CHECK(status IN('pending','accepted','declined','expired','revoked','superseded'));
CREATE TABLE public.team_invite_transitions(
 invite_id uuid NOT NULL REFERENCES public.team_invites(id),version integer NOT NULL,
 actor_id uuid REFERENCES public.profiles(id),from_status text,to_status text NOT NULL,recorded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(invite_id,version));
ALTER TABLE public.team_invite_transitions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.team_invite_transitions FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.team_invite_transitions TO authenticated;
CREATE POLICY invite_history_scoped ON public.team_invite_transitions FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.team_invites i WHERE i.id=invite_id));
CREATE FUNCTION hyfe_private.normalize_team_invite_transition() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.status='revoked' AND OLD.status='pending' AND NEW.decided_by=NEW.invitee_id THEN NEW.status:='superseded'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER normalize_team_invite_state BEFORE UPDATE OF status ON public.team_invites FOR EACH ROW EXECUTE FUNCTION hyfe_private.normalize_team_invite_transition();
CREATE FUNCTION hyfe_private.record_team_invite_transition() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF TG_OP='INSERT' THEN INSERT INTO public.team_invite_transitions(invite_id,version,actor_id,from_status,to_status) VALUES(NEW.id,NEW.version,NEW.inviter_id,NULL,NEW.status);
 ELSIF OLD.status IS DISTINCT FROM NEW.status THEN INSERT INTO public.team_invite_transitions(invite_id,version,actor_id,from_status,to_status) VALUES(NEW.id,NEW.version,NEW.decided_by,OLD.status,NEW.status);
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER record_team_invite_state AFTER INSERT OR UPDATE OF status ON public.team_invites FOR EACH ROW EXECUTE FUNCTION hyfe_private.record_team_invite_transition();
REVOKE ALL ON FUNCTION hyfe_private.normalize_team_invite_transition(),hyfe_private.record_team_invite_transition() FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.respond_event_team_invite(p_invite_id uuid,p_accept boolean) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE tid uuid; eid uuid;
BEGIN
 IF NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant required' USING ERRCODE='42501'; END IF;
 SELECT event_id INTO eid FROM public.team_invites WHERE id=p_invite_id AND invitee_id=auth.uid();
 IF NOT FOUND THEN RAISE EXCEPTION 'Invitation unavailable' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.events WHERE id=eid FOR UPDATE;
 tid:=hyfe_private.respond_event_team_invite(p_invite_id,p_accept);
 IF p_accept AND tid IS NOT NULL THEN PERFORM hyfe_private.sync_team_thread(tid); END IF;
 RETURN tid;
END; $$;
-- Raw archiving could strand participants; only the final member's explicit
-- departure may archive an empty team. Existing scoped rename remains allowed.
REVOKE UPDATE(archived_at) ON public.teams FROM authenticated,anon;
REVOKE INSERT,UPDATE,DELETE ON public.team_members,public.team_invites FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.leave_my_event_team(p_team uuid,p_membership uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); t public.teams%ROWTYPE;m public.team_members%ROWTYPE;
BEGIN
 IF NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant required' USING ERRCODE='42501'; END IF;
 SELECT * INTO t FROM public.teams WHERE id=p_team;
 IF NOT FOUND THEN RAISE EXCEPTION 'Team unavailable' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.events WHERE id=t.event_id FOR UPDATE;
 SELECT * INTO t FROM public.teams WHERE id=p_team FOR UPDATE;
 SELECT * INTO m FROM public.team_members WHERE id=p_membership AND team_id=t.id AND event_id=t.event_id AND user_id=actor FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Membership unavailable' USING ERRCODE='42501'; END IF;
 IF m.left_at IS NOT NULL THEN RETURN true; END IF;
 IF EXISTS(SELECT 1 FROM public.submissions WHERE team_id=t.id AND status='submitted') THEN RAISE EXCEPTION 'Withdraw the submitted project before changing its team' USING ERRCODE='23514'; END IF;
 UPDATE public.team_members SET left_at=now() WHERE id=m.id;
 UPDATE public.conversation_participants cp SET left_at=now() FROM public.conversations c WHERE c.team_id=t.id AND c.id=cp.conversation_id AND cp.user_id=actor AND cp.left_at IS NULL;
 UPDATE public.team_tasks SET assignee_id=NULL WHERE team_id=t.id AND assignee_id=actor AND completed_at IS NULL;
 UPDATE public.team_invites SET status='revoked',decided_at=now(),decided_by=actor,version=version+1 WHERE team_id=t.id AND inviter_id=actor AND status='pending';
 IF NOT EXISTS(SELECT 1 FROM public.team_members WHERE team_id=t.id AND left_at IS NULL) THEN
  UPDATE public.teams SET archived_at=now() WHERE id=t.id;
  UPDATE public.team_invites SET status='revoked',decided_at=now(),decided_by=actor,version=version+1 WHERE team_id=t.id AND status='pending';
 END IF;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.leave_my_event_team(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.leave_my_event_team(uuid,uuid) TO authenticated;

CREATE FUNCTION hyfe_private.check_submission_team_size() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE e public.events%ROWTYPE; members integer;
BEGIN
 IF NEW.status='submitted' AND (TG_OP='INSERT' OR OLD.status<>'submitted') THEN
 SELECT * INTO e FROM public.events WHERE id=NEW.event_id FOR UPDATE;
 IF auth.uid() IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.team_members m WHERE m.team_id=NEW.team_id AND m.event_id=NEW.event_id AND m.user_id=auth.uid() AND m.left_at IS NULL) THEN RAISE EXCEPTION 'Submission unavailable' USING ERRCODE='42501'; END IF;
 SELECT count(*) INTO members FROM public.team_members m JOIN public.registrations r ON r.event_id=m.event_id AND r.user_id=m.user_id AND r.status='registered' WHERE m.team_id=NEW.team_id AND m.event_id=NEW.event_id AND m.left_at IS NULL;
 IF members NOT BETWEEN e.team_min AND e.team_max THEN RAISE EXCEPTION 'Team size does not meet event requirements' USING ERRCODE='23514'; END IF;
 END IF; RETURN NEW;
END; $$;
CREATE TRIGGER check_submitted_team_size BEFORE INSERT OR UPDATE OF status ON public.submissions FOR EACH ROW EXECUTE FUNCTION hyfe_private.check_submission_team_size();
REVOKE ALL ON FUNCTION hyfe_private.check_submission_team_size() FROM PUBLIC,anon,authenticated;
COMMIT;
