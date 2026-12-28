-- Staging only. No backfill with invented dates; legacy published records remain
-- read-only for registration until their organizer supplies valid windows.
BEGIN;
ALTER TABLE public.events ADD COLUMN registration_opens_at timestamptz,
 ADD COLUMN registration_closes_at timestamptz, ADD COLUMN submission_deadline timestamptz;
CREATE OR REPLACE FUNCTION hyfe_private.check_event_publication() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.published_at IS NOT NULL AND (TG_OP='INSERT' OR OLD.published_at IS NULL OR ROW(NEW.starts_at,NEW.ends_at,NEW.registration_opens_at,NEW.registration_closes_at,NEW.submission_deadline,NEW.capacity,NEW.team_min,NEW.team_max) IS DISTINCT FROM ROW(OLD.starts_at,OLD.ends_at,OLD.registration_opens_at,OLD.registration_closes_at,OLD.submission_deadline,OLD.capacity,OLD.team_min,OLD.team_max)) THEN
  IF NEW.starts_at IS NULL OR NEW.ends_at IS NULL OR NEW.starts_at>=NEW.ends_at
   OR NEW.registration_opens_at IS NULL OR NEW.registration_closes_at IS NULL
   OR NEW.registration_opens_at>=NEW.registration_closes_at OR NEW.registration_closes_at>NEW.starts_at
   OR NEW.submission_deadline IS NULL OR NEW.submission_deadline<NEW.starts_at OR NEW.submission_deadline>NEW.ends_at
   OR NEW.capacity<=0 OR NEW.team_min<1 OR NEW.team_max<NEW.team_min THEN
   RAISE EXCEPTION 'Set valid event dates, registration window, submission deadline and positive capacity before publishing' USING ERRCODE='23514';
  END IF;
 END IF;
 IF TG_OP='UPDATE' THEN
  IF OLD.published_at IS NOT NULL AND NEW.published_at IS DISTINCT FROM OLD.published_at THEN RAISE EXCEPTION 'Publication history cannot be rewritten'; END IF;
  IF OLD.cancelled_at IS NOT NULL AND NEW.cancelled_at IS DISTINCT FROM OLD.cancelled_at THEN RAISE EXCEPTION 'Cancellation history cannot be rewritten'; END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER events_validate_publication BEFORE INSERT OR UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION hyfe_private.check_event_publication();

-- Lock the event row first. All application registration writes go through this
-- transaction; capacity counts are authoritative, not subject to caller RLS.
CREATE OR REPLACE FUNCTION public.register_my_event(p_event_id uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); e public.events%ROWTYPE; reg_id uuid;
BEGIN
 IF actor IS NULL OR NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant account required' USING ERRCODE='42501'; END IF;
 SELECT * INTO e FROM public.events WHERE id=p_event_id FOR UPDATE;
 IF NOT FOUND OR e.published_at IS NULL OR e.cancelled_at IS NOT NULL OR e.owner_id=actor THEN RAISE EXCEPTION 'Event unavailable for registration' USING ERRCODE='42501'; END IF;
 SELECT id INTO reg_id FROM public.registrations WHERE event_id=p_event_id AND user_id=actor AND status='registered';
 IF reg_id IS NOT NULL THEN RETURN reg_id; END IF;
 IF e.registration_opens_at IS NULL OR e.registration_closes_at IS NULL OR e.capacity<=0 OR now()<e.registration_opens_at OR now()>=e.registration_closes_at THEN RAISE EXCEPTION 'Registration is closed' USING ERRCODE='23514'; END IF;
 IF (SELECT count(*) FROM public.registrations WHERE event_id=p_event_id AND status='registered')>=e.capacity THEN RAISE EXCEPTION 'Event is at capacity' USING ERRCODE='23514'; END IF;
 INSERT INTO public.registrations(event_id,user_id,status) VALUES(p_event_id,actor,'registered') RETURNING id INTO reg_id;
 RETURN reg_id;
END; $$;
CREATE OR REPLACE FUNCTION public.cancel_my_event_registration(p_event_id uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); reg_id uuid;
BEGIN
 IF actor IS NULL OR NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant account required' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.events WHERE id=p_event_id FOR UPDATE;
 IF EXISTS(SELECT 1 FROM public.team_members WHERE event_id=p_event_id AND user_id=actor AND left_at IS NULL) THEN RAISE EXCEPTION 'Leave your active team before cancelling registration' USING ERRCODE='23514'; END IF;
 UPDATE public.registrations SET status='cancelled',cancelled_at=now() WHERE event_id=p_event_id AND user_id=actor AND status='registered' RETURNING id INTO reg_id;
 IF reg_id IS NULL THEN SELECT id INTO reg_id FROM public.registrations WHERE event_id=p_event_id AND user_id=actor AND status='cancelled' ORDER BY cancelled_at DESC LIMIT 1; END IF;
 IF reg_id IS NULL THEN RAISE EXCEPTION 'Registration unavailable' USING ERRCODE='42501'; END IF;
 RETURN reg_id;
END; $$;
REVOKE ALL ON FUNCTION public.register_my_event(uuid),public.cancel_my_event_registration(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.register_my_event(uuid),public.cancel_my_event_registration(uuid) TO authenticated;
REVOKE INSERT,UPDATE,DELETE ON public.registrations FROM PUBLIC,anon,authenticated;
COMMIT;
