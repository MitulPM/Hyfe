-- Stage B release admission. Applying this additive migration does not enable
-- recruitment, sponsorship, new grants or historical profile discovery.
BEGIN;
CREATE TABLE public.hyfe_relationship_controls(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 recruiting_enabled boolean NOT NULL DEFAULT false,
 sponsorship_enabled boolean NOT NULL DEFAULT false,
 version integer NOT NULL DEFAULT 1 CHECK(version>0));
INSERT INTO public.hyfe_relationship_controls(singleton) VALUES(true);
ALTER TABLE public.hyfe_relationship_controls ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hyfe_relationship_controls FROM PUBLIC,anon,authenticated;
GRANT SELECT(recruiting_enabled,sponsorship_enabled) ON public.hyfe_relationship_controls TO authenticated,anon;
CREATE POLICY relationship_controls_public_read ON public.hyfe_relationship_controls FOR SELECT TO anon,authenticated USING(true);

CREATE FUNCTION hyfe_private.stage_b_enabled(p_kind text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT coalesce((SELECT CASE p_kind WHEN 'recruiting' THEN recruiting_enabled WHEN 'sponsorship' THEN sponsorship_enabled ELSE false END FROM public.hyfe_relationship_controls WHERE singleton),false);
$$;
CREATE FUNCTION hyfe_private.require_stage_b(p_kind text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE enabled boolean;
BEGIN
 SELECT CASE p_kind WHEN 'recruiting' THEN recruiting_enabled WHEN 'sponsorship' THEN sponsorship_enabled ELSE false END INTO enabled FROM public.hyfe_relationship_controls WHERE singleton FOR SHARE;
 IF enabled IS DISTINCT FROM true THEN RAISE EXCEPTION 'This relationship workflow is not enabled' USING ERRCODE='42501'; END IF;
END; $$;

-- Consistent lock order serializes new relationship effects with account
-- suspension and participant block/consent changes. Existing historical reads,
-- cancellation, consent withdrawal and block/unblock remain permitted.
CREATE FUNCTION hyfe_private.assert_new_relationship(p_a uuid,p_b uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
BEGIN
 IF p_a IS NULL OR p_b IS NULL OR p_a=p_b OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=p_a) OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=p_b) THEN
  RAISE EXCEPTION 'Relationship unavailable' USING ERRCODE='42501';
 END IF;
 PERFORM hyfe_private.assert_account_interaction(least(p_a,p_b));
 PERFORM hyfe_private.assert_account_interaction(greatest(p_a,p_b));
 IF EXISTS(SELECT 1 FROM public.user_blocks WHERE (blocker_id=p_a AND blocked_id=p_b) OR (blocker_id=p_b AND blocked_id=p_a)) THEN
  RAISE EXCEPTION 'Relationship unavailable' USING ERRCODE='42501';
 END IF;
END; $$;
CREATE FUNCTION hyfe_private.lock_block_pair() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE a uuid; b uuid;
BEGIN
 IF TG_OP='DELETE' THEN a:=OLD.blocker_id;b:=OLD.blocked_id;ELSE a:=NEW.blocker_id;b:=NEW.blocked_id;END IF;
 PERFORM 1 FROM public.profiles WHERE id IN(a,b) ORDER BY id FOR NO KEY UPDATE;
 IF TG_OP='DELETE' THEN RETURN OLD;END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER stage_b_serialize_block_pair BEFORE INSERT OR DELETE ON public.user_blocks FOR EACH ROW EXECUTE FUNCTION hyfe_private.lock_block_pair();
-- Acquire the same actor lock before consent changes, including withdrawals.
-- The existing private consent writer retains its immutable history and rules.
CREATE OR REPLACE FUNCTION public.set_my_privacy(p_visible boolean,p_contact boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT hyfe_private.adult_student() THEN RAISE EXCEPTION 'Adult participant required' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.profiles WHERE id=auth.uid() FOR NO KEY UPDATE;
 PERFORM hyfe_private.set_my_privacy(p_visible,p_contact);
END; $$;
REVOKE ALL ON FUNCTION hyfe_private.stage_b_enabled(text),hyfe_private.require_stage_b(text),hyfe_private.assert_new_relationship(uuid,uuid),hyfe_private.lock_block_pair() FROM PUBLIC,anon,authenticated;
COMMIT;
