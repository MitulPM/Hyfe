# Proposal

## Why

`docs/Page Specs - Recruiter.md` ("Shortlist page") names this a Secondary feature for saving candidates for later action. It currently only exists as a router `stub()` at `/recruiter/shortlist`. This change specifies exactly how shortlisting (toggled from both this page and Candidate Detail) stays consistent across both.

## What Changes

- New page `/recruiter/shortlist` listing the viewing recruiter's saved candidates with a quick-compare toggle.
- Shortlist add/remove is shared between this page and the Candidate Detail page's shortlist action (separate change) — toggling from either place stays in sync.

## Capabilities

### New Capabilities
- `recruiter/shortlist`: the shortlist add/remove/list behavior and the page that surfaces it.

### Modified Capabilities
(none — `RecruiterProfile.shortlist` already defined in `docs/Data Model.md`)

## Impact

- New file: `src/pages/RecruiterShortlist.tsx`.
- New shared store for shortlist state (see design.md), seeded from `RecruiterProfile.shortlist`.
- Router: `src/router.tsx` — replace the `/recruiter/shortlist` stub.
- No new dependencies.
