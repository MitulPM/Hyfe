# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Audit existing implementation against spec

- [x] 1.1 Review `src/pages/Landing.tsx` against every requirement in `specs/common/landing-page/spec.md`; list any gap (e.g., carousel not hidden when zero events, section replaying animation on re-scroll)
- [x] 1.2 Fix any gap found; verify the "no registration-open events" and "fewer than 3 events" scenarios by temporarily filtering the seed data in a scratch check (not a permanent test suite)

## 2. Verification

- [x] 2.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 2.2 Playwright pass: load `/`, confirm headline reveal animates, scroll to trigger both sections, scroll away and back to confirm no replay, click a role card (→ `/start`), click a carousel event card (→ `/events/:id`), click footer link (→ `/about`); screenshot each state, confirm zero console errors
- [x] 2.3 If any fix was made in step 1.2, log it in `docs/Decision Log.md`
