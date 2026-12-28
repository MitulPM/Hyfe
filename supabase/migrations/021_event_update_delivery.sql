-- Stage A: owner broadcast and authorized in-app delivery, one transaction.
BEGIN;
ALTER TABLE public.event_announcements ADD COLUMN request_key uuid;
CREATE UNIQUE INDEX event_update_request_key ON public.event_announcements(owner_id,request_key) WHERE request_key IS NOT NULL;
DROP POLICY event_announcements_public_read ON public.event_announcements;
CREATE POLICY event_updates_registered_read ON public.event_announcements FOR SELECT TO authenticated USING(
 (SELECT hyfe_private.adult_student()) AND EXISTS(SELECT 1 FROM public.registrations r WHERE r.event_id=event_announcements.event_id AND r.user_id=auth.uid() AND r.status='registered'));
REVOKE INSERT,UPDATE,DELETE ON public.event_announcements FROM PUBLIC,anon,authenticated;
REVOKE INSERT,UPDATE,DELETE ON public.notifications FROM PUBLIC,anon,authenticated;
GRANT UPDATE(read_at) ON public.notifications TO authenticated;
CREATE OR REPLACE FUNCTION public.publish_my_event_update(p_event uuid,p_request uuid,p_title text,p_body text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); e public.events%ROWTYPE; a public.event_announcements%ROWTYPE; aid uuid;
BEGIN
 IF actor IS NULL OR NOT hyfe_private.approved_organizer() THEN RAISE EXCEPTION 'Organizer approval required' USING ERRCODE='42501'; END IF;
 SELECT * INTO e FROM public.events WHERE id=p_event FOR UPDATE;
 IF NOT FOUND OR e.owner_id<>actor OR e.published_at IS NULL OR e.cancelled_at IS NOT NULL THEN RAISE EXCEPTION 'Event unavailable' USING ERRCODE='42501'; END IF;
 IF p_request IS NULL OR p_title IS NULL OR p_body IS NULL OR length(btrim(p_title)) NOT BETWEEN 1 AND 200 OR length(btrim(p_body)) NOT BETWEEN 1 AND 5000 THEN RAISE EXCEPTION 'Enter a title and update' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM public.event_announcements WHERE owner_id=actor AND request_key=p_request;
 IF FOUND THEN
  IF a.event_id<>p_event OR a.title<>btrim(p_title) OR a.body<>btrim(p_body) THEN RAISE EXCEPTION 'This update request was already used' USING ERRCODE='40001'; END IF;
  RETURN a.id;
 END IF;
 IF (SELECT count(*) FROM public.event_announcements WHERE owner_id=actor AND created_at>now()-interval '1 minute')>=5 THEN RAISE EXCEPTION 'Too many updates. Try again in a minute' USING ERRCODE='23514'; END IF;
 INSERT INTO public.event_announcements(event_id,owner_id,title,body,request_key) VALUES(p_event,actor,btrim(p_title),btrim(p_body),p_request) RETURNING id INTO aid;
 INSERT INTO public.notifications(user_id,type,resource_type,resource_id,dedupe_key)
 SELECT r.user_id,'announcement','announcement',aid::text,'announcement:'||aid::text||':'||r.user_id::text FROM public.registrations r
 WHERE r.event_id=p_event AND r.status='registered'
 ON CONFLICT(dedupe_key) DO NOTHING;
 RETURN aid;
END; $$;
REVOKE ALL ON FUNCTION public.publish_my_event_update(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.publish_my_event_update(uuid,uuid,text,text) TO authenticated;
COMMIT;
