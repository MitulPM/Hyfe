-- Scoped operational queue and ledger pages. Read-only additive public
-- interfaces; existing contracts and default-closed release gate stay intact.
BEGIN;
CREATE INDEX sponsor_interest_owner_queue ON public.sponsorship_interests(owner_id,event_id,updated_at DESC,id DESC);
CREATE INDEX sponsor_interest_sponsor_queue ON public.sponsorship_interests(sponsor_id,updated_at DESC,id DESC);
CREATE INDEX sponsor_spend_event_page ON public.spend_ledger_entries(event_id,created_at DESC,id DESC);
CREATE INDEX sponsor_spend_relationship_page ON public.spend_ledger_entries(event_id,interest_id,created_at DESC,id DESC);
CREATE FUNCTION public.my_sponsorship_interest_queue(p_event uuid DEFAULT NULL,p_view text DEFAULT 'all',p_before timestamptz DEFAULT NULL,p_before_id uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); actor_kind text; result jsonb;
BEGIN
 IF NOT hyfe_private.adult_attested() THEN RAISE EXCEPTION 'Sponsorship unavailable' USING ERRCODE='42501'; END IF;
 SELECT identity_kind INTO actor_kind FROM public.profiles WHERE id=actor;
 IF actor_kind NOT IN('student','organizer','sponsor') THEN RAISE EXCEPTION 'Sponsorship unavailable' USING ERRCODE='42501'; END IF;
 IF p_view IS NULL OR p_view NOT IN('all','review','accepted','closed') OR (p_before IS NULL)<>(p_before_id IS NULL) THEN RAISE EXCEPTION 'Invalid queue filters' USING ERRCODE='23514'; END IF;
 IF p_event IS NOT NULL AND actor_kind IN('student','organizer') AND NOT EXISTS(SELECT 1 FROM public.events WHERE id=p_event AND owner_id=actor) THEN RAISE EXCEPTION 'Event unavailable' USING ERRCODE='42501'; END IF;
 WITH scoped AS (
 SELECT i.* FROM public.sponsorship_interests i
 WHERE ((actor_kind='sponsor' AND i.sponsor_id=actor) OR (actor_kind IN('student','organizer') AND i.owner_id=actor))
 AND (p_event IS NULL OR i.event_id=p_event)
 ), counts AS (
 SELECT count(*) AS all_count,count(*) FILTER(WHERE status IN('pending','in_discussion')) AS review_count,
 count(*) FILTER(WHERE status='accepted') AS accepted_count,
 count(*) FILTER(WHERE status IN('declined','withdrawn')) AS closed_count FROM scoped
 ), page AS (
 SELECT * FROM scoped WHERE (p_view='all' OR p_view='review' AND status IN('pending','in_discussion')
 OR p_view='accepted' AND status='accepted' OR p_view='closed' AND status IN('declined','withdrawn'))
 AND (p_before IS NULL OR (updated_at,id)<(p_before,p_before_id)) ORDER BY updated_at DESC,id DESC LIMIT 26
 )
 SELECT jsonb_build_object('counts',(SELECT to_jsonb(counts) FROM counts),'items',coalesce((SELECT jsonb_agg(hyfe_private.sponsorship_interest_projection(p) ORDER BY p.updated_at DESC,p.id DESC) FROM page p),'[]'::jsonb))
 INTO result;
 RETURN result;
END; $$;
CREATE FUNCTION public.my_sponsorship_ledger_page(p_event uuid,p_interest uuid DEFAULT NULL,p_before timestamptz DEFAULT NULL,p_before_id uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE eligible boolean; result jsonb;
BEGIN
 IF p_interest IS NULL THEN
  eligible:=hyfe_private.approved_organizer() AND EXISTS(SELECT 1 FROM public.events WHERE id=p_event AND owner_id=auth.uid());
 ELSE
  eligible:=hyfe_private.sponsor_room_actor(p_interest) IS NOT NULL AND EXISTS(SELECT 1 FROM public.sponsorship_interests WHERE id=p_interest AND event_id=p_event);
 END IF;
 IF eligible IS DISTINCT FROM true THEN RAISE EXCEPTION 'Ledger unavailable' USING ERRCODE='42501'; END IF;
 IF (p_before IS NULL)<>(p_before_id IS NULL) THEN RAISE EXCEPTION 'Invalid ledger cursor' USING ERRCODE='23514'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC,x.id DESC),'[]'::jsonb) INTO result FROM (
 SELECT s.id,s.interest_id,s.kind,s.amount_minor,s.currency,s.description,s.created_at
 FROM public.spend_ledger_entries s WHERE s.event_id=p_event AND (p_interest IS NULL OR s.interest_id=p_interest)
 AND (p_before IS NULL OR (s.created_at,s.id)<(p_before,p_before_id)) ORDER BY s.created_at DESC,s.id DESC LIMIT 26
 ) x;
 RETURN result;
END; $$;
CREATE FUNCTION public.my_sponsor_package_interests(p_event uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
BEGIN
 IF NOT hyfe_private.active_role('sponsor') THEN RAISE EXCEPTION 'Sponsor approval required' USING ERRCODE='42501'; END IF;
 RETURN coalesce((SELECT jsonb_object_agg(i.package_id,jsonb_build_object('interest_id',i.id,'status',i.status))
 FROM public.sponsorship_interests i WHERE i.sponsor_id=auth.uid() AND i.event_id=p_event AND i.status IN('pending','in_discussion','accepted')),'{}'::jsonb);
END; $$;
REVOKE ALL ON FUNCTION public.my_sponsorship_interest_queue(uuid,text,timestamptz,uuid),public.my_sponsorship_ledger_page(uuid,uuid,timestamptz,uuid),public.my_sponsor_package_interests(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.my_sponsorship_interest_queue(uuid,text,timestamptz,uuid),public.my_sponsorship_ledger_page(uuid,uuid,timestamptz,uuid),public.my_sponsor_package_interests(uuid) TO authenticated;
COMMIT;
