# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/InvestorRoiReport.tsx`: reads the `Investment` (via `useInvestmentsStore`) and associated `Event` by route `:id`, renders `roiSnapshot` stats with `recharts` summary charts per `docs/Tech Stack.md`
- [x] 1.2 Build the "not yet available" gated state for non-`"past"` events per the spec's scenario
- [x] 1.3 Add the tier-vs-ROI comparison section
- [x] 1.4 Replace the `/investor/investments/:id/report` stub in `src/router.tsx` with the real page

## 2. Verification

- [x] 2.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 2.2 Playwright pass: open the report for a `"past"` event's investment and confirm the full report renders; open it for a non-past event's investment and confirm the gated state renders instead; screenshot and confirm no console errors
