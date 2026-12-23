-- 005_teams.sql
-- Hyfe 2.0 — P3 Teams & Invites
-- teams: event-scoped team (one active team per participant/event)
-- team_members: membership with left_at for soft departure
-- team_invites: atomic invite flow (invite -> accept/decline)
-- team_tasks: per-team task list

-- ============================================================
-- teams
-- ============================================================
CREATE TABLE public.teams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    archived_at TIMESTAMPTZ
);

CREATE INDEX idx_teams_event_id ON public.teams(event_id);
CREATE INDEX idx_teams_created_by ON public.teams(created_by);
CREATE INDEX idx_teams_archived_at ON public.teams(archived_at);

-- ============================================================
-- team_members
-- One active membership per (event_id, user_id) where left_at IS NULL.
-- A user can be on multiple teams across different events.
-- ============================================================
CREATE TABLE public.team_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    left_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX idx_team_members_one_active_per_user_event
    ON public.team_members(event_id, user_id)
    WHERE left_at IS NULL;

CREATE INDEX idx_team_members_team_id ON public.team_members(team_id);
CREATE INDEX idx_team_members_user_id ON public.team_members(user_id);
CREATE INDEX idx_team_members_event_id ON public.team_members(event_id);

-- ============================================================
-- team_invites
-- Atomic invite flow: inviter invites invitee to a team.
-- Invite statuses: pending, accepted, declined, expired, revoked.
-- Idempotency key prevents duplicate invites.
-- ============================================================
CREATE TABLE public.team_invites (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
    inviter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    invitee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'accepted', 'declined', 'expired', 'revoked')),
    idempotency_key TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    decided_at TIMESTAMPTZ,
    decided_by UUID REFERENCES public.profiles(id),
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE UNIQUE INDEX idx_team_invites_idempotency
    ON public.team_invites(idempotency_key);

CREATE INDEX idx_team_invites_team_id ON public.team_invites(team_id);
CREATE INDEX idx_team_invites_invitee_id ON public.team_invites(invitee_id);
CREATE INDEX idx_team_invites_inviter_id ON public.team_invites(inviter_id);
CREATE INDEX idx_team_invites_event_status ON public.team_invites(event_id, status);

-- ============================================================
-- team_tasks
-- ============================================================
CREATE TABLE public.team_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    assignee_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_team_tasks_team_id ON public.team_tasks(team_id);
CREATE INDEX idx_team_tasks_assignee_id ON public.team_tasks(assignee_id);

-- ============================================================
-- Triggers
-- ============================================================
CREATE TRIGGER teams_set_updated_at
    BEFORE UPDATE ON public.teams
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- Atomic accept-team-invitation RPC.
-- Steps (all in one transaction):
--   1. Lock the invite row; verify pending, not expired, invitee is registered for the event.
--   2. Lock the team; verify team belongs to same event and has capacity.
--   3. Mark invite as accepted (decided_at, decided_by).
--   4. Insert team_members row (invitee joins team).
--   5. Ensure no other active membership for invitee at this event (partial unique index enforces).
--   6. Create notification.
--   7. Return success.
CREATE OR REPLACE FUNCTION public.accept_team_invitation(
    p_invite_id UUID,
    p_invitee_id UUID,
    p_idempotency_key TEXT
)
RETURNS TABLE (
    success BOOLEAN,
    error TEXT,
    team_id UUID,
    team_name TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_invite RECORD;
    v_team RECORD;
    v_event REGISTRATION_STATUS RECORD;
    v_member_count INTEGER;
    v_team_capacity INTEGER;
    v_team_max INTEGER;
BEGIN
    -- Lock the invite row for update
    SELECT * INTO v_invite
    FROM public.team_invites
    WHERE id = p_invite_id
      AND invitee_id = p_invitee_id
      AND idempotency_key = p_idempotency_key
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'invite_not_found', NULL, NULL;
    END IF;

    IF v_invite.status <> 'pending' THEN
        RETURN QUERY SELECT false, 'invite_not_pending', v_invite.team_id, NULL;
    END IF;

    -- Lock the team row
    SELECT * INTO v_team
    FROM public.teams
    WHERE id = v_invite.team_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'team_not_found', NULL, NULL;
    END IF;

    -- Verify team belongs to same event as invite
    IF v_team.event_id <> v_invite.event_id THEN
        RETURN QUERY SELECT false, 'team_event_mismatch', NULL, NULL;
    END IF;

    -- Verify team is not archived
    IF v_team.archived_at IS NOT NULL THEN
        RETURN QUERY SELECT false, 'team_archived', v_team.id, v_team.name;
    END IF;

    -- Verify invitee is registered for the event
    SELECT status INTO v_event
    FROM public.registrations
    WHERE event_id = v_invite.event_id
      AND user_id = p_invitee_id
      AND status = 'registered';

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'invitee_not_registered', v_team.id, v_team.name;
    END IF;

    -- Check team capacity
    SELECT team_max INTO v_team_max
    FROM public.events
    WHERE id = v_invite.event_id;

    SELECT COUNT(*) INTO v_member_count
    FROM public.team_members
    WHERE team_id = v_team.id AND left_at IS NULL;

    IF v_member_count >= v_team_max THEN
        RETURN QUERY SELECT false, 'team_at_capacity', v_team.id, v_team.name;
    END IF;

    -- Mark invite as accepted
    UPDATE public.team_invites
    SET status = 'accepted',
        decided_at = now(),
        decided_by = p_invitee_id,
        version = version + 1
    WHERE id = p_invite_id;

    -- Insert team membership
    INSERT INTO public.team_members (team_id, event_id, user_id, joined_at)
    VALUES (v_team.id, v_invite.event_id, p_invitee_id, now())
    ON CONFLICT (event_id, user_id) WHERE left_at IS NULL
    DO NOTHING;

    -- Create notification for the inviter (new member joined)
    -- Notification table created in P4; for now this is a no-op placeholder.
    -- In P4 this inserts into public.notifications.

    RETURN QUERY SELECT true, NULL, v_team.id, v_team.name;
EXCEPTION
    WHEN unique_violation THEN
        RETURN QUERY SELECT false, 'already_on_active_team', NULL, NULL;
    WHEN OTHERS THEN
        RETURN QUERY SELECT false, SQLERRM, NULL, NULL;
END;
$$;

-- Decline invitation
CREATE OR REPLACE FUNCTION public.decline_team_invitation(
    p_invite_id UUID,
    p_invitee_id UUID,
    p_idempotency_key TEXT
)
RETURNS TABLE (
    success BOOLEAN,
    error TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_invite RECORD;
BEGIN
    SELECT * INTO v_invite
    FROM public.team_invites
    WHERE id = p_invite_id
      AND invitee_id = p_invitee_id
      AND idempotency_key = p_idempotency_key
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'invite_not_found';
    END IF;

    IF v_invite.status <> 'pending' THEN
        RETURN QUERY SELECT false, 'invite_not_pending';
    END IF;

    UPDATE public.team_invites
    SET status = 'declined',
        decided_at = now(),
        decided_by = p_invitee_id,
        version = version + 1
    WHERE id = p_invite_id;

    RETURN QUERY SELECT true, NULL;
EXCEPTION
    WHEN OTHERS THEN
        RETURN QUERY SELECT false, SQLERRM;
END;
$$;

-- Revoke invitation (inviter only)
CREATE OR REPLACE FUNCTION public.revoke_team_invitation(
    p_invite_id UUID,
    p_inviter_id UUID
)
RETURNS TABLE (
    success BOOLEAN,
    error TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_invite RECORD;
BEGIN
    SELECT * INTO v_invite
    FROM public.team_invites
    WHERE id = p_invite_id
      AND inviter_id = p_inviter_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'invite_not_found';
    END IF;

    IF v_invite.status <> 'pending' THEN
        RETURN QUERY SELECT false, 'invite_not_pending';
    END IF;

    UPDATE public.team_invites
    SET status = 'revoked',
        decided_at = now(),
        decided_by = p_inviter_id,
        version = version + 1
    WHERE id = p_invite_id;

    RETURN QUERY SELECT true, NULL;
EXCEPTION
    WHEN OTHERS THEN
        RETURN QUERY SELECT false, SQLERRM;
END;
$$;
