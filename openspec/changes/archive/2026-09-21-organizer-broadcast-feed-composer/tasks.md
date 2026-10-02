# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Shared rendering + resolution logic

- [x] 1.1 Add `src/lib/broadcast/resolve-template.ts` with `resolveTemplate(body, context)` per design.md; verify with a scratch check that an unknown token like `{Name}` passes through literally
- [x] 1.2 Add `src/components/broadcast/BroadcastFeedItem.tsx` rendering all six types (text, template resolved, doc/photo attachment, group card with "YOUR GROUP" tag when `teamId` matches the viewer's team, live timer countdown)

## 2. Composer page

- [x] 2.1 Build `src/pages/OrganizerBroadcastComposer.tsx`: item-type selector (shadcn `Tabs`), per-type input forms, live preview using `BroadcastFeedItem` + `resolveTemplate`
- [x] 2.2 Wire posting: append a new `BroadcastItem`, clear the composer, scroll/highlight the new item in the feed history below
- [x] 2.3 Implement the type-switch field-clearing and timer-end-time-in-the-past validation from the spec
- [x] 2.4 Replace the `/organizer/events/:id/feed/compose` stub in `src/router.tsx`

## 3. Verification

- [x] 3.1 `npm run build` clean
- [x] 3.2 Playwright: post one of each of the six item types, confirm each renders correctly in the feed history immediately, confirm the template preview resolves `{name}`/`{eventTitle}` against a seeded participant, confirm an unresolvable token renders literally, confirm past-dated timer is blocked
- [x] 3.3 Log the shared-component contract decision (props = `BroadcastItem` fields + `viewerUserId`) in `docs/Decision Log.md` so the participant read-side change can find and reuse it without renegotiating
