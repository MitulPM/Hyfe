# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/CompanyProfile.tsx`, reusing the shadcn `Card` pattern from `src/pages/Profile.tsx` for visual consistency
- [x] 1.2 Add the recruiter-body and investor-body branches per the spec, and the not-found state

## 2. Routing

- [x] 2.1 Replace the `/company/:id` stub in `src/router.tsx` with the real page

## 3. Verification

- [x] 3.1 Run `npm run build` and confirm a clean TypeScript build
- [ ] 3.2 Playwright pass: visit a seeded recruiter's `/company/:id` and confirm company fields render with no investor fields present; visit a seeded investor's and confirm the reverse; visit a participant's user id at this route and confirm the not-found state; screenshot each, confirm zero console errors *(deferred to the end-of-build browser pass)*
