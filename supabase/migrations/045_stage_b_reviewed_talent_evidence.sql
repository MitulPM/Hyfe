-- Ordinary unjudged events: participant-authored public-safe labels, reviewed
-- by their event owner against an exact published outcome and submission.
-- Nothing is imported, exposed automatically or publicly added to reports.
BEGIN;
CREATE TABLE public.reviewed_talent_evidence(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), candidate_id uuid NOT NULL REFERENCES public.profiles(id),
 event_id uuid NOT NULL REFERENCES public.events(id), submission_id uuid NOT NULL REFERENCES public.submissions(id),
 submission_version integer NOT NULL, outcome_id uuid NOT NULL REFERENCES public.event_outcome_snapshots(id),
 request_key uuid NOT NULL, public_label text NOT NULL CHECK(length(btrim(public_label)) BETWEEN 1 AND 120),
 state text NOT NULL DEFAULT 'pending' CHECK(state IN('pending','published','declined','withdrawn')),
 version integer NOT NULL DEFAULT 1 CHECK(version>0), created_at timestamptz NOT NULL DEFAULT now(), published_at timestamptz,
 UNIQUE(candidate_id,request_key),FOREIGN KEY(submission_id,submission_version) REFERENCES public.submission_revisions(submission_id,version));
CREATE UNIQUE INDEX reviewed_talent_one_active ON public.reviewed_talent_evidence(candidate_id,submission_id) WHERE state IN('pending','published');
CREATE INDEX reviewed_talent_review_queue ON public.reviewed_talent_evidence(event_id,id);
CREATE TABLE public.reviewed_talent_evidence_history(
 evidence_id uuid NOT NULL REFERENCES public.reviewed_talent_evidence(id),version integer NOT NULL,actor_id uuid NOT NULL REFERENCES public.profiles(id),
 state text NOT NULL CHECK(state IN('pending','published','declined','withdrawn')),reason text NOT NULL DEFAULT '' CHECK(length(reason)<=500),
 recorded_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(evidence_id,version));
ALTER TABLE public.reviewed_talent_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviewed_talent_evidence_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reviewed_talent_evidence,public.reviewed_talent_evidence_history FROM PUBLIC,anon,authenticated;

CREATE FUNCTION hyfe_private.unjudged_talent_sources(p_candidate uuid,p_submission uuid DEFAULT NULL)
RETURNS TABLE(event_id uuid,event_title text,event_slug text,submission_id uuid,submission_version integer,private_title text,outcome_id uuid,outcome_published_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT DISTINCT e.id,e.title,e.slug,s.id,s.version,s.title,o.id,o.published_at
 FROM public.submissions s JOIN public.events e ON e.id=s.event_id
 JOIN public.submission_revisions rev ON rev.submission_id=s.id AND rev.version=s.version AND rev.snapshot->>'status'='submitted'
 JOIN public.event_outcome_snapshots o ON o.event_id=e.id AND o.event_version=e.version AND o.owner_id=e.owner_id AND NOT o.judging_enabled
 JOIN public.team_members m ON m.team_id=s.team_id AND m.event_id=e.id AND m.user_id=p_candidate
 WHERE (p_submission IS NULL OR s.id=p_submission)
 AND e.published_at IS NOT NULL AND e.cancelled_at IS NULL AND NOT e.judging_enabled AND e.ends_at<=o.published_at
 AND o.submitted_projects>0 AND s.status='submitted' AND s.submitted_at IS NOT NULL AND s.submitted_at<=o.published_at AND rev.recorded_at<=o.published_at
 AND m.joined_at<=s.submitted_at AND (m.left_at IS NULL OR m.left_at>s.submitted_at)
 AND EXISTS(SELECT 1 FROM public.registrations r WHERE r.user_id=p_candidate AND r.event_id=e.id AND r.registered_at<=s.submitted_at AND (r.cancelled_at IS NULL OR r.cancelled_at>s.submitted_at))
 AND NOT EXISTS(SELECT 1 FROM public.event_outcome_snapshots newer WHERE newer.event_id=e.id AND newer.event_version>o.event_version);
$$;
CREATE FUNCTION hyfe_private.reviewed_talent_current(p_evidence public.reviewed_talent_evidence)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT EXISTS(SELECT 1 FROM hyfe_private.unjudged_talent_sources(p_evidence.candidate_id,p_evidence.submission_id) src WHERE src.event_id=p_evidence.event_id AND src.submission_version=p_evidence.submission_version AND src.outcome_id=p_evidence.outcome_id);
$$;

-- Extend the existing narrow recruiter projection without changing its wire
-- contract. No private submission titles from unjudged events are projected.
CREATE OR REPLACE FUNCTION hyfe_private.talent_published_projects(p_candidate uuid,p_event uuid DEFAULT NULL)
RETURNS TABLE(event_id uuid,event_title text,event_slug text,project_title text,published_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT DISTINCT e.id,e.title,e.slug,jp.project_title,pub.published_at
 FROM public.team_members m
 JOIN public.submissions s ON s.team_id=m.team_id AND s.event_id=m.event_id
 JOIN public.events e ON e.id=s.event_id AND e.published_at IS NOT NULL AND e.cancelled_at IS NULL
 JOIN public.judged_result_publications pub ON pub.event_id=e.id
 JOIN public.judged_result_placements jp ON jp.publication_id=pub.id AND jp.event_id=e.id AND jp.submission_id=s.id
 WHERE m.user_id=p_candidate AND (p_event IS NULL OR e.id=p_event)
 AND s.status='submitted' AND s.submitted_at IS NOT NULL
 AND m.joined_at<=s.submitted_at AND (m.left_at IS NULL OR m.left_at>s.submitted_at)
 AND EXISTS(SELECT 1 FROM public.registrations r WHERE r.user_id=p_candidate AND r.event_id=e.id AND r.registered_at<=s.submitted_at AND (r.cancelled_at IS NULL OR r.cancelled_at>s.submitted_at))
 AND NOT EXISTS(SELECT 1 FROM public.judged_result_publications newer WHERE newer.event_id=e.id AND newer.publication_version>pub.publication_version)
 AND EXISTS(SELECT 1 FROM public.judged_result_sources src JOIN public.judge_assessments a ON a.id=src.assessment_id AND a.event_id=e.id AND a.submission_id=s.id AND a.submission_version=s.version WHERE src.publication_id=pub.id AND src.event_id=e.id)
 UNION
 SELECT src.event_id,src.event_title,src.event_slug,r.public_label,r.published_at
 FROM public.reviewed_talent_evidence r
 JOIN LATERAL hyfe_private.unjudged_talent_sources(r.candidate_id,r.submission_id) src ON src.outcome_id=r.outcome_id AND src.submission_version=r.submission_version AND src.event_id=r.event_id
 WHERE r.candidate_id=p_candidate AND r.state='published' AND (p_event IS NULL OR r.event_id=p_event);
$$;

CREATE FUNCTION public.my_reviewed_talent_evidence()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid();
BEGIN
 IF NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant required' USING ERRCODE='42501';END IF;
 RETURN jsonb_build_object('eligible',CASE WHEN hyfe_private.stage_b_enabled('recruiting') THEN coalesce((SELECT jsonb_agg(to_jsonb(s) ORDER BY s.outcome_published_at DESC) FROM (SELECT * FROM hyfe_private.unjudged_talent_sources(actor) ORDER BY outcome_published_at DESC LIMIT 50)s),'[]'::jsonb) ELSE '[]'::jsonb END,
 'records',coalesce((SELECT jsonb_agg(jsonb_build_object('id',r.id,'event_title',e.title,'submission_id',r.submission_id,'submission_version',r.submission_version,'public_label',r.public_label,'state',r.state,'version',r.version,'current',hyfe_private.reviewed_talent_current(r),'published_at',r.published_at,'reason',(SELECT h.reason FROM public.reviewed_talent_evidence_history h WHERE h.evidence_id=r.id AND h.version=r.version)) ORDER BY r.created_at DESC)
 FROM (SELECT * FROM public.reviewed_talent_evidence WHERE candidate_id=actor ORDER BY created_at DESC LIMIT 100)r JOIN public.events e ON e.id=r.event_id),'[]'::jsonb));
END;$$;

CREATE FUNCTION public.request_my_talent_evidence(p_submission uuid,p_submission_version integer,p_outcome uuid,p_key uuid,p_label text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid();s record;owner uuid;prior public.reviewed_talent_evidence%ROWTYPE; rid uuid; clean text:=btrim(coalesce(p_label,''));
BEGIN
 IF NOT hyfe_private.adult_student() OR p_key IS NULL OR p_submission IS NULL OR p_submission_version IS NULL OR p_outcome IS NULL OR length(clean) NOT BETWEEN 1 AND 120
 OR clean ~ '[[:cntrl:]]' OR clean ~* '(https?://|www\.|@)' THEN RAISE EXCEPTION 'Use a short public-safe project label without contact details or links' USING ERRCODE='22023';END IF;
 PERFORM hyfe_private.require_stage_b('recruiting');
 -- Submission transition takes its row lock before event/profile writes. Avoid
 -- locking these in reverse order; exact snapshot re-read controls exposure.
 PERFORM 1 FROM public.submissions WHERE id=p_submission FOR SHARE;
 SELECT * INTO s FROM hyfe_private.unjudged_talent_sources(actor,p_submission);
 IF NOT FOUND OR s.submission_version<>p_submission_version OR s.outcome_id<>p_outcome THEN RAISE EXCEPTION 'Published project evidence unavailable or changed' USING ERRCODE='40001';END IF;
 SELECT owner_id INTO owner FROM public.events WHERE id=s.event_id;
 PERFORM hyfe_private.assert_new_relationship(actor,owner);
 SELECT * INTO prior FROM public.reviewed_talent_evidence WHERE candidate_id=actor AND request_key=p_key;
 IF FOUND THEN
  IF prior.submission_id<>p_submission OR prior.submission_version<>p_submission_version OR prior.outcome_id<>p_outcome OR prior.public_label<>clean THEN RAISE EXCEPTION 'Request key used for different evidence' USING ERRCODE='40001';END IF;
  RETURN prior.id;
 END IF;
 IF EXISTS(SELECT 1 FROM public.reviewed_talent_evidence x WHERE x.candidate_id=actor AND x.submission_id=p_submission AND x.state IN('pending','published')) THEN RAISE EXCEPTION 'Withdraw the existing evidence request before replacing it' USING ERRCODE='23505';END IF;
 IF (SELECT count(*) FROM public.reviewed_talent_evidence WHERE candidate_id=actor AND created_at>now()-interval '1 hour')>=10 THEN RAISE EXCEPTION 'Too many evidence requests. Try again later.' USING ERRCODE='23514';END IF;
 INSERT INTO public.reviewed_talent_evidence(candidate_id,event_id,submission_id,submission_version,outcome_id,request_key,public_label) VALUES(actor,s.event_id,s.submission_id,s.submission_version,s.outcome_id,p_key,clean) RETURNING id INTO rid;
 INSERT INTO public.reviewed_talent_evidence_history VALUES(rid,1,actor,'pending','',now());
 RETURN rid;
END;$$;

CREATE FUNCTION public.list_event_talent_evidence(p_event uuid,p_after uuid DEFAULT NULL,p_limit integer DEFAULT 25)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid();result jsonb;
BEGIN
 IF NOT hyfe_private.stage_b_enabled('recruiting') OR NOT hyfe_private.approved_organizer() OR NOT EXISTS(SELECT 1 FROM public.events WHERE id=p_event AND owner_id=actor) OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'Evidence review unavailable' USING ERRCODE='42501';END IF;
 WITH selected AS (SELECT r.* FROM public.reviewed_talent_evidence r WHERE r.event_id=p_event AND (p_after IS NULL OR r.id>p_after) ORDER BY r.id LIMIT p_limit+1), page AS(SELECT * FROM selected ORDER BY id LIMIT p_limit)
 SELECT jsonb_build_object('items',coalesce(jsonb_agg(jsonb_build_object('id',r.id,'candidate_name',p.display_name,'event_title',e.title,'public_label',r.public_label,'submission_version',r.submission_version,'state',r.state,'version',r.version,'current',hyfe_private.reviewed_talent_current(r),'published_at',r.published_at,'reason',(SELECT h.reason FROM public.reviewed_talent_evidence_history h WHERE h.evidence_id=r.id AND h.version=r.version)) ORDER BY r.id),'[]'::jsonb),'next_after',CASE WHEN (SELECT count(*) FROM selected)>p_limit THEN (SELECT id FROM page ORDER BY id DESC LIMIT 1) END)
 INTO result FROM page r JOIN public.profiles p ON p.id=r.candidate_id JOIN public.events e ON e.id=r.event_id;
 RETURN result;
END;$$;

CREATE FUNCTION public.decide_talent_evidence(p_evidence uuid,p_version integer,p_action text,p_reason text DEFAULT '')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); r public.reviewed_talent_evidence%ROWTYPE; next_state text; clean text:=btrim(coalesce(p_reason,''));
BEGIN
 IF actor IS NULL OR NOT hyfe_private.adult_student() OR p_version IS NULL OR p_version<1 OR p_action IS NULL OR p_action NOT IN('publish','decline','withdraw') OR length(clean)>500 THEN RAISE EXCEPTION 'Evidence unavailable' USING ERRCODE='42501';END IF;
 SELECT * INTO r FROM public.reviewed_talent_evidence WHERE id=p_evidence FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Evidence unavailable' USING ERRCODE='42501';END IF;
 IF p_action='withdraw' THEN
  IF r.candidate_id<>actor THEN RAISE EXCEPTION 'Evidence unavailable' USING ERRCODE='42501';END IF;next_state:='withdrawn';
 ELSE
  PERFORM hyfe_private.require_stage_b('recruiting');
  IF NOT hyfe_private.approved_organizer() OR actor=r.candidate_id OR NOT EXISTS(SELECT 1 FROM public.events e WHERE e.id=r.event_id AND e.owner_id=actor) THEN RAISE EXCEPTION 'Independent event owner required' USING ERRCODE='42501';END IF;
  PERFORM 1 FROM public.submissions WHERE id=r.submission_id FOR SHARE;
  PERFORM hyfe_private.assert_new_relationship(actor,r.candidate_id);
  next_state:=CASE WHEN p_action='publish' THEN 'published' ELSE 'declined' END;
 END IF;
 IF r.version=p_version+1 AND r.state=next_state AND EXISTS(SELECT 1 FROM public.reviewed_talent_evidence_history h WHERE h.evidence_id=r.id AND h.version=r.version AND h.actor_id=actor AND h.reason=clean) THEN RETURN jsonb_build_object('state',r.state,'version',r.version);END IF;
 IF r.version<>p_version THEN RAISE EXCEPTION 'Evidence changed. Reload before deciding' USING ERRCODE='40001';END IF;
 IF NOT ((p_action='withdraw' AND r.state IN('pending','published')) OR (p_action IN('publish','decline') AND r.state='pending' AND clean<>'')) THEN RAISE EXCEPTION 'Decision unavailable or review note missing' USING ERRCODE='23514';END IF;
 IF p_action='publish' AND NOT hyfe_private.reviewed_talent_current(r) THEN RAISE EXCEPTION 'Published source changed; ask participant for a new request' USING ERRCODE='40001';END IF;
 UPDATE public.reviewed_talent_evidence SET state=next_state,version=version+1,published_at=CASE WHEN next_state='published' THEN now() ELSE published_at END WHERE id=r.id RETURNING * INTO r;
 INSERT INTO public.reviewed_talent_evidence_history VALUES(r.id,r.version,actor,r.state,clean,now());
 RETURN jsonb_build_object('state',r.state,'version',r.version);
END;$$;
REVOKE ALL ON FUNCTION hyfe_private.unjudged_talent_sources(uuid,uuid),hyfe_private.reviewed_talent_current(public.reviewed_talent_evidence),hyfe_private.talent_published_projects(uuid,uuid),public.my_reviewed_talent_evidence(),public.request_my_talent_evidence(uuid,integer,uuid,uuid,text),public.list_event_talent_evidence(uuid,uuid,integer),public.decide_talent_evidence(uuid,integer,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.my_reviewed_talent_evidence(),public.request_my_talent_evidence(uuid,integer,uuid,uuid,text),public.list_event_talent_evidence(uuid,uuid,integer),public.decide_talent_evidence(uuid,integer,text,text) TO authenticated;
COMMIT;
