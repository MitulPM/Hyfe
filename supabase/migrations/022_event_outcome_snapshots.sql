-- Outcome report is useful even without judging. Never infer attendance or scores.
BEGIN;
CREATE TABLE public.event_outcome_snapshots(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
 owner_id uuid NOT NULL REFERENCES public.profiles(id),
 event_version integer NOT NULL,
 published_at timestamptz NOT NULL DEFAULT now(),
 registrations integer NOT NULL CHECK(registrations>=0),
 teams integer NOT NULL CHECK(teams>=0),
 submitted_projects integer NOT NULL CHECK(submitted_projects>=0),
 judging_enabled boolean NOT NULL,
 UNIQUE(event_id,event_version));
ALTER TABLE public.event_outcome_snapshots ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.event_outcome_snapshots FROM PUBLIC,anon,authenticated;
GRANT SELECT(id,event_id,event_version,published_at,registrations,teams,submitted_projects,judging_enabled) ON public.event_outcome_snapshots TO authenticated,anon;
CREATE POLICY outcome_snapshot_public ON public.event_outcome_snapshots FOR SELECT TO authenticated,anon USING(EXISTS(SELECT 1 FROM public.events e WHERE e.id=event_outcome_snapshots.event_id AND e.published_at IS NOT NULL AND e.cancelled_at IS NULL));
CREATE POLICY outcome_snapshot_owner ON public.event_outcome_snapshots FOR SELECT TO authenticated USING(owner_id=auth.uid());
CREATE OR REPLACE FUNCTION public.publish_my_event_outcomes(p_event uuid,p_version integer) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); e public.events%ROWTYPE; snapshot uuid;
BEGIN
 IF actor IS NULL OR NOT hyfe_private.approved_organizer() THEN RAISE EXCEPTION 'Organizer approval required' USING ERRCODE='42501'; END IF;
 SELECT * INTO e FROM public.events WHERE id=p_event FOR UPDATE;
 IF NOT FOUND OR e.owner_id<>actor OR e.published_at IS NULL OR e.cancelled_at IS NOT NULL OR e.ends_at IS NULL OR now()<e.ends_at THEN RAISE EXCEPTION 'Publish outcomes after the event ends' USING ERRCODE='42501'; END IF;
 IF e.version<>p_version THEN RAISE EXCEPTION 'Event changed. Reload before publishing' USING ERRCODE='40001'; END IF;
 IF e.judging_enabled THEN RAISE EXCEPTION 'Judged event results require complete accepted assessments and a separate reviewed publication' USING ERRCODE='23514'; END IF;
 SELECT id INTO snapshot FROM public.event_outcome_snapshots WHERE event_id=p_event AND event_version=p_version;
 IF snapshot IS NOT NULL THEN RETURN snapshot; END IF;
 INSERT INTO public.event_outcome_snapshots(event_id,owner_id,event_version,registrations,teams,submitted_projects,judging_enabled)
 SELECT e.id,actor,e.version,
 (SELECT count(*) FROM public.registrations WHERE event_id=e.id AND status='registered'),
 (SELECT count(*) FROM public.teams WHERE event_id=e.id AND archived_at IS NULL),
 (SELECT count(*) FROM public.submissions WHERE event_id=e.id AND status='submitted'),e.judging_enabled
 RETURNING id INTO snapshot;
 RETURN snapshot;
END; $$;
REVOKE ALL ON FUNCTION public.publish_my_event_outcomes(uuid,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.publish_my_event_outcomes(uuid,integer) TO authenticated;
COMMIT;
