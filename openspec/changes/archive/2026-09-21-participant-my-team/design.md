# Design

## Context

See `proposal.md` - Why. This change extends the Zustand `invites-store` created by `participant-team-matching` (`src/lib/invites-store.ts`) rather than creating a second store — see that change's `design.md` for the store's existing shape (`pendingInvites`, `sendInvite`, `hasPendingInvite`).

## Goals / Non-Goals

- Goal: extend the existing store's public API additively (`acceptInvite`, `declineInvite`) rather than reshaping `pendingInvites`.
- Non-goal: a generalized "notifications" system — accept/decline here is specific to team invites, not a rebuild of `common/notifications-center`.

## Decisions

**Team formation on accept mutates the in-memory seeded `Team[]`/`ParticipantProfile[]` arrays directly** (the same arrays `src/lib/mock-data/generate.ts` seeds once at module load), rather than introducing a second parallel "teams" store. This keeps a single source of truth for team membership that both `participant/team-matching` (reads who's already teamed, to exclude them from suggestions) and this page (reads/writes the viewer's own team) share.
- *Alternative considered*: model teams in the same Zustand store as invites. Rejected — team membership needs to be read by unrelated capabilities (team-matching's exclusion logic, the dashboard widget, the organizer's roster) that shouldn't need to import an "invites" store to read team data; keeping `Team[]` as the shared mock-data array (mutated in place, since there's no backend to keep in sync with) is more consistent with how the rest of the app already reads team data.

**Confetti fires via a `useRef` "already celebrated" guard**, not by checking `status === "complete"` on every render, since the latter would refire on every navigation back to the page rather than only on the actual transition.

## Risks / Trade-offs

- [Risk] Mutating the module-level `Team[]`/`ParticipantProfile[]` arrays in place (rather than through React state) means React won't automatically re-render on a mutation from outside its own component tree. → Mitigation: pair every mutation with a trivial re-render trigger (e.g., a version counter in the Zustand store that both this page and the dashboard widget subscribe to), documented here so the same pattern is reused rather than reinvented per page.
