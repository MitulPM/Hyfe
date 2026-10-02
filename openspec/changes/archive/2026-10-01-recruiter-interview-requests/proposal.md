# Proposal

## Why

`docs/Page Specs - Recruiter.md` ("Interview requests / scheduling") and `docs/Features.md` name this the platform-level fast-track action — extendable to any top performer platform-wide, not just a recruiter's own event's winners, which is the concrete expression of the cross-event gap from `docs/Problem Statement.md`. It currently only exists as a router `stub()` at `/recruiter/interviews`. This change specifies the request lifecycle precisely and how a request initiated from Candidate Detail (a separate capability) shows up here.

## What Changes

- New page `/recruiter/interviews` listing sent `InterviewRequest`s with status, plus a form to send a new one.
- The "Request interview" action on Candidate Detail (separate change) and this page's own form both write to the same underlying request list, so a request sent from either place appears here.
- Status transitions: `requested` → `scheduled` (recruiter marks it) or `declined`.

## Capabilities

### New Capabilities
- `recruiter/interview-requests`: the interview-request lifecycle (create, list, status transitions) and the page that surfaces it.

### Modified Capabilities
(none — `InterviewRequest` shape already defined in `docs/Data Model.md`)

## Impact

- New file: `src/pages/RecruiterInterviewRequests.tsx`.
- New shared store for interview requests (see design.md) — the seeded `interviewRequests` mock array alone can't reflect requests created during the session from Candidate Detail.
- Router: `src/router.tsx` — replace the `/recruiter/interviews` stub.
- No new dependencies — same category of state-sharing problem `participant-team-matching` already solved with Zustand.
