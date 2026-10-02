# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page content

- [x] 1.1 Build `src/pages/EventDetail.tsx`: cover/title/theme/dates/mode/capacity/description/rules/prizes/sponsors, reading `Event` by `:id` via `getEvent()` from `src/lib/mock-data`
- [x] 1.2 Add the "not found" state for an unmatched `:id`

## 2. Action bar

- [x] 2.1 Implement `getEventActions(activeRole, event, viewerId)` per design.md, covering every case in the Role-aware action bar requirement
- [x] 2.2 Render the returned actions in a sticky action bar; verify each role/ownership combination against the spec's scenarios by manually switching session role and event ownership in a scratch check

## 3. Broadcast feed preview

- [x] 3.1 Add the preview section gated on registered-participant-or-owning-organizer, reading `BroadcastItem[]` for the event, most-recent-first
- [x] 3.2 Add the "nothing posted yet" empty state

## 4. Routing

- [x] 4.1 Replace the `/events/:id` stub in `src/router.tsx` with the real page

## 5. Verification

- [x] 5.1 Run `npm run build` and confirm a clean TypeScript build
- [~] 5.2 Playwright pass: visit an event as each of the 4 roles (switching session role between visits) — DONE and verified (screenshots + zero console errors). The "no session, read-only, reached from Landing" scenario is BLOCKED, not done — see the flagged architecture question in the Decision Log entry for this change: `/events/:id` currently lives inside `DashboardLayout`'s auth-guarded route group (consistent with every other content page and preserving the shared nav shell for logged-in visitors of all 4 roles), so an unauthenticated visitor is redirected to `/start` before ever reaching a read-only event view, rather than seeing the page per the spec's explicit scenario. Fixing this requires a product decision (should unauthenticated visitors see the full shell, a stripped-down version, or nothing at all?), not just an implementation choice — flagged for Mitul, not decided unilaterally.
