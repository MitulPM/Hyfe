# Design

## Context

See `proposal.md` - Why. Relevant existing state: `src/lib/mock-data/` seeds `ParticipantProfile[]` and `Team[]` once at module load (`docs/Data Model.md`); there is currently no mechanism for one page to write session-local state (like a pending invite) that a *different* route's component tree can read, since every page so far (`Notifications.tsx`, `Settings.tsx`) has used local `useState` scoped to that one component.

## Goals / Non-Goals

- Goal: a scoring function that is pure, synchronous, and unit-testable in isolation from React (no hooks inside the scoring logic itself).
- Goal: a cross-page-visible pending-invites store, since this is the first feature needing state shared between unrelated routes (participant sends an invite here; `/participant/my-team`, built separately, must see it).
- Non-goal: real-time sync, multi-tab sync, or persistence across a hard refresh — `docs/Product Idea.md` scopes this as frontend-only; a refresh may reasonably reset pending invites, same as the rest of the app's session state.
- Non-goal: an actual ML/AI model. The "AI-weighted" framing in `docs/Features.md` is explicitly a client-side rule-based function over seed data (see `docs/Decision Log.md`), not a real inference call.

## Decisions

**Scoring formula.** `score(viewer, candidate) = 0.9 * complementarity(viewer, candidate) + 0.1 * overlap(viewer, candidate)`, where `complementarity` is the fraction of `candidate.skills` not present in `viewer.skills` (0-1), and `overlap` is the fraction of `candidate.skills` that *are* present in `viewer.skills` (0-1) — these are complements of each other by construction, so the formula reduces to rewarding non-overlapping skills at 9x the weight of overlapping ones. Trust score (`ParticipantProfile.trustScore.overallScore`) is applied as a secondary sort key (higher first) only to break ties among candidates with equal complementarity, not blended into the primary score — keeping the primary ranking signal legible and matching the "90/10" framing verbatim from `docs/Features.md` rather than introducing an unstated third weight.
- *Alternative considered*: blend trust score into the primary weighted formula (e.g., 80/10/10). Rejected — the product docs specifically describe a 90/10 role-complementarity split; folding in a third signal would silently change the stated mechanic.

**Experience-tier filtering is a re-rank, not a hard filter.** Per the spec's "no eligible candidates" scenario, tier-incompatible candidates are demoted (sorted after tier-compatible ones) rather than excluded outright, so the list is never empty just because everyone happens to be tier-mismatched.

**Pending invites live in a small Zustand store, not local component state.** This is the first feature needing state shared across unrelated routes. `docs/Tech Stack.md` already flags Zustand as the fallback "only if React Context gets unwieldy" — that threshold is met here: Context would work but means threading a provider above the router for one small slice of state, where a standalone store is simpler and the more standard 2026 pattern. Store shape: `{ pendingInvites: { id, eventId, candidateUserId, senderUserId }[], sendInvite(...), hasPendingInvite(eventId, candidateUserId) }`. Session-only (no `localStorage` persistence) — consistent with the Non-goals above.
- *Alternative considered*: React Context provided in `main.tsx` alongside `SessionProvider`. Rejected only for this specific slice — plain enough state that a dedicated store avoids a provider wrapper for what's a small, self-contained piece of data; `SessionProvider` stays Context since it's simpler as a single value with no actions.

## Risks / Trade-offs

- [Risk] A future page mutates `pendingInvites` in a way that conflicts with `/participant/my-team`'s eventual accept/decline flow, since that page doesn't exist yet. → Mitigation: keep the store's public API to exactly `sendInvite` and `hasPendingInvite` in this change; the `my-team` change extends the same store rather than inventing a parallel one, and that dependency is called out explicitly in its own proposal.
- [Risk] Introducing Zustand as a new pattern could be read as scope creep against `docs/Tech Stack.md`'s "start with plain Context" guidance. → Mitigation: this design doc documents exactly why the stated threshold was met, and `docs/Decision Log.md` gets an entry when this is implemented, so the choice is traceable, not silent.

## Migration Plan

N/A — new page and new store, nothing existing to migrate. The router's existing stub for `/participant/team-matching` is replaced in the same change.
