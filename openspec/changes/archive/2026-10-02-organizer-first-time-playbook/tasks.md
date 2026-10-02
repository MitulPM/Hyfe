# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/OrganizerPlaybook.tsx`: checklist content per the spec, session-local checked-state, progress indicator, `@formkit/auto-animate` transitions
- [x] 1.2 Add the dashboard callout to `organizer/dashboard-widgets`' widget set, gated by `isFirstTimeOrganizer` (small addition to that capability's implementation — note the cross-capability touch in this change's PR/commit)
- [x] 1.3 Replace the `/organizer/playbook` stub in `src/router.tsx`

## 2. Verification

- [x] 2.1 `npm run build` clean
- [x] 2.2 Playwright: view as a first-time organizer, confirm the dashboard callout and full checklist; view as a non-first-time organizer, confirm no callout but the page is still directly reachable
