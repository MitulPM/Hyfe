# Proposal

## Why

`docs/Page Specs - Organizer.md` ("Judging / scoring + leaderboard") specifies rubric-based scoring feeding a live leaderboard — the same leaderboard `Event.leaderboard` that `recruiter/candidate-detail` and the public Event Detail page surface. This change specifies exactly how a raw score submission becomes the ranked `leaderboard` array.

## What Changes

- New page `/organizer/events/:id/judging` with a rubric input form (score per team) and an aggregated leaderboard table.
- Submitting scores updates `Event.leaderboard` (per `docs/Data Model.md`: `{ teamId, score, rank }[]`), recomputing rank by descending score.
- Publish action distinguishes a still-in-progress judging pass from a finalized, publicly-visible leaderboard.

## Capabilities

### New Capabilities
- `organizer/judging-leaderboard`: rubric score input and leaderboard computation/publish.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/OrganizerJudging.tsx`.
- Writes `Event.leaderboard`; this is the same field the public Event Detail page and recruiter-facing views read, so its shape must not change.
- Router: `src/router.tsx` — replace the `/organizer/events/:id/judging` stub.
- No new dependencies — `recharts` for score distribution, already in `docs/Tech Stack.md`.
