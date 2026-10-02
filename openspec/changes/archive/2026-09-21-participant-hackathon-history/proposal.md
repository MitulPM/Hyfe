# Proposal

## Why

Per `docs/Page Specs - Participant.md`, a personal record across past events feeds the "portable reputation" narrative in `docs/Product Idea.md` — the same history data recruiters browse later. Secondary priority page, currently a placeholder.

## What Changes

- New page `/participant/history`, replacing the current placeholder.
- Renders `ParticipantProfile.pastHackathons` as a chronological timeline (event title, team, outcome).
- Explicit empty state for a participant with no history yet.

## Capabilities

### New Capabilities
- `participant/hackathon-history`: the timeline display.

### Modified Capabilities
(none)

## Impact

- New file `src/pages/ParticipantHistory.tsx`.
- `src/router.tsx`: replace the `/participant/history` stub.
