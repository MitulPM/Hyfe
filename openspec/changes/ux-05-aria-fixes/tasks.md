# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Implement
- [ ] 1.1 role=img on status check icons (playbook, tracking)
- [ ] 1.2 aria-label on every Progress use
- [ ] 1.3 Fix tab trigger value producing invalid aria-controls
- [ ] 1.4 title/aria-label on the QR svg

## 2. Verify
- [ ] 2.1 `npm run build` clean; re-run `qa/audit.mjs` for the affected routes and inspect the screenshots
