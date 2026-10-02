# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/RecruiterCandidateDetail.tsx` reading `:id` via `useParams`, reusing `Profile.tsx`'s participant-card rendering pattern for header/skills/trust score
- [x] 1.2 Add the hackathon-history-with-role-summary section per the spec's aggregation logic
- [x] 1.3 Add "Shortlist" and "Request interview" actions wired to the shared shortlist/interview-request mechanisms (from `recruiter-shortlist` and `recruiter-interview-requests` once those changes land — stub the action if built first, per dependency order)
- [x] 1.4 Build the not-found and empty-history states per the spec
- [x] 1.5 Replace the `/recruiter/talent/:id` stub in `src/router.tsx` with the real page

## 2. Verification

- [x] 2.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 2.2 Playwright pass: visit a seeded candidate's detail page, confirm all sections render with correct data, visit an invalid `:id` and confirm the not-found state; screenshot and confirm no console errors
