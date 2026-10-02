# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/InvestorEventDiscovery.tsx`: filter bar (mode/city/theme/size) plus the prominent, visually distinct underserved-region toggle, using shadcn `Select`/`Checkbox`/`Toggle` and the `fuse.js` filtering pattern already established in `src/pages/Search.tsx`
- [x] 1.2 Build result cards showing city, cityTier, mode, and the capacity/registeredCount reach indicator, using shadcn `Card`
- [x] 1.3 Build the empty-filter-result state per the spec's scenario
- [x] 1.4 Replace the `/investor/discover` stub in `src/router.tsx` with the real page

## 2. Verification

- [x] 2.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 2.2 Playwright pass: navigate as an investor to `/investor/discover`, confirm default list excludes past events, toggle the underserved-region filter and confirm results narrow correctly, apply a filter combination with zero matches and confirm the empty state renders; screenshot and confirm no console errors
- [x] 2.3 Log any notable decision in `docs/Decision Log.md` if the implementation deviates from this spec
