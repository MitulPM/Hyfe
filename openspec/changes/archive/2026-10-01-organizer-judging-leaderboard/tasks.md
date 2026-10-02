# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/OrganizerJudging.tsx`: per-team score input (shadcn `Form`/`Input`), live-recomputed leaderboard table, `recharts` score-distribution chart with zero state
- [x] 1.2 Add the draft/published distinction (a boolean flag on the event or a derived state from whether any score exists — decide and note in code comments) and wire the public Event Detail page's "judging in progress" state
- [x] 1.3 Replace the `/organizer/events/:id/judging` stub in `src/router.tsx`

## 2. Verification

- [x] 2.1 `npm run build` clean
- [x] 2.2 Playwright: enter scores for several teams, confirm live re-ranking; publish, confirm the public Event Detail page now shows the leaderboard; edit a score post-publish, confirm the public view updates
