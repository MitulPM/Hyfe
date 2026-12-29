-- Team tasks are server-authoritative, replay-safe, and scoped to active members.
BEGIN;
ALTER TABLE public.team_tasks ADD COLUMN created_by uuid REFERENCES public.profiles(id), ADD COLUMN request_key uuid;
CREATE UNIQUE INDEX team_task_request_unique ON public.team_tasks(created_by,request_key) WHERE request_key IS NOT NULL;
REVOKE INSERT,UPDATE,DELETE ON public.team_tasks FROM PUBLIC,anon,authenticated;
REVOKE UPDATE(completed_at) ON public.team_tasks FROM authenticated,anon;
CREATE FUNCTION hyfe_private.active_team_task_member(p_team uuid,p_user uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT EXISTS(SELECT 1 FROM public.teams t JOIN public.team_members m ON m.team_id=t.id AND m.event_id=t.event_id AND m.left_at IS NULL JOIN public.registrations r ON r.event_id=t.event_id AND r.user_id=m.user_id AND r.status='registered' JOIN public.adult_attestations a ON a.user_id=m.user_id AND a.adult_confirmed WHERE t.id=p_team AND t.archived_at IS NULL AND m.user_id=p_user);
$$;
REVOKE ALL ON FUNCTION hyfe_private.active_team_task_member(uuid,uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.create_my_team_task(p_team uuid,p_key uuid,p_title text,p_assignee uuid DEFAULT NULL) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); t public.teams%ROWTYPE; e public.events%ROWTYPE; prior public.team_tasks%ROWTYPE; tid uuid;
BEGIN
 IF NOT hyfe_private.adult_student() OR p_key IS NULL OR length(btrim(coalesce(p_title,''))) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'Enter a valid task' USING ERRCODE='22023'; END IF;
 SELECT * INTO t FROM public.teams WHERE id=p_team;
 IF NOT FOUND THEN RAISE EXCEPTION 'Team unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO e FROM public.events WHERE id=t.event_id FOR UPDATE;
 SELECT * INTO t FROM public.teams WHERE id=p_team FOR UPDATE;
 IF NOT hyfe_private.active_team_task_member(p_team,actor) THEN RAISE EXCEPTION 'Team unavailable' USING ERRCODE='42501'; END IF;
 IF e.cancelled_at IS NOT NULL OR e.published_at IS NULL THEN RAISE EXCEPTION 'Event unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO prior FROM public.team_tasks WHERE created_by=actor AND request_key=p_key;
 IF FOUND THEN
  IF prior.team_id<>p_team OR prior.title<>btrim(p_title) OR prior.assignee_id IS DISTINCT FROM p_assignee THEN RAISE EXCEPTION 'Task request already used' USING ERRCODE='40001'; END IF;
  RETURN prior.id;
 END IF;
 IF p_assignee IS NOT NULL AND NOT hyfe_private.active_team_task_member(p_team,p_assignee) THEN RAISE EXCEPTION 'Assignee unavailable' USING ERRCODE='42501'; END IF;
 IF (SELECT count(*) FROM public.team_tasks WHERE team_id=p_team AND completed_at IS NULL)>=100 THEN RAISE EXCEPTION 'Too many open tasks' USING ERRCODE='23514'; END IF;
 INSERT INTO public.team_tasks(team_id,title,assignee_id,created_by,request_key) VALUES(p_team,btrim(p_title),p_assignee,actor,p_key) RETURNING id INTO tid;
 RETURN tid;
END; $$;
CREATE FUNCTION public.complete_my_team_task(p_team uuid,p_task uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); t public.teams%ROWTYPE; e public.events%ROWTYPE; task public.team_tasks%ROWTYPE;
BEGIN
 IF NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Task unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO t FROM public.teams WHERE id=p_team;
 IF NOT FOUND THEN RAISE EXCEPTION 'Task unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO e FROM public.events WHERE id=t.event_id FOR UPDATE;
 SELECT * INTO t FROM public.teams WHERE id=p_team FOR UPDATE;
 IF NOT hyfe_private.active_team_task_member(p_team,actor) OR e.cancelled_at IS NOT NULL THEN RAISE EXCEPTION 'Task unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO task FROM public.team_tasks WHERE id=p_task AND team_id=p_team FOR UPDATE;
 IF NOT FOUND OR (task.assignee_id IS NOT NULL AND task.assignee_id<>actor) THEN RAISE EXCEPTION 'Task unavailable' USING ERRCODE='42501'; END IF;
 IF task.completed_at IS NULL THEN UPDATE public.team_tasks SET completed_at=now() WHERE id=p_task; END IF;
 RETURN p_task;
END; $$;
REVOKE ALL ON FUNCTION public.create_my_team_task(uuid,uuid,text,uuid),public.complete_my_team_task(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_my_team_task(uuid,uuid,text,uuid),public.complete_my_team_task(uuid,uuid) TO authenticated;
COMMIT;
