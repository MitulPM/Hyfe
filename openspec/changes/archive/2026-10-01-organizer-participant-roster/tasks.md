# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/OrganizerRoster.tsx`: shadcn `Table` of registrants with the fields from the spec, `fuse.js` search bar, empty state for zero registrants
- [x] 1.2 Add the manual-assign action (dropdown/dialog picking a `"forming"` team) with the soft-warning-not-hard-block behavior for assigning into a complete team
- [x] 1.3 Replace the `/organizer/events/:id/roster` stub in `src/router.tsx`

## 2. Verification

- [x] 2.1 `npm run build` clean
- [x] 2.2 Playwright: search the roster by a skill, confirm filtering; manually assign an unteamed participant to a forming team and confirm the roster + team data reflect it; attempt assigning into a complete team and confirm the warning appears
