-- Scoped, reversible self-protection. Historical messages and reports are retained.
BEGIN;
REVOKE INSERT,UPDATE,DELETE ON public.user_blocks FROM PUBLIC,anon,authenticated;
DROP POLICY IF EXISTS user_blocks_self_read ON public.user_blocks;
CREATE POLICY user_blocks_self_read ON public.user_blocks FOR SELECT TO authenticated USING(blocker_id=auth.uid());
CREATE FUNCTION public.block_my_thread_member(p_thread uuid,p_target uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=auth.uid(); c public.conversations%ROWTYPE;
BEGIN
 SELECT * INTO c FROM public.conversations WHERE id=p_thread FOR UPDATE;
 IF NOT FOUND OR p_target IS NULL OR actor=p_target OR NOT hyfe_private.current_conversation_member(p_thread) OR NOT EXISTS(
 SELECT 1 FROM public.conversation_participants cp WHERE cp.conversation_id=p_thread AND cp.user_id=p_target AND cp.left_at IS NULL
 AND (c.team_id IS NULL OR EXISTS(SELECT 1 FROM public.team_members m JOIN public.registrations r ON r.event_id=m.event_id AND r.user_id=m.user_id AND r.status='registered' WHERE m.team_id=c.team_id AND m.user_id=p_target AND m.left_at IS NULL))) THEN RAISE EXCEPTION 'Member unavailable' USING ERRCODE='42501'; END IF;
 INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES(actor,p_target) ON CONFLICT(blocker_id,blocked_id) DO NOTHING;
 RETURN true;
END; $$;
CREATE FUNCTION public.unblock_my_user(p_target uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR p_target IS NULL THEN RAISE EXCEPTION 'Sign in required' USING ERRCODE='42501'; END IF;
 DELETE FROM public.user_blocks WHERE blocker_id=auth.uid() AND blocked_id=p_target;
 RETURN true;
END; $$;
CREATE FUNCTION public.list_my_blocked_users() RETURNS TABLE(user_id uuid,display_name text,created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT b.blocked_id,p.display_name,b.created_at FROM public.user_blocks b JOIN public.profiles p ON p.id=b.blocked_id WHERE b.blocker_id=auth.uid() ORDER BY b.created_at DESC LIMIT 100;
$$;
REVOKE ALL ON FUNCTION public.block_my_thread_member(uuid,uuid),public.unblock_my_user(uuid),public.list_my_blocked_users() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.block_my_thread_member(uuid,uuid),public.unblock_my_user(uuid),public.list_my_blocked_users() TO authenticated;
COMMIT;
