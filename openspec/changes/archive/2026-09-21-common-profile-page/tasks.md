# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Add missing actions

- [x] 1.1 Add the "Edit profile" link (→ `/settings`) and "You" badge logic for the own-profile case in `src/pages/Profile.tsx` (the "You" badge already exists; verify it, add "Edit profile" next to it)
- [x] 1.2 Add the recruiter→participant ("Shortlist", "Request interview") and investor→organizer ("Follow", "Express interest") action rendering, gated on the active session role (via `useSession`) and the viewed profile's type

## 2. Verification

- [x] 2.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 2.2 Playwright pass: view `/profile/me` and confirm "Edit profile" + "You"; switch session role to recruiter and view a seeded participant's `/profile/:id` and confirm shortlist/interview actions appear; switch to investor and view a seeded organizer's profile and confirm follow/interest actions; view an unknown id and confirm the not-found state; screenshot each, confirm zero console errors
