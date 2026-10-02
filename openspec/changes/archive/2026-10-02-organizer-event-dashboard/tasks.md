# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/OrganizerEventDashboard.tsx`: owner guard, not-found state, stat row, composition chart, pre-launch note, tool links with the report link gated on `status === "past"`
- [x] 1.2 Replace the `/organizer/events/:id` stub in `src/router.tsx`

## 2. Verification

- [x] 2.1 `npm run build` clean, plus a code-level sweep of the page against each spec scenario
- [ ] 2.2 Browser pass over all four redirect paths that land here (Manage event, create, edit, auto-group confirm) *(deferred to the end-of-build browser pass)*
