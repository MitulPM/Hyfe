# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Shared store

- [x] 1.1 Add `src/lib/connections-store.ts` per design.md, seeded from `interviewRequests` and `investments` — **superseded during apply:** by the time this was built, `interview-requests-store.ts` and `investments-store.ts` already owned these records; a third store holding copies would desync from them (the exact bug this design's Risks section warns about), so the inbox reads/writes those two stores instead, with organizer confirm/decline shared via `src/lib/sponsorship-actions.ts`.

## 2. Page

- [x] 2.1 Build `src/pages/Inbox.tsx`: thread list scoped to the demo viewer per the spec's role/status matrix, using shadcn `Card`/`Badge`
- [x] 2.2 Build the thread detail view (shadcn `Sheet`) with accept/decline wired to the store
- [x] 2.3 Build the empty-inbox state

## 3. Routing

- [x] 3.1 Replace the `/inbox` stub in `src/router.tsx` with the real page

## 4. Verification

- [x] 4.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 4.2 Playwright pass: as participant, view a received interview request and accept it; switch to recruiter and confirm that same request now shows "scheduled" rather than "requested"; repeat accept/decline for the investor/organizer investment case; confirm the empty state with a viewer that has no threads (may require temporarily filtering seed data for the check); screenshot key states, confirm zero console errors
