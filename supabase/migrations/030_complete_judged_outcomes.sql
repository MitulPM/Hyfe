-- Versioned judging contracts. Preserve old data, but retire the unsafe legacy
-- writes; no historical invitation, score or rank is promoted into this system.
BEGIN;
REVOKE ALL ON public.rubrics,public.rubric_criteria,public.judge_invitations,public.scores,public.score_reviews,public.event_reports,public.event_report_entries FROM PUBLIC,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.upsert_score(uuid,uuid,uuid,uuid,integer,text),public.accept_judge_invitation(uuid,uuid,text),public.decline_judge_invitation(uuid,uuid,text),public.revoke_judge_invitation(uuid,uuid) FROM PUBLIC,anon,authenticated;
CREATE TABLE public.event_judging_rubrics(
 event_id uuid PRIMARY KEY REFERENCES public.events(id), version integer NOT NULL CHECK(version>0),
 criteria jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.event_rubric_criteria(
 event_id uuid NOT NULL REFERENCES public.events(id),rubric_version integer NOT NULL,
 position integer NOT NULL CHECK(position BETWEEN 1 AND 10),title text NOT NULL,
 weight_bps integer NOT NULL CHECK(weight_bps BETWEEN 1 AND 10000),
 PRIMARY KEY(event_id,rubric_version,position));
CREATE TABLE public.event_judge_assignments(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),event_id uuid NOT NULL REFERENCES public.events(id),
 judge_id uuid NOT NULL REFERENCES public.profiles(id),owner_id uuid NOT NULL REFERENCES public.profiles(id),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN('pending','accepted','declined','revoked')),
 version integer NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now(),decided_at timestamptz,
 UNIQUE(event_id,judge_id));
CREATE TABLE public.event_judge_assignment_history(
 assignment_id uuid NOT NULL REFERENCES public.event_judge_assignments(id),version integer NOT NULL,
 actor_id uuid NOT NULL REFERENCES public.profiles(id),status text NOT NULL,recorded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(assignment_id,version));
CREATE TABLE public.judge_assessments(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),event_id uuid NOT NULL REFERENCES public.events(id),
 submission_id uuid NOT NULL REFERENCES public.submissions(id),judge_id uuid NOT NULL REFERENCES public.profiles(id),
 rubric_version integer NOT NULL,submission_version integer NOT NULL,revision integer NOT NULL CHECK(revision>0),
 request_key uuid NOT NULL, scores jsonb NOT NULL,weighted_total numeric NOT NULL,completed_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(submission_id,judge_id,revision),UNIQUE(judge_id,request_key),UNIQUE(id,event_id,rubric_version));
CREATE TABLE public.judge_criterion_scores(
 assessment_id uuid NOT NULL,event_id uuid NOT NULL,
 rubric_version integer NOT NULL,position integer NOT NULL,score numeric(5,2) NOT NULL CHECK(score BETWEEN 0 AND 100),
 PRIMARY KEY(assessment_id,position),FOREIGN KEY(assessment_id,event_id,rubric_version) REFERENCES public.judge_assessments(id,event_id,rubric_version),FOREIGN KEY(event_id,rubric_version,position) REFERENCES public.event_rubric_criteria(event_id,rubric_version,position));
CREATE TABLE public.judged_result_publications(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),event_id uuid NOT NULL REFERENCES public.events(id),
 publication_version integer NOT NULL CHECK(publication_version>0),published_by uuid NOT NULL REFERENCES public.profiles(id),
 published_at timestamptz NOT NULL DEFAULT now(), rubric_snapshot jsonb NOT NULL,source_hash text NOT NULL,
 payload jsonb NOT NULL, correction_reason text, UNIQUE(event_id,publication_version), UNIQUE(id,event_id));
CREATE TABLE public.judged_result_placements(
 publication_id uuid NOT NULL,event_id uuid NOT NULL,submission_id uuid NOT NULL REFERENCES public.submissions(id),
 project_title text NOT NULL,rank integer NOT NULL CHECK(rank>0),score numeric(5,2) NOT NULL CHECK(score BETWEEN 0 AND 100),
 judge_count integer NOT NULL CHECK(judge_count>0),PRIMARY KEY(publication_id,submission_id),
 FOREIGN KEY(publication_id,event_id) REFERENCES public.judged_result_publications(id,event_id));
CREATE TABLE public.judged_result_sources(
 publication_id uuid NOT NULL,event_id uuid NOT NULL,assessment_id uuid NOT NULL,rubric_version integer NOT NULL,
 PRIMARY KEY(publication_id,assessment_id),FOREIGN KEY(publication_id,event_id) REFERENCES public.judged_result_publications(id,event_id),
 FOREIGN KEY(assessment_id,event_id,rubric_version) REFERENCES public.judge_assessments(id,event_id,rubric_version));
CREATE INDEX judge_assignments_actor ON public.event_judge_assignments(judge_id,event_id);
CREATE INDEX judge_assessment_event ON public.judge_assessments(event_id,submission_id,judge_id,revision DESC);
ALTER TABLE public.event_judging_rubrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_rubric_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.judge_criterion_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_judge_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_judge_assignment_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.judge_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.judged_result_publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.judged_result_placements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.judged_result_sources ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.judged_result_placements,public.judged_result_sources,public.event_rubric_criteria,public.judge_criterion_scores,public.event_judging_rubrics,public.event_judge_assignments,public.event_judge_assignment_history,public.judge_assessments,public.judged_result_publications FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.judged_result_placements,public.judged_result_sources,public.event_rubric_criteria,public.judge_criterion_scores,public.event_judge_assignments,public.event_judge_assignment_history,public.event_judging_rubrics,public.judge_assessments TO authenticated;
GRANT SELECT(id,event_id,publication_version,published_at,rubric_snapshot,source_hash,payload,correction_reason) ON public.judged_result_publications TO anon,authenticated;

CREATE FUNCTION hyfe_private.can_own_judging(p_event uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT hyfe_private.approved_organizer() AND EXISTS(SELECT 1 FROM public.events e WHERE e.id=p_event AND e.owner_id=auth.uid() AND e.judging_enabled);
$$;
CREATE FUNCTION hyfe_private.eligible_event_judge(p_event uuid,p_judge uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT EXISTS(SELECT 1 FROM public.events e JOIN public.profiles p ON p.id=p_judge JOIN public.adult_attestations a ON a.user_id=p.id AND a.adult_confirmed
 WHERE e.id=p_event AND e.judging_enabled AND e.published_at IS NOT NULL AND e.cancelled_at IS NULL AND e.owner_id<>p_judge AND p.identity_kind IN('student','organizer')
 AND NOT EXISTS(SELECT 1 FROM public.registrations r WHERE r.event_id=e.id AND r.user_id=p_judge AND r.status='registered')
 AND NOT EXISTS(SELECT 1 FROM public.team_members m WHERE m.event_id=e.id AND m.user_id=p_judge)
 AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE (b.blocker_id=e.owner_id AND b.blocked_id=p_judge) OR (b.blocked_id=e.owner_id AND b.blocker_id=p_judge)));
$$;
CREATE FUNCTION hyfe_private.can_judge_event(p_event uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT hyfe_private.eligible_event_judge(p_event,auth.uid()) AND EXISTS(SELECT 1 FROM public.event_judge_assignments a WHERE a.event_id=p_event AND a.judge_id=auth.uid() AND a.status='accepted');
$$;
REVOKE ALL ON FUNCTION hyfe_private.can_own_judging(uuid),hyfe_private.eligible_event_judge(uuid,uuid),hyfe_private.can_judge_event(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION hyfe_private.can_own_judging(uuid),hyfe_private.can_judge_event(uuid) TO authenticated;
CREATE POLICY judgment_assignment_read ON public.event_judge_assignments FOR SELECT TO authenticated USING(judge_id=auth.uid() OR hyfe_private.can_own_judging(event_id));
CREATE POLICY judgment_assignment_history_read ON public.event_judge_assignment_history FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.event_judge_assignments a WHERE a.id=assignment_id));
CREATE POLICY judgment_rubric_read ON public.event_judging_rubrics FOR SELECT TO authenticated USING(hyfe_private.can_own_judging(event_id) OR hyfe_private.can_judge_event(event_id));
CREATE POLICY judgment_criterion_read ON public.event_rubric_criteria FOR SELECT TO authenticated USING(hyfe_private.can_own_judging(event_id) OR hyfe_private.can_judge_event(event_id));
CREATE POLICY judgment_score_read ON public.judge_criterion_scores FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.judge_assessments a WHERE a.id=assessment_id));
CREATE POLICY judgment_assessment_read ON public.judge_assessments FOR SELECT TO authenticated USING(hyfe_private.can_own_judging(event_id) OR (judge_id=auth.uid() AND hyfe_private.can_judge_event(event_id)));
CREATE POLICY judgment_placement_owner ON public.judged_result_placements FOR SELECT TO authenticated USING(hyfe_private.can_own_judging(event_id));
CREATE POLICY judgment_source_owner ON public.judged_result_sources FOR SELECT TO authenticated USING(hyfe_private.can_own_judging(event_id));
CREATE POLICY judgment_public_read ON public.judged_result_publications FOR SELECT TO anon,authenticated USING(EXISTS(SELECT 1 FROM public.events e WHERE e.id=event_id AND e.published_at IS NOT NULL AND e.cancelled_at IS NULL));
DROP POLICY assigned_judges_submitted_read ON public.submissions;
CREATE POLICY assigned_judges_submitted_read ON public.submissions FOR SELECT TO authenticated USING(status='submitted' AND hyfe_private.can_judge_event(event_id));

-- An accepted judge may not subsequently become a competitor in that event.
CREATE FUNCTION hyfe_private.guard_judge_registration() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.status='registered' AND EXISTS(SELECT 1 FROM public.event_judge_assignments a WHERE a.event_id=NEW.event_id AND a.judge_id=NEW.user_id AND a.status='accepted') THEN RAISE EXCEPTION 'An assigned judge cannot compete in this event' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER prevent_judge_competition BEFORE INSERT OR UPDATE OF status ON public.registrations FOR EACH ROW EXECUTE FUNCTION hyfe_private.guard_judge_registration();
REVOKE ALL ON FUNCTION hyfe_private.guard_judge_registration() FROM PUBLIC,anon,authenticated;
-- Serialize submission changes with score/publication reads. Historical published
-- payloads remain immutable even when a later project state changes.
CREATE FUNCTION hyfe_private.lock_judging_event_for_submission() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM 1 FROM public.events WHERE id=NEW.event_id FOR UPDATE;
 RETURN NEW;
END; $$;
CREATE TRIGGER synchronize_judging_submission BEFORE INSERT OR UPDATE OF status,version ON public.submissions FOR EACH ROW EXECUTE FUNCTION hyfe_private.lock_judging_event_for_submission();
REVOKE ALL ON FUNCTION hyfe_private.lock_judging_event_for_submission() FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.save_my_event_rubric(p_event uuid,p_version integer,p_criteria jsonb) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE e public.events%ROWTYPE; current_version integer; normal jsonb; total integer; n integer;
BEGIN
 SELECT * INTO e FROM public.events WHERE id=p_event FOR UPDATE;
 IF NOT FOUND OR NOT hyfe_private.can_own_judging(p_event) OR e.cancelled_at IS NOT NULL THEN RAISE EXCEPTION 'Judging unavailable' USING ERRCODE='42501'; END IF;
 IF jsonb_typeof(p_criteria) IS DISTINCT FROM 'array' OR jsonb_array_length(p_criteria) NOT BETWEEN 1 AND 10 THEN RAISE EXCEPTION 'Enter 1 to 10 criteria' USING ERRCODE='22023'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(p_criteria) c WHERE length(btrim(coalesce(c->>'title',''))) NOT BETWEEN 1 AND 100 OR coalesce(c->>'weight_bps','') !~ '^[0-9]{1,5}$') THEN RAISE EXCEPTION 'Invalid criterion or weight' USING ERRCODE='22023'; END IF;
 SELECT count(*),sum((c->>'weight_bps')::integer),jsonb_agg(jsonb_build_object('title',btrim(c->>'title'),'weight_bps',(c->>'weight_bps')::integer) ORDER BY ord) INTO n,total,normal FROM jsonb_array_elements(p_criteria) WITH ORDINALITY a(c,ord);
 IF total<>10000 OR EXISTS(SELECT 1 FROM jsonb_array_elements(normal) c WHERE (c->>'weight_bps')::integer NOT BETWEEN 1 AND 10000) OR (SELECT count(DISTINCT lower(c->>'title')) FROM jsonb_array_elements(normal) c)<>n THEN RAISE EXCEPTION 'Distinct criteria must total 100%%' USING ERRCODE='23514'; END IF;
 SELECT version INTO current_version FROM public.event_judging_rubrics WHERE event_id=p_event;
 IF coalesce(current_version,0)<>p_version THEN RAISE EXCEPTION 'Rubric changed. Reload' USING ERRCODE='40001'; END IF;
 IF EXISTS(SELECT 1 FROM public.judge_assessments WHERE event_id=p_event) THEN RAISE EXCEPTION 'Rubric locked after the first assessment' USING ERRCODE='23514'; END IF;
 INSERT INTO public.event_judging_rubrics(event_id,version,criteria) VALUES(p_event,p_version+1,normal) ON CONFLICT(event_id) DO UPDATE SET version=EXCLUDED.version,criteria=EXCLUDED.criteria,updated_at=now();
 INSERT INTO public.event_rubric_criteria(event_id,rubric_version,position,title,weight_bps) SELECT p_event,p_version+1,ord::integer,c->>'title',(c->>'weight_bps')::integer FROM jsonb_array_elements(normal) WITH ORDINALITY a(c,ord);
 RETURN p_version+1;
END; $$;

-- Exact account email is used only to resolve an existing eligible recipient.
-- No directory, no email delivery, no exposure of auth.users or email addresses.
CREATE FUNCTION public.invite_my_event_judge(p_event uuid,p_email text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE e public.events%ROWTYPE; target uuid; a public.event_judge_assignments%ROWTYPE;
BEGIN
 SELECT * INTO e FROM public.events WHERE id=p_event FOR UPDATE;
 IF NOT FOUND OR NOT hyfe_private.can_own_judging(p_event) OR e.published_at IS NULL OR e.cancelled_at IS NOT NULL THEN RAISE EXCEPTION 'Judging unavailable' USING ERRCODE='42501'; END IF;
 IF EXISTS(SELECT 1 FROM public.judged_result_publications WHERE event_id=p_event) THEN RAISE EXCEPTION 'Judge roster locked after publication' USING ERRCODE='23514'; END IF;
 IF length(btrim(coalesce(p_email,''))) NOT BETWEEN 3 AND 254 THEN RAISE EXCEPTION 'Judge unavailable' USING ERRCODE='22023'; END IF;
 SELECT id INTO target FROM auth.users WHERE lower(email)=lower(btrim(p_email));
 IF target IS NULL OR NOT hyfe_private.eligible_event_judge(p_event,target) THEN RAISE EXCEPTION 'Judge unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO a FROM public.event_judge_assignments WHERE event_id=p_event AND judge_id=target;
 IF FOUND THEN RETURN a.id; END IF;
 IF (SELECT count(*) FROM public.event_judge_assignments WHERE event_id=p_event)>=20 THEN RAISE EXCEPTION 'Judge limit reached' USING ERRCODE='23514'; END IF;
 INSERT INTO public.event_judge_assignments(event_id,judge_id,owner_id) VALUES(p_event,target,auth.uid()) RETURNING * INTO a;
 INSERT INTO public.event_judge_assignment_history VALUES(a.id,a.version,auth.uid(),a.status,now());
 INSERT INTO public.notifications(user_id,type,resource_type,resource_id,dedupe_key) VALUES(target,'invite_received','judge_assignment',p_event::text,'judge-assignment:'||a.id::text) ON CONFLICT(dedupe_key) DO NOTHING;
 RETURN a.id;
END; $$;
CREATE FUNCTION public.decide_event_judge_assignment(p_assignment uuid,p_version integer,p_decision text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a public.event_judge_assignments%ROWTYPE; e public.events%ROWTYPE; actor uuid:=auth.uid();
BEGIN
 SELECT * INTO a FROM public.event_judge_assignments WHERE id=p_assignment;
 IF NOT FOUND THEN RAISE EXCEPTION 'Assignment unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO e FROM public.events WHERE id=a.event_id FOR UPDATE;
 SELECT * INTO a FROM public.event_judge_assignments WHERE id=p_assignment FOR UPDATE;
 IF a.version<>p_version THEN RAISE EXCEPTION 'Assignment changed. Reload' USING ERRCODE='40001'; END IF;
 IF p_decision<>'revoked' AND EXISTS(SELECT 1 FROM public.judged_result_publications WHERE event_id=e.id) THEN RAISE EXCEPTION 'Judge roster locked after publication' USING ERRCODE='23514'; END IF;
 IF p_decision IN('accepted','declined') AND a.status='pending' AND a.judge_id=actor AND (p_decision='declined' OR hyfe_private.eligible_event_judge(e.id,actor)) THEN NULL;
 ELSIF p_decision='revoked' AND a.status IN('pending','accepted') AND hyfe_private.can_own_judging(e.id) THEN NULL;
 ELSE RAISE EXCEPTION 'Assignment unavailable' USING ERRCODE='42501'; END IF;
 UPDATE public.event_judge_assignments SET status=p_decision,version=version+1,decided_at=now() WHERE id=a.id RETURNING * INTO a;
 INSERT INTO public.event_judge_assignment_history VALUES(a.id,a.version,actor,a.status,now());
 RETURN a.id;
END; $$;

CREATE FUNCTION public.submit_my_judge_assessment(p_event uuid,p_submission uuid,p_rubric_version integer,p_submission_version integer,p_key uuid,p_scores jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE e public.events%ROWTYPE; r public.event_judging_rubrics%ROWTYPE; s public.submissions%ROWTYPE; old public.judge_assessments%ROWTYPE; total numeric; n integer; aid uuid; rev integer;
BEGIN
 SELECT * INTO e FROM public.events WHERE id=p_event FOR UPDATE;
 IF NOT FOUND OR NOT hyfe_private.can_judge_event(p_event) THEN RAISE EXCEPTION 'Assessment unavailable' USING ERRCODE='42501'; END IF;
 IF e.submission_deadline IS NULL OR now()<e.submission_deadline THEN RAISE EXCEPTION 'Scoring opens after submissions close' USING ERRCODE='23514'; END IF;
 SELECT * INTO r FROM public.event_judging_rubrics WHERE event_id=p_event;
 SELECT * INTO s FROM public.submissions WHERE id=p_submission AND event_id=p_event AND status='submitted';
 IF r.version IS DISTINCT FROM p_rubric_version OR s.version IS DISTINCT FROM p_submission_version THEN RAISE EXCEPTION 'Rubric or project changed. Reload' USING ERRCODE='40001'; END IF;
 IF p_key IS NULL OR jsonb_typeof(p_scores) IS DISTINCT FROM 'array' OR jsonb_array_length(p_scores)<>jsonb_array_length(r.criteria) THEN RAISE EXCEPTION 'Complete every rubric criterion' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(p_scores) x WHERE jsonb_typeof(x)<>'number' OR (x#>>'{}')::numeric NOT BETWEEN 0 AND 100 OR scale((x#>>'{}')::numeric)>2) THEN RAISE EXCEPTION 'Scores must be 0–100 with up to two decimals' USING ERRCODE='23514'; END IF;
 SELECT * INTO old FROM public.judge_assessments WHERE judge_id=auth.uid() AND request_key=p_key;
 IF FOUND THEN
  IF old.event_id<>p_event OR old.submission_id<>p_submission OR old.rubric_version<>p_rubric_version OR old.submission_version<>p_submission_version OR old.scores<>p_scores THEN RAISE EXCEPTION 'Assessment request already used' USING ERRCODE='40001'; END IF;
  RETURN old.id;
 END IF;
 SELECT sum((x#>>'{}')::numeric*(c->>'weight_bps')::numeric/10000) INTO total FROM jsonb_array_elements(p_scores) WITH ORDINALITY a(x,ord) JOIN jsonb_array_elements(r.criteria) WITH ORDINALITY b(c,ord) USING(ord);
 SELECT coalesce(max(revision),0)+1 INTO rev FROM public.judge_assessments WHERE submission_id=p_submission AND judge_id=auth.uid();
 INSERT INTO public.judge_assessments(event_id,submission_id,judge_id,rubric_version,submission_version,revision,request_key,scores,weighted_total) VALUES(p_event,p_submission,auth.uid(),p_rubric_version,p_submission_version,rev,p_key,p_scores,total) RETURNING id INTO aid;
 INSERT INTO public.judge_criterion_scores(assessment_id,event_id,rubric_version,position,score) SELECT aid,p_event,p_rubric_version,ord::integer,(x#>>'{}')::numeric FROM jsonb_array_elements(p_scores) WITH ORDINALITY a(x,ord);
 RETURN aid;
END; $$;

-- Owner sees completeness, not an artificial rank. Each new publication
-- computes scores from complete current assessments and stores a frozen result.
CREATE FUNCTION public.my_judging_workspace(p_event uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE own boolean:=hyfe_private.can_own_judging(p_event); assigned boolean:=hyfe_private.can_judge_event(p_event); result jsonb;
BEGIN
 IF NOT own AND NOT assigned THEN RAISE EXCEPTION 'Judging unavailable' USING ERRCODE='42501'; END IF;
 SELECT jsonb_build_object('owner',own,'rubric_locked',EXISTS(SELECT 1 FROM public.judge_assessments WHERE event_id=p_event),'rubric',(SELECT to_jsonb(r) FROM public.event_judging_rubrics r WHERE event_id=p_event),
 'assignments',CASE WHEN own THEN (SELECT coalesce(jsonb_agg(jsonb_build_object('id',a.id,'name',p.display_name,'status',a.status,'version',a.version,'eligible',hyfe_private.eligible_event_judge(p_event,a.judge_id)) ORDER BY a.created_at),'[]') FROM public.event_judge_assignments a JOIN public.profiles p ON p.id=a.judge_id WHERE a.event_id=p_event) ELSE '[]'::jsonb END,
 'projects',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',s.id,'title',s.title,'description',s.description,'repo_url',s.repo_url,'demo_url',s.demo_url,'version',s.version,
 'assessed',(SELECT count(DISTINCT j.judge_id) FROM public.judge_assessments j JOIN public.event_judge_assignments a ON a.event_id=j.event_id AND a.judge_id=j.judge_id AND a.status='accepted' JOIN public.event_judging_rubrics r ON r.event_id=j.event_id AND r.version=j.rubric_version WHERE j.submission_id=s.id AND j.submission_version=s.version AND hyfe_private.eligible_event_judge(p_event,j.judge_id)),
 'my_scores',(SELECT j.scores FROM public.judge_assessments j JOIN public.event_judging_rubrics r ON r.event_id=j.event_id AND r.version=j.rubric_version WHERE j.submission_id=s.id AND j.judge_id=auth.uid() AND j.submission_version=s.version ORDER BY j.revision DESC LIMIT 1)) ORDER BY s.title,s.id),'[]') FROM public.submissions s WHERE s.event_id=p_event AND s.status='submitted'),
 'published_version',coalesce((SELECT max(publication_version) FROM public.judged_result_publications WHERE event_id=p_event),0)) INTO result;
 RETURN result;
END; $$;
CREATE FUNCTION public.publish_my_judged_results(p_event uuid,p_expected_publication integer,p_reason text DEFAULT NULL) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE e public.events%ROWTYPE; r public.event_judging_rubrics%ROWTYPE; judges integer; projects integer; latest integer; result jsonb; placement_data jsonb; provenance jsonb; digest text; prior public.judged_result_publications%ROWTYPE; pub uuid;
BEGIN
 SELECT * INTO e FROM public.events WHERE id=p_event FOR UPDATE;
 IF NOT FOUND OR NOT hyfe_private.can_own_judging(p_event) OR e.published_at IS NULL OR e.cancelled_at IS NOT NULL OR e.ends_at IS NULL OR now()<e.ends_at THEN RAISE EXCEPTION 'Publish results after the event ends as approved owner' USING ERRCODE='42501'; END IF;
 SELECT * INTO r FROM public.event_judging_rubrics WHERE event_id=p_event;
 SELECT count(*) INTO judges FROM public.event_judge_assignments a WHERE a.event_id=p_event AND a.status='accepted' AND hyfe_private.eligible_event_judge(p_event,a.judge_id);
 SELECT count(*) INTO projects FROM public.submissions WHERE event_id=p_event AND status='submitted';
 IF r.event_id IS NULL OR judges=0 OR projects=0 THEN RAISE EXCEPTION 'A rubric, eligible judges and submitted projects are required' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT 1 FROM public.event_judge_assignments a WHERE a.event_id=p_event AND a.status='accepted' AND NOT hyfe_private.eligible_event_judge(p_event,a.judge_id)) THEN RAISE EXCEPTION 'Resolve ineligible judges before publishing' USING ERRCODE='23514'; END IF;
 SELECT * INTO prior FROM public.judged_result_publications WHERE event_id=p_event ORDER BY publication_version DESC LIMIT 1;
 latest:=coalesce(prior.publication_version,0);
 IF p_expected_publication<>latest THEN RAISE EXCEPTION 'Result publication changed. Reload' USING ERRCODE='40001'; END IF;
 IF EXISTS(SELECT 1 FROM public.submissions s CROSS JOIN public.event_judge_assignments a WHERE s.event_id=p_event AND s.status='submitted' AND a.event_id=p_event AND a.status='accepted' AND NOT EXISTS(SELECT 1 FROM public.judge_assessments j WHERE j.submission_id=s.id AND j.judge_id=a.judge_id AND j.rubric_version=r.version AND j.submission_version=s.version)) THEN RAISE EXCEPTION 'Complete all accepted judges’ assessments before publishing' USING ERRCODE='23514'; END IF;
 WITH eligible AS (SELECT DISTINCT ON(j.submission_id,j.judge_id) j.id,j.submission_id,j.judge_id,j.weighted_total,j.revision,j.scores FROM public.judge_assessments j JOIN public.submissions s ON s.id=j.submission_id AND s.event_id=p_event AND s.status='submitted' AND s.version=j.submission_version JOIN public.event_judge_assignments a ON a.event_id=p_event AND a.judge_id=j.judge_id AND a.status='accepted' WHERE j.event_id=p_event AND j.rubric_version=r.version ORDER BY j.submission_id,j.judge_id,j.revision DESC),
 totals AS (SELECT s.id,s.title,avg(j.weighted_total) score,count(*) judge_count FROM eligible j JOIN public.submissions s ON s.id=j.submission_id GROUP BY s.id,s.title),
 ranked AS (SELECT *,rank() OVER(ORDER BY score DESC) placement FROM totals)
 SELECT (SELECT jsonb_agg(jsonb_build_object('submission_id',id,'project',title,'rank',placement,'score',round(score,2),'judge_count',judge_count) ORDER BY placement,title,id) FROM ranked),
 (SELECT jsonb_agg(to_jsonb(eligible) ORDER BY submission_id,judge_id) FROM eligible) INTO placement_data,provenance;
 result:=jsonb_build_object('methodology','weighted-complete-assessment-mean-v1','placements',(SELECT jsonb_agg(p-'submission_id' ORDER BY ord) FROM jsonb_array_elements(placement_data) WITH ORDINALITY a(p,ord)),'registrations',(SELECT count(*) FROM public.registrations WHERE event_id=p_event AND status='registered'),'teams',(SELECT count(*) FROM public.teams WHERE event_id=p_event AND archived_at IS NULL),'submitted_projects',projects,'judge_assessment_count',judges*projects);
 digest:=encode(sha256(convert_to(jsonb_build_object('rubric',r.criteria,'source',provenance,'report',result)::text,'UTF8')),'hex');
 IF latest>0 AND prior.source_hash=digest THEN RETURN prior.id; END IF;
 IF latest>0 AND length(btrim(coalesce(p_reason,''))) NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'Describe the reason for the corrected publication' USING ERRCODE='23514'; END IF;
 INSERT INTO public.judged_result_publications(event_id,publication_version,published_by,rubric_snapshot,source_hash,payload,correction_reason) VALUES(p_event,latest+1,auth.uid(),r.criteria,digest,result,CASE WHEN latest>0 THEN btrim(p_reason) ELSE NULL END) RETURNING id INTO pub;
 INSERT INTO public.judged_result_placements(publication_id,event_id,submission_id,project_title,rank,score,judge_count)
 SELECT pub,p_event,(p->>'submission_id')::uuid,p->>'project',(p->>'rank')::integer,(p->>'score')::numeric,(p->>'judge_count')::integer FROM jsonb_array_elements(placement_data) p;
 INSERT INTO public.judged_result_sources(publication_id,event_id,assessment_id,rubric_version)
 SELECT pub,p_event,(p->>'id')::uuid,r.version FROM jsonb_array_elements(provenance) p;
 RETURN pub;
END; $$;
REVOKE ALL ON FUNCTION public.save_my_event_rubric(uuid,integer,jsonb),public.invite_my_event_judge(uuid,text),public.decide_event_judge_assignment(uuid,integer,text),public.submit_my_judge_assessment(uuid,uuid,integer,integer,uuid,jsonb),public.my_judging_workspace(uuid),public.publish_my_judged_results(uuid,integer,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_my_event_rubric(uuid,integer,jsonb),public.invite_my_event_judge(uuid,text),public.decide_event_judge_assignment(uuid,integer,text),public.submit_my_judge_assessment(uuid,uuid,integer,integer,uuid,jsonb),public.my_judging_workspace(uuid),public.publish_my_judged_results(uuid,integer,text) TO authenticated;
COMMIT;
