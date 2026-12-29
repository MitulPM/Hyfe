-- Candidate only: event status and optimistic revision are server/transaction
-- authority; direct API writes cannot delete a published event or rewrite history.
BEGIN;
REVOKE INSERT,UPDATE,DELETE ON public.events FROM PUBLIC,anon,authenticated;
GRANT INSERT(owner_id,slug,title,summary,description,mode,city,venue,timezone,starts_at,ends_at,registration_opens_at,registration_closes_at,submission_deadline,capacity,team_min,team_max,judging_enabled) ON public.events TO authenticated;
ALTER POLICY events_owner_insert ON public.events WITH CHECK(
 auth.uid()=owner_id AND (SELECT hyfe_private.approved_organizer()) AND published_at IS NULL AND cancelled_at IS NULL AND version=1);
CREATE OR REPLACE FUNCTION hyfe_private.validate_event_draft_fields() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF TG_OP='INSERT' OR ROW(NEW.title,NEW.summary,NEW.description,NEW.city,NEW.venue,NEW.timezone,NEW.starts_at,NEW.ends_at) IS DISTINCT FROM ROW(OLD.title,OLD.summary,OLD.description,OLD.city,OLD.venue,OLD.timezone,OLD.starts_at,OLD.ends_at) THEN
  IF length(btrim(NEW.title)) NOT BETWEEN 1 AND 200 OR length(coalesce(NEW.summary,''))>500 OR length(coalesce(NEW.description,''))>5000 OR length(coalesce(NEW.city,''))>100 OR length(coalesce(NEW.venue,''))>200 OR NOT EXISTS(SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name=NEW.timezone) OR (NEW.starts_at IS NOT NULL AND NEW.ends_at IS NOT NULL AND NEW.starts_at>=NEW.ends_at) THEN RAISE EXCEPTION 'Invalid event fields or dates' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER events_validate_draft_fields BEFORE INSERT OR UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION hyfe_private.validate_event_draft_fields();
CREATE OR REPLACE FUNCTION public.change_my_event(p_event uuid,p_version integer,p_action text,p_draft jsonb DEFAULT NULL) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); e public.events%ROWTYPE; d jsonb:=p_draft; tz text;
BEGIN
 IF actor IS NULL OR NOT hyfe_private.approved_organizer() THEN RAISE EXCEPTION 'Organizer approval required' USING ERRCODE='42501'; END IF;
 IF p_version IS NULL OR p_version<1 OR p_action IS NULL OR p_action NOT IN('edit','publish','cancel') THEN RAISE EXCEPTION 'Invalid event revision or action' USING ERRCODE='22023'; END IF;
 SELECT * INTO e FROM public.events WHERE id=p_event FOR UPDATE;
 IF NOT FOUND OR e.owner_id<>actor THEN RAISE EXCEPTION 'Event unavailable' USING ERRCODE='42501'; END IF;
 IF e.version<>p_version THEN RAISE EXCEPTION 'Event changed. Reload before continuing' USING ERRCODE='40001'; END IF;
 IF e.cancelled_at IS NOT NULL THEN RAISE EXCEPTION 'Event has been cancelled' USING ERRCODE='23514'; END IF;
 IF p_action='edit' THEN
  IF e.published_at IS NOT NULL THEN RAISE EXCEPTION 'Published event edits require a separate reviewed change' USING ERRCODE='23514'; END IF;
  IF d IS NULL OR jsonb_typeof(d)<>'object' OR EXISTS(SELECT 1 FROM jsonb_object_keys(d) k WHERE k NOT IN('title','summary','description','mode','city','venue','timezone','starts_at','ends_at','registration_opens_at','registration_closes_at','submission_deadline','capacity','team_min','team_max','judging_enabled')) THEN RAISE EXCEPTION 'Invalid event fields' USING ERRCODE='22023'; END IF;
  tz:=d->>'timezone';
  IF length(btrim(coalesce(d->>'title',''))) NOT BETWEEN 1 AND 200 OR length(coalesce(d->>'summary',''))>500 OR length(coalesce(d->>'description',''))>5000 OR length(coalesce(d->>'city',''))>100 OR length(coalesce(d->>'venue',''))>200
   OR coalesce(d->>'mode','') NOT IN('in_person','online','hybrid') OR tz IS NULL OR NOT EXISTS(SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name=tz)
   OR d->>'capacity' IS NULL OR d->>'team_min' IS NULL OR d->>'team_max' IS NULL OR jsonb_typeof(d->'judging_enabled') IS DISTINCT FROM 'boolean' THEN RAISE EXCEPTION 'Invalid event fields' USING ERRCODE='22023'; END IF;
  UPDATE public.events SET
   title=btrim(d->>'title'),summary=coalesce(d->>'summary',''),description=coalesce(d->>'description',''),mode=d->>'mode',
   city=coalesce(d->>'city',''),venue=coalesce(d->>'venue',''),timezone=tz,
   starts_at=(d->>'starts_at')::timestamptz,ends_at=(d->>'ends_at')::timestamptz,
   registration_opens_at=(d->>'registration_opens_at')::timestamptz,registration_closes_at=(d->>'registration_closes_at')::timestamptz,
   submission_deadline=(d->>'submission_deadline')::timestamptz,capacity=(d->>'capacity')::integer,team_min=(d->>'team_min')::integer,team_max=(d->>'team_max')::integer,
   judging_enabled=(d->>'judging_enabled')::boolean,version=version+1 WHERE id=p_event;
 ELSIF p_action='publish' THEN
  IF e.published_at IS NOT NULL THEN RAISE EXCEPTION 'Event already published' USING ERRCODE='23514'; END IF;
  UPDATE public.events SET published_at=now(),version=version+1 WHERE id=p_event;
 ELSE
  UPDATE public.events SET cancelled_at=now(),version=version+1 WHERE id=p_event;
 END IF;
 RETURN p_event;
END; $$;
REVOKE ALL ON FUNCTION public.change_my_event(uuid,integer,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.change_my_event(uuid,integer,text,jsonb) TO authenticated;

-- Request replay reports the real existing state; it never reopens a
-- previously denied/revoked request or invents pending approval.
CREATE OR REPLACE FUNCTION public.request_my_workspace_role(p_role text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); kind text; existing text;
BEGIN
 IF actor IS NULL OR NOT hyfe_private.adult_attested() THEN RAISE EXCEPTION 'Adult confirmation required' USING ERRCODE='42501'; END IF;
 SELECT identity_kind INTO kind FROM public.profiles WHERE id=actor;
 IF p_role IS NULL OR NOT ((p_role='organizer' AND kind IN ('student','organizer')) OR (p_role IN ('recruiter','sponsor') AND kind=p_role)) THEN RAISE EXCEPTION 'This identity cannot request that workspace' USING ERRCODE='42501'; END IF;
 IF hyfe_private.active_role(p_role) THEN RETURN 'approved'; END IF;
 INSERT INTO public.workspace_role_requests(user_id,requested_role) VALUES(actor,p_role) ON CONFLICT DO NOTHING;
 SELECT state INTO existing FROM public.workspace_role_requests WHERE user_id=actor AND requested_role=p_role FOR UPDATE;
 IF existing='approved' AND NOT hyfe_private.active_role(p_role) THEN RETURN 'revoked'; END IF;
 RETURN existing;
END; $$;
REVOKE ALL ON FUNCTION public.request_my_workspace_role(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.request_my_workspace_role(text) TO authenticated;
COMMIT;
