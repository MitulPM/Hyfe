# Proposal

## Why

`docs/Page Specs - Participant.md` ("My team page") is where the pending-invites mechanic introduced by `participant-team-matching` (see its `design.md`) actually resolves into a formed team, and where the organizer-shared "**YOUR GROUP**" broadcast card (per `docs/Data Model.md`'s `BroadcastItem` type `"group"`) surfaces to the participant it belongs to. Without this page, invites sent from team-matching have nowhere to land.

## What Changes

- New page `/participant/my-team`, replacing the current placeholder.
- Extends the Zustand pending-invites store from `participant-team-matching` (does not create a parallel store) with accept/decline actions.
- On accept, forms or extends a `Team` record and updates both participants' `currentTeamId`.
- Renders any `BroadcastItem` of type `"group"` whose `teamId` matches the viewer's team, tagged "YOUR GROUP".
- Celebratory confetti (`canvas-confetti`, per `docs/Style Guide.md`'s "reserved for genuinely meaningful moments") fires once when a team's `status` transitions to `"complete"`.

## Capabilities

### New Capabilities
- `participant/my-team`: current team status, pending invite accept/decline, and the "YOUR GROUP" broadcast card.

### Modified Capabilities
(none — extends `participant/team-matching`'s store via its documented public API, not a spec-level change to that capability)

## Impact

- New file `src/pages/ParticipantMyTeam.tsx`.
- `src/router.tsx`: replace the `/participant/my-team` stub.
- Depends on `src/lib/invites-store.ts` (from `participant-team-matching`) existing first — sequence this change's implementation after that one.
