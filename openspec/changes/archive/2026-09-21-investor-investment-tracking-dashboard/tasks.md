# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/InvestorInvestmentTrackingDashboard.tsx`: reads the `Investment` from `useInvestmentsStore` (from `investor-sponsorship-tier-detail`) by route `:id`, renders the `expenseLedger` list with reached/not-reached visual distinction
- [x] 1.2 Build the milestone progress visualization with `recharts` per design.md
- [x] 1.3 Add the persistent, non-dismissible disclosure callout per design.md and the spec's "Explicit non-audited framing" requirement
- [x] 1.4 Replace the `/investor/investments/:id` stub in `src/router.tsx` with the real page

## 2. Verification

- [x] 2.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 2.2 Playwright pass: open an investment with mixed milestone states, confirm the ledger and progress visualization render correctly, and — specifically — confirm the disclosure text is present in the rendered page's text content (not just visually eyeballed); screenshot and confirm no console errors
- [x] 2.3 Confirm this change's entry already exists in `docs/Decision Log.md` (it does, from the original scoping decision) — no new entry needed unless implementation deviates from this spec
