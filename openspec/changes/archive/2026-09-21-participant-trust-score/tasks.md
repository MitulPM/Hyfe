# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/ParticipantTrustScore.tsx`: overall score with `scoreColor`, per-source breakdown cards, connect CTAs, framing copy
- [x] 1.2 Wire the mocked connect action (flip `connected` flag, reveal seeded breakdown, no navigation/network call)
- [ ] 1.3 Replace the `/participant/trust-score` stub in `src/router.tsx` (component built + Playwright-verified via transient wiring; deferred to parent's router.tsx consolidation pass per coordination rules)

## 2. Verification

- [x] 2.1 Run `npm run build`, confirm a clean TypeScript build
- [x] 2.2 Playwright pass: view a not-yet-connected viewer, click "Connect GitHub", confirm the breakdown appears without a page navigation; screenshot before/after; confirm no console errors
