-- Private support requests with explicit owner resolution, no automatic sanction.
BEGIN;
CREATE TABLE public.support_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 reporter_id uuid NOT NULL REFERENCES public.profiles(id),
 request_key uuid NOT NULL,
 category text NOT NULL CHECK(category IN('event','safety','access','privacy','other')),
 body text NOT NULL CHECK(length(btrim(body)) BETWEEN 1 AND 2000),
 state text NOT NULL DEFAULT 'open' CHECK(state IN('open','resolved')),
 created_at timestamptz NOT NULL DEFAULT now(),
 resolved_at timestamptz,
 UNIQUE(reporter_id,request_key)
);
CREATE TABLE public.support_resolutions(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 request_id uuid UNIQUE NOT NULL REFERENCES public.support_requests(id),
 operator_id uuid NOT NULL REFERENCES public.profiles(id),
 response text NOT NULL CHECK(length(btrim(response)) BETWEEN 1 AND 1000),
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_resolutions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.support_requests,public.support_resolutions FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.support_requests,public.support_resolutions TO authenticated;
CREATE POLICY own_support_read ON public.support_requests FOR SELECT TO authenticated USING(reporter_id=auth.uid() OR hyfe_private.active_role('operator'));
CREATE POLICY own_support_resolution ON public.support_resolutions FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.support_requests r WHERE r.id=request_id AND (r.reporter_id=auth.uid() OR hyfe_private.active_role('operator'))));
CREATE INDEX support_requests_recent ON public.support_requests(reporter_id,created_at DESC);
CREATE INDEX support_requests_queue ON public.support_requests(state,created_at);

CREATE FUNCTION public.submit_my_support_request(p_key uuid,p_category text,p_body text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); row public.support_requests%ROWTYPE; rid uuid;
BEGIN
 IF actor IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=actor) THEN RAISE EXCEPTION 'Sign in required' USING ERRCODE='42501'; END IF;
 IF p_key IS NULL OR p_category IS NULL OR p_category NOT IN('event','safety','access','privacy','other') OR length(btrim(coalesce(p_body,''))) NOT BETWEEN 1 AND 2000 THEN RAISE EXCEPTION 'Choose a category and describe the issue' USING ERRCODE='22023'; END IF;
 PERFORM 1 FROM public.profiles WHERE id=actor FOR UPDATE;
 SELECT * INTO row FROM public.support_requests WHERE reporter_id=actor AND request_key=p_key;
 IF FOUND THEN
  IF row.category<>p_category OR row.body<>btrim(p_body) THEN RAISE EXCEPTION 'Request already used' USING ERRCODE='40001'; END IF;
  RETURN row.id;
 END IF;
 IF (SELECT count(*) FROM public.support_requests WHERE reporter_id=actor AND created_at>now()-interval '1 hour')>=5 THEN RAISE EXCEPTION 'Too many requests. Try again shortly' USING ERRCODE='23514'; END IF;
 INSERT INTO public.support_requests(reporter_id,request_key,category,body) VALUES(actor,p_key,p_category,btrim(p_body)) RETURNING id INTO rid;
 RETURN rid;
END; $$;
CREATE FUNCTION public.resolve_support_request(p_request uuid,p_response text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); row public.support_requests%ROWTYPE;
BEGIN
 IF NOT hyfe_private.active_role('operator') OR length(btrim(coalesce(p_response,''))) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Independent operator and response required' USING ERRCODE='42501'; END IF;
 SELECT * INTO row FROM public.support_requests WHERE id=p_request FOR UPDATE;
 IF NOT FOUND OR row.reporter_id=actor THEN RAISE EXCEPTION 'Independent operator required' USING ERRCODE='42501'; END IF;
 IF row.state='resolved' THEN
  IF NOT EXISTS(SELECT 1 FROM public.support_resolutions WHERE request_id=p_request AND operator_id=actor AND response=btrim(p_response)) THEN RAISE EXCEPTION 'Request already resolved' USING ERRCODE='40001'; END IF;
  RETURN true;
 END IF;
 INSERT INTO public.support_resolutions(request_id,operator_id,response) VALUES(p_request,actor,btrim(p_response));
 UPDATE public.support_requests SET state='resolved',resolved_at=now() WHERE id=p_request;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.submit_my_support_request(uuid,text,text),public.resolve_support_request(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.submit_my_support_request(uuid,text,text),public.resolve_support_request(uuid,text) TO authenticated;
COMMIT;
