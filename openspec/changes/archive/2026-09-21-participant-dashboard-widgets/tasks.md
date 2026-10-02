# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Widgets

- [x] 1.1 Audit `src/pages/Dashboard.tsx`'s existing `ParticipantDashboard` against this spec's four requirements; adjust any widget that deviates (e.g., missing empty states)
- [x] 1.2 Verify each widget links to its detail page (`participant/my-team`, `participant/trust-score`, `participant/event-feed`)

## 2. Verification

- [x] 2.1 Run `npm run build`, confirm a clean TypeScript build
- [x] 2.2 Playwright pass: confirm all four widgets render correctly for a seeded participant, including the zero-score and no-team edge cases; screenshot, confirm no console errors
