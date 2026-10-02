# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Fix the validation gap

- [x] 1.1 In `src/pages/Onboarding.tsx`, add controlled `useState` + `value`/`onChange` for the company-name (Recruiter) and firm-name (Investor) inputs, matching the existing `name`/`city` pattern
- [x] 1.2 Extend the `submit` handler's validation to require the active role's role-specific field per the spec's Submission validation requirement, with a distinct error message naming the missing field

## 2. Audit Role Entry

- [x] 2.1 Confirm `src/pages/RoleEntry.tsx` already satisfies the Four distinct role tiles and Onboarding link requirements (it should — no toggle, four tiles, link present); note any drift found

## 3. Verification

- [x] 3.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 3.2 Playwright pass: from `/start`, click each of the 4 tiles from a fresh session and confirm landing on `/dashboard` with the right role label in the header; from `/onboarding`, submit as Recruiter with an empty company name and confirm the blocked-submission toast, then fill it and confirm success + redirect; repeat for Investor/firm name
- [x] 3.3 Log the validation-gap fix in `docs/Decision Log.md`
