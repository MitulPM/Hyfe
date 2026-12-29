-- Extend the existing owner-only projection without changing its authorization,
-- previously returned metrics, or underlying event/identity records. Cohorts
-- partition current active records, never infer attendance or historical adoption.
BEGIN;
CREATE OR REPLACE FUNCTION public.my_event_operations_summary(p_event uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE result jsonb;
BEGIN
 IF NOT hyfe_private.approved_organizer() OR NOT EXISTS(SELECT 1 FROM public.events e WHERE e.id=p_event AND e.owner_id=auth.uid()) THEN
  RAISE EXCEPTION 'Event unavailable' USING ERRCODE='42501';
 END IF;
 WITH team_state AS (
  SELECT t.id,s.status project_status,
   CASE WHEN s.status='submitted' AND s.submitted_at>=s.created_at AND s.submitted_at<=now()
        THEN extract(epoch FROM s.submitted_at-s.created_at)::double precision END submit_seconds
  FROM public.teams t
  LEFT JOIN public.submissions s ON s.event_id=t.event_id AND s.team_id=t.id AND s.status IN('draft','submitted')
  WHERE t.event_id=p_event AND t.archived_at IS NULL
 ), participant_state AS (
  SELECT ts.id team_id,ts.project_status,
   CASE WHEN ts.id IS NOT NULL AND m.joined_at>=r.registered_at AND m.joined_at<=now()
        THEN extract(epoch FROM m.joined_at-r.registered_at)::double precision END join_seconds
  FROM public.registrations r
  LEFT JOIN public.team_members m ON m.event_id=r.event_id AND m.user_id=r.user_id AND m.left_at IS NULL
  LEFT JOIN team_state ts ON ts.id=m.team_id
  WHERE r.event_id=p_event AND r.status='registered'
 ), participants AS (
  SELECT count(*) active,count(*) FILTER(WHERE team_id IS NULL) without_team,
   count(*) FILTER(WHERE team_id IS NOT NULL AND project_status IS NULL) without_project,
   count(*) FILTER(WHERE project_status='draft') draft,
   count(*) FILTER(WHERE project_status='submitted') submitted,
   count(join_seconds) join_samples,
   percentile_cont(0.5) WITHIN GROUP(ORDER BY join_seconds) median_join_seconds
  FROM participant_state
 ), teams AS (
  SELECT count(*) active,count(*) FILTER(WHERE project_status IS NULL) without_project,
   count(*) FILTER(WHERE project_status='draft') draft,
   count(*) FILTER(WHERE project_status='submitted') submitted,
   count(submit_seconds) submission_samples,
   percentile_cont(0.5) WITHIN GROUP(ORDER BY submit_seconds) median_submission_seconds
  FROM team_state
 )
 SELECT jsonb_build_object(
 'registrations_active', participants.active,
 'registrations_cancelled',(SELECT count(*) FROM public.registrations WHERE event_id=p_event AND status='cancelled'),
 'participants_without_team',participants.without_team,
 'teams_active',teams.active,
 'projects_draft',(SELECT count(*) FROM public.submissions WHERE event_id=p_event AND status='draft'),
 'projects_submitted',(SELECT count(*) FROM public.submissions WHERE event_id=p_event AND status='submitted'),
 'projects_withdrawn',(SELECT count(*) FROM public.submissions WHERE event_id=p_event AND status='withdrawn'),
 'updates',(SELECT count(*) FROM public.event_announcements WHERE event_id=p_event),
 'workload',jsonb_build_object(
  'participants_without_project',participants.without_project,
  'participants_with_draft',participants.draft,
  'participants_with_submission',participants.submitted,
  'teams_without_project',teams.without_project,
  'teams_with_draft',teams.draft,
  'teams_with_submission',teams.submitted,
  'join_samples',participants.join_samples,
  'median_join_seconds',participants.median_join_seconds,
  'submission_samples',teams.submission_samples,
  'median_submission_seconds',teams.median_submission_seconds
 )) INTO result FROM participants CROSS JOIN teams;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.my_event_operations_summary(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.my_event_operations_summary(uuid) TO authenticated;
COMMIT;
