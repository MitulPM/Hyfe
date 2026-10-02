# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Store

- [x] 1.1 Add `src/lib/interview-requests-store.ts` as a Zustand store seeded from `interviewRequests`, exposing `sendRequest`, `updateStatus`, `hasActiveRequest` per design.md; verify `npm run build` type-checks cleanly
- [x] 1.2 Wire duplicate-request prevention per the spec's scenario

## 2. Page

- [x] 2.1 Build `src/pages/RecruiterInterviewRequests.tsx`: status-grouped/sortable table (shadcn `Table`), new-request `Dialog` form (candidate select, event, note)
- [x] 2.2 Wire status-transition actions (mark scheduled/declined) with `sonner` confirmation toasts
- [x] 2.3 Build the empty state per the spec, linking back to the Talent Directory
- [x] 2.4 Replace the `/recruiter/interviews` stub in `src/router.tsx` with the real page

## 3. Verification

- [x] 3.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 3.2 Playwright pass: send a request from this page, confirm it appears; mark it scheduled and confirm the status/toast; confirm the empty state renders for a recruiter with zero requests; screenshot and confirm no console errors
- [x] 3.3 Log the shared-store decision in `docs/Decision Log.md`
