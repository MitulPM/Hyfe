# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Store extension

- [x] 1.1 Extend `src/lib/invites-store.ts` with `acceptInvite`/`declineInvite` and a `version` counter per design.md; verify `npm run build` type-checks
- [x] 1.2 Wire `acceptInvite` to mutate `Team[]`/`ParticipantProfile.currentTeamId` per design.md; verify with a scratch check that accepting sets `currentTeamId` on both the viewer and forms/extends the `Team`

## 2. Page

- [x] 2.1 Build `src/pages/ParticipantMyTeam.tsx`: pending-invite accept/decline cards, team roster display, "YOUR GROUP" broadcast card rendering, no-team CTA state
- [x] 2.2 Wire the confetti celebration with the "already celebrated" ref guard per design.md
- [x] 2.3 Replace the `/participant/my-team` stub in `src/router.tsx`

## 3. Verification

- [x] 3.1 Run `npm run build`, confirm a clean TypeScript build
- [x] 3.2 Playwright pass: send an invite from team-matching, accept it from my-team, confirm the team roster updates and confetti fires once (not on a subsequent reload); confirm the YOUR GROUP card renders only for the matching team's members; screenshot, confirm no console errors
- [x] 3.3 Log the shared-array mutation pattern and the confetti-guard decision in `docs/Decision Log.md`
