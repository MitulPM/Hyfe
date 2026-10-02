# Proposal

## Why

`docs/Problem Statement.md` and `docs/Features.md` establish that the participant's real event-discovery pain is fragmentation, not lack of listings — the fix is a feed "so strong they don't need to search" (location + skill ranked, online events surfaced regardless of location), per `docs/Page Specs - Participant.md`. The route currently exists only as a router `stub()`. This proposal sharpens that page spec's ranking logic into precise, testable behavior.

## What Changes

- New page `/participant/feed` rendering a ranked list of `Event`s, replacing the current placeholder.
- New client-side ranking function: online events rank for everyone regardless of `city`; offline/hybrid events rank higher for viewers whose `city`/`cityTier` is near the event's; events matching the viewer's `ParticipantProfile.skills` (via event `theme`) rank higher.
- Each card shows a "match reason" chip explaining why it's ranked (e.g., "near you", "online — open to everyone", "matches your skills").

## Capabilities

### New Capabilities
- `participant/event-feed`: the ranked, personalized event feed and its ranking logic.

### Modified Capabilities
(none)

## Impact

- New file `src/pages/ParticipantEventFeed.tsx` plus a ranking helper under `src/lib/`.
- `src/router.tsx`: replace the `/participant/feed` stub.
- Reads existing `Event[]`/`ParticipantProfile` from `src/lib/mock-data`; no schema changes.
