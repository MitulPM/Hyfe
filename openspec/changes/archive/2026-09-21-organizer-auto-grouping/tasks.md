# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Grouping algorithm

- [x] 1.1 Check whether `src/lib/matching/score-teammate.ts` exists (from `participant/team-matching`); if not, create it per that change's design.md before proceeding
- [x] 1.2 Add `src/lib/matching/auto-group.ts` implementing the greedy grouping algorithm from design.md, exported as `autoGroup(unteamedParticipants: ParticipantProfile[]): ParticipantProfile[][]`; verify against a hand-picked seed slice that no group is single-skill-only when complementary candidates exist

## 2. Page

- [x] 2.1 Build `src/pages/OrganizerAutoGrouping.tsx` pool-summary view: unteamed count + `recharts` skill-distribution bar chart, with the "nothing to do" empty state
- [x] 2.2 Build the review screen: proposed teams as reorderable cards (`@formkit/auto-animate` for move transitions), no writes until confirm
- [x] 2.3 Wire confirm: write `Team` records (`formedVia: "auto-grouped"`), update each participant's `currentTeamId`, post one `BroadcastItem` (`type: "group"`) per team using the same shared `BroadcastFeedItem`/writing path as `organizer/broadcast-feed-composer`
- [x] 2.4 Replace the `/organizer/events/:id/auto-group` stub in `src/router.tsx`

## 3. Verification

- [x] 3.1 `npm run build` clean
- [x] 3.2 Playwright: run auto-grouping against a seeded event with an unteamed pool, reshuffle one participant between two proposed teams, confirm, verify `Team` records and group `BroadcastItem`s exist and the feed page shows them
- [x] 3.3 Log in `docs/Decision Log.md`: the greedy-vs-optimal algorithm choice, and which change (this one or `participant-team-matching`) ended up writing the shared scoring module first
