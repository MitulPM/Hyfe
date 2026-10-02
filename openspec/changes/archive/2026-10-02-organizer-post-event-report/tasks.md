# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/OrganizerPostEventReport.tsx`: pre-event/live "not available yet" state, attendance summary, top-3 leaderboard, aggregated sponsor-value section with `recharts`, all per the spec
- [x] 1.2 Add the sponsor-facing shareable view (simplest: a `?view=sponsor` query toggle on the same page rather than a separate route, to avoid duplicating data-fetch logic)
- [x] 1.3 Add a "share with sponsors" entry point on `organizer/sponsor-investor-matching`'s confirmed-sponsors section linking to the shareable view
- [x] 1.4 Replace the `/organizer/events/:id/report` stub in `src/router.tsx`

## 2. Verification

- [x] 2.1 `npm run build` clean
- [x] 2.2 Playwright: visit the report for a `"past"` event with confirmed sponsors, confirm all sections populate correctly; visit for a non-past event and confirm the not-yet-available state; check the sponsor-facing view differs visibly from the organizer view
