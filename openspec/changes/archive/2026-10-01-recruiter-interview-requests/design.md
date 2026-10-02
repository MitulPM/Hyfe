# Design

## Context

See `proposal.md` - Why. The seeded `interviewRequests` mock array (`docs/Data Model.md`) is a static snapshot generated once at module load; it cannot reflect a request created mid-session from either this page or Candidate Detail without a mutable, cross-route-visible store — the same category of problem `participant-team-matching`'s design.md already solved for pending invites.

## Goals / Non-Goals

- Goal: one request created from either entry point (this page's form, or Candidate Detail's action) is visible from both.
- Non-goal: real scheduling/calendar integration — "scheduled" is a status label only, per the project's frontend-only scope.

## Decisions

**Interview requests live in a small Zustand store, seeded from the existing mock array, not a second parallel state shape.** `src/lib/interview-requests-store.ts` initializes its state from `interviewRequests` (the seeded array) so existing seed data still shows up, then exposes `sendRequest(recruiterId, participantId, eventId)`, `updateStatus(id, status)`, and `hasActiveRequest(recruiterId, participantId)`. This mirrors the precedent set in `participant/team-matching`'s design.md exactly, for the same underlying reason (state written on one route, read on another).
- *Alternative considered*: keep `interviewRequests` as a plain mutable exported array and mutate it directly from components. Rejected — mutating a module-level array doesn't trigger React re-renders in components that read it elsewhere; a store's subscription model is needed for the cross-page visibility the spec requires.

## Risks / Trade-offs

- [Risk] A second, unrelated Zustand store (this one, plus `participant/team-matching`'s pending-invites store) could fragment session state across multiple small stores. → Mitigation: acceptable for this project's scope — each store is small, single-purpose, and independently understandable; consolidating them into one "app state" store would be premature abstraction for a demo of this size.
