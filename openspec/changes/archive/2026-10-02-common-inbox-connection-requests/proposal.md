# Proposal

## Why

Per `docs/Page Specs - Common.md`, the Inbox is "the connective tissue for the cross-persona marketplace mechanic" — organizer↔sponsor interest threads and recruiter↔participant interview requests, per `docs/Product Idea.md`'s unified-spine framing. It currently only exists as a router `stub()`. This proposal specs it precisely, scoped deliberately thin (request/accept/decline, not a full chat system) per the existing page spec's own guidance.

## What Changes

- New page at `/inbox` listing the demo viewer's `InterviewRequest` and `Investment` (sponsor-interest) records where they are a party (as recruiter/participant, or as investor/organizer respectively), each as a thread the viewer can accept/decline/respond to.
- A simple thread detail view (Sheet or Dialog, not a full message history) showing the request's context and the accept/decline action.

## Capabilities

### New Capabilities
- `common/inbox-connection-requests`: the request/accept/decline inbox for interview requests and sponsor interest.

### Modified Capabilities
(none)

## Impact

- New file `src/pages/Inbox.tsx`.
- Router: replace the `/inbox` stub in `src/router.tsx`.
- Reads `InterviewRequest[]` and `Investment[]` from `src/lib/mock-data`; accept/decline mutates status — per the shared-store pattern established in `participant-team-matching`/`common-notifications-center`, this needs its own small store (or extension of an existing one) since status changes here must be visible wherever that request/interest is surfaced elsewhere (e.g. a recruiter's interview-requests page, an organizer's sponsor-matching page — both covered by separate changes).
