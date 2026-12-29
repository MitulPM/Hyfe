-- Notification receipts are immutable server timestamps. Only the current
-- recipient can acknowledge the exact rows they have selected.
BEGIN;
REVOKE UPDATE(read_at) ON public.notifications FROM authenticated;
REVOKE UPDATE ON public.notifications FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.acknowledge_my_notifications(p_ids uuid[]) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE n integer; actor uuid:=auth.uid();
BEGIN
 IF actor IS NULL OR p_ids IS NULL OR cardinality(p_ids) NOT BETWEEN 1 AND 50 OR array_position(p_ids,NULL) IS NOT NULL OR cardinality(p_ids)<>(SELECT count(DISTINCT i) FROM unnest(p_ids) i) THEN
  RAISE EXCEPTION 'Choose one to fifty exact notifications' USING ERRCODE='22023';
 END IF;
 -- Lock selected rows in a common order. A mixed owner/outsider selection
 -- must fail atomically and preserve the original read timestamp on replay.
 PERFORM 1 FROM public.notifications WHERE user_id=actor AND id=ANY(p_ids) ORDER BY id FOR UPDATE;
 IF (SELECT count(*) FROM public.notifications WHERE user_id=actor AND id=ANY(p_ids))<>cardinality(p_ids) THEN RAISE EXCEPTION 'Notification unavailable' USING ERRCODE='42501'; END IF;
 UPDATE public.notifications SET read_at=now() WHERE user_id=actor AND id=ANY(p_ids) AND read_at IS NULL;
 GET DIAGNOSTICS n=ROW_COUNT;
 RETURN n;
END; $$;
REVOKE ALL ON FUNCTION public.acknowledge_my_notifications(uuid[]) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.acknowledge_my_notifications(uuid[]) TO authenticated;
CREATE INDEX notifications_recipient_order ON public.notifications(user_id,created_at DESC,id DESC);
CREATE INDEX published_events_discovery_order ON public.events(published_at DESC,id DESC) WHERE published_at IS NOT NULL AND cancelled_at IS NULL;
COMMIT;
