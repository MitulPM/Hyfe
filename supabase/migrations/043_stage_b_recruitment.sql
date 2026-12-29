-- Consent-scoped recruiter vertical. No grants to raw relationship tables.
-- The 042 relationship gate defaults to false; these RPCs do not activate it.
BEGIN;
CREATE TABLE public.talent_skills(
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id),
 skills text[] NOT NULL DEFAULT '{}' CHECK(cardinality(skills)<=12 AND array_position(skills,NULL) IS NULL),
 updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.shortlists(
 recruiter_id uuid NOT NULL REFERENCES public.profiles(id),
 candidate_id uuid NOT NULL REFERENCES public.profiles(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(recruiter_id,candidate_id),CHECK(recruiter_id<>candidate_id));
CREATE TABLE public.interview_requests(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 recruiter_id uuid NOT NULL REFERENCES public.profiles(id),
 candidate_id uuid NOT NULL REFERENCES public.profiles(id),
 request_key uuid NOT NULL,
 recruiter_label text NOT NULL CHECK(length(recruiter_label) BETWEEN 1 AND 200),
 proposed_start timestamptz NOT NULL,
 proposed_end timestamptz NOT NULL,
 timezone text NOT NULL CHECK(length(timezone) BETWEEN 1 AND 80),
 message text NOT NULL DEFAULT '' CHECK(length(message)<=500),
 status text NOT NULL DEFAULT 'proposed' CHECK(status IN('proposed','scheduled','declined','cancelled','completed')),
 version integer NOT NULL DEFAULT 1 CHECK(version>0),
 created_at timestamptz NOT NULL DEFAULT now(),
 decided_at timestamptz,
 UNIQUE(recruiter_id,request_key),
 CHECK(recruiter_id<>candidate_id), CHECK(proposed_end>proposed_start));
CREATE UNIQUE INDEX interview_one_active ON public.interview_requests(recruiter_id,candidate_id) WHERE status IN('proposed','scheduled');
CREATE INDEX interview_candidate_history ON public.interview_requests(candidate_id,created_at DESC,id);
CREATE INDEX interview_recruiter_history ON public.interview_requests(recruiter_id,created_at DESC,id);
CREATE TABLE public.interview_request_transitions(
 request_id uuid NOT NULL REFERENCES public.interview_requests(id),
 version integer NOT NULL,
 actor_id uuid NOT NULL REFERENCES public.profiles(id),
 from_status text,
 to_status text NOT NULL CHECK(to_status IN('proposed','scheduled','declined','cancelled','completed')),
 action text NOT NULL CHECK(action IN('propose','accept','decline','cancel','complete')),
 reason text NOT NULL DEFAULT '' CHECK(length(reason)<=500),
 changed_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(request_id,version));
CREATE TABLE public.interview_outcomes(
 interview_request_id uuid PRIMARY KEY REFERENCES public.interview_requests(id),
 recorded_by uuid NOT NULL REFERENCES public.profiles(id),
 outcome text NOT NULL CHECK(length(btrim(outcome)) BETWEEN 1 AND 500),
 recorded_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.talent_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shortlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_request_transitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_outcomes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.talent_skills,public.shortlists,public.interview_requests,public.interview_request_transitions,public.interview_outcomes FROM PUBLIC,anon,authenticated;

-- Only titles in the current explicitly published judged result, with proof
-- of membership and registration at submission, not private submission links,
-- scores, identities of teammates or draft metadata. Unjudged aggregate
-- reports contain no public per-project evidence and are not promoted here.
CREATE FUNCTION hyfe_private.talent_published_projects(p_candidate uuid,p_event uuid DEFAULT NULL)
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
$$;

CREATE FUNCTION hyfe_private.talent_candidate_available(p_recruiter uuid,p_candidate uuid,p_contact boolean)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT p_recruiter IS NOT NULL AND p_candidate IS NOT NULL AND p_recruiter<>p_candidate AND
 EXISTS(SELECT 1 FROM public.profiles p JOIN public.adult_attestations a ON a.user_id=p.id AND a.adult_confirmed AND a.policy_version='adult-18-v1'
 JOIN public.role_grants g ON g.user_id=p.id AND g.role='recruiter' AND g.revoked_at IS NULL WHERE p.id=p_recruiter AND p.identity_kind='recruiter')
 AND EXISTS(SELECT 1 FROM public.profiles p JOIN public.adult_attestations a ON a.user_id=p.id AND a.adult_confirmed AND a.policy_version='adult-18-v1'
 JOIN public.privacy_settings v ON v.user_id=p.id AND v.talent_visible AND (NOT p_contact OR v.recruiter_contact_consent)
 WHERE p.id=p_candidate AND p.identity_kind IN('student','organizer')
 AND EXISTS(SELECT 1 FROM public.consent_events ce WHERE ce.user_id=p_candidate AND ce.purpose='talent_visibility' AND ce.granted)
 AND (NOT p_contact OR EXISTS(SELECT 1 FROM public.consent_events ce WHERE ce.user_id=p_candidate AND ce.purpose='recruiter_contact' AND ce.granted)))
 AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE (b.blocker_id=p_recruiter AND b.blocked_id=p_candidate) OR (b.blocked_id=p_recruiter AND b.blocker_id=p_candidate))
 AND NOT EXISTS(SELECT 1 FROM public.account_suspensions a WHERE a.user_id IN(p_recruiter,p_candidate) AND a.suspended)
 AND EXISTS(SELECT 1 FROM hyfe_private.talent_published_projects(p_candidate,NULL))
$$;
REVOKE ALL ON FUNCTION hyfe_private.talent_published_projects(uuid,uuid),hyfe_private.talent_candidate_available(uuid,uuid,boolean) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.my_talent_skills() RETURNS text[]
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT CASE WHEN hyfe_private.adult_student() THEN coalesce((SELECT s.skills FROM public.talent_skills s WHERE s.user_id=auth.uid()),'{}'::text[]) ELSE '{}'::text[] END
$$;
CREATE FUNCTION public.save_my_talent_skills(p_skills text[]) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE clean text[];
BEGIN
 IF NOT hyfe_private.adult_student() OR p_skills IS NULL OR cardinality(p_skills)>12 OR array_position(p_skills,NULL) IS NOT NULL
 OR EXISTS(SELECT 1 FROM unnest(p_skills) x WHERE length(btrim(x)) NOT BETWEEN 1 AND 32) THEN RAISE EXCEPTION 'Choose up to 12 skill labels, each 1–32 characters' USING ERRCODE='22023'; END IF;
 PERFORM hyfe_private.require_stage_b('recruiting');
 PERFORM hyfe_private.assert_account_interaction(auth.uid());
 SELECT coalesce(array_agg(x ORDER BY x),'{}'::text[]) INTO clean FROM (SELECT min(btrim(v)) x FROM unnest(p_skills) v GROUP BY lower(btrim(v))) labels;
 INSERT INTO public.talent_skills(user_id,skills) VALUES(auth.uid(),clean) ON CONFLICT(user_id) DO UPDATE SET skills=excluded.skills,updated_at=now();
 RETURN true;
END; $$;

-- Search is literal, event-scoped where requested, filtered before a bounded
-- deterministic ID cursor. No private table access, total directory export or
-- global score. The same projection powers detail and shortlist views.
CREATE FUNCTION public.list_recruiter_talent(p_query text DEFAULT '',p_event uuid DEFAULT NULL,p_after uuid DEFAULT NULL,p_limit integer DEFAULT 12,p_shortlisted boolean DEFAULT false,p_candidate uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); result jsonb;
BEGIN
 IF NOT hyfe_private.stage_b_enabled('recruiting') OR NOT hyfe_private.active_role('recruiter') OR EXISTS(SELECT 1 FROM public.account_suspensions s WHERE s.user_id=actor AND s.suspended)
 THEN RAISE EXCEPTION 'Recruitment unavailable' USING ERRCODE='42501'; END IF;
 IF p_query IS NULL OR length(p_query)>160 OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 25 OR p_shortlisted IS NULL THEN RAISE EXCEPTION 'Invalid search' USING ERRCODE='22023'; END IF;
 WITH filtered AS (
  SELECT p.id,p.display_name,coalesce(p.headline,'') headline,coalesce(sk.skills,'{}'::text[]) skills,
   hyfe_private.talent_candidate_available(actor,p.id,true) contact_allowed,
   EXISTS(SELECT 1 FROM public.shortlists sl WHERE sl.recruiter_id=actor AND sl.candidate_id=p.id) shortlisted
  FROM public.profiles p LEFT JOIN public.talent_skills sk ON sk.user_id=p.id
  WHERE (p_candidate IS NULL OR p.id=p_candidate) AND (p_after IS NULL OR p.id>p_after)
   AND hyfe_private.talent_candidate_available(actor,p.id,false)
   AND (NOT p_shortlisted OR EXISTS(SELECT 1 FROM public.shortlists sl WHERE sl.recruiter_id=actor AND sl.candidate_id=p.id))
   AND EXISTS(SELECT 1 FROM hyfe_private.talent_published_projects(p.id,p_event))
   AND (btrim(p_query)='' OR strpos(lower(p.display_name||' '||coalesce(p.headline,'')||' '||coalesce(array_to_string(sk.skills,' '),'')),lower(btrim(p_query)))>0
        OR EXISTS(SELECT 1 FROM hyfe_private.talent_published_projects(p.id,p_event) ev WHERE strpos(lower(ev.event_title||' '||ev.project_title),lower(btrim(p_query)))>0))
  ORDER BY p.id LIMIT p_limit+1
 ), page AS (SELECT * FROM filtered ORDER BY id LIMIT p_limit)
 SELECT jsonb_build_object('items',coalesce(jsonb_agg(jsonb_build_object('id',p.id,'display_name',p.display_name,'headline',p.headline,'skills',p.skills,'contact_allowed',p.contact_allowed,'shortlisted',p.shortlisted,'projects',
    coalesce((SELECT jsonb_agg(to_jsonb(ev) ORDER BY ev.published_at DESC,ev.event_id,ev.project_title) FROM
     (SELECT * FROM hyfe_private.talent_published_projects(p.id,p_event) ORDER BY published_at DESC,event_id,project_title LIMIT 8) ev),'[]'::jsonb)) ORDER BY p.id),'[]'::jsonb),
  'next_after',CASE WHEN (SELECT count(*) FROM filtered)>p_limit THEN (SELECT id FROM page ORDER BY id DESC LIMIT 1) END)
 INTO result FROM page p;
 RETURN result;
END; $$;
CREATE FUNCTION public.set_my_shortlist(p_candidate uuid,p_saved boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid();
BEGIN
 IF NOT hyfe_private.active_role('recruiter') OR p_candidate IS NULL OR p_saved IS NULL THEN RAISE EXCEPTION 'Recruitment unavailable' USING ERRCODE='42501'; END IF;
 IF NOT p_saved THEN DELETE FROM public.shortlists WHERE recruiter_id=actor AND candidate_id=p_candidate; RETURN false; END IF;
 PERFORM hyfe_private.require_stage_b('recruiting');
 -- Shared ordered profile locks serialize withdrawal with a new request.
 PERFORM hyfe_private.assert_new_relationship(actor,p_candidate);
 IF NOT hyfe_private.talent_candidate_available(actor,p_candidate,false) THEN RAISE EXCEPTION 'Candidate unavailable' USING ERRCODE='42501'; END IF;
 INSERT INTO public.shortlists VALUES(actor,p_candidate,now()) ON CONFLICT DO NOTHING;
 RETURN true;
END; $$;

CREATE FUNCTION public.propose_my_interview(p_candidate uuid,p_key uuid,p_start timestamptz,p_end timestamptz,p_timezone text,p_message text DEFAULT '') RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); prior public.interview_requests%ROWTYPE; rid uuid; label text;
BEGIN
 IF NOT hyfe_private.active_role('recruiter') OR p_candidate IS NULL OR p_key IS NULL OR p_start IS NULL OR p_end IS NULL OR p_end<=p_start OR p_end>p_start+interval '24 hours'
 OR p_timezone IS NULL OR length(p_timezone)>80 OR NOT EXISTS(SELECT 1 FROM pg_timezone_names WHERE name=p_timezone) OR length(coalesce(p_message,''))>500
 THEN RAISE EXCEPTION 'Invalid interview proposal' USING ERRCODE='22023'; END IF;
 PERFORM hyfe_private.require_stage_b('recruiting');
 PERFORM hyfe_private.assert_new_relationship(actor,p_candidate);
 IF NOT hyfe_private.talent_candidate_available(actor,p_candidate,true) THEN RAISE EXCEPTION 'Candidate unavailable for contact' USING ERRCODE='42501'; END IF;
 SELECT * INTO prior FROM public.interview_requests WHERE recruiter_id=actor AND request_key=p_key;
 IF FOUND THEN
  IF prior.candidate_id<>p_candidate OR prior.proposed_start<>p_start OR prior.proposed_end<>p_end OR prior.timezone<>p_timezone OR prior.message<>btrim(coalesce(p_message,'')) THEN RAISE EXCEPTION 'Request key used for different details' USING ERRCODE='40001'; END IF;
  RETURN prior.id;
 END IF;
 IF p_start<=now() THEN RAISE EXCEPTION 'Choose a future interview start' USING ERRCODE='22023'; END IF;
 IF EXISTS(SELECT 1 FROM public.interview_requests WHERE recruiter_id=actor AND candidate_id=p_candidate AND status IN('proposed','scheduled')) THEN RAISE EXCEPTION 'An active interview request already exists' USING ERRCODE='23505'; END IF;
 IF (SELECT count(*) FROM public.interview_requests WHERE recruiter_id=actor AND created_at>now()-interval '1 hour')>=10 THEN RAISE EXCEPTION 'Too many interview proposals. Try again later' USING ERRCODE='23514'; END IF;
 SELECT left(btrim(company_name),200) INTO label FROM public.recruiter_profiles WHERE user_id=actor;
 INSERT INTO public.interview_requests(recruiter_id,candidate_id,request_key,recruiter_label,proposed_start,proposed_end,timezone,message)
 VALUES(actor,p_candidate,p_key,coalesce(nullif(label,''),'Approved recruiter'),p_start,p_end,p_timezone,btrim(coalesce(p_message,''))) RETURNING id INTO rid;
 INSERT INTO public.interview_request_transitions(request_id,version,actor_id,from_status,to_status,action) VALUES(rid,1,actor,NULL,'proposed','propose');
 INSERT INTO public.notifications(user_id,type,resource_type,resource_id,dedupe_key) VALUES(p_candidate,'interview_requested','interview_request',rid::text,'interview:'||rid::text||':1');
 RETURN rid;
END; $$;

-- Exact transition retries require the same actor, action, reason and prior
-- version. A different or intervening decision conflicts instead of rewriting.
CREATE FUNCTION public.decide_my_interview(p_request uuid,p_version integer,p_action text,p_reason text DEFAULT '') RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); ir public.interview_requests%ROWTYPE; before_status text; next_status text; cleaned text:=btrim(coalesce(p_reason,'')); recipient uuid;
BEGIN
 IF actor IS NULL OR NOT hyfe_private.adult_attested() OR p_version IS NULL OR p_version<1 OR p_action IS NULL OR p_action NOT IN('accept','decline','cancel','complete') OR length(cleaned)>500 THEN RAISE EXCEPTION 'Interview unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO ir FROM public.interview_requests WHERE id=p_request FOR UPDATE;
 IF NOT FOUND OR actor NOT IN(ir.recruiter_id,ir.candidate_id) OR (actor=ir.recruiter_id AND NOT hyfe_private.active_role('recruiter') AND p_action<>'cancel')
 OR (actor=ir.candidate_id AND NOT hyfe_private.adult_student())
 OR (p_action IN('accept','decline') AND actor<>ir.candidate_id) OR (p_action='complete' AND actor<>ir.recruiter_id)
 THEN RAISE EXCEPTION 'Interview unavailable' USING ERRCODE='42501'; END IF;
 IF ir.version=p_version+1 AND EXISTS(SELECT 1 FROM public.interview_request_transitions t WHERE t.request_id=ir.id AND t.version=ir.version AND t.actor_id=actor AND t.action=p_action AND t.reason=cleaned)
 THEN RETURN jsonb_build_object('status',ir.status,'version',ir.version); END IF;
 IF ir.version<>p_version THEN RAISE EXCEPTION 'Interview changed. Reload' USING ERRCODE='40001'; END IF;
 before_status:=ir.status;
 IF p_action='accept' AND ir.status='proposed' THEN
  PERFORM hyfe_private.require_stage_b('recruiting');
  PERFORM hyfe_private.assert_new_relationship(ir.recruiter_id,ir.candidate_id);
  IF ir.proposed_start<=now() OR NOT hyfe_private.talent_candidate_available(ir.recruiter_id,ir.candidate_id,true) THEN RAISE EXCEPTION 'Proposal unavailable' USING ERRCODE='42501'; END IF;
  next_status:='scheduled';
 ELSIF p_action='decline' AND ir.status='proposed' THEN next_status:='declined';
 ELSIF p_action='cancel' AND ir.status IN('proposed','scheduled') AND length(cleaned)>0 THEN next_status:='cancelled';
 ELSIF p_action='complete' AND ir.status='scheduled' AND ir.proposed_end<=now() AND length(cleaned)>0 THEN
  PERFORM hyfe_private.require_stage_b('recruiting');
  PERFORM hyfe_private.assert_new_relationship(ir.recruiter_id,ir.candidate_id);
  INSERT INTO public.interview_outcomes(interview_request_id,recorded_by,outcome) VALUES(ir.id,actor,cleaned);
  next_status:='completed';
 ELSE RAISE EXCEPTION 'Decision unavailable or missing required reason' USING ERRCODE='23514'; END IF;
 UPDATE public.interview_requests SET status=next_status,version=version+1,decided_at=now() WHERE id=ir.id RETURNING * INTO ir;
 INSERT INTO public.interview_request_transitions(request_id,version,actor_id,from_status,to_status,action,reason) VALUES(ir.id,ir.version,actor,before_status,next_status,p_action,cleaned);
 recipient:=CASE WHEN actor=ir.recruiter_id THEN ir.candidate_id ELSE ir.recruiter_id END;
 INSERT INTO public.notifications(user_id,type,resource_type,resource_id,dedupe_key) VALUES(recipient,'interview_response','interview_request',ir.id::text,'interview:'||ir.id::text||':'||ir.version);
 RETURN jsonb_build_object('status',ir.status,'version',ir.version);
END; $$;

-- Historical counterpart labels are minimized after withdrawal; current
-- directory membership is rechecked every read. Only a recruiter's own
-- outcome note is displayed. No direct profile or contact details.
CREATE FUNCTION public.list_my_interview_requests(p_after uuid DEFAULT NULL,p_limit integer DEFAULT 25,p_request uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); recruiter boolean:=hyfe_private.active_role('recruiter'); result jsonb;
BEGIN
 IF actor IS NULL OR (NOT recruiter AND NOT hyfe_private.adult_student()) THEN RAISE EXCEPTION 'Interview unavailable' USING ERRCODE='42501'; END IF;
 IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'Invalid history page' USING ERRCODE='22023'; END IF;
 WITH selected AS (
 SELECT i.* FROM public.interview_requests i
 WHERE ((recruiter AND i.recruiter_id=actor) OR (NOT recruiter AND i.candidate_id=actor)) AND (p_after IS NULL OR i.id>p_after) AND (p_request IS NULL OR i.id=p_request)
 ORDER BY i.id LIMIT p_limit+1
 ), page AS (SELECT * FROM selected ORDER BY id LIMIT p_limit)
 SELECT jsonb_build_object('items',coalesce(jsonb_agg(jsonb_build_object('id',i.id,'version',i.version,'status',i.status,'proposed_start',i.proposed_start,'proposed_end',i.proposed_end,'timezone',i.timezone,'message',i.message,'created_at',i.created_at,
  'counterpart',CASE WHEN recruiter THEN CASE WHEN hyfe_private.stage_b_enabled('recruiting') AND hyfe_private.talent_candidate_available(actor,i.candidate_id,false) THEN (SELECT display_name FROM public.profiles WHERE id=i.candidate_id) ELSE 'Participant (profile unavailable)' END ELSE i.recruiter_label END,
  'candidate_id',CASE WHEN recruiter AND hyfe_private.stage_b_enabled('recruiting') AND hyfe_private.talent_candidate_available(actor,i.candidate_id,false) THEN i.candidate_id END,
  'can_accept',NOT recruiter AND i.status='proposed' AND i.proposed_start>now() AND hyfe_private.stage_b_enabled('recruiting') AND hyfe_private.talent_candidate_available(i.recruiter_id,i.candidate_id,true),
  'can_complete',recruiter AND i.status='scheduled' AND i.proposed_end<=now() AND hyfe_private.stage_b_enabled('recruiting') AND NOT EXISTS(SELECT 1 FROM public.account_suspensions x WHERE x.user_id IN(i.recruiter_id,i.candidate_id) AND x.suspended) AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE (b.blocker_id=i.recruiter_id AND b.blocked_id=i.candidate_id) OR (b.blocked_id=i.recruiter_id AND b.blocker_id=i.candidate_id)),
  'outcome',CASE WHEN recruiter THEN (SELECT o.outcome FROM public.interview_outcomes o WHERE o.interview_request_id=i.id) END,
  'history',(SELECT jsonb_agg(jsonb_build_object('version',t.version,'from_status',t.from_status,'to_status',t.to_status,'changed_at',t.changed_at,'action',t.action,'reason',CASE WHEN t.action<>'complete' THEN t.reason END) ORDER BY t.version) FROM public.interview_request_transitions t WHERE t.request_id=i.id)
 ) ORDER BY i.id),'[]'::jsonb),'next_after',CASE WHEN (SELECT count(*) FROM selected)>p_limit THEN (SELECT id FROM page ORDER BY id DESC LIMIT 1) END)
 INTO result FROM page i;
 RETURN result;
END; $$;

CREATE FUNCTION public.block_my_interview_counterpart(p_request uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); ir public.interview_requests%ROWTYPE; other_id uuid;
BEGIN
 IF actor IS NULL OR NOT hyfe_private.adult_attested() THEN RAISE EXCEPTION 'Interview unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO ir FROM public.interview_requests WHERE id=p_request;
 IF NOT FOUND OR actor NOT IN(ir.recruiter_id,ir.candidate_id) THEN RAISE EXCEPTION 'Interview unavailable' USING ERRCODE='42501'; END IF;
 other_id:=CASE WHEN actor=ir.recruiter_id THEN ir.candidate_id ELSE ir.recruiter_id END;
 -- Blocking is protective and remains possible when access is paused/revoked.
 PERFORM 1 FROM public.profiles WHERE id IN(actor,other_id) ORDER BY id FOR NO KEY UPDATE;
 INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES(actor,other_id) ON CONFLICT DO NOTHING;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.my_talent_skills(),public.save_my_talent_skills(text[]),public.list_recruiter_talent(text,uuid,uuid,integer,boolean,uuid),public.set_my_shortlist(uuid,boolean),public.propose_my_interview(uuid,uuid,timestamptz,timestamptz,text,text),public.decide_my_interview(uuid,integer,text,text),public.list_my_interview_requests(uuid,integer,uuid),public.block_my_interview_counterpart(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.my_talent_skills(),public.save_my_talent_skills(text[]),public.list_recruiter_talent(text,uuid,uuid,integer,boolean,uuid),public.set_my_shortlist(uuid,boolean),public.propose_my_interview(uuid,uuid,timestamptz,timestamptz,text,text),public.decide_my_interview(uuid,integer,text,text),public.list_my_interview_requests(uuid,integer,uuid),public.block_my_interview_counterpart(uuid) TO authenticated;
COMMIT;
