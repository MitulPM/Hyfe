# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Fix the sign-out bug

- [x] 1.1 In `src/layouts/DashboardLayout.tsx`, destructure `clearSession` from `useSession()` and call it in the "Sign out" `DropdownMenuItem`'s `onSelect`, before or alongside the `navigate("/start")` call

## 2. Audit the rest of the shell against spec

- [x] 2.1 Confirm the unauthenticated guard, current-role label, avatar-menu contents, and notification badge already match the spec (they should, per Phase 0/1 build and the session-hydration fix already in `docs/Decision Log.md`); note any drift
- [x] 2.2 Confirm `src/components/CommandPalette.tsx` still applies the relevance-threshold filter fix from `docs/Decision Log.md` (the `fintech`-vs-unrelated-results bug) — this should already be correct, verify don't re-break it

## 3. Verification

- [x] 3.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 3.2 Playwright pass: sign in as any role, click "Sign out", then navigate directly to `/dashboard` and confirm redirect to `/start` (proves the bug fix); separately verify the unauthenticated guard, avatar menu contents per role, notification badge, and command palette search still behave per spec; screenshot key states, confirm zero console errors
- [x] 3.3 Log the sign-out fix in `docs/Decision Log.md`
