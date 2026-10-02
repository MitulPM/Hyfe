# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Shared store

- [x] 1.1 Add `src/lib/notifications-store.ts` per design.md, seeded from the existing `notifications` export in `src/lib/mock-data`
- [x] 1.2 Update `src/pages/Notifications.tsx` to read/write via the store instead of local `useState`
- [x] 1.3 Update `src/layouts/DashboardLayout.tsx`'s unread-count calculation to read from the store

## 2. Verification

- [x] 2.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 2.2 Playwright pass: note the bell badge count, open `/notifications`, click one notification, navigate back to the dashboard and confirm the badge count decreased by one without a reload; click "mark all as read" and confirm the badge disappears entirely; screenshot before/after, confirm zero console errors
- [x] 2.3 Log the shared-state fix in `docs/Decision Log.md`
