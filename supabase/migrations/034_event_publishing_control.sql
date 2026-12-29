-- Human-operated incident containment: pause new publication without cancelling
-- existing events, changing role grants or deleting participant evidence.
BEGIN;
CREATE TABLE public.hyfe_platform_controls(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 event_publishing_enabled boolean NOT NULL DEFAULT true,
 version integer NOT NULL DEFAULT 1 CHECK(version>0),
 updated_at timestamptz NOT NULL DEFAULT now());
INSERT INTO public.hyfe_platform_controls(singleton) VALUES(true);
CREATE TABLE public.hyfe_platform_control_history(
 version integer PRIMARY KEY,actor_id uuid NOT NULL REFERENCES public.profiles(id),
 event_publishing_enabled boolean NOT NULL,reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 1 AND 500),
 recorded_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.hyfe_platform_controls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hyfe_platform_control_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hyfe_platform_controls,public.hyfe_platform_control_history FROM PUBLIC,anon,authenticated;
GRANT SELECT(event_publishing_enabled,version) ON public.hyfe_platform_controls TO authenticated,anon;
GRANT SELECT ON public.hyfe_platform_control_history TO authenticated;
CREATE POLICY platform_control_public_read ON public.hyfe_platform_controls FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY platform_control_history_operator ON public.hyfe_platform_control_history FOR SELECT TO authenticated USING(hyfe_private.active_role('operator'));
CREATE FUNCTION public.set_event_publishing_control(p_version integer,p_enabled boolean,p_reason text) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE c public.hyfe_platform_controls%ROWTYPE;
BEGIN
 IF NOT hyfe_private.active_role('operator') OR p_enabled IS NULL OR p_version IS NULL OR length(btrim(coalesce(p_reason,''))) NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'Authorized operator and explicit reason required' USING ERRCODE='42501'; END IF;
 SELECT * INTO c FROM public.hyfe_platform_controls WHERE singleton FOR UPDATE;
 IF NOT FOUND OR c.version<>p_version THEN RAISE EXCEPTION 'Publishing control changed. Reload' USING ERRCODE='40001'; END IF;
 IF c.event_publishing_enabled=p_enabled THEN RETURN c.version; END IF;
 UPDATE public.hyfe_platform_controls SET event_publishing_enabled=p_enabled,version=version+1,updated_at=now() WHERE singleton RETURNING * INTO c;
 INSERT INTO public.hyfe_platform_control_history(version,actor_id,event_publishing_enabled,reason) VALUES(c.version,auth.uid(),p_enabled,btrim(p_reason));
 RETURN c.version;
END; $$;
CREATE FUNCTION hyfe_private.guard_platform_publication() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE enabled boolean;
BEGIN
 IF NEW.published_at IS NOT NULL AND (TG_OP='INSERT' OR OLD.published_at IS NULL) THEN
  SELECT event_publishing_enabled INTO enabled FROM public.hyfe_platform_controls WHERE singleton FOR SHARE;
  IF enabled IS DISTINCT FROM true THEN RAISE EXCEPTION 'New event publication is temporarily paused. Your draft is preserved.' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER guard_platform_publication BEFORE INSERT OR UPDATE OF published_at ON public.events FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_platform_publication();
REVOKE ALL ON FUNCTION hyfe_private.guard_platform_publication(),public.set_event_publishing_control(integer,boolean,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.set_event_publishing_control(integer,boolean,text) TO authenticated;
COMMIT;
