-- Reconcile legacy hosted-only constraints with the original active-record
-- uniqueness model. Never drop live records, privileges or mandatory RLS.
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS uq_registrations_active
 ON public.registrations(event_id,user_id) WHERE status='registered';
DO $parity$
BEGIN
 IF EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.registrations'::regclass AND conname='registrations_event_id_user_id_key') THEN
  IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.registrations'::regclass AND conname='registrations_event_id_user_id_key' AND contype='u' AND pg_get_constraintdef(oid)='UNIQUE (event_id, user_id)') THEN
   RAISE EXCEPTION 'Unexpected legacy registration constraint'; END IF;
  ALTER TABLE public.registrations DROP CONSTRAINT registrations_event_id_user_id_key;
 END IF;
 IF EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.conversation_participants'::regclass AND conname='conversation_participants_conversation_id_user_id_key') THEN
  IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.conversation_participants'::regclass AND conname='conversation_participants_conversation_id_user_id_key' AND contype='u' AND pg_get_constraintdef(oid)='UNIQUE (conversation_id, user_id)') THEN
   RAISE EXCEPTION 'Unexpected legacy conversation constraint'; END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_indexes WHERE schemaname='public' AND tablename='conversation_participants' AND indexdef LIKE '%UNIQUE% (conversation_id, user_id) WHERE (left_at IS NULL)%') THEN
   RAISE EXCEPTION 'Missing active conversation participant uniqueness'; END IF;
  ALTER TABLE public.conversation_participants DROP CONSTRAINT conversation_participants_conversation_id_user_id_key;
 END IF;
END; $parity$;
-- Retire legacy Stage B write policies that are absent from the approved
-- migration baseline. Do not re-enable any sponsor relationship capabilities.
DROP POLICY IF EXISTS sponsor_roi_owner_insert ON public.sponsor_roi;
DROP POLICY IF EXISTS sponsor_roi_owner_update ON public.sponsor_roi;

-- Row-independent identity lookups become initplans; row-dependent member
-- and operator predicates remain unchanged. No policy roles/commands change.
ALTER POLICY profiles_self_read ON public.profiles USING ((SELECT auth.uid())=id);
ALTER POLICY profiles_self_write ON public.profiles USING ((SELECT auth.uid())=id) WITH CHECK ((SELECT auth.uid())=id);
ALTER POLICY profiles_self_insert ON public.profiles WITH CHECK ((SELECT auth.uid())=id AND identity_kind IN('student','recruiter','sponsor'));
ALTER POLICY role_grants_self_read ON public.role_grants USING ((SELECT auth.uid())=user_id);
ALTER POLICY privacy_settings_self_read ON public.privacy_settings USING ((SELECT auth.uid())=user_id);
ALTER POLICY privacy_settings_self_insert ON public.privacy_settings WITH CHECK ((SELECT auth.uid())=user_id AND NOT talent_visible AND NOT recruiter_contact_consent);
ALTER POLICY notifications_self_read ON public.notifications USING ((SELECT auth.uid())=user_id);
ALTER POLICY notifications_self_update ON public.notifications USING ((SELECT auth.uid())=user_id) WITH CHECK ((SELECT auth.uid())=user_id);
ALTER POLICY registrations_self_read ON public.registrations USING ((SELECT auth.uid())=user_id);
ALTER POLICY registrations_self_update ON public.registrations USING ((SELECT auth.uid())=user_id) WITH CHECK ((SELECT auth.uid())=user_id AND status='cancelled');
ALTER POLICY team_members_self_read ON public.team_members USING ((SELECT auth.uid())=user_id);
ALTER POLICY team_invites_invitee_read ON public.team_invites USING ((SELECT auth.uid())=invitee_id);
ALTER POLICY team_invites_inviter_read ON public.team_invites USING ((SELECT auth.uid())=inviter_id);
ALTER POLICY read_markers_self_all ON public.read_markers USING ((SELECT auth.uid())=user_id AND hyfe_private.current_conversation_member(conversation_id)) WITH CHECK ((SELECT auth.uid())=user_id AND hyfe_private.current_conversation_member(conversation_id));
COMMIT;
