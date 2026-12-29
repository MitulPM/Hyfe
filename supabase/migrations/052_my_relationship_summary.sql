-- Own-account export remains available even when new relationship work is
-- paused or a role is revoked. This is a bounded private summary, not access
-- to other accounts, confidential recruiter notes, or withdrawn talent.
BEGIN;
CREATE FUNCTION public.my_relationship_activity_summary()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); result jsonb;
BEGIN
 IF actor IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=actor) THEN
  RAISE EXCEPTION 'Account unavailable' USING ERRCODE='42501';
 END IF;
 SELECT jsonb_build_object(
  'per_section_limit',100,
  'skills',coalesce((SELECT to_jsonb(s.skills) FROM public.talent_skills s WHERE s.user_id=actor),'[]'::jsonb),
  'reviewed_evidence',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM (
    SELECT e.id,e.event_id,e.submission_id,e.submission_version,e.outcome_id,e.public_label,e.state,e.version,e.created_at,e.published_at
    FROM public.reviewed_talent_evidence e WHERE e.candidate_id=actor ORDER BY e.created_at DESC,e.id LIMIT 100) x),'[]'::jsonb),
  'interview_receipts',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM (
    SELECT i.id,CASE WHEN i.recruiter_id=actor THEN 'recruiter' ELSE 'candidate' END AS my_role,
      i.proposed_start,i.proposed_end,i.timezone,i.status,i.version,i.created_at,i.decided_at,
      CASE WHEN i.recruiter_id=actor THEN i.message END AS my_proposal
    FROM public.interview_requests i WHERE actor IN(i.recruiter_id,i.candidate_id) ORDER BY i.created_at DESC,i.id LIMIT 100) x),'[]'::jsonb),
  'my_interview_decisions',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM (
    SELECT t.request_id,t.version,t.from_status,t.to_status,t.action,t.reason,t.changed_at FROM public.interview_request_transitions t
    WHERE t.actor_id=actor AND EXISTS(SELECT 1 FROM public.interview_requests i WHERE i.id=t.request_id AND actor IN(i.recruiter_id,i.candidate_id))
    ORDER BY t.changed_at DESC,t.request_id,t.version LIMIT 100) x),'[]'::jsonb),
  'my_interview_outcomes',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM (
    SELECT o.interview_request_id,o.outcome,o.recorded_at FROM public.interview_outcomes o JOIN public.interview_requests i ON i.id=o.interview_request_id
    WHERE o.recorded_by=actor AND i.recruiter_id=actor ORDER BY o.recorded_at DESC,o.interview_request_id LIMIT 100) x),'[]'::jsonb),
  'sponsorship_receipts',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM (
    SELECT i.id,i.event_id,CASE WHEN i.sponsor_id=actor THEN 'sponsor' ELSE 'organizer' END AS my_role,
      i.status,i.version,i.created_at,i.updated_at,CASE WHEN i.sponsor_id=actor THEN i.initial_note END AS my_interest_note
    FROM public.sponsorship_interests i WHERE actor IN(i.sponsor_id,i.owner_id) ORDER BY i.created_at DESC,i.id LIMIT 100) x),'[]'::jsonb),
  'my_sponsorship_decisions',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM (
    SELECT t.interest_id,t.version,t.from_status,t.to_status,t.reason,t.recorded_at FROM public.sponsorship_interest_transitions t
    WHERE t.actor_id=actor AND EXISTS(SELECT 1 FROM public.sponsorship_interests i WHERE i.id=t.interest_id AND actor IN(i.owner_id,i.sponsor_id))
    ORDER BY t.recorded_at DESC,t.interest_id,t.version LIMIT 100) x),'[]'::jsonb),
  'my_sponsorship_messages',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM (
    SELECT m.id,m.interest_id,m.body,m.created_at FROM public.sponsorship_room_messages m WHERE m.sender_id=actor AND EXISTS(SELECT 1 FROM public.sponsorship_interests i WHERE i.id=m.interest_id AND actor IN(i.owner_id,i.sponsor_id)) ORDER BY m.created_at DESC,m.id LIMIT 100) x),'[]'::jsonb),
  'my_sponsorship_packages',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM (
    SELECT p.id,p.event_id,p.name,p.description,p.indicative_amount_minor,p.currency,p.active,p.version,p.created_at,p.updated_at FROM public.sponsorship_packages p WHERE p.created_by=actor ORDER BY p.created_at DESC,p.id LIMIT 100) x),'[]'::jsonb),
  'my_reported_spend',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM (
    SELECT s.id,s.event_id,s.interest_id,s.kind,s.amount_minor,s.currency,s.description,s.created_at FROM public.spend_ledger_entries s WHERE s.recorded_by=actor ORDER BY s.created_at DESC,s.id LIMIT 100) x),'[]'::jsonb),
  'my_reported_deliverables',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM (
    SELECT d.id,d.interest_id,d.title,d.description,d.due_on,d.status,d.version,d.created_at,d.updated_at FROM public.sponsorship_deliverables d JOIN public.sponsorship_interests i ON i.id=d.interest_id WHERE d.recorded_by=actor AND i.owner_id=actor ORDER BY d.created_at DESC,d.id LIMIT 100) x),'[]'::jsonb)
 ) INTO result;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.my_relationship_activity_summary() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.my_relationship_activity_summary() TO authenticated;
COMMIT;
