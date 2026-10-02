# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Matching engine

- [x] 1.1 Add `src/lib/matching/score-teammate.ts` implementing the 90/10 complementarity formula from design.md, exported as a pure function `scoreTeammate(viewer: ParticipantProfile, candidate: ParticipantProfile): number`; verify with a few hand-computed examples in a scratch script (no test suite per project scope) that a fully non-overlapping candidate scores 0.9 and a fully overlapping candidate scores 0.1
- [x] 1.2 Add `rankCandidates(viewer, candidates, event): ParticipantProfile[]` that scores, applies the experience-tier re-rank from design.md, breaks ties by `trustScore.overallScore` descending, and excludes the viewer and anyone already on a `complete` team; verify by logging the ranked order for a hand-picked seed slice and confirming it matches the spec's scenarios
- [x] 1.3 Add `computeSkillGap(viewer, team?): { skill: string; present: boolean }[]` per the Skill-gap summary requirement; verify it returns all-gap when `currentTeamId` is `null`

## 2. Pending-invites store

- [x] 2.1 Add `src/lib/invites-store.ts` as a Zustand store per design.md with `pendingInvites`, `sendInvite(eventId, candidateUserId, senderUserId)`, `hasPendingInvite(eventId, candidateUserId)`; verify `npm run build` type-checks cleanly
- [x] 2.2 Wire duplicate-invite prevention: `sendInvite` is a no-op if `hasPendingInvite` is already true for that pair; verify by calling it twice in a scratch check and confirming `pendingInvites.length` stays at 1

## 3. Page

- [x] 3.1 Build `src/pages/ParticipantTeamMatching.tsx`: skill-gap summary at top, ranked candidate cards (name, skills, trust score badge via existing `scoreColor`, experience tier, complementary-role reason text) below, using shadcn `Card`/`Badge`/`Button`
- [x] 3.2 Wire "Send invite" button to the store; on send, show a `sonner` toast and switch that card's button to a disabled "Invite sent" state for the rest of the session
- [x] 3.3 Build the empty state (no eligible candidates) per the spec's scenario, matching the tone/pattern of existing empty states (e.g., `Notifications.tsx`)
- [x] 3.4 Replace the `/participant/team-matching` stub in `src/router.tsx` with the real page, reading `eventId` from the query string

## 4. Verification

- [x] 4.1 Run `npm run build` and confirm a clean TypeScript build
- [x] 4.2 Playwright pass: navigate as a participant to `/participant/team-matching?eventId=<seeded id>`, confirm ranked cards render, skill-gap summary shows correct gaps for the seeded viewer, send an invite and confirm the toast + disabled state, reload and confirm the pending state persists for the session; screenshot and visually confirm no console errors
- [x] 4.3 Log this change's key decisions (90/10 scoring formula, tier re-rank not hard filter, Zustand for pending invites) in `docs/Decision Log.md`
