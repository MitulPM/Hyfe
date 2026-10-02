# Proposal

## Why

`docs/Page Specs - Organizer.md` ("Auto-grouping control") and `docs/Features.md` frame this as the organizer-side bulk trigger for the exact same matching engine participants use individually (`participant/team-matching`) — not a separate algorithm. This matters for the case-study narrative in `docs/Product Idea.md`: it's one mechanism, run by two different actors. This change specifies the bulk-run, review, and confirm flow precisely, and depends on `participant/team-matching`'s scoring module (see its `design.md`) rather than reimplementing scoring logic.

## What Changes

- New page `/organizer/events/:id/auto-group` showing a pool summary (count of unteamed registrants, a skill-distribution chart) for the event.
- "Run auto-grouping" action that groups every unteamed registrant into proposed teams using the same complementary-role scoring as `participant/team-matching`.
- A review screen where the organizer can manually reshuffle proposed teams before confirming.
- Confirm action: writes each proposed team as a `Team` record (`formedVia: "auto-grouped"`) and posts a `BroadcastItem` of `type: "group"` for each, into the event's feed.

## Capabilities

### New Capabilities
- `organizer/auto-grouping`: the bulk-run, review/reshuffle, and confirm-and-post flow.

### Modified Capabilities
(none — reuses, does not change, the `participant/team-matching` capability's scoring logic)

## Impact

- New file: `src/pages/OrganizerAutoGrouping.tsx`.
- Depends on `src/lib/matching/score-teammate.ts` / `rankCandidates` from `participant/team-matching` (must exist first, or this change's tasks include writing them if that capability hasn't been implemented yet — see design.md).
- Writes new `Team` records and `BroadcastItem` records (`type: "group"`) per `docs/Data Model.md`.
- Router: `src/router.tsx` — replace the `/organizer/events/:id/auto-group` stub.
- No new dependencies — `recharts` for the skill-distribution chart, `@formkit/auto-animate` for reshuffle animation, both already in `docs/Tech Stack.md`.
