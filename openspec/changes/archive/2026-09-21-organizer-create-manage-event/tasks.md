# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Form component

- [x] 1.1 Run `npx shadcn@latest add popover calendar` (needed for a date field; no `date-picker` block exists in this registry so compose Popover+Calendar per shadcn's documented pattern) and verify the components land in `src/components/ui/`
- [x] 1.2 Build `src/components/organizer/EventForm.tsx` covering all required/optional fields from the spec, with inline validation errors on submit attempt
- [x] 1.3 Build the repeatable sponsorship-tier sub-form (add/edit/remove rows) inside `EventForm.tsx`, enforcing "at least one tier to publish"

## 2. Pages

- [x] 2.1 Build `src/pages/OrganizerCreateEvent.tsx` using `EventForm` in create mode, writing a new `Event` with `status: "upcoming"` (draft) or the next appropriate status on publish
- [x] 2.2 Build `src/pages/OrganizerEditEvent.tsx` using `EventForm` pre-filled from the existing event, with the non-owner redirect from the spec
- [x] 2.3 Replace both stubs in `src/router.tsx`

## 3. Verification

- [x] 3.1 `npm run build` clean
- [x] 3.2 Playwright: create an event missing capacity, confirm validation error and no publish; fill every required field plus one sponsorship tier, publish, confirm it now appears in a query against `/search`'s events tab
- [x] 3.3 Log any deviation from the spec (e.g., if Popover+Calendar composition needed adjustment) in `docs/Decision Log.md`
