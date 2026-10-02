# Proposal

## Why

`docs/Page Specs - Recruiter.md` ("Candidate detail page") establishes this as the full-picture view a recruiter needs before reaching out — projects, GitHub, hackathon history, team role played. It currently only exists as a router `stub()` at `/recruiter/talent/:id`. This change grounds it precisely as a read-only composition of already-specified pieces (the shared Profile pattern from `common/profile-page`, plus a submission/showcase view) rather than inventing new UI.

## What Changes

- New page `/recruiter/talent/:id` rendering a candidate's full profile: header, trust score breakdown, hackathon history timeline, team-role history, and linked submissions.
- "Shortlist" and "Request interview" actions, wired to the Shortlist and Interview Requests capabilities (separate changes).

## Capabilities

### New Capabilities
- `recruiter/candidate-detail`: the recruiter-facing read view of a candidate — which fields show, in what order, and how the shortlist/interview actions surface from this page specifically.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/RecruiterCandidateDetail.tsx`.
- Router: `src/router.tsx` — replace the `/recruiter/talent/:id` stub.
- Reuses `src/pages/Profile.tsx`'s participant-profile rendering pattern where practical rather than duplicating markup; reads `participantProfiles`, `getUser` from `src/lib/mock-data`. No schema changes, no new dependencies.
