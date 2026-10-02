# Design

## Context

See `proposal.md` - Why. Same cross-route mutation problem as `recruiter/interview-requests` and `participant/team-matching`'s pending-invites: shortlist state must be written from Candidate Detail and read here (and vice versa for removal).

## Goals / Non-Goals

- Goal: one shortlist toggle, correct from any entry point.
- Non-goal: multi-recruiter accounts — the demo has one "viewing recruiter" identity (`demoRecruiter`), consistent with the rest of the app's session model.

## Decisions

**Shortlist lives in a small Zustand store, seeded from `demoRecruiter.shortlist`.** `src/lib/shortlist-store.ts` exposes `toggleShortlist(participantId)` and `isShortlisted(participantId)`. Same precedent as `participant/team-matching` and `recruiter/interview-requests` — this is now the established pattern for "one recruiter/participant action, visible from an unrelated route."

## Risks / Trade-offs

- [Risk] None beyond what's already accepted in `recruiter/interview-requests`'s design.md for the multiple-small-stores trade-off.
