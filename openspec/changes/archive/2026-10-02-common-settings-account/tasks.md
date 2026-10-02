# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Audit existing implementation against spec

- [x] 1.1 Confirm `src/pages/Settings.tsx` already matches every requirement (it should, per Phase 1 build); note any drift

## 2. Verification

- [x] 2.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 2.2 Playwright pass: as a participant, edit name/city and save (confirm toast), switch to organizer mode via this page's own switch action and confirm the label updates in place; as a recruiter, confirm the Role section is absent entirely; toggle a notification preference and confirm immediate visual change; screenshot each state, confirm zero console errors
