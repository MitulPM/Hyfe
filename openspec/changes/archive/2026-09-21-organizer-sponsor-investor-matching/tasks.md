# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/OrganizerSponsorMatching.tsx`: interested-parties list with accept/decline actions, confirmed-sponsors section, read-only tier display, empty state linking to the QR/link generator page
- [x] 1.2 Wire accept/decline to mutate the `Investment` record's status (in-memory mock mutation, consistent with how other mock-data writes work elsewhere in the app)
- [x] 1.3 Replace the `/organizer/events/:id/sponsors` stub in `src/router.tsx`

## 2. Verification

- [x] 2.1 `npm run build` clean
- [x] 2.2 Playwright: view a seeded event with interested investors, accept one and confirm it moves to the confirmed section, decline another and confirm it's removed from the interested list
- [x] 2.3 Log in `docs/Decision Log.md` only if the decline behavior (delete vs. status flag) ends up needing a data-model note beyond what's already in `docs/Data Model.md`
