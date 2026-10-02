# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/OrganizerTemplateLibrary.tsx`: table/list of templates (shadcn `Table`), create/edit dialog (shadcn `Dialog`) with token autocomplete hints, delete with confirmation
- [x] 1.2 Verify seeded starter templates render for a fresh organizer (already seeded in `generate.ts`; confirm the page reads them without additional seeding work)
- [x] 1.3 Replace the `/organizer/templates` stub in `src/router.tsx`

## 2. Verification

- [x] 2.1 `npm run build` clean
- [x] 2.2 Playwright: view the library, edit a template's body, delete another, create a new one, confirm all three operations reflect immediately in the list
- [ ] 2.3 No Decision Log entry expected unless the CRUD storage approach deviates from the in-memory pattern used elsewhere
