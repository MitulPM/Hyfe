-- Deliverables are organizer-reported coordination records, not contracts,
-- sponsor acknowledgement, payments, or evidence of actual performance.
BEGIN;
CREATE TABLE public.sponsorship_deliverables(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),interest_id uuid NOT NULL REFERENCES public.sponsorship_interests(id),
 recorded_by uuid NOT NULL REFERENCES public.profiles(id),request_key uuid NOT NULL,
 title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 120),
 description text NOT NULL CHECK(length(btrim(description)) BETWEEN 1 AND 500),
 due_on date,status text NOT NULL DEFAULT 'planned' CHECK(status IN('planned','reported_delivered','cancelled')),
 version integer NOT NULL DEFAULT 1 CHECK(version>0),
 created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(recorded_by,request_key));
CREATE INDEX sponsorship_deliverable_interest ON public.sponsorship_deliverables(interest_id,created_at,id);
CREATE TABLE public.sponsorship_deliverable_history(
 deliverable_id uuid NOT NULL REFERENCES public.sponsorship_deliverables(id),version integer NOT NULL,
 actor_id uuid NOT NULL REFERENCES public.profiles(id),request_key uuid NOT NULL,
 status text NOT NULL CHECK(status IN('planned','reported_delivered','cancelled')),
 note text NOT NULL CHECK(length(note)<=500),recorded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(deliverable_id,version),UNIQUE(actor_id,request_key));
ALTER TABLE public.sponsorship_deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsorship_deliverable_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sponsorship_deliverables,public.sponsorship_deliverable_history FROM PUBLIC,anon,authenticated;

CREATE FUNCTION hyfe_private.sponsor_deliverable_write(p_interest uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE i public.sponsorship_interests%ROWTYPE; e public.events%ROWTYPE;
BEGIN
 PERFORM hyfe_private.require_stage_b('sponsorship');
 IF NOT hyfe_private.approved_organizer() THEN RAISE EXCEPTION 'Organizer approval required' USING ERRCODE='42501'; END IF;
 SELECT * INTO i FROM public.sponsorship_interests WHERE id=p_interest AND owner_id=auth.uid();
 IF NOT FOUND THEN RAISE EXCEPTION 'Relationship unavailable' USING ERRCODE='42501'; END IF;
 PERFORM hyfe_private.assert_new_relationship(i.owner_id,i.sponsor_id);
 SELECT * INTO i FROM public.sponsorship_interests WHERE id=p_interest FOR SHARE;
 SELECT * INTO e FROM public.events WHERE id=i.event_id FOR SHARE;
 IF i.status<>'accepted' OR e.owner_id<>auth.uid() OR NOT hyfe_private.sponsor_room_can_contact(i.id) THEN RAISE EXCEPTION 'Accepted relationship unavailable' USING ERRCODE='42501'; END IF;
END; $$;
CREATE FUNCTION public.create_my_sponsorship_deliverable(p_interest uuid,p_key uuid,p_title text,p_description text,p_due date DEFAULT NULL) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE a uuid:=auth.uid(); d public.sponsorship_deliverables%ROWTYPE;
BEGIN
 PERFORM hyfe_private.sponsor_deliverable_write(p_interest);
 IF p_key IS NULL OR length(btrim(coalesce(p_title,''))) NOT BETWEEN 1 AND 120 OR length(btrim(coalesce(p_description,''))) NOT BETWEEN 1 AND 500 THEN
  RAISE EXCEPTION 'Provide a deliverable and description' USING ERRCODE='23514'; END IF;
 SELECT * INTO d FROM public.sponsorship_deliverables WHERE recorded_by=a AND request_key=p_key;
 IF FOUND THEN
  IF (d.interest_id,d.title,d.description,d.due_on) IS DISTINCT FROM (p_interest,btrim(p_title),btrim(p_description),p_due) THEN RAISE EXCEPTION 'Request key already used' USING ERRCODE='40001'; END IF;
  RETURN d.id;
 END IF;
 IF EXISTS(SELECT 1 FROM public.sponsorship_deliverable_history WHERE actor_id=a AND request_key=p_key) THEN RAISE EXCEPTION 'Request key already used' USING ERRCODE='40001'; END IF;
 IF (SELECT count(*) FROM public.sponsorship_deliverables WHERE interest_id=p_interest)>=100 THEN RAISE EXCEPTION 'Deliverable limit reached' USING ERRCODE='23514'; END IF;
 INSERT INTO public.sponsorship_deliverables(interest_id,recorded_by,request_key,title,description,due_on)
 VALUES(p_interest,a,p_key,btrim(p_title),btrim(p_description),p_due) RETURNING * INTO d;
 INSERT INTO public.sponsorship_deliverable_history(deliverable_id,version,actor_id,request_key,status,note)
 VALUES(d.id,1,a,p_key,'planned','Organizer recorded a planned deliverable');
 RETURN d.id;
END; $$;
CREATE FUNCTION public.transition_my_sponsorship_deliverable(p_interest uuid,p_deliverable uuid,p_version integer,p_key uuid,p_status text,p_note text) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE a uuid:=auth.uid(); d public.sponsorship_deliverables%ROWTYPE; h public.sponsorship_deliverable_history%ROWTYPE;
BEGIN
 PERFORM hyfe_private.sponsor_deliverable_write(p_interest);
 IF p_key IS NULL OR p_version IS NULL OR p_status IS NULL OR p_status NOT IN('reported_delivered','cancelled') OR length(btrim(coalesce(p_note,''))) NOT BETWEEN 1 AND 500 THEN
  RAISE EXCEPTION 'Provide an outcome and note' USING ERRCODE='23514'; END IF;
 SELECT * INTO d FROM public.sponsorship_deliverables WHERE id=p_deliverable AND interest_id=p_interest FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Deliverable unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO h FROM public.sponsorship_deliverable_history WHERE actor_id=a AND request_key=p_key;
 IF FOUND THEN
  IF (h.deliverable_id,h.version,h.status,h.note) IS DISTINCT FROM (d.id,p_version+1,p_status,btrim(p_note)) THEN RAISE EXCEPTION 'Request key already used' USING ERRCODE='40001'; END IF;
  RETURN h.version;
 END IF;
 IF d.status<>'planned' OR d.version<>p_version THEN RAISE EXCEPTION 'Deliverable changed; reload' USING ERRCODE='40001'; END IF;
 UPDATE public.sponsorship_deliverables SET version=version+1,status=p_status,updated_at=now() WHERE id=d.id;
 INSERT INTO public.sponsorship_deliverable_history(deliverable_id,version,actor_id,request_key,status,note)
 VALUES(d.id,d.version+1,a,p_key,p_status,btrim(p_note));
 RETURN d.version+1;
END; $$;
CREATE FUNCTION public.my_sponsorship_deliverables(p_interest uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE direction text; i public.sponsorship_interests%ROWTYPE;
BEGIN
 direction:=hyfe_private.sponsor_room_actor(p_interest);
 IF direction IS NULL THEN RAISE EXCEPTION 'Relationship unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO i FROM public.sponsorship_interests WHERE id=p_interest;
 RETURN jsonb_build_object('can_manage',direction='organizer' AND i.status='accepted' AND hyfe_private.sponsor_room_can_contact(i.id),
 'items',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',d.id,'title',d.title,'description',d.description,'due_on',d.due_on,
 'status',d.status,'version',d.version,'created_at',d.created_at,'updated_at',d.updated_at,
 'history',(SELECT coalesce(jsonb_agg(jsonb_build_object('version',h.version,'status',h.status,'note',h.note,'recorded_at',h.recorded_at) ORDER BY h.version),'[]'::jsonb)
 FROM public.sponsorship_deliverable_history h WHERE h.deliverable_id=d.id)) ORDER BY d.created_at,d.id),'[]'::jsonb)
 FROM public.sponsorship_deliverables d WHERE d.interest_id=i.id));
END; $$;
REVOKE ALL ON FUNCTION hyfe_private.sponsor_deliverable_write(uuid),public.create_my_sponsorship_deliverable(uuid,uuid,text,text,date),
 public.transition_my_sponsorship_deliverable(uuid,uuid,integer,uuid,text,text),public.my_sponsorship_deliverables(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_my_sponsorship_deliverable(uuid,uuid,text,text,date),
 public.transition_my_sponsorship_deliverable(uuid,uuid,integer,uuid,text,text),public.my_sponsorship_deliverables(uuid) TO authenticated;
COMMIT;
