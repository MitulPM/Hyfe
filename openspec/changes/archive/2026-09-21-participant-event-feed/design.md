# Design

## Context

See `proposal.md` - Why. `Event` seed data (`docs/Data Model.md`) has no explicit "relevance" field — ranking is computed client-side from `mode`, `city`, `cityTier`, and `theme` against the viewer's `ParticipantProfile`.

## Goals / Non-Goals

- Goal: a single deterministic ranking function, same shape as `participant/team-matching`'s `rankCandidates` (pure, synchronous, no hooks inside).
- Non-goal: real geolocation or distance calculation — `cityTier` proximity is a coarse proxy, not actual geo-distance.

## Decisions

**Ranking is tiered, not a single blended score.** Tier 1: online events (always included) + exact-city offline/hybrid matches. Tier 2: same-`cityTier` offline/hybrid matches. Tier 3: everything else. Within each tier, skill-theme matches sort first. This mirrors `participant/team-matching`'s "re-rank, not hard filter" approach — nothing is excluded, only reordered — for the same reason: an empty-looking feed is worse than a loosely-relevant one.
- *Alternative considered*: single weighted-sum score (like team-matching's 90/10 formula). Rejected — location relevance and skill relevance aren't naturally comparable on one numeric scale the way role-complementarity is, and a tiered approach is more legible to review.

**Theme-to-skill matching is substring/keyword based**, not a fuzzy match (contrast with `fuse.js` usage elsewhere in the app for search boxes) — reuses the same simple keyword-overlap check `Team-matching`'s complementarity logic already needs conceptually, kept in `src/lib/matching/` alongside it.

## Risks / Trade-offs

- [Risk] Keyword-based theme matching may miss a real skill/theme relationship phrased differently (e.g., theme "Smart Mobility Challenge" vs. skill "Embedded"). → Mitigation: acceptable for a demo; the fallback (all online, registration-open events) ensures the feed is never unhelpful even when a match is missed.
