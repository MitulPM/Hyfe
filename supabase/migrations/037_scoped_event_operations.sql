-- Operational organizer projections. Keep participant profile RLS unchanged:
-- event owners see exact rows needed to coordinate their own event, not a
-- browsable identity/email directory. Both aggregates and page rows are scoped.
BEGIN;
CREATE FUNCTION public.my_event_operations_summary(p_event uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE result jsonb;
BEGIN
 IF NOT hyfe_private.approved_organizer() OR NOT EXISTS(SELECT 1 FROM public.events e WHERE e.id=p_event AND e.owner_id=auth.uid()) THEN
  RAISE EXCEPTION 'Event unavailable' USING ERRCODE='42501';
 END IF;
 SELECT jsonb_build_object(
 'registrations_active',(SELECT count(*) FROM public.registrations WHERE event_id=p_event AND status='registered'),
 'registrations_cancelled',(SELECT count(*) FROM public.registrations WHERE event_id=p_event AND status='cancelled'),
 'participants_without_team',(SELECT count(*) FROM public.registrations r WHERE r.event_id=p_event AND r.status='registered' AND NOT EXISTS(SELECT 1 FROM public.team_members m JOIN public.teams t ON t.id=m.team_id WHERE m.event_id=r.event_id AND m.user_id=r.user_id AND m.left_at IS NULL AND t.archived_at IS NULL)),
 'teams_active',(SELECT count(*) FROM public.teams WHERE event_id=p_event AND archived_at IS NULL),
 'projects_draft',(SELECT count(*) FROM public.submissions WHERE event_id=p_event AND status='draft'),
 'projects_submitted',(SELECT count(*) FROM public.submissions WHERE event_id=p_event AND status='submitted'),
 'projects_withdrawn',(SELECT count(*) FROM public.submissions WHERE event_id=p_event AND status='withdrawn'),
 'updates',(SELECT count(*) FROM public.event_announcements WHERE event_id=p_event)) INTO result;
 RETURN result;
END; $$;
CREATE FUNCTION public.list_my_event_people_page(p_event uuid,p_query text DEFAULT '',p_status text DEFAULT 'all',p_page integer DEFAULT 1) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE result jsonb;
BEGIN
 IF NOT hyfe_private.approved_organizer() OR NOT EXISTS(SELECT 1 FROM public.events e WHERE e.id=p_event AND e.owner_id=auth.uid()) THEN
  RAISE EXCEPTION 'Event unavailable' USING ERRCODE='42501';
 END IF;
 IF p_query IS NULL OR length(p_query)>100 OR p_status IS NULL OR p_status NOT IN('all','registered','cancelled','without_team') OR p_page IS NULL OR p_page NOT BETWEEN 1 AND 500 THEN
  RAISE EXCEPTION 'Invalid roster filters' USING ERRCODE='22023';
 END IF;
 WITH roster AS (
  SELECT r.id registration_id,p.display_name,r.status,r.registered_at,
  CASE WHEN r.status='registered' THEN t.id END team_id,
  CASE WHEN r.status='registered' THEN t.name END team_name
  FROM public.registrations r JOIN public.profiles p ON p.id=r.user_id
  LEFT JOIN public.team_members m ON m.event_id=r.event_id AND m.user_id=r.user_id AND m.left_at IS NULL AND r.status='registered'
  LEFT JOIN public.teams t ON t.id=m.team_id AND t.archived_at IS NULL
  WHERE r.event_id=p_event
 ), filtered AS (
 SELECT * FROM roster WHERE (p_status='all' OR p_status=status OR (p_status='without_team' AND status='registered' AND team_id IS NULL))
 AND (btrim(p_query)='' OR strpos(lower(display_name),lower(btrim(p_query)))>0)
 ), rows AS (
 SELECT * FROM filtered ORDER BY registered_at DESC,registration_id DESC LIMIT 25 OFFSET (p_page-1)*25
 )
 SELECT jsonb_build_object('total',(SELECT count(*) FROM filtered),'rows',coalesce((SELECT jsonb_agg(to_jsonb(rows) ORDER BY registered_at DESC,registration_id DESC) FROM rows),'[]'::jsonb)) INTO result;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.my_event_operations_summary(uuid),public.list_my_event_people_page(uuid,text,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.my_event_operations_summary(uuid),public.list_my_event_people_page(uuid,text,text,integer) TO authenticated;
CREATE INDEX registrations_event_order ON public.registrations(event_id,registered_at DESC,id DESC);
COMMIT;
