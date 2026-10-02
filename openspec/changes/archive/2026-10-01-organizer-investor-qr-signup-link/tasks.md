# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. QR/link generation control

- [x] 1.1 Add a "Generate investor link" control to `organizer/sponsor-investor-matching`'s page (or its own small component reused there): builds the URL per design.md, renders `QRCodeSVG` from `qrcode.react`, plus a copy-link button with toast confirmation

## 2. Landing page

- [x] 2.1 Build `src/pages/InvestorSignupLanding.tsx` under `BareLayout`: event-context header, "event not found" state, signup form, returning-session recognition per the spec
- [x] 2.2 Wire submit: create `InvestorProfile` + `Investment` (or reuse existing investor session), redirect to the event's sponsorship-tier page
- [x] 2.3 Replace the `/invest/:eventId` stub in `src/router.tsx`, moving it from the `DashboardLayout` children group to the `BareLayout` group if it isn't already there

## 3. Verification

- [x] 3.1 `npm run build` clean
- [x] 3.2 Playwright: generate the QR/link from the organizer's sponsor page, navigate to the resulting URL in a fresh browser context (no session), complete signup, confirm redirect to the sponsorship-tier page and that a new `Investment` record exists; separately, visit the same URL with an existing investor session and confirm the form is skipped
- [x] 3.3 Log the `window.location.origin` local-dev QR limitation in `docs/Decision Log.md` per design.md's noted risk
