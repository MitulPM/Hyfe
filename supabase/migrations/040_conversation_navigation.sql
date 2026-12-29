-- Durable conversation read state and scoped keyset history; no new messages.
BEGIN;
CREATE INDEX IF NOT EXISTS messages_thread_order ON public.messages(conversation_id,created_at DESC,id DESC);
CREATE FUNCTION public.my_thread_message_page(p_thread uuid,p_before uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE boundary public.messages%ROWTYPE; result jsonb;
BEGIN
 IF NOT hyfe_private.current_conversation_member(p_thread) THEN RAISE EXCEPTION 'Conversation unavailable' USING ERRCODE='42501'; END IF;
 IF p_before IS NOT NULL THEN
  SELECT * INTO boundary FROM public.messages WHERE id=p_before AND conversation_id=p_thread;
  IF NOT FOUND THEN RAISE EXCEPTION 'Message history unavailable' USING ERRCODE='42501'; END IF;
 END IF;
 WITH candidates AS (
 SELECT m.id,m.conversation_id,m.sender_id,m.body,m.created_at,p.display_name
 FROM public.messages m JOIN public.profiles p ON p.id=m.sender_id
 WHERE m.conversation_id=p_thread AND (p_before IS NULL OR (m.created_at,m.id)<(boundary.created_at,boundary.id))
 ORDER BY m.created_at DESC,m.id DESC LIMIT 31
 ), page AS (SELECT * FROM candidates ORDER BY created_at DESC,id DESC LIMIT 30)
 SELECT jsonb_build_object('messages',coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY created_at,id) FROM page),'[]'::jsonb),
 'older',CASE WHEN (SELECT count(*) FROM candidates)>30 THEN (SELECT id FROM page ORDER BY created_at,id LIMIT 1) END,
 'last_read_message_id',(SELECT last_read_message_id FROM public.read_markers WHERE conversation_id=p_thread AND user_id=auth.uid()),
 'read_only',EXISTS(SELECT 1 FROM public.conversations c JOIN public.events e ON e.id=c.event_id LEFT JOIN public.teams t ON t.id=c.team_id WHERE c.id=p_thread AND (e.cancelled_at IS NOT NULL OR t.archived_at IS NOT NULL)),
 'team_name',(SELECT t.name FROM public.conversations c JOIN public.teams t ON t.id=c.team_id WHERE c.id=p_thread),
 'event_title',(SELECT e.title FROM public.conversations c JOIN public.events e ON e.id=c.event_id WHERE c.id=p_thread))
 INTO result;
 RETURN result;
END; $$;
-- Preserve the established explicit read command, but never rewind the read
-- cursor when a user views older history or repeats a request.
CREATE OR REPLACE FUNCTION public.mark_my_thread_read(p_thread uuid,p_message uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE current_message public.messages%ROWTYPE;
BEGIN
 IF NOT hyfe_private.current_conversation_member(p_thread) THEN RAISE EXCEPTION 'Message unavailable' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.conversations WHERE id=p_thread FOR UPDATE;
 SELECT * INTO current_message FROM public.messages WHERE id=p_message AND conversation_id=p_thread;
 IF NOT FOUND THEN RAISE EXCEPTION 'Message unavailable' USING ERRCODE='42501'; END IF;
 INSERT INTO public.read_markers(user_id,conversation_id,last_read_message_id,updated_at)
 VALUES(auth.uid(),p_thread,p_message,now())
 ON CONFLICT(user_id,conversation_id) DO UPDATE SET last_read_message_id=EXCLUDED.last_read_message_id,updated_at=now()
 WHERE NOT EXISTS(SELECT 1 FROM public.messages prior WHERE prior.id=read_markers.last_read_message_id
 AND (prior.created_at,prior.id)>=(current_message.created_at,current_message.id));
 RETURN true;
END; $$;

CREATE FUNCTION public.my_conversation_summaries(p_page integer DEFAULT 1) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE result jsonb;
BEGIN
 IF p_page IS NULL OR p_page NOT BETWEEN 1 AND 500 OR NOT hyfe_private.adult_attested() THEN RAISE EXCEPTION 'Conversation unavailable' USING ERRCODE='42501'; END IF;
 WITH scoped AS (
 SELECT c.id,c.event_id,c.type,c.created_at,e.title event_title,t.name team_name,
 latest.body last_message,latest.created_at last_message_at,
 coalesce(latest.created_at,c.created_at) activity_at,
 (e.cancelled_at IS NOT NULL OR coalesce(t.archived_at IS NOT NULL,false)) read_only,
 coalesce((last_read.id IS NULL OR (latest.created_at,latest.id)>(last_read.created_at,last_read.id)) AND latest.id IS NOT NULL AND latest.sender_id<>auth.uid(),false) unread
 FROM public.conversations c
 JOIN public.conversation_participants cp ON cp.conversation_id=c.id AND cp.user_id=auth.uid() AND cp.left_at IS NULL
 JOIN public.events e ON e.id=c.event_id LEFT JOIN public.teams t ON t.id=c.team_id
 LEFT JOIN LATERAL (SELECT m.id,m.sender_id,left(m.body,180) body,m.created_at FROM public.messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC,m.id DESC LIMIT 1) latest ON true
 LEFT JOIN public.read_markers rm ON rm.conversation_id=c.id AND rm.user_id=auth.uid()
 LEFT JOIN public.messages last_read ON last_read.id=rm.last_read_message_id AND last_read.conversation_id=c.id
 WHERE hyfe_private.current_conversation_member(c.id)
 ), page AS (SELECT * FROM scoped ORDER BY activity_at DESC,id DESC LIMIT 26 OFFSET (p_page-1)*25)
 SELECT jsonb_build_object('total',(SELECT count(*) FROM scoped),'rows',coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY activity_at DESC,id DESC) FROM (SELECT * FROM page LIMIT 25) x),'[]'::jsonb)) INTO result;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.my_thread_message_page(uuid,uuid),public.my_conversation_summaries(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.my_thread_message_page(uuid,uuid),public.my_conversation_summaries(integer) TO authenticated;
COMMIT;
