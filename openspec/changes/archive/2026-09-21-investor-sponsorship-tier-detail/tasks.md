# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Investments store

- [x] 1.1 Add `src/lib/investments-store.ts` as a Zustand store per design.md, seeded from the existing static `investments` array, exposing `investments`, `expressInterest(eventId, tier)`, `getInvestmentForEvent(investorId, eventId)`
- [x] 1.2 Implement the one-per-investor-per-event rule inside `expressInterest` per design.md; verify with a scratch check calling it twice for the same event (second call updates in place, does not duplicate)

## 2. Page

- [x] 2.1 Build `src/pages/InvestorSponsorshipTierDetail.tsx`: tier cards ascending by price, perks list, "Express interest" action, using shadcn `Card`/`Badge`/`Button`
- [x] 2.2 Wire the already-expressed-interest state per the spec's scenarios
- [x] 2.3 Replace the `/investor/events/:id/sponsor` stub in `src/router.tsx` with the real page

## 3. Verification

- [x] 3.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 3.2 Playwright pass: express interest in a tier, confirm the toast and the status-instead-of-action UI on reload within the session, confirm switching tier updates rather than duplicates; screenshot and confirm no console errors
- [x] 3.3 Log the Zustand-store-per-user-action-type decision in `docs/Decision Log.md`
