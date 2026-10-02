# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Rendering

- [x] 1.1 Build a `BroadcastItem` renderer component with one branch per `type`, reusing the "YOUR GROUP" logic from `participant/my-team` rather than duplicating it
- [x] 1.2 Implement the shared-clock timer tick per design.md; verify with a scratch check that the interval clears on unmount (no leaked timer)
- [x] 1.3 Implement template placeholder resolution against the viewer's own data

## 2. Page

- [x] 2.1 Build `src/pages/ParticipantBroadcastFeed.tsx`: reverse-chronological list, empty state
- [ ] 2.2 Replace the `/participant/events/:id/feed` stub in `src/router.tsx`

## 3. Verification

- [x] 3.1 Run `npm run build`, confirm a clean TypeScript build
- [x] 3.2 Playwright pass: load a seeded event's feed, confirm each item type renders correctly (especially a resolved template placeholder and a live timer), confirm reverse-chronological order; screenshot, confirm no console errors
