# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Store

- [x] 1.1 Add `src/lib/shortlist-store.ts` as a Zustand store seeded from `demoRecruiter.shortlist`, exposing `toggleShortlist`, `isShortlisted` per design.md; verify `npm run build` type-checks cleanly

## 2. Page

- [x] 2.1 Build `src/pages/RecruiterShortlist.tsx`: grid of shortlisted candidate cards with remove action, multi-select for compare (`@formkit/auto-animate` for add/remove transitions per `docs/Page Specs - Recruiter.md`)
- [x] 2.2 Build the compare view (side-by-side skills/trust score/experience) for 2+ selected candidates
- [x] 2.3 Build the empty state per the spec, linking back to the Talent Directory
- [x] 2.4 Replace the `/recruiter/shortlist` stub in `src/router.tsx` with the real page

## 3. Verification

- [x] 3.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 3.2 Playwright pass: toggle shortlist from this page, confirm persistence; confirm compare view with 2 selected; confirm empty state for a fresh shortlist; screenshot and confirm no console errors
