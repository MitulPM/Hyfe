# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Widget logic

- [x] 1.1 Add a `getRecentTopPerformers(participants, events, windowDays = 7)` helper implementing the recency filter and fallback from the spec; verify by hand-checking against seeded data whose event `dates.end` values are known
- [x] 1.2 Update `RecruiterDashboard` in `src/pages/Dashboard.tsx` to use the helper and the correct label per which branch (recent vs. fallback) is active

## 2. Verification

- [x] 2.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 2.2 Playwright pass: load the recruiter dashboard and confirm the widget's label matches its actual data (this-week vs. fallback), confirm the saved-searches empty state renders correctly; screenshot and confirm no console errors
- [x] 2.3 Log the "this week" precision fix in `docs/Decision Log.md`
