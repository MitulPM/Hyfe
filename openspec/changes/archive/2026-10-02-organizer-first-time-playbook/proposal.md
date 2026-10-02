# Proposal

## Why

`docs/Product Idea.md`'s underserved-cities mission argues the real barrier in tier-3/4/5 cities isn't tooling, it's expertise — nobody nearby has organized a hackathon before. `docs/Page Specs - Organizer.md` ("First-time organizer playbook") specifies a guided checklist gated by `OrganizerProfile.isFirstTimeOrganizer`. This change specifies exactly what the checklist contains and how it's surfaced.

## What Changes

- New page `/organizer/playbook`: a checklist (timeline template, budget ranges, sponsor-outreach tips) with progress tracking.
- Surfaced prominently (e.g., a dashboard callout or forced first-visit prompt) only when `OrganizerProfile.isFirstTimeOrganizer` is true; otherwise reachable but not pushed.

## Capabilities

### New Capabilities
- `organizer/first-time-playbook`: the checklist content and its visibility gating.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/OrganizerPlaybook.tsx`.
- Reads `OrganizerProfile.isFirstTimeOrganizer`; checklist progress is session-local state (no new persisted field needed).
- Router: `src/router.tsx` — replace the `/organizer/playbook` stub.
- No new dependencies — `@formkit/auto-animate` for checklist item transitions, already in `docs/Tech Stack.md`.
