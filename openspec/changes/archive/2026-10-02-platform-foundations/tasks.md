# Tasks

> **Product-direction checkpoint:** before implementing any task below, check whether it requires a product-direction judgment call, a UX/copy choice, or any decision not already resolved explicitly in this change's `proposal.md`, `design.md`, or spec delta. If it does, STOP and ask Mitul before deciding and continuing — do not silently pick a reasonable default and move on. This applies even when a task is technically clear enough to code: "codeable without more research" is not the same as "not something the user should weigh in on." Flag it, propose the options if you have them, and wait.

## 1. Data model and seed
- [x] 1.1 Types:
  - `Event.teamSize`, `Event.registeredAt`, and the `registration-closed` status.
  - Remove `ParticipantProfile.currentTeamId` and `Event.registeredCount`.
  - `Submission`, `PendingInvite` and `JudgeInvitation` move into the types.
  - Extend `Notification`.
  - Add `InterviewRequest.createdAt`.
- [x] 1.2 Generator:
  - Seed `teamSize`, `registeredAt` and full trust breakdowns, and compute the trust score.
  - Move submissions into the seed with varied content.
  - Make the incoming-invite seed and notifications per persona.
- [x] 1.3 `personas.ts`: pinned student, recruiter and investor, applied rng-free.

## 2. Platform layer
- [x] 2.1 Add the `immer` dependency. `src/lib/db/store.ts` gets persist, version, `resetData` and `refreshStatuses`.
- [x] 2.2 Actions for invites, teams, registration, broadcasts, templates, events, sponsorship, judging, interviews, shortlist, notifications, playbook and profile, each with `notify()`.
- [x] 2.3 `viewer.ts` and the session store with role validation and viewer ids.
- [x] 2.4 `rules/team.ts`, `rules/event-status.ts`, `rules/trust.ts`, `format.ts`, `tokens.ts`, `clipboard.ts`.
- [x] 2.5 `useResource()` loading seam.

## 3. Migration
- [x] 3.1 Point the existing stores at the db (or delete them). Every page and lib reads through `useData()`, `db()` or the viewer. No direct array writes remain.
- [x] 3.2 Sweep with grep:
  - no `DEMO_VIEWER_ID`
  - no `currentTeamId`
  - no `registeredCount`
  - no mock-array imports
  - no `.push(`/`.splice(` on db data outside actions

## 4. Verification
- [x] 4.1 `npm run build` is clean.
- [x] 4.2 A code-level walk of each cross-persona loop: action → `notify` → viewer-filtered list.
- [x] 4.3 Log in the Decision Log and tick the root-cause items in `docs/critique/STATUS.md`.
