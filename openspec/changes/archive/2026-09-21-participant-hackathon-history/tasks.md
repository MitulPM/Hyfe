# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/ParticipantHistory.tsx`: timeline rendering `pastHackathons`, empty state
- [ ] 1.2 Replace the `/participant/history` stub in `src/router.tsx`

## 2. Verification

- [x] 2.1 Run `npm run build`, confirm a clean TypeScript build
- [x] 2.2 Playwright pass: view a seeded viewer with history and one with none, confirm both states render correctly; screenshot, confirm no console errors
