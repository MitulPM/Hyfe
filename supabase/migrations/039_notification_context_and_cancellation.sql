-- Exact, scoped notification targets and atomic cancellation delivery.
BEGIN;
CREATE FUNCTION public.my_team_invitation_focus(p_invite uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT jsonb_build_object('total',count(*),'rows',coalesce(jsonb_agg(to_jsonb(projected)),'[]'::jsonb))
 FROM (
 SELECT i.id,i.event_id,i.team_id,t.name team_name,e.title event_title,
 CASE WHEN i.invitee_id=auth.uid() THEN 'received' WHEN i.inviter_id=auth.uid() THEN 'sent' ELSE 'team' END direction,
 CASE WHEN i.invitee_id=auth.uid() THEN inviter.display_name ELSE invitee.display_name END counterpart,
 i.status stored_status,hyfe_private.effective_team_invite_status(i.id) status,i.version,i.created_at,i.decided_at,
 (i.inviter_id=auth.uid() OR t.created_by=auth.uid()) AND hyfe_private.is_team_member(t.id) may_withdraw
 FROM public.team_invites i JOIN public.teams t ON t.id=i.team_id JOIN public.events e ON e.id=i.event_id
 JOIN public.profiles inviter ON inviter.id=i.inviter_id JOIN public.profiles invitee ON invitee.id=i.invitee_id
 WHERE hyfe_private.adult_student() AND i.id=p_invite AND
 (i.inviter_id=auth.uid() OR i.invitee_id=auth.uid() OR (t.created_by=auth.uid() AND hyfe_private.is_team_member(t.id)))
 ) projected;
$$;
REVOKE ALL ON FUNCTION public.my_team_invitation_focus(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.my_team_invitation_focus(uuid) TO authenticated;

-- A cancelled event leaves public discovery, but previously registered
-- participants and assigned judges retain their own event history.
CREATE FUNCTION hyfe_private.can_read_cancelled_event(p_event uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT hyfe_private.adult_student() AND (
 EXISTS(SELECT 1 FROM public.registrations r WHERE r.event_id=p_event AND r.user_id=auth.uid() AND r.status='registered')
 OR EXISTS(SELECT 1 FROM public.event_judge_assignments a WHERE a.event_id=p_event AND a.judge_id=auth.uid() AND a.status IN('pending','accepted')));
$$;
REVOKE ALL ON FUNCTION hyfe_private.can_read_cancelled_event(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION hyfe_private.can_read_cancelled_event(uuid) TO authenticated;
CREATE POLICY events_cancelled_history_read ON public.events FOR SELECT TO authenticated USING(
 published_at IS NOT NULL AND cancelled_at IS NOT NULL AND hyfe_private.can_read_cancelled_event(id));
ALTER TABLE public.notifications DROP CONSTRAINT notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK(type IN(
 'invite_received','invite_accepted','invite_declined','team_created','team_member_joined','submission_submitted','announcement',
 'interview_requested','interview_response','sponsor_interest','event_cancelled'));
CREATE FUNCTION hyfe_private.deliver_event_cancellation() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
BEGIN
 IF OLD.cancelled_at IS NULL AND NEW.cancelled_at IS NOT NULL AND OLD.published_at IS NOT NULL THEN
  INSERT INTO public.notifications(user_id,type,resource_type,resource_id,dedupe_key)
  SELECT recipient,'event_cancelled','event',NEW.id::text,'event-cancelled:'||NEW.id::text||':'||recipient::text
  FROM (
   SELECT r.user_id recipient FROM public.registrations r WHERE r.event_id=NEW.id AND r.status='registered'
   UNION
   SELECT a.judge_id FROM public.event_judge_assignments a WHERE a.event_id=NEW.id AND a.status IN('pending','accepted')
  ) recipients
  ON CONFLICT(dedupe_key) DO NOTHING;
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION hyfe_private.deliver_event_cancellation() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER event_cancellation_receipts AFTER UPDATE OF cancelled_at ON public.events
FOR EACH ROW WHEN (OLD.cancelled_at IS NULL AND NEW.cancelled_at IS NOT NULL) EXECUTE FUNCTION hyfe_private.deliver_event_cancellation();
COMMIT;
