# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/InvestorPortfolioView.tsx`: aggregate summary stats via `recharts`/shadcn `Card`, per-event breakdown via shadcn `Table`
- [x] 1.2 Wire the conditional row-link logic (report vs. tracking dashboard) per the spec's scenario
- [x] 1.3 Build the empty state for zero investments
- [x] 1.4 Replace the `/investor/portfolio` stub in `src/router.tsx` with the real page

## 2. Verification

- [x] 2.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 2.2 Playwright pass: view the portfolio with a mix of past and non-past event investments, confirm row links point to the correct destination in each case, confirm the empty state for an investor with zero investments; screenshot and confirm no console errors
