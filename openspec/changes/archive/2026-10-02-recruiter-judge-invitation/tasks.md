# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Mock data

- [x] 1.1 Add a seeded `judgeInvitations: { eventId, recruiterId }[]` array to `src/lib/mock-data/generate.ts` with at least one invited recruiter/event pair and export it from `src/lib/mock-data/index.ts`

## 2. Page

- [x] 2.1 Build `src/pages/RecruiterJudgeInvitation.tsx`: look up the invitation, render the not-invited / event-not-found / invited states per the spec
- [x] 2.2 For the invited state, render the shared judging component from `organizer/judging-leaderboard` (once that capability exists) rather than duplicating its markup
- [x] 2.3 Replace the `/recruiter/judging/:eventId` stub in `src/router.tsx` with the real page

## 3. Verification

- [x] 3.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 3.2 Playwright pass: visit as the seeded invited recruiter and confirm the judging interface renders; visit for an event with no invitation and confirm the not-invited state; visit an invalid event id and confirm the not-found state; screenshot and confirm no console errors
