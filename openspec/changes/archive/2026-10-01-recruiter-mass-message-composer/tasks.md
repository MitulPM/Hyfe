# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Page

- [x] 1.1 Build `src/pages/RecruiterMassMessageComposer.tsx`: read the query string via `useSearchParams`, re-run `filterTalent` (from `recruiter/talent-directory`) to derive the recipient set and count
- [x] 1.2 Add message body `Textarea` with `{name}` placeholder support and a live preview resolved against one sample recipient
- [x] 1.3 Wire the mocked send action: `sonner` toast confirmation, disable the form after send
- [x] 1.4 Build the empty-recipient-set state (disabled send, explicit messaging)
- [x] 1.5 Replace the `/recruiter/talent/message` stub in `src/router.tsx` with the real page

## 2. Verification

- [x] 2.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 2.2 Playwright pass: navigate from Talent Directory with active filters, confirm the correct recipient count and preview, send and confirm the toast + disabled state, confirm the empty-recipient case separately; screenshot and confirm no console errors
