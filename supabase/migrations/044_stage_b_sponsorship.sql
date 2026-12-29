-- Stage B sponsorship is a separate, default-closed relationship domain.
-- No legacy booth, lead, ROI or payment contracts are reopened.
BEGIN;
CREATE TABLE public.sponsorship_packages(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id uuid NOT NULL REFERENCES public.events(id),
 name text NOT NULL CHECK(length(btrim(name)) BETWEEN 1 AND 120),
 description text NOT NULL CHECK(length(btrim(description)) BETWEEN 1 AND 2000),
 indicative_amount_minor bigint NOT NULL CHECK(indicative_amount_minor BETWEEN 0 AND 1000000000000),
 currency text NOT NULL CHECK(currency IN ('INR','USD','EUR','GBP')),
 active boolean NOT NULL DEFAULT true, version integer NOT NULL DEFAULT 1 CHECK(version>0),
 created_by uuid NOT NULL REFERENCES public.profiles(id), request_key uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(id,event_id), UNIQUE(created_by,request_key));
CREATE INDEX sponsorship_packages_event ON public.sponsorship_packages(event_id,active,id);
CREATE TABLE public.sponsorship_interests(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id uuid NOT NULL REFERENCES public.events(id),
 package_id uuid NOT NULL, package_version integer NOT NULL CHECK(package_version>0),
 package_snapshot jsonb NOT NULL, sponsor_id uuid NOT NULL REFERENCES public.profiles(id),
 owner_id uuid NOT NULL REFERENCES public.profiles(id), request_key uuid NOT NULL,
 initial_note text NOT NULL CHECK(length(btrim(initial_note)) BETWEEN 1 AND 1000),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','in_discussion','accepted','declined','withdrawn')),
 version integer NOT NULL DEFAULT 1 CHECK(version>0), created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(sponsor_id<>owner_id), FOREIGN KEY(package_id,event_id) REFERENCES public.sponsorship_packages(id,event_id),
 UNIQUE(sponsor_id,request_key),UNIQUE(id,event_id));
CREATE UNIQUE INDEX sponsorship_interest_active_once ON public.sponsorship_interests(package_id,sponsor_id)
 WHERE status IN ('pending','in_discussion','accepted');
CREATE INDEX sponsorship_interest_owner ON public.sponsorship_interests(owner_id,event_id,created_at DESC,id);
CREATE INDEX sponsorship_interest_sponsor ON public.sponsorship_interests(sponsor_id,created_at DESC,id);
CREATE TABLE public.sponsorship_interest_transitions(
 interest_id uuid NOT NULL REFERENCES public.sponsorship_interests(id), version integer NOT NULL,
 actor_id uuid NOT NULL REFERENCES public.profiles(id), request_key uuid NOT NULL,
 from_status text, to_status text NOT NULL CHECK(to_status IN ('pending','in_discussion','accepted','declined','withdrawn')),
 reason text NOT NULL CHECK(length(reason)<=500),
 recorded_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(interest_id,version), UNIQUE(actor_id,request_key));
CREATE TABLE public.sponsorship_room_messages(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),interest_id uuid NOT NULL REFERENCES public.sponsorship_interests(id),
 sender_id uuid NOT NULL REFERENCES public.profiles(id),request_key uuid NOT NULL,
 body text NOT NULL CHECK(length(btrim(body)) BETWEEN 1 AND 2000),created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(sender_id,request_key));
CREATE INDEX sponsorship_room_message_page ON public.sponsorship_room_messages(interest_id,created_at DESC,id DESC);
CREATE TABLE public.spend_ledger_entries(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),event_id uuid NOT NULL REFERENCES public.events(id),
 interest_id uuid,recorded_by uuid NOT NULL REFERENCES public.profiles(id),request_key uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('planned','spent')),amount_minor bigint NOT NULL CHECK(amount_minor BETWEEN 1 AND 1000000000000),
 currency text NOT NULL CHECK(currency IN ('INR','USD','EUR','GBP')),
 description text NOT NULL CHECK(length(btrim(description)) BETWEEN 1 AND 500),
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(interest_id,event_id) REFERENCES public.sponsorship_interests(id,event_id),
 UNIQUE(recorded_by,request_key));
CREATE INDEX spend_ledger_event ON public.spend_ledger_entries(event_id,interest_id,currency,kind,created_at);

-- No raw application-client read/write surface. Narrow JSON RPCs enforce exact
-- identity, role, gate and resource relationships. Historic rows remain intact.
ALTER TABLE public.sponsorship_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsorship_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsorship_interest_transitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsorship_room_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spend_ledger_entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sponsorship_packages,public.sponsorship_interests,public.sponsorship_interest_transitions,public.sponsorship_room_messages,public.spend_ledger_entries FROM PUBLIC,anon,authenticated;

CREATE FUNCTION hyfe_private.sponsor_role_active(p_user uuid,p_role text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT EXISTS(SELECT 1 FROM public.profiles p
 JOIN public.adult_attestations a ON a.user_id=p.id AND a.adult_confirmed IS TRUE AND a.policy_version='adult-18-v1'
 JOIN public.role_grants g ON g.user_id=p.id AND g.role=p_role AND g.revoked_at IS NULL
 WHERE p.id=p_user AND ((p_role='organizer' AND p.identity_kind IN('student','organizer')) OR (p_role='sponsor' AND p.identity_kind='sponsor')));
$$;
CREATE FUNCTION hyfe_private.sponsor_room_actor(p_interest uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT CASE WHEN i.owner_id=auth.uid() AND p.identity_kind IN('student','organizer') THEN 'organizer'
             WHEN i.sponsor_id=auth.uid() AND p.identity_kind='sponsor' THEN 'sponsor' END
 FROM public.sponsorship_interests i JOIN public.profiles p ON p.id=auth.uid()
 WHERE i.id=p_interest AND hyfe_private.adult_attested() AND auth.uid() IN(i.owner_id,i.sponsor_id);
$$;
CREATE FUNCTION hyfe_private.sponsor_room_can_contact(p_interest uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT coalesce((SELECT hyfe_private.stage_b_enabled('sponsorship')
 AND i.status IN('pending','in_discussion','accepted')
 AND e.cancelled_at IS NULL AND e.published_at IS NOT NULL
 AND e.owner_id=i.owner_id AND hyfe_private.sponsor_role_active(i.owner_id,'organizer')
 AND hyfe_private.sponsor_role_active(i.sponsor_id,'sponsor')
 AND NOT EXISTS(SELECT 1 FROM public.account_suspensions s WHERE s.suspended AND s.user_id IN(i.owner_id,i.sponsor_id))
 AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE (b.blocker_id=i.owner_id AND b.blocked_id=i.sponsor_id) OR (b.blocker_id=i.sponsor_id AND b.blocked_id=i.owner_id))
 FROM public.sponsorship_interests i JOIN public.events e ON e.id=i.event_id WHERE i.id=p_interest),false);
$$;
CREATE FUNCTION hyfe_private.sponsorship_package_projection(p public.sponsorship_packages) RETURNS jsonb
LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT jsonb_build_object('id',p.id,'event_id',p.event_id,'name',p.name,'description',p.description,
 'indicative_amount_minor',p.indicative_amount_minor,'currency',p.currency,'active',p.active,'version',p.version);
$$;
CREATE FUNCTION hyfe_private.sponsorship_interest_projection(p public.sponsorship_interests) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT jsonb_build_object('id',p.id,'event_id',p.event_id,'event_title',e.title,'event_slug',e.slug,
 'event_cancelled',e.cancelled_at IS NOT NULL,'package_id',p.package_id,'package_snapshot',p.package_snapshot,
 'counterpart_name',CASE WHEN p.owner_id=auth.uid() THEN coalesce(nullif(s.company_name,''),sp.display_name) ELSE op.display_name END,
 'status',p.status,'version',p.version,'created_at',p.created_at,'updated_at',p.updated_at)
 FROM public.events e JOIN public.profiles op ON op.id=p.owner_id JOIN public.profiles sp ON sp.id=p.sponsor_id
 LEFT JOIN public.sponsors s ON s.user_id=p.sponsor_id WHERE e.id=p.event_id;
$$;

CREATE FUNCTION public.list_public_sponsorship_packages(p_event uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT coalesce(jsonb_agg(hyfe_private.sponsorship_package_projection(x) ORDER BY x.name,x.id),'[]'::jsonb)
 FROM (SELECT p.* FROM public.sponsorship_packages p JOIN public.events e ON e.id=p.event_id
 WHERE hyfe_private.stage_b_enabled('sponsorship') AND e.id=p_event AND e.published_at IS NOT NULL
 AND e.cancelled_at IS NULL AND e.ends_at>now() AND p.active ORDER BY p.name,p.id LIMIT 100) x;
$$;
CREATE FUNCTION public.my_sponsor_opportunities(p_query text DEFAULT '',p_after uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE rows jsonb;
BEGIN
 IF NOT hyfe_private.active_role('sponsor') OR NOT hyfe_private.stage_b_enabled('sponsorship') THEN RAISE EXCEPTION 'Sponsorship opportunities unavailable' USING ERRCODE='42501'; END IF;
 IF length(coalesce(p_query,''))>100 THEN RAISE EXCEPTION 'Search too long' USING ERRCODE='23514'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.id),'[]'::jsonb) INTO rows FROM(
 SELECT e.id,e.title,e.slug,e.city,e.mode,e.starts_at,e.ends_at,e.timezone,
 (SELECT count(*) FROM public.sponsorship_packages p WHERE p.event_id=e.id AND p.active) package_count
 FROM public.events e WHERE e.published_at IS NOT NULL AND e.cancelled_at IS NULL AND e.ends_at>now()
 AND (p_after IS NULL OR e.id>p_after)
 AND (coalesce(btrim(p_query),'')='' OR position(lower(btrim(p_query)) in lower(e.title||' '||coalesce(e.city,'')))>0)
 AND EXISTS(SELECT 1 FROM public.sponsorship_packages p WHERE p.event_id=e.id AND p.active)
 ORDER BY e.id LIMIT 26) x;
 RETURN rows;
END; $$;
CREATE FUNCTION public.my_sponsor_opportunity(p_event uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE result jsonb;
BEGIN
 IF NOT hyfe_private.active_role('sponsor') OR NOT hyfe_private.stage_b_enabled('sponsorship') THEN RAISE EXCEPTION 'Sponsorship opportunity unavailable' USING ERRCODE='42501'; END IF;
 SELECT jsonb_build_object('id',e.id,'title',e.title,'slug',e.slug,'city',e.city,'mode',e.mode,
 'starts_at',e.starts_at,'ends_at',e.ends_at,'timezone',e.timezone,
 'packages',public.list_public_sponsorship_packages(e.id)) INTO result FROM public.events e
 WHERE e.id=p_event AND e.published_at IS NOT NULL AND e.cancelled_at IS NULL AND e.ends_at>now();
 IF result IS NULL THEN RAISE EXCEPTION 'Sponsorship opportunity unavailable' USING ERRCODE='42501'; END IF;
 RETURN result;
END; $$;

CREATE FUNCTION public.create_my_sponsorship_package(p_event uuid,p_key uuid,p_name text,p_description text,p_amount bigint,p_currency text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); e public.events%ROWTYPE; p public.sponsorship_packages%ROWTYPE;
BEGIN
 PERFORM hyfe_private.require_stage_b('sponsorship');
 IF NOT hyfe_private.approved_organizer() THEN RAISE EXCEPTION 'Organizer approval required' USING ERRCODE='42501'; END IF;
 PERFORM hyfe_private.assert_account_interaction(actor);
 SELECT * INTO e FROM public.events WHERE id=p_event FOR UPDATE;
 IF NOT FOUND OR e.owner_id<>actor THEN RAISE EXCEPTION 'Event unavailable' USING ERRCODE='42501'; END IF;
 IF p_key IS NULL OR length(btrim(coalesce(p_name,''))) NOT BETWEEN 1 AND 120 OR length(btrim(coalesce(p_description,''))) NOT BETWEEN 1 AND 2000
 OR p_amount IS NULL OR p_amount NOT BETWEEN 0 AND 1000000000000 OR p_currency IS NULL OR p_currency NOT IN('INR','USD','EUR','GBP')
 THEN RAISE EXCEPTION 'Invalid sponsorship package' USING ERRCODE='23514'; END IF;
 SELECT * INTO p FROM public.sponsorship_packages WHERE created_by=actor AND request_key=p_key;
 IF FOUND THEN
  IF (p.event_id,p.name,p.description,p.indicative_amount_minor,p.currency) IS DISTINCT FROM (p_event,btrim(p_name),btrim(p_description),p_amount,p_currency) THEN RAISE EXCEPTION 'Request key already used' USING ERRCODE='40001'; END IF;
  RETURN p.id;
 END IF;
 IF e.cancelled_at IS NOT NULL OR (e.ends_at IS NOT NULL AND e.ends_at<=now()) THEN RAISE EXCEPTION 'Event is closed' USING ERRCODE='23514'; END IF;
 IF (SELECT count(*) FROM public.sponsorship_packages WHERE event_id=p_event)>=100 THEN RAISE EXCEPTION 'Package limit reached' USING ERRCODE='23514'; END IF;
 INSERT INTO public.sponsorship_packages(event_id,name,description,indicative_amount_minor,currency,created_by,request_key)
 VALUES(p_event,btrim(p_name),btrim(p_description),p_amount,p_currency,actor,p_key) RETURNING * INTO p;
 RETURN p.id;
END; $$;
-- Terms are immutable. Archive and create a new offer rather than silently
-- rewriting a package on which a sponsor has already acted.
CREATE FUNCTION public.archive_my_sponsorship_package(p_package uuid,p_version integer) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); p public.sponsorship_packages%ROWTYPE;
BEGIN
 IF NOT hyfe_private.approved_organizer() THEN RAISE EXCEPTION 'Organizer approval required' USING ERRCODE='42501'; END IF;
 SELECT x.* INTO p FROM public.sponsorship_packages x JOIN public.events e ON e.id=x.event_id WHERE x.id=p_package AND e.owner_id=actor FOR UPDATE OF x;
 IF NOT FOUND THEN RAISE EXCEPTION 'Package unavailable' USING ERRCODE='42501'; END IF;
 IF p_version IS NULL OR p.version<>p_version THEN RAISE EXCEPTION 'Package changed; reload' USING ERRCODE='40001'; END IF;
 IF NOT p.active THEN RETURN p.version; END IF;
 UPDATE public.sponsorship_packages SET active=false,version=version+1,updated_at=now() WHERE id=p.id RETURNING version INTO p.version;
 RETURN p.version;
END; $$;
CREATE FUNCTION public.express_my_sponsorship_interest(p_package uuid,p_version integer,p_key uuid,p_note text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); owner uuid; p public.sponsorship_packages%ROWTYPE; e public.events%ROWTYPE; i public.sponsorship_interests%ROWTYPE;
BEGIN
 PERFORM hyfe_private.require_stage_b('sponsorship');
 IF NOT hyfe_private.active_role('sponsor') THEN RAISE EXCEPTION 'Sponsor approval required' USING ERRCODE='42501'; END IF;
 IF p_key IS NULL OR p_version IS NULL OR length(btrim(coalesce(p_note,''))) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Invalid interest' USING ERRCODE='23514'; END IF;
 SELECT ev.owner_id INTO owner FROM public.sponsorship_packages pk JOIN public.events ev ON ev.id=pk.event_id WHERE pk.id=p_package;
 IF owner IS NULL OR owner=actor THEN RAISE EXCEPTION 'Package unavailable' USING ERRCODE='42501'; END IF;
 PERFORM hyfe_private.assert_new_relationship(actor,owner);
 IF NOT hyfe_private.active_role('sponsor') OR NOT hyfe_private.sponsor_role_active(owner,'organizer') THEN RAISE EXCEPTION 'Sponsorship unavailable' USING ERRCODE='42501'; END IF;
 SELECT ev.* INTO e FROM public.events ev JOIN public.sponsorship_packages pk ON pk.event_id=ev.id WHERE pk.id=p_package FOR SHARE OF ev;
 SELECT * INTO p FROM public.sponsorship_packages WHERE id=p_package FOR SHARE;
 SELECT * INTO i FROM public.sponsorship_interests WHERE sponsor_id=actor AND request_key=p_key;
 IF FOUND THEN
  IF (i.package_id,i.package_version,i.initial_note) IS DISTINCT FROM (p_package,p_version,btrim(p_note)) THEN RAISE EXCEPTION 'Request key already used' USING ERRCODE='40001'; END IF;
  RETURN i.id;
 END IF;
 IF p.id IS NULL OR e.id IS NULL OR p.version<>p_version OR NOT p.active OR e.owner_id<>owner OR e.published_at IS NULL OR e.cancelled_at IS NOT NULL OR e.ends_at IS NULL OR e.ends_at<=now() THEN RAISE EXCEPTION 'Package no longer available; reload' USING ERRCODE='23514'; END IF;
 IF (SELECT count(*) FROM public.sponsorship_interests WHERE sponsor_id=actor AND created_at>now()-interval '1 hour')>=20 THEN RAISE EXCEPTION 'Interest rate limit reached' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT 1 FROM public.sponsorship_interests WHERE package_id=p.id AND sponsor_id=actor AND status IN('pending','in_discussion','accepted')) THEN RAISE EXCEPTION 'Active interest already exists' USING ERRCODE='40001'; END IF;
 INSERT INTO public.sponsorship_interests(event_id,package_id,package_version,package_snapshot,sponsor_id,owner_id,request_key,initial_note)
 VALUES(e.id,p.id,p.version,hyfe_private.sponsorship_package_projection(p),actor,owner,p_key,btrim(p_note)) RETURNING * INTO i;
 INSERT INTO public.sponsorship_interest_transitions(interest_id,version,actor_id,request_key,from_status,to_status,reason)
 VALUES(i.id,1,actor,p_key,NULL,'pending','Interest expressed');
 INSERT INTO public.sponsorship_room_messages(interest_id,sender_id,request_key,body) VALUES(i.id,actor,p_key,btrim(p_note));
 INSERT INTO public.notifications(user_id,type,resource_type,resource_id,dedupe_key) VALUES(owner,'sponsor_interest','sponsorship_interest',i.id::text,'sponsorship-interest:'||i.id||':1');
 RETURN i.id;
END; $$;
CREATE FUNCTION public.decide_my_sponsorship_interest(p_interest uuid,p_version integer,p_key uuid,p_status text,p_reason text DEFAULT '') RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); direction text; i public.sponsorship_interests%ROWTYPE; prior public.sponsorship_interest_transitions%ROWTYPE; e public.events%ROWTYPE; p public.sponsorship_packages%ROWTYPE; recipient uuid;
BEGIN
 direction:=hyfe_private.sponsor_room_actor(p_interest);
 IF direction IS NULL THEN RAISE EXCEPTION 'Interest unavailable' USING ERRCODE='42501'; END IF;
 IF p_key IS NULL OR p_version IS NULL OR p_status IS NULL OR length(btrim(coalesce(p_reason,'')))>500 OR
 (direction='organizer' AND p_status NOT IN('in_discussion','accepted','declined')) OR (direction='sponsor' AND p_status<>'withdrawn') THEN
 RAISE EXCEPTION 'Invalid sponsorship decision' USING ERRCODE='23514'; END IF;
 SELECT * INTO i FROM public.sponsorship_interests WHERE id=p_interest;
 IF p_status IN('accepted','in_discussion') THEN
  PERFORM hyfe_private.require_stage_b('sponsorship');
  PERFORM hyfe_private.assert_new_relationship(i.owner_id,i.sponsor_id);
 END IF;
 SELECT * INTO i FROM public.sponsorship_interests WHERE id=p_interest FOR UPDATE;
 SELECT * INTO prior FROM public.sponsorship_interest_transitions WHERE actor_id=actor AND request_key=p_key;
 IF FOUND THEN
  IF (prior.interest_id,prior.version,prior.to_status,prior.reason) IS DISTINCT FROM (p_interest,p_version+1,p_status,btrim(coalesce(p_reason,''))) THEN RAISE EXCEPTION 'Request key already used' USING ERRCODE='40001'; END IF;
  RETURN prior.version;
 END IF;
 IF i.version<>p_version THEN RAISE EXCEPTION 'Interest changed; reload' USING ERRCODE='40001'; END IF;
 IF i.status NOT IN('pending','in_discussion') OR i.status=p_status THEN RAISE EXCEPTION 'Interest cannot change to that state' USING ERRCODE='23514'; END IF;
 IF p_status IN('accepted','in_discussion') THEN
  SELECT * INTO e FROM public.events WHERE id=i.event_id FOR SHARE;
  SELECT * INTO p FROM public.sponsorship_packages WHERE id=i.package_id FOR SHARE;
  IF NOT hyfe_private.sponsor_room_can_contact(i.id) OR NOT p.active OR e.ends_at IS NULL OR e.ends_at<=now() THEN RAISE EXCEPTION 'Interest no longer available' USING ERRCODE='42501'; END IF;
 END IF;
 UPDATE public.sponsorship_interests SET status=p_status,version=version+1,updated_at=now() WHERE id=i.id;
 INSERT INTO public.sponsorship_interest_transitions(interest_id,version,actor_id,request_key,from_status,to_status,reason)
 VALUES(i.id,i.version+1,actor,p_key,i.status,p_status,btrim(coalesce(p_reason,'')));
 recipient:=CASE WHEN direction='organizer' THEN i.sponsor_id ELSE i.owner_id END;
 INSERT INTO public.notifications(user_id,type,resource_type,resource_id,dedupe_key) VALUES(recipient,'sponsor_interest','sponsorship_interest',i.id::text,'sponsorship-interest:'||i.id||':'||(i.version+1));
 RETURN i.version+1;
END; $$;

CREATE FUNCTION public.send_my_sponsorship_message(p_interest uuid,p_key uuid,p_body text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); direction text; i public.sponsorship_interests%ROWTYPE; m public.sponsorship_room_messages%ROWTYPE; recipient uuid;
BEGIN
 PERFORM hyfe_private.require_stage_b('sponsorship');
 direction:=hyfe_private.sponsor_room_actor(p_interest);
 IF direction IS NULL THEN RAISE EXCEPTION 'Room unavailable' USING ERRCODE='42501'; END IF;
 IF p_key IS NULL OR length(btrim(coalesce(p_body,''))) NOT BETWEEN 1 AND 2000 THEN RAISE EXCEPTION 'Invalid message' USING ERRCODE='23514'; END IF;
 SELECT * INTO i FROM public.sponsorship_interests WHERE id=p_interest;
 PERFORM hyfe_private.assert_new_relationship(i.owner_id,i.sponsor_id);
 SELECT * INTO i FROM public.sponsorship_interests WHERE id=p_interest FOR SHARE;
 PERFORM 1 FROM public.events WHERE id=i.event_id FOR SHARE;
 IF NOT hyfe_private.sponsor_room_can_contact(i.id) THEN RAISE EXCEPTION 'New messages unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO m FROM public.sponsorship_room_messages WHERE sender_id=actor AND request_key=p_key;
 IF FOUND THEN
  IF (m.interest_id,m.body) IS DISTINCT FROM (p_interest,btrim(p_body)) THEN RAISE EXCEPTION 'Request key already used' USING ERRCODE='40001'; END IF;
  RETURN m.id;
 END IF;
 IF (SELECT count(*) FROM public.sponsorship_room_messages WHERE sender_id=actor AND created_at>now()-interval '1 minute')>=20 THEN RAISE EXCEPTION 'Message rate limit reached' USING ERRCODE='23514'; END IF;
 INSERT INTO public.sponsorship_room_messages(interest_id,sender_id,request_key,body) VALUES(i.id,actor,p_key,btrim(p_body)) RETURNING * INTO m;
 recipient:=CASE WHEN direction='organizer' THEN i.sponsor_id ELSE i.owner_id END;
 INSERT INTO public.notifications(user_id,type,resource_type,resource_id,dedupe_key) VALUES(recipient,'sponsor_interest','sponsorship_interest',i.id::text,'sponsorship-message:'||m.id);
 RETURN m.id;
END; $$;
CREATE FUNCTION public.block_my_sponsorship_counterpart(p_interest uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); direction text; i public.sponsorship_interests%ROWTYPE; target uuid;
BEGIN
 direction:=hyfe_private.sponsor_room_actor(p_interest);
 IF direction IS NULL THEN RAISE EXCEPTION 'Room unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO i FROM public.sponsorship_interests WHERE id=p_interest;
 target:=CASE WHEN direction='organizer' THEN i.sponsor_id ELSE i.owner_id END;
 -- Same profile-lock order as the shared new-relationship guard.
 PERFORM 1 FROM public.profiles WHERE id IN(actor,target) ORDER BY id FOR UPDATE;
 INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES(actor,target) ON CONFLICT(blocker_id,blocked_id) DO NOTHING;
 RETURN true;
END; $$;
CREATE FUNCTION public.my_sponsorship_interests(p_event uuid DEFAULT NULL,p_after uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE result jsonb;
BEGIN
 IF NOT hyfe_private.adult_attested() THEN RAISE EXCEPTION 'Sponsorship unavailable' USING ERRCODE='42501'; END IF;
 SELECT coalesce(jsonb_agg(hyfe_private.sponsorship_interest_projection(x) ORDER BY x.id),'[]'::jsonb) INTO result FROM(
 SELECT i.* FROM public.sponsorship_interests i WHERE auth.uid() IN(i.owner_id,i.sponsor_id)
 AND hyfe_private.sponsor_room_actor(i.id) IS NOT NULL AND (p_event IS NULL OR i.event_id=p_event)
 AND (p_after IS NULL OR i.id>p_after) ORDER BY i.id LIMIT 26) x;
 RETURN result;
END; $$;
CREATE FUNCTION public.my_sponsorship_room(p_interest uuid,p_before timestamptz DEFAULT NULL,p_before_id uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE direction text; i public.sponsorship_interests%ROWTYPE; can_contact boolean; can_decide boolean;
BEGIN
 direction:=hyfe_private.sponsor_room_actor(p_interest);
 IF direction IS NULL THEN RAISE EXCEPTION 'Room unavailable' USING ERRCODE='42501'; END IF;
 IF (p_before IS NULL)<>(p_before_id IS NULL) THEN RAISE EXCEPTION 'Invalid message cursor' USING ERRCODE='23514'; END IF;
 SELECT * INTO i FROM public.sponsorship_interests WHERE id=p_interest;
 can_contact:=hyfe_private.sponsor_room_can_contact(i.id);
 can_decide:=can_contact AND EXISTS(SELECT 1 FROM public.events e JOIN public.sponsorship_packages p ON p.event_id=e.id
 WHERE e.id=i.event_id AND p.id=i.package_id AND p.active AND e.ends_at>now());
 RETURN jsonb_build_object('interest',hyfe_private.sponsorship_interest_projection(i),'direction',direction,'can_contact',can_contact,'can_decide',can_decide,
 'history',(SELECT coalesce(jsonb_agg(jsonb_build_object('version',t.version,'from_status',t.from_status,'to_status',t.to_status,'reason',t.reason,'recorded_at',t.recorded_at,
 'actor',CASE WHEN t.actor_id=i.owner_id THEN 'organizer' ELSE 'sponsor' END) ORDER BY t.version),'[]'::jsonb) FROM public.sponsorship_interest_transitions t WHERE t.interest_id=i.id),
 'messages',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',m.id,'body',m.body,'created_at',m.created_at,'sender',CASE WHEN m.sender_id=i.owner_id THEN 'organizer' ELSE 'sponsor' END) ORDER BY m.created_at DESC,m.id DESC),'[]'::jsonb)
 FROM (SELECT * FROM public.sponsorship_room_messages m WHERE m.interest_id=i.id AND (p_before IS NULL OR (m.created_at,m.id)<(p_before,p_before_id)) ORDER BY m.created_at DESC,m.id DESC LIMIT 41) m));
END; $$;

-- Explicit owner-reported entries, independent from relationship acceptance.
CREATE FUNCTION public.record_my_sponsorship_spend(p_event uuid,p_interest uuid,p_key uuid,p_kind text,p_amount bigint,p_currency text,p_description text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE actor uuid:=auth.uid(); e public.events%ROWTYPE; i public.sponsorship_interests%ROWTYPE; s public.spend_ledger_entries%ROWTYPE;
BEGIN
 PERFORM hyfe_private.require_stage_b('sponsorship');
 IF NOT hyfe_private.approved_organizer() THEN RAISE EXCEPTION 'Organizer approval required' USING ERRCODE='42501'; END IF;
 -- Attributable descriptions become visible to the sponsor; do not allow
 -- a ledger entry to become a side channel after account blocking.
 IF p_interest IS NOT NULL THEN
  SELECT * INTO i FROM public.sponsorship_interests WHERE id=p_interest AND event_id=p_event AND owner_id=actor;
  IF NOT FOUND THEN RAISE EXCEPTION 'Entry requires an accepted interest in matching currency' USING ERRCODE='23514'; END IF;
  PERFORM hyfe_private.assert_new_relationship(actor,i.sponsor_id);
  IF NOT hyfe_private.sponsor_role_active(i.sponsor_id,'sponsor') THEN RAISE EXCEPTION 'Relationship unavailable' USING ERRCODE='42501'; END IF;
 ELSE
  PERFORM hyfe_private.assert_account_interaction(actor);
 END IF;
 SELECT * INTO e FROM public.events WHERE id=p_event FOR SHARE;
 IF NOT FOUND OR e.owner_id<>actor THEN RAISE EXCEPTION 'Event unavailable' USING ERRCODE='42501'; END IF;
 IF p_key IS NULL OR p_kind IS NULL OR p_kind NOT IN('planned','spent') OR p_amount IS NULL OR p_amount NOT BETWEEN 1 AND 1000000000000
 OR p_currency IS NULL OR p_currency NOT IN('INR','USD','EUR','GBP') OR length(btrim(coalesce(p_description,''))) NOT BETWEEN 1 AND 500 THEN
 RAISE EXCEPTION 'Invalid organizer-reported entry' USING ERRCODE='23514'; END IF;
 SELECT * INTO s FROM public.spend_ledger_entries WHERE recorded_by=actor AND request_key=p_key;
 IF FOUND THEN
  IF (s.event_id,s.interest_id,s.kind,s.amount_minor,s.currency,s.description) IS DISTINCT FROM (p_event,p_interest,p_kind,p_amount,p_currency,btrim(p_description)) THEN RAISE EXCEPTION 'Request key already used' USING ERRCODE='40001'; END IF;
  RETURN s.id;
 END IF;
 IF p_interest IS NOT NULL THEN
  SELECT * INTO i FROM public.sponsorship_interests WHERE id=p_interest AND event_id=p_event AND owner_id=actor FOR SHARE;
  IF NOT FOUND OR i.status<>'accepted' OR i.package_snapshot->>'currency' IS DISTINCT FROM p_currency THEN RAISE EXCEPTION 'Entry requires an accepted interest in matching currency' USING ERRCODE='23514'; END IF;
 END IF;
 INSERT INTO public.spend_ledger_entries(event_id,interest_id,recorded_by,request_key,kind,amount_minor,currency,description)
 VALUES(p_event,p_interest,actor,p_key,p_kind,p_amount,p_currency,btrim(p_description)) RETURNING * INTO s;
 RETURN s.id;
END; $$;
CREATE FUNCTION hyfe_private.sponsorship_spend_summary(p_event uuid,p_interest uuid,p_owner boolean) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.currency),'[]'::jsonb) FROM(
 SELECT currency,coalesce(sum(amount_minor) FILTER(WHERE kind='planned'),0) planned_minor,
 coalesce(sum(amount_minor) FILTER(WHERE kind='spent'),0) spent_minor,count(*) entry_count
 FROM public.spend_ledger_entries WHERE event_id=p_event AND (p_owner OR interest_id=p_interest) GROUP BY currency) x;
$$;
CREATE FUNCTION hyfe_private.sponsorship_spend_entries(p_event uuid,p_interest uuid,p_owner boolean) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',s.id,'interest_id',s.interest_id,'kind',s.kind,'amount_minor',s.amount_minor,
 'currency',s.currency,'description',s.description,'created_at',s.created_at) ORDER BY s.created_at DESC,s.id DESC),'[]'::jsonb)
 FROM (SELECT * FROM public.spend_ledger_entries WHERE event_id=p_event AND (p_owner OR interest_id=p_interest) ORDER BY created_at DESC,id DESC LIMIT 100) s;
$$;
CREATE FUNCTION public.my_organizer_sponsorship(p_event uuid,p_after uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE e public.events%ROWTYPE;
BEGIN
 IF NOT hyfe_private.approved_organizer() THEN RAISE EXCEPTION 'Organizer approval required' USING ERRCODE='42501'; END IF;
 SELECT * INTO e FROM public.events WHERE id=p_event AND owner_id=auth.uid();
 IF NOT FOUND THEN RAISE EXCEPTION 'Event unavailable' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('event',jsonb_build_object('id',e.id,'title',e.title,'slug',e.slug,'published_at',e.published_at,'cancelled_at',e.cancelled_at,'judging_enabled',e.judging_enabled,'ends_at',e.ends_at),
 'enabled',hyfe_private.stage_b_enabled('sponsorship'),
 'packages',(SELECT coalesce(jsonb_agg(hyfe_private.sponsorship_package_projection(p) ORDER BY p.created_at DESC,p.id),'[]'::jsonb) FROM public.sponsorship_packages p WHERE p.event_id=e.id),
 'interests',public.my_sponsorship_interests(e.id,p_after),
 'totals',hyfe_private.sponsorship_spend_summary(e.id,NULL,true),'entries',hyfe_private.sponsorship_spend_entries(e.id,NULL,true));
END; $$;
CREATE FUNCTION public.my_sponsorship_report(p_interest uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' SET row_security=off AS $$
DECLARE direction text; i public.sponsorship_interests%ROWTYPE; e public.events%ROWTYPE; outcome jsonb;
BEGIN
 direction:=hyfe_private.sponsor_room_actor(p_interest);
 IF direction IS NULL THEN RAISE EXCEPTION 'Report unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO i FROM public.sponsorship_interests WHERE id=p_interest;
 SELECT * INTO e FROM public.events WHERE id=i.event_id;
 IF e.published_at IS NOT NULL AND e.cancelled_at IS NULL THEN
  IF e.judging_enabled THEN
   SELECT jsonb_build_object('kind','judged','version',p.publication_version,'published_at',p.published_at,
   'registrations',p.payload->'registrations','teams',p.payload->'teams','submitted_projects',p.payload->'submitted_projects')
   INTO outcome FROM public.judged_result_publications p WHERE p.event_id=e.id ORDER BY p.publication_version DESC LIMIT 1;
  ELSE
   SELECT jsonb_build_object('kind','unjudged','version',p.event_version,'published_at',p.published_at,
   'registrations',p.registrations,'teams',p.teams,'submitted_projects',p.submitted_projects)
   INTO outcome FROM public.event_outcome_snapshots p WHERE p.event_id=e.id ORDER BY p.event_version DESC LIMIT 1;
  END IF;
 END IF;
 RETURN jsonb_build_object('interest',hyfe_private.sponsorship_interest_projection(i),
 'published_outcome',outcome,'totals',hyfe_private.sponsorship_spend_summary(e.id,i.id,false),
 'entries',hyfe_private.sponsorship_spend_entries(e.id,i.id,false));
END; $$;

REVOKE ALL ON FUNCTION hyfe_private.sponsor_role_active(uuid,text),hyfe_private.sponsor_room_actor(uuid),
 hyfe_private.sponsor_room_can_contact(uuid),hyfe_private.sponsorship_package_projection(public.sponsorship_packages),
 hyfe_private.sponsorship_interest_projection(public.sponsorship_interests),
 hyfe_private.sponsorship_spend_summary(uuid,uuid,boolean),hyfe_private.sponsorship_spend_entries(uuid,uuid,boolean)
 FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.list_public_sponsorship_packages(uuid),public.my_sponsor_opportunities(text,uuid),
 public.my_sponsor_opportunity(uuid),public.create_my_sponsorship_package(uuid,uuid,text,text,bigint,text),
 public.archive_my_sponsorship_package(uuid,integer),public.express_my_sponsorship_interest(uuid,integer,uuid,text),
 public.decide_my_sponsorship_interest(uuid,integer,uuid,text,text),public.send_my_sponsorship_message(uuid,uuid,text),
 public.block_my_sponsorship_counterpart(uuid),public.my_sponsorship_interests(uuid,uuid),public.my_sponsorship_room(uuid,timestamptz,uuid),
 public.record_my_sponsorship_spend(uuid,uuid,uuid,text,bigint,text,text),public.my_organizer_sponsorship(uuid,uuid),
 public.my_sponsorship_report(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.list_public_sponsorship_packages(uuid) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION public.my_sponsor_opportunities(text,uuid),public.my_sponsor_opportunity(uuid),
 public.create_my_sponsorship_package(uuid,uuid,text,text,bigint,text),public.archive_my_sponsorship_package(uuid,integer),
 public.express_my_sponsorship_interest(uuid,integer,uuid,text),public.decide_my_sponsorship_interest(uuid,integer,uuid,text,text),
 public.send_my_sponsorship_message(uuid,uuid,text),public.block_my_sponsorship_counterpart(uuid),
 public.my_sponsorship_interests(uuid,uuid),public.my_sponsorship_room(uuid,timestamptz,uuid),
 public.record_my_sponsorship_spend(uuid,uuid,uuid,text,bigint,text,text),public.my_organizer_sponsorship(uuid,uuid),
 public.my_sponsorship_report(uuid) TO authenticated;
COMMIT;
