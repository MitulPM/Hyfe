-- Stage A conversations are event/team scoped. No public or owner-wide thread access.
-- Existing legacy rows are retained; never infer a team_id for historical conversations.
BEGIN;
ALTER TABLE public.teams ADD CONSTRAINT teams_event_scope_unique UNIQUE(id,event_id);
ALTER TABLE public.conversations ADD COLUMN team_id uuid;
ALTER TABLE public.conversations ADD CONSTRAINT conversation_team_event_fk FOREIGN KEY(team_id,event_id) REFERENCES public.teams(id,event_id);
ALTER TABLE public.conversations ADD CONSTRAINT conversation_team_kind CHECK(team_id IS NULL OR type='team');
CREATE UNIQUE INDEX conversations_one_team ON public.conversations(team_id) WHERE team_id IS NOT NULL;
ALTER TABLE public.messages ADD COLUMN request_key uuid;
CREATE UNIQUE INDEX messages_request_replay ON public.messages(conversation_id,sender_id,request_key) WHERE request_key IS NOT NULL;
CREATE OR REPLACE FUNCTION hyfe_private.current_conversation_member(p_thread uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT hyfe_private.adult_attested() AND EXISTS(
  SELECT 1 FROM public.conversations c JOIN public.conversation_participants cp ON cp.conversation_id=c.id AND cp.user_id=auth.uid() AND cp.left_at IS NULL
  WHERE c.id=p_thread AND c.type<>'sponsor' AND (c.team_id IS NULL OR
   (hyfe_private.adult_student() AND EXISTS(SELECT 1 FROM public.team_members m JOIN public.registrations r ON r.event_id=m.event_id AND r.user_id=m.user_id AND r.status='registered'
    WHERE m.team_id=c.team_id AND m.event_id=c.event_id AND m.user_id=auth.uid() AND m.left_at IS NULL))));
$$;
REVOKE ALL ON FUNCTION hyfe_private.current_conversation_member(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION hyfe_private.current_conversation_member(uuid) TO authenticated;
DROP POLICY IF EXISTS conversations_owner_read ON public.conversations;
ALTER POLICY conversations_participant_read ON public.conversations USING(hyfe_private.current_conversation_member(id));
ALTER POLICY conversation_participants_read ON public.conversation_participants USING(hyfe_private.current_conversation_member(conversation_id));
DROP POLICY IF EXISTS conversation_participants_self_read ON public.conversation_participants;
ALTER POLICY messages_participant_read ON public.messages USING(hyfe_private.current_conversation_member(conversation_id));
ALTER POLICY read_markers_self_all ON public.read_markers USING(auth.uid()=user_id AND hyfe_private.current_conversation_member(conversation_id)) WITH CHECK(auth.uid()=user_id AND hyfe_private.current_conversation_member(conversation_id));
REVOKE INSERT,UPDATE,DELETE ON public.conversations,public.conversation_participants,public.messages,public.read_markers FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION hyfe_private.sync_team_thread(p_team uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); t public.teams%ROWTYPE; tid uuid;
BEGIN
 IF NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant required' USING ERRCODE='42501'; END IF;
 SELECT * INTO t FROM public.teams WHERE id=p_team FOR UPDATE;
 IF NOT FOUND OR t.archived_at IS NOT NULL OR NOT EXISTS(SELECT 1 FROM public.team_members m JOIN public.registrations r ON r.event_id=m.event_id AND r.user_id=m.user_id AND r.status='registered' WHERE m.team_id=t.id AND m.event_id=t.event_id AND m.user_id=actor AND m.left_at IS NULL) THEN RAISE EXCEPTION 'Team unavailable' USING ERRCODE='42501'; END IF;
 INSERT INTO public.conversations(event_id,type,team_id) VALUES(t.event_id,'team',t.id) ON CONFLICT(team_id) WHERE team_id IS NOT NULL DO NOTHING;
 SELECT id INTO tid FROM public.conversations WHERE team_id=p_team;
 UPDATE public.conversation_participants cp SET left_at=now()
 WHERE cp.conversation_id=tid AND cp.left_at IS NULL AND NOT EXISTS(
 SELECT 1 FROM public.team_members m JOIN public.registrations r ON r.event_id=m.event_id AND r.user_id=m.user_id AND r.status='registered'
 JOIN public.adult_attestations a ON a.user_id=m.user_id AND a.adult_confirmed
 JOIN public.profiles p ON p.id=m.user_id AND p.identity_kind IN('student','organizer')
 WHERE m.team_id=t.id AND m.event_id=t.event_id AND m.user_id=cp.user_id AND m.left_at IS NULL);

 INSERT INTO public.conversation_participants(conversation_id,user_id)
 SELECT tid,m.user_id FROM public.team_members m JOIN public.registrations r ON r.event_id=m.event_id AND r.user_id=m.user_id AND r.status='registered'
 JOIN public.adult_attestations a ON a.user_id=m.user_id AND a.adult_confirmed
 JOIN public.profiles p ON p.id=m.user_id AND p.identity_kind IN('student','organizer')
 WHERE m.team_id=t.id AND m.event_id=t.event_id AND m.left_at IS NULL
 ON CONFLICT(conversation_id,user_id) WHERE left_at IS NULL DO NOTHING;
 RETURN tid;
END; $$;
REVOKE ALL ON FUNCTION hyfe_private.sync_team_thread(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.open_my_team_thread(p_team uuid) RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$ SELECT hyfe_private.sync_team_thread(p_team); $$;
CREATE OR REPLACE FUNCTION public.create_event_team(p_event_id uuid,p_name text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE tid uuid;
BEGIN IF NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant required' USING ERRCODE='42501'; END IF;
 tid:=hyfe_private.create_event_team(p_event_id,p_name);PERFORM hyfe_private.sync_team_thread(tid);RETURN tid;END; $$;
CREATE OR REPLACE FUNCTION public.respond_event_team_invite(p_invite_id uuid,p_accept boolean) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE tid uuid;
BEGIN IF NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant required' USING ERRCODE='42501'; END IF;
 tid:=hyfe_private.respond_event_team_invite(p_invite_id,p_accept);IF p_accept AND tid IS NOT NULL THEN PERFORM hyfe_private.sync_team_thread(tid);END IF;RETURN tid;END; $$;

CREATE FUNCTION public.send_my_thread_message(p_thread uuid,p_key uuid,p_body text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); c public.conversations%ROWTYPE; existing public.messages%ROWTYPE; mid uuid;
BEGIN
 IF actor IS NULL OR p_key IS NULL OR length(btrim(coalesce(p_body,''))) NOT BETWEEN 1 AND 5000 THEN RAISE EXCEPTION 'Enter a valid message' USING ERRCODE='22023'; END IF;
 SELECT * INTO c FROM public.conversations WHERE id=p_thread FOR UPDATE;
 IF NOT FOUND OR NOT hyfe_private.current_conversation_member(p_thread) THEN RAISE EXCEPTION 'Conversation unavailable' USING ERRCODE='42501'; END IF;
 IF EXISTS(SELECT 1 FROM public.events e WHERE e.id=c.event_id AND e.cancelled_at IS NOT NULL) OR EXISTS(SELECT 1 FROM public.teams t WHERE t.id=c.team_id AND t.archived_at IS NOT NULL) THEN RAISE EXCEPTION 'Conversation is closed' USING ERRCODE='42501'; END IF;
 IF EXISTS(SELECT 1 FROM public.conversation_participants cp JOIN public.user_blocks b ON ((b.blocker_id=actor AND b.blocked_id=cp.user_id) OR (b.blocked_id=actor AND b.blocker_id=cp.user_id)) WHERE cp.conversation_id=p_thread AND cp.left_at IS NULL) THEN RAISE EXCEPTION 'New messages are unavailable in this conversation' USING ERRCODE='42501'; END IF;
 SELECT * INTO existing FROM public.messages WHERE conversation_id=p_thread AND sender_id=actor AND request_key=p_key;
 IF FOUND THEN IF existing.body<>btrim(p_body) THEN RAISE EXCEPTION 'Message request already used' USING ERRCODE='40001'; END IF;RETURN existing.id;END IF;
 IF (SELECT count(*) FROM public.messages WHERE conversation_id=p_thread AND sender_id=actor AND created_at>now()-interval '1 minute')>=20 THEN RAISE EXCEPTION 'Too many messages. Try again shortly' USING ERRCODE='23514'; END IF;
 INSERT INTO public.messages(conversation_id,sender_id,body,request_key) VALUES(p_thread,actor,btrim(p_body),p_key) RETURNING id INTO mid;
 INSERT INTO public.read_markers(user_id,conversation_id,last_read_message_id,updated_at) VALUES(actor,p_thread,mid,now()) ON CONFLICT(user_id,conversation_id) DO UPDATE SET last_read_message_id=EXCLUDED.last_read_message_id,updated_at=now();
 RETURN mid;
END; $$;
CREATE FUNCTION public.mark_my_thread_read(p_thread uuid,p_message uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT hyfe_private.current_conversation_member(p_thread) OR NOT EXISTS(SELECT 1 FROM public.messages WHERE id=p_message AND conversation_id=p_thread) THEN RAISE EXCEPTION 'Message unavailable' USING ERRCODE='42501'; END IF;
 INSERT INTO public.read_markers(user_id,conversation_id,last_read_message_id,updated_at) VALUES(auth.uid(),p_thread,p_message,now()) ON CONFLICT(user_id,conversation_id) DO UPDATE SET last_read_message_id=EXCLUDED.last_read_message_id,updated_at=now();
 RETURN true;
END; $$;
CREATE FUNCTION public.list_my_thread_messages(p_thread uuid) RETURNS TABLE(id uuid,conversation_id uuid,sender_id uuid,body text,created_at timestamptz,display_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT m.id,m.conversation_id,m.sender_id,m.body,m.created_at,p.display_name
 FROM (SELECT * FROM public.messages WHERE conversation_id=p_thread AND hyfe_private.current_conversation_member(p_thread) ORDER BY created_at DESC,id DESC LIMIT 100) m
 JOIN public.profiles p ON p.id=m.sender_id ORDER BY m.created_at,m.id;
$$;
REVOKE ALL ON FUNCTION public.open_my_team_thread(uuid),public.send_my_thread_message(uuid,uuid,text),public.mark_my_thread_read(uuid,uuid),public.list_my_thread_messages(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.open_my_team_thread(uuid),public.send_my_thread_message(uuid,uuid,text),public.mark_my_thread_read(uuid,uuid),public.list_my_thread_messages(uuid) TO authenticated;
COMMIT;
