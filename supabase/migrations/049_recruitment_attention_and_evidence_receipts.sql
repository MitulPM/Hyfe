-- Actionable scoped pipeline, exact interval conflict guard and in-app
-- evidence receipts. No calendar availability, attendance or external claims.
BEGIN;
CREATE INDEX interview_recruiter_interval ON public.interview_requests(recruiter_id,proposed_start,id);
CREATE INDEX interview_candidate_interval ON public.interview_requests(candidate_id,proposed_start,id);
CREATE FUNCTION hyfe_private.hyfe_interview_conflict(p_id uuid,p_recruiter uuid,p_candidate uuid,p_start timestamptz,p_end timestamptz)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT EXISTS(SELECT 1 FROM public.interview_requests i WHERE i.id<>p_id AND i.status='scheduled'
   AND (i.recruiter_id=p_recruiter OR i.candidate_id=p_candidate)
   AND i.proposed_start<p_end AND i.proposed_end>p_start)
$$;
REVOKE ALL ON FUNCTION hyfe_private.hyfe_interview_conflict(uuid,uuid,uuid,timestamptz,timestamptz) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.decide_my_interview(p_request uuid,p_version integer,p_action text,p_reason text DEFAULT '') RETURNS jsonb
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
  IF hyfe_private.hyfe_interview_conflict(ir.id,ir.recruiter_id,ir.candidate_id,ir.proposed_start,ir.proposed_end) THEN RAISE EXCEPTION 'This interval conflicts with another accepted Hyfe interview. Choose a different proposal.' USING ERRCODE='23514';END IF;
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


CREATE FUNCTION public.list_my_interview_queue(p_filter text,p_after_start timestamptz,p_after_id uuid,p_limit integer,p_request uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); recruiter boolean:=hyfe_private.active_role('recruiter'); result jsonb; ascending_order boolean:=p_filter='upcoming';
BEGIN
 IF actor IS NULL OR (NOT recruiter AND NOT hyfe_private.adult_student()) THEN RAISE EXCEPTION 'Interview unavailable' USING ERRCODE='42501';END IF;
 IF p_filter IS NULL OR p_filter NOT IN('all','attention','upcoming','waiting','history') OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 50
 OR (p_after_start IS NULL)<>(p_after_id IS NULL) THEN RAISE EXCEPTION 'Invalid interview queue' USING ERRCODE='22023';END IF;
 WITH owned AS (
  SELECT i.*,i.status='proposed' AND i.proposed_start<=now() expired,
   (i.status='proposed' AND (NOT recruiter OR i.proposed_start<=now())) OR (recruiter AND i.status='scheduled' AND i.proposed_end<=now()) attention,
   i.status='scheduled' AND i.proposed_end>now() upcoming,
   i.status='proposed' AND i.proposed_start>now() waiting,
   i.status IN('declined','cancelled','completed') historical
  FROM public.interview_requests i WHERE (recruiter AND i.recruiter_id=actor) OR (NOT recruiter AND i.candidate_id=actor)
 ), selected AS (
  SELECT * FROM owned i WHERE (p_request IS NOT NULL AND i.id=p_request) OR
   (p_request IS NULL AND (p_filter='all' OR p_filter='attention' AND attention OR p_filter='upcoming' AND upcoming OR p_filter='waiting' AND waiting OR p_filter='history' AND historical)
    AND (p_after_start IS NULL OR CASE WHEN ascending_order THEN (i.proposed_start,i.id)>(p_after_start,p_after_id) ELSE (i.proposed_start,i.id)<(p_after_start,p_after_id) END))
  ORDER BY CASE WHEN ascending_order THEN proposed_start END ASC, CASE WHEN ascending_order THEN id END ASC, proposed_start DESC,id DESC LIMIT p_limit+1
 ), page AS (
  SELECT * FROM selected ORDER BY CASE WHEN ascending_order THEN proposed_start END ASC,CASE WHEN ascending_order THEN id END ASC,proposed_start DESC,id DESC LIMIT p_limit
 ), projected AS (
 SELECT i.*,CASE WHEN recruiter THEN hyfe_private.stage_b_enabled('recruiting') AND hyfe_private.talent_candidate_available(actor,i.candidate_id,false) ELSE false END visible_candidate,
 CASE WHEN NOT recruiter AND i.status='proposed' AND i.proposed_start>now() AND hyfe_private.stage_b_enabled('recruiting') AND hyfe_private.talent_candidate_available(i.recruiter_id,i.candidate_id,true) THEN hyfe_private.hyfe_interview_conflict(i.id,i.recruiter_id,i.candidate_id,i.proposed_start,i.proposed_end) ELSE false END conflict
 FROM page i
 )
 SELECT jsonb_build_object('items',coalesce(jsonb_agg(jsonb_build_object('id',i.id,'version',i.version,'status',i.status,'proposed_start',i.proposed_start,'proposed_end',i.proposed_end,'timezone',i.timezone,'message',i.message,'created_at',i.created_at,'expired',i.expired,'conflict',i.conflict,
 'counterpart',CASE WHEN recruiter THEN CASE WHEN i.visible_candidate THEN (SELECT display_name FROM public.profiles WHERE id=i.candidate_id) ELSE 'Participant (profile unavailable)' END ELSE i.recruiter_label END,
 'candidate_id',CASE WHEN recruiter AND i.visible_candidate THEN i.candidate_id END,
 'can_accept',NOT recruiter AND i.status='proposed' AND NOT i.expired AND NOT i.conflict AND hyfe_private.stage_b_enabled('recruiting') AND hyfe_private.talent_candidate_available(i.recruiter_id,i.candidate_id,true),
 'can_complete',recruiter AND i.status='scheduled' AND i.proposed_end<=now() AND hyfe_private.stage_b_enabled('recruiting') AND NOT EXISTS(SELECT 1 FROM public.account_suspensions a WHERE a.suspended AND a.user_id IN(i.recruiter_id,i.candidate_id)) AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE (b.blocker_id=i.recruiter_id AND b.blocked_id=i.candidate_id) OR (b.blocked_id=i.recruiter_id AND b.blocker_id=i.candidate_id)),
 'outcome',CASE WHEN recruiter THEN (SELECT o.outcome FROM public.interview_outcomes o WHERE o.interview_request_id=i.id) END,
 'history',(SELECT jsonb_agg(jsonb_build_object('version',t.version,'from_status',t.from_status,'to_status',t.to_status,'changed_at',t.changed_at,'action',t.action,'reason',CASE WHEN t.action<>'complete' THEN t.reason END) ORDER BY t.version) FROM public.interview_request_transitions t WHERE t.request_id=i.id)
 ) ORDER BY CASE WHEN ascending_order THEN i.proposed_start END ASC, CASE WHEN ascending_order THEN i.id END ASC,i.proposed_start DESC,i.id DESC),'[]'::jsonb),
 'counts',(SELECT jsonb_build_object('all',count(*),'attention',count(*) FILTER(WHERE attention),'upcoming',count(*) FILTER(WHERE upcoming),'waiting',count(*) FILTER(WHERE waiting),'history',count(*) FILTER(WHERE historical)) FROM owned),
 'next_after',CASE WHEN (SELECT count(*) FROM selected)>p_limit THEN (SELECT jsonb_build_object('id',id,'start',proposed_start) FROM page ORDER BY CASE WHEN ascending_order THEN proposed_start END DESC,CASE WHEN ascending_order THEN id END DESC,proposed_start ASC,id ASC LIMIT 1) END)
 INTO result FROM projected i;
 RETURN result;
END;$$;
REVOKE ALL ON FUNCTION public.list_my_interview_queue(text,timestamptz,uuid,integer,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.list_my_interview_queue(text,timestamptz,uuid,integer,uuid) TO authenticated;

-- Operator-independent in-app notices from immutable transition receipts.
-- Replay of an already-recorded decision inserts no history, hence no notice.
ALTER TABLE public.notifications DROP CONSTRAINT notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK(type IN(
 'invite_received','invite_accepted','invite_declined','team_created','team_member_joined','submission_submitted','announcement',
 'interview_requested','interview_response','sponsor_interest','event_cancelled','talent_evidence_requested','talent_evidence_decided'));
CREATE FUNCTION hyfe_private.notify_reviewed_talent_evidence() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE r public.reviewed_talent_evidence%ROWTYPE; recipient uuid;
BEGIN
 SELECT * INTO r FROM public.reviewed_talent_evidence WHERE id=NEW.evidence_id;
 IF NOT FOUND THEN RETURN NEW;END IF;
 IF NEW.state='pending' THEN
  SELECT owner_id INTO recipient FROM public.events WHERE id=r.event_id;
  INSERT INTO public.notifications(user_id,type,resource_type,resource_id,dedupe_key) VALUES(recipient,'talent_evidence_requested','talent_evidence_review',r.event_id::text,'talent-evidence:'||r.id::text||':'||NEW.version);
 ELSIF NEW.state IN('published','declined') THEN
  INSERT INTO public.notifications(user_id,type,resource_type,resource_id,dedupe_key) VALUES(r.candidate_id,'talent_evidence_decided','talent_evidence',r.id::text,'talent-evidence:'||r.id::text||':'||NEW.version);
 END IF;
 RETURN NEW;
END;$$;
CREATE TRIGGER reviewed_talent_evidence_notice AFTER INSERT ON public.reviewed_talent_evidence_history FOR EACH ROW EXECUTE FUNCTION hyfe_private.notify_reviewed_talent_evidence();
REVOKE ALL ON FUNCTION hyfe_private.notify_reviewed_talent_evidence() FROM PUBLIC,anon,authenticated;

-- Exact own focus supports outreach receipt links even beyond the recent
-- history cap. Other participants and anonymous actors receive no record.
CREATE FUNCTION public.my_reviewed_talent_evidence_focus(p_focus uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); result jsonb;
BEGIN
 IF NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant required' USING ERRCODE='42501';END IF;
 SELECT jsonb_build_object('id',r.id,'event_title',e.title,'submission_id',r.submission_id,'submission_version',r.submission_version,'public_label',r.public_label,'state',r.state,'version',r.version,'current',hyfe_private.reviewed_talent_current(r),'published_at',r.published_at,'reason',(SELECT h.reason FROM public.reviewed_talent_evidence_history h WHERE h.evidence_id=r.id AND h.version=r.version)) INTO result
 FROM public.reviewed_talent_evidence r JOIN public.events e ON e.id=r.event_id WHERE r.id=p_focus AND r.candidate_id=actor;
 RETURN result;
END;$$;
REVOKE ALL ON FUNCTION public.my_reviewed_talent_evidence_focus(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.my_reviewed_talent_evidence_focus(uuid) TO authenticated;
CREATE FUNCTION public.list_event_talent_evidence_queue(p_event uuid,p_after uuid,p_limit integer,p_pending boolean)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid();result jsonb;
BEGIN
 IF NOT hyfe_private.stage_b_enabled('recruiting') OR NOT hyfe_private.approved_organizer() OR NOT EXISTS(SELECT 1 FROM public.events WHERE id=p_event AND owner_id=actor) OR p_pending IS NULL OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'Evidence review unavailable' USING ERRCODE='42501';END IF;
 WITH selected AS (SELECT r.* FROM public.reviewed_talent_evidence r WHERE r.event_id=p_event AND (NOT p_pending OR r.state='pending') AND (p_after IS NULL OR r.id>p_after) ORDER BY r.id LIMIT p_limit+1), page AS(SELECT * FROM selected ORDER BY id LIMIT p_limit)
 SELECT jsonb_build_object('items',coalesce(jsonb_agg(jsonb_build_object('id',r.id,'candidate_name',p.display_name,'event_title',e.title,'public_label',r.public_label,'submission_version',r.submission_version,'state',r.state,'version',r.version,'current',hyfe_private.reviewed_talent_current(r),'published_at',r.published_at,'reason',(SELECT h.reason FROM public.reviewed_talent_evidence_history h WHERE h.evidence_id=r.id AND h.version=r.version)) ORDER BY r.id),'[]'::jsonb),'next_after',CASE WHEN (SELECT count(*) FROM selected)>p_limit THEN (SELECT id FROM page ORDER BY id DESC LIMIT 1) END)
 INTO result FROM page r JOIN public.profiles p ON p.id=r.candidate_id JOIN public.events e ON e.id=r.event_id;
 RETURN result;
END;$$;

REVOKE ALL ON FUNCTION public.list_event_talent_evidence_queue(uuid,uuid,integer,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.list_event_talent_evidence_queue(uuid,uuid,integer,boolean) TO authenticated;
COMMIT;
