-- Stage A only. All evidence remains stored; remove broad raw project discovery.
BEGIN;
DROP POLICY submissions_public_read ON public.submissions;
CREATE POLICY assigned_judges_submitted_read ON public.submissions FOR SELECT TO authenticated USING(
 status='submitted' AND (SELECT hyfe_private.adult_attested()) AND EXISTS(
 SELECT 1 FROM public.judge_invitations j WHERE j.event_id=submissions.event_id AND j.invitee_id=auth.uid() AND j.status='accepted'));
ALTER POLICY submissions_team_insert ON public.submissions WITH CHECK(
 status='draft' AND (SELECT hyfe_private.adult_student()) AND EXISTS(
 SELECT 1 FROM public.team_members m JOIN public.registrations r ON r.event_id=m.event_id AND r.user_id=m.user_id AND r.status='registered'
 WHERE m.team_id=submissions.team_id AND m.event_id=submissions.event_id AND m.user_id=auth.uid() AND m.left_at IS NULL));
REVOKE UPDATE,DELETE ON public.submissions FROM PUBLIC,anon,authenticated;
-- Immutable snapshots for each real transition. Existing rows have no invented history.
CREATE TABLE public.submission_revisions(
 submission_id uuid NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
 version integer NOT NULL, actor_id uuid NOT NULL REFERENCES public.profiles(id), snapshot jsonb NOT NULL,
 recorded_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(submission_id,version));
ALTER TABLE public.submission_revisions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.submission_revisions FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.submission_revisions TO authenticated;
CREATE POLICY submission_revisions_scoped ON public.submission_revisions FOR SELECT TO authenticated USING(
 EXISTS(SELECT 1 FROM public.submissions s WHERE s.id=submission_revisions.submission_id AND (hyfe_private.is_team_member(s.team_id) OR hyfe_private.owns_team_event(s.team_id))));
CREATE OR REPLACE FUNCTION public.guard_submission_deadline() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE e public.events%ROWTYPE;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.teams t WHERE t.id=NEW.team_id AND t.event_id=NEW.event_id AND t.archived_at IS NULL) THEN RAISE EXCEPTION 'Invalid submission team scope' USING ERRCODE='23514'; END IF;
 SELECT * INTO e FROM public.events WHERE id=NEW.event_id;
 IF TG_OP='INSERT' OR (TG_OP='UPDATE' AND NEW.status IN('draft','submitted')) THEN
  IF e.published_at IS NULL OR e.cancelled_at IS NOT NULL OR e.submission_deadline IS NULL OR now()>e.submission_deadline THEN RAISE EXCEPTION 'Submission window closed' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE OR REPLACE FUNCTION public.change_my_submission(p_id uuid,p_expected_version integer,p_action text,p_title text DEFAULT NULL,p_description text DEFAULT NULL,p_repo text DEFAULT NULL,p_demo text DEFAULT NULL) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); s public.submissions%ROWTYPE; e public.events%ROWTYPE;
BEGIN
 IF actor IS NULL OR NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant required' USING ERRCODE='42501'; END IF;
 SELECT * INTO s FROM public.submissions WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.team_members m JOIN public.registrations r ON r.event_id=m.event_id AND r.user_id=m.user_id AND r.status='registered' WHERE m.team_id=s.team_id AND m.event_id=s.event_id AND m.user_id=actor AND m.left_at IS NULL) THEN RAISE EXCEPTION 'Submission unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO e FROM public.events WHERE id=s.event_id;
 IF s.version<>p_expected_version THEN RAISE EXCEPTION 'Submission changed. Reload before saving' USING ERRCODE='40001'; END IF;
 IF p_action='save' AND s.status='draft' THEN
  IF p_title IS NULL OR length(btrim(p_title)) NOT BETWEEN 1 AND 200 OR length(coalesce(p_description,''))>5000 OR (p_repo IS NOT NULL AND p_repo<>'' AND p_repo !~ '^https?://') OR (p_demo IS NOT NULL AND p_demo<>'' AND p_demo !~ '^https?://') THEN RAISE EXCEPTION 'Invalid submission fields' USING ERRCODE='23514'; END IF;
  UPDATE public.submissions SET title=btrim(p_title),description=coalesce(p_description,''),repo_url=coalesce(p_repo,''),demo_url=coalesce(p_demo,''),version=version+1 WHERE id=p_id RETURNING * INTO s;
 ELSIF p_action='submit' AND s.status='draft' THEN
  IF length(btrim(coalesce(s.description,'')))=0 OR (coalesce(s.repo_url,'') !~ '^https?://' AND coalesce(s.demo_url,'') !~ '^https?://') THEN RAISE EXCEPTION 'Add a description and at least one project URL before submitting' USING ERRCODE='23514'; END IF;
  UPDATE public.submissions SET status='submitted',submitted_at=now(),version=version+1 WHERE id=p_id RETURNING * INTO s;
  INSERT INTO public.notifications(user_id,type,resource_type,resource_id,dedupe_key) VALUES(e.owner_id,'submission_submitted','submission',p_id::text,'submission:'||p_id::text||':'||s.version) ON CONFLICT(dedupe_key) DO NOTHING;
 ELSIF p_action='withdraw' AND s.status='submitted' THEN
  UPDATE public.submissions SET status='withdrawn',version=version+1 WHERE id=p_id RETURNING * INTO s;
 ELSE RAISE EXCEPTION 'Invalid submission transition' USING ERRCODE='23514'; END IF;
 INSERT INTO public.submission_revisions(submission_id,version,actor_id,snapshot) VALUES(p_id,s.version,actor,to_jsonb(s));
 RETURN p_id;
END; $$;
REVOKE ALL ON FUNCTION public.change_my_submission(uuid,integer,text,text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.change_my_submission(uuid,integer,text,text,text,text,text) TO authenticated;
COMMIT;
