# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Widgets

- [x] 1.1 Update the existing `InvestorDashboard` function in `src/pages/Dashboard.tsx` (or extract to its own component file) to read from `useInvestmentsStore` instead of the static `investments` import
- [x] 1.2 Build the portfolio-summary empty state for zero investments per the spec's scenario
- [x] 1.3 Confirm the new-matching-events widget already correctly filters `isUnderservedRegion && status !== "past"` and caps at 3 — adjust if the existing Phase 1 implementation differs

## 2. Verification

- [x] 2.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 2.2 Playwright pass: as an investor, express interest in a tier on the sponsorship-tier-detail page, navigate to `/dashboard` via a client-side link (not a full reload), and confirm the portfolio widget reflects the new investment immediately; screenshot and confirm no console errors
