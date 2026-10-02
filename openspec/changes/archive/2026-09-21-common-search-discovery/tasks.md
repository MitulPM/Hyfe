# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Audit existing implementation against spec

- [x] 1.1 Review `src/pages/Search.tsx` against the spec; confirm both tabs already apply a relevance threshold (they should, matching the command-palette fix) and that the empty-query default slice and no-match empty state both render correctly
- [x] 1.2 Fix any gap found (e.g., a tab missing its explicit no-match empty state)

## 2. Verification

- [x] 2.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 2.2 Playwright pass: load `/search` with an empty query and confirm both tabs show a default slice; type a query with strong matches and confirm relevant-only results on both tabs; type a query with no good matches and confirm the empty state on both tabs; screenshot each state, confirm zero console errors
