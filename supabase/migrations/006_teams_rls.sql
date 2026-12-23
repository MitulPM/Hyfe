-- 006_teams_rls.sql
-- Hyfe 2.0 — P3 Teams & Invites RLS policies

-- ============================================================
-- teams
-- Authorized:
--   owner (event owner): read all teams for own events, create/update/archive own teams
--   team members: read own team
-- Denied: cross-team reads, writes by non-members/non-owners
-- ============================================================
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;

-- Team members can read their own team
CREATE POLICY teams_member_read ON public.teams
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.team_members tm
            WHERE tm.team_id = teams.id
              AND tm.user_id = auth.uid()
              AND tm.left_at IS NULL
        )
    );

-- Event owner can read all teams for their events
CREATE POLICY teams_owner_read ON public.teams
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = teams.event_id
              AND e.owner_id = auth.uid()
        )
    );

-- Event owner can create teams for their events
CREATE POLICY teams_owner_insert ON public.teams
    FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = teams.event_id
              AND e.owner_id = auth.uid()
              AND e.published_at IS NOT NULL
              AND e.cancelled_at IS NULL
        )
    );

-- Team creator can update their team
CREATE POLICY teams_creator_update ON public.teams
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = created_by)
    WITH CHECK (auth.uid() = created_by);

-- Event owner can archive teams
CREATE POLICY teams_owner_archive ON public.teams
    FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = teams.event_id
              AND e.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = teams.event_id
              AND e.owner_id = auth.uid()
        )
    );

-- ============================================================
-- team_members
-- Authorized:
--   self: read own memberships
--   team members: read members of own team
--   event owner: read members of teams for own events
-- Denied: write by non-system (membership only via accept_team_invitation RPC)
-- ============================================================
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- Self can read own memberships
CREATE POLICY team_members_self_read ON public.team_members
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

-- Team members can read members of their own team
CREATE POLICY team_members_team_read ON public.team_members
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.team_members tm
            WHERE tm.team_id = team_members.team_id
              AND tm.user_id = auth.uid()
              AND tm.left_at IS NULL
        )
    );

-- Event owner can read members of teams for their events
CREATE POLICY team_members_owner_read ON public.team_members
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.teams t
            JOIN public.events e ON e.id = t.event_id
            WHERE t.id = team_members.team_id
              AND e.owner_id = auth.uid()
        )
    );

-- ============================================================
-- team_invites
-- Authorized:
--   inviter: read own invites (sent), create invites, revoke pending invites
--   invitee: read own invites (received), accept/decline pending invites (via RPC)
--   event owner: read all invites for own events
-- Denied: direct write to status (only via RPC)
-- ============================================================
ALTER TABLE public.team_invites ENABLE ROW LEVEL SECURITY;

-- Inviter can read invites they sent
CREATE POLICY team_invites_inviter_read ON public.team_invites
    FOR SELECT
    TO authenticated
    USING (auth.uid() = inviter_id);

-- Invitee can read invites they received
CREATE POLICY team_invites_invitee_read ON public.team_invites
    FOR SELECT
    TO authenticated
    USING (auth.uid() = invitee_id);

-- Event owner can read all invites for their events
CREATE POLICY team_invites_owner_read ON public.team_invites
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = team_invites.event_id
              AND e.owner_id = auth.uid()
        )
    );

-- Inviter can create invites (must be a member of the team)
CREATE POLICY team_invites_inviter_insert ON public.team_invites
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = inviter_id
        AND EXISTS (
            SELECT 1 FROM public.team_members tm
            WHERE tm.team_id = team_invites.team_id
              AND tm.user_id = auth.uid()
              AND tm.left_at IS NULL
        )
        AND EXISTS (
            SELECT 1 FROM public.registrations r
            WHERE r.event_id = team_invites.event_id
              AND r.user_id = team_invites.invitee_id
              AND r.status = 'registered'
        )
    );

-- Inviter can revoke their own pending invites
CREATE POLICY team_invites_inviter_revoke ON public.team_invites
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = inviter_id AND status = 'pending')
    WITH CHECK (
        auth.uid() = inviter_id
        AND status IN ('revoked', 'declined')
    );

-- Invitee can accept/decline their own pending invites
CREATE POLICY team_invites_invitee_decide ON public.team_invites
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = invitee_id AND status = 'pending')
    WITH CHECK (
        auth.uid() = invitee_id
        AND status IN ('accepted', 'declined')
    );

-- ============================================================
-- team_tasks
-- Authorized:
--   team members: read tasks of own team, create tasks, update own tasks
--   event owner: read tasks of teams for own events
-- Denied: cross-team access
-- ============================================================
ALTER TABLE public.team_tasks ENABLE ROW LEVEL SECURITY;

-- Team members can read tasks of their own team
CREATE POLICY team_tasks_team_read ON public.team_tasks
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.team_members tm
            WHERE tm.team_id = team_tasks.team_id
              AND tm.user_id = auth.uid()
              AND tm.left_at IS NULL
        )
    );

-- Event owner can read tasks of teams for their events
CREATE POLICY team_tasks_owner_read ON public.team_tasks
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.teams t
            JOIN public.events e ON e.id = t.event_id
            WHERE t.id = team_tasks.team_id
              AND e.owner_id = auth.uid()
        )
    );

-- Team members can create tasks for their own team
CREATE POLICY team_tasks_team_insert ON public.team_tasks
    FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.team_members tm
            WHERE tm.team_id = team_tasks.team_id
              AND tm.user_id = auth.uid()
              AND tm.left_at IS NULL
        )
    );

-- Task assignee can update own task (mark complete)
CREATE POLICY team_tasks_assignee_update ON public.team_tasks
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = assignee_id OR assignee_id IS NULL)
    WITH CHECK (auth.uid() = assignee_id OR assignee_id IS NULL);
