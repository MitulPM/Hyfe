-- Minimal, actor-scoped identity projections. Do not widen profiles SELECT RLS.
BEGIN;
CREATE OR REPLACE FUNCTION public.list_my_event_people(p_event uuid)
RETURNS TABLE(registration_id uuid,display_name text,status text,registered_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT r.id,p.display_name,r.status,r.registered_at
 FROM public.registrations r JOIN public.profiles p ON p.id=r.user_id
 JOIN public.events e ON e.id=r.event_id
 WHERE r.event_id=p_event AND e.owner_id=auth.uid() AND hyfe_private.approved_organizer()
 ORDER BY r.registered_at DESC,r.id LIMIT 200;
$$;
CREATE OR REPLACE FUNCTION public.list_workspace_access_requests()
RETURNS TABLE(user_id uuid,requested_role text,requested_at timestamptz,state text,reviewed_at timestamptz,display_name text,identity_kind text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT r.user_id,r.requested_role,r.requested_at,r.state,r.reviewed_at,p.display_name,p.identity_kind
 FROM public.workspace_role_requests r JOIN public.profiles p ON p.id=r.user_id
 WHERE hyfe_private.adult_attested() AND hyfe_private.current_user_is_operator()
 ORDER BY r.requested_at DESC,r.user_id LIMIT 100;
$$;
REVOKE ALL ON FUNCTION public.list_my_event_people(uuid),public.list_workspace_access_requests() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.list_my_event_people(uuid),public.list_workspace_access_requests() TO authenticated;
COMMIT;
