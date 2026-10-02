# Proposal

## Why

`docs/Page Specs - Recruiter.md` ("Judge invitation / judging view") and `docs/Features.md` name this a cross-role touchpoint: a recruiter invited as a judge gets the same judging interface an organizer would use, reinforcing the ecosystem feel. It currently only exists as a router `stub()` at `/recruiter/judging/:eventId`. This change specifies only the recruiter-side invitation gate; the judging/scoring UI itself is the `organizer/judging-leaderboard` capability, reused here rather than redefined.

## What Changes

- New page `/recruiter/judging/:eventId` that gates access on whether the viewing recruiter has been invited to judge that event, then renders the same judging interface `organizer/judging-leaderboard` defines.
- A minimal seeded `judgeInvitations` mock-data list (event ↔ recruiter pairs) — there is no interactive "invite a judge" flow in `docs/Pages.md`'s organizer page inventory, so invitations are pre-seeded rather than built as their own management UI, keeping this change scoped to what's actually specified.

## Capabilities

### New Capabilities
- `recruiter/judge-invitation`: the invitation-gated access check and not-yet-invited state for this route. The judging/scoring interaction itself belongs to `organizer/judging-leaderboard` and is not redefined here.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/RecruiterJudgeInvitation.tsx`, thin — renders the shared judging component from `organizer/judging-leaderboard` once the gate passes.
- Mock data: add a small seeded `judgeInvitations: { eventId: string; recruiterId: string }[]` array to `src/lib/mock-data/generate.ts`.
- Router: `src/router.tsx` — replace the `/recruiter/judging/:eventId` stub.
- Depends on `organizer/judging-leaderboard` existing first (or landing in parallel) for the actual scoring component to reuse.
