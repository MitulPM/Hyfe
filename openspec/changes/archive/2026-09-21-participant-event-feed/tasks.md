# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Ranking logic

- [x] 1.1 Add `src/lib/matching/rank-events.ts` implementing the tiered ranking from design.md; verify with a scratch script against a few seeded viewers that online events always appear and city matches rank above tier matches
- [x] 1.2 Add the keyword theme-to-skill matcher; verify it correctly flags at least one known seed match (e.g., an "AI for Good" event against a viewer with "ML/AI" skill)

## 2. Page

- [x] 2.1 Build `src/pages/ParticipantEventFeed.tsx`: ranked card list with match-reason chips, light mode/theme filter bar, using shadcn `Card`/`Badge`
- [x] 2.2 Wire the empty-feed fallback per the spec
- [ ] 2.3 Replace the `/participant/feed` stub in `src/router.tsx`

## 3. Verification

- [x] 3.1 Run `npm run build`, confirm a clean TypeScript build
- [x] 3.2 Playwright pass: load the feed as a seeded viewer, confirm ranked order and match-reason chips render, confirm an online event appears even for a viewer in a distant city; screenshot, confirm no console errors
- [x] 3.3 Log the ranking-tier decision in `docs/Decision Log.md`
