# Proposal

## Why

`docs/Page Specs - Organizer.md` ("Participant roster") gives the organizer a full registrant list — operational visibility that the dashboard's summary widgets don't provide. This change specifies the exact filter/search fields and the "manually assign to a team" escape hatch precisely.

## What Changes

- New page `/organizer/events/:id/roster` listing every `ParticipantProfile` registered for the event (name, skills, experience level, team status, trust score).
- `fuse.js`-powered search/filter over the roster.
- Manual "assign to a team" action as an escape hatch alongside auto-grouping and self-formed teams.

## Capabilities

### New Capabilities
- `organizer/participant-roster`: the filterable roster table and manual team-assignment action.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/OrganizerRoster.tsx`.
- Reads `ParticipantProfile[]` filtered by event registration; writes `Team.members` when manually assigning.
- Router: `src/router.tsx` — replace the `/organizer/events/:id/roster` stub.
- No new dependencies — `fuse.js` already in use elsewhere (e.g., `Search.tsx`).
