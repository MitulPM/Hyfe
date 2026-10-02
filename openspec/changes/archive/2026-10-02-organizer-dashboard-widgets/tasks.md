# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Widgets

- [x] 1.1 Extract/rewrite `OrganizerDashboard` in `src/pages/Dashboard.tsx` to match the spec's three requirements exactly, including the zero-events empty state (currently missing)
- [x] 1.2 Verify the registrations chart's synthetic ramp (already implemented via `registrationRamp`) still reads sensibly against the "since `dates.regOpen`" framing in the spec, adjusting the helper if needed

## 2. Verification

- [x] 2.1 `npm run build` clean
- [x] 2.2 Playwright: view the dashboard as an organizer with an event (confirm all three widgets show correct seeded numbers) and, separately, construct/verify the zero-events empty state renders correctly
- [x] 2.3 Log in `docs/Decision Log.md` only if the implementation deviates from this spec (e.g., a different empty-state copy)
