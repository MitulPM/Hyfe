-- Operator decisions are explicit, durable and never inferred from login.
BEGIN;
ALTER TABLE public.workspace_role_requests ADD COLUMN state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','approved','denied','revoked')),
 ADD COLUMN reviewed_at timestamptz, ADD COLUMN reviewed_by uuid REFERENCES public.profiles(id);
CREATE TABLE public.workspace_role_reviews(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES public.profiles(id),
 requested_role text NOT NULL,reviewer_id uuid NOT NULL REFERENCES public.profiles(id),
 decision text NOT NULL CHECK(decision IN('approved','denied','revoked')),reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 1 AND 500),created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.workspace_role_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.workspace_role_reviews FROM PUBLIC,authenticated,anon;
GRANT SELECT ON public.workspace_role_reviews TO authenticated;
CREATE POLICY review_own_or_operator ON public.workspace_role_reviews FOR SELECT TO authenticated USING(user_id=auth.uid() OR (SELECT hyfe_private.current_user_is_operator()));
-- Browser credentials cannot directly edit grants. Operator decisions must go
-- through the audited procedure. Existing operator grants remain unchanged.
REVOKE INSERT,UPDATE,DELETE ON public.role_grants FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.review_workspace_access(p_user uuid,p_role text,p_decision text,p_reason text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); req public.workspace_role_requests%ROWTYPE; kind text;
BEGIN
 IF actor IS NULL OR actor=p_user OR NOT hyfe_private.adult_attested() OR NOT hyfe_private.current_user_is_operator() THEN RAISE EXCEPTION 'Independent authorized operator required' USING ERRCODE='42501'; END IF;
 IF p_role IS NULL OR p_role NOT IN('organizer','recruiter','sponsor') OR p_decision IS NULL OR p_decision NOT IN('approved','denied','revoked') OR p_reason IS NULL OR length(btrim(p_reason)) NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'Explicit decision and reason required' USING ERRCODE='22023'; END IF;
 SELECT * INTO req FROM public.workspace_role_requests WHERE user_id=p_user AND requested_role=p_role FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Role request not found' USING ERRCODE='42501'; END IF;
 IF req.state=p_decision THEN RETURN req.state; END IF;
 IF (p_decision IN('approved','denied') AND req.state<>'pending') OR (p_decision='revoked' AND req.state<>'approved') THEN RAISE EXCEPTION 'Invalid decision transition' USING ERRCODE='23514'; END IF;
 SELECT identity_kind INTO kind FROM public.profiles WHERE id=p_user;
 IF p_decision='approved' THEN
  IF NOT EXISTS(SELECT 1 FROM public.adult_attestations WHERE user_id=p_user AND adult_confirmed)
   OR NOT ((p_role='organizer' AND kind IN('student','organizer')) OR (p_role IN('recruiter','sponsor') AND kind=p_role)) THEN RAISE EXCEPTION 'Account eligibility changed' USING ERRCODE='42501'; END IF;
  INSERT INTO public.role_grants(user_id,role,approved_by) VALUES(p_user,p_role,actor)
  ON CONFLICT(user_id,role) DO UPDATE SET approved_at=now(),approved_by=actor,revoked_at=NULL,revoked_by=NULL;
 ELSIF p_decision='revoked' THEN
  UPDATE public.role_grants SET revoked_at=now(),revoked_by=actor WHERE user_id=p_user AND role=p_role AND revoked_at IS NULL;
 END IF;
 UPDATE public.workspace_role_requests SET state=p_decision,reviewed_at=now(),reviewed_by=actor WHERE user_id=p_user AND requested_role=p_role;
 INSERT INTO public.workspace_role_reviews(user_id,requested_role,reviewer_id,decision,reason) VALUES(p_user,p_role,actor,p_decision,btrim(p_reason));
 RETURN p_decision;
END; $$;
REVOKE ALL ON FUNCTION public.review_workspace_access(uuid,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.review_workspace_access(uuid,text,text,text) TO authenticated;
COMMIT;
