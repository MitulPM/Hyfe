# Proposal

## Why

`docs/Problem Statement.md` (Recruiter section) found that hackathon-performance-as-hiring-signal is already solved territory — HackerEarth, Devpost, and others already productize it — but every existing tool is scoped to a company's own sponsored/run events. The confirmed, unsolved gap is cross-event visibility: no aggregator lets a recruiter browse verified performers across *unaffiliated* hackathons. `docs/Page Specs - Recruiter.md` ("Talent directory") and `docs/Features.md` already establish this as the recruiter's Core hero flow; this change sharpens it into a precise filtering/ranking spec — the page currently only exists as a router `stub()` at `/recruiter/talent`.

## What Changes

- New page `/recruiter/talent` rendering the full cross-event `ParticipantProfile` pool (not scoped to any one organizer's events), replacing the current placeholder.
- Filter bar: location (city), skill tags, trust score range, event/hackathon.
- Client-side fuzzy/filtered search using `fuse.js` per `docs/Tech Stack.md`.
- Candidate result cards linking to Candidate Detail (separate change), and entry points into Shortlist and Mass-Message Composer (both separate changes) that pass along the currently active filter set.
- Explicit no-results state distinct from the loading state.

## Capabilities

### New Capabilities
- `recruiter/talent-directory`: the cross-event filtering, ranking, and search behavior for browsing the full participant pool, plus how the active filter set is exposed to downstream actions (shortlist, mass-message).

### Modified Capabilities
(none — reuses `ParticipantProfile[]`, `TrustScoreBreakdown`, `User` as-is per `docs/Data Model.md`)

## Impact

- New file: `src/pages/RecruiterTalentDirectory.tsx`.
- Router: `src/router.tsx` — replace the `/recruiter/talent` stub.
- Reads existing mock data (`participantProfiles`, `getUser`) from `src/lib/mock-data`; no schema changes.
- No new dependencies — `fuse.js` and shadcn `Select`/`Slider`/`Card` are already in the stack.
