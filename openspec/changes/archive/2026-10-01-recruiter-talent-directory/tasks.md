# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Filter logic

- [x] 1.1 Add `src/lib/filter-talent.ts` exporting a pure `filterTalent(participants, filters): ParticipantProfile[]` implementing the AND-across-categories/OR-within-category logic from the spec; verify with a hand-run scratch check against a few seeded profiles
- [x] 1.2 Wire `fuse.js` free-text search (keys: derived name via `getUser`, `skills`) combined with the structured filter via AND, per the spec's fuzzy-search requirement

## 2. Page

- [x] 2.1 Build `src/pages/RecruiterTalentDirectory.tsx`: filter bar (city `Select`, skills multi-select, trust score range, event `Select`, free-text `Input`) synced to URL query params via `useSearchParams`
- [x] 2.2 Render result grid of candidate cards (name, top skills, trust score badge via existing `scoreColor`, standout hackathon result from `pastHackathons`), each linking to `/recruiter/talent/:id`
- [x] 2.3 Build the no-results state (loosen-filters nudge) distinct from the unfiltered default view
- [x] 2.4 Add "Shortlist" and "Message this list" entry points that carry the current query string forward
- [x] 2.5 Replace the `/recruiter/talent` stub in `src/router.tsx` with the real page

## 3. Verification

- [x] 3.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 3.2 Playwright pass: apply each filter type individually and combined, confirm result counts change correctly, confirm the no-results state appears for an impossible combination, confirm the URL reflects active filters; screenshot and confirm no console errors
- [x] 3.3 Log the URL-query-string-over-store decision in `docs/Decision Log.md`
