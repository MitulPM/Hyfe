# Design

## Context

See `proposal.md` - Why. This depends on `participant/team-matching`'s scoring module (`src/lib/matching/score-teammate.ts`). If that capability's implementation task hasn't landed yet when this one is applied, this change's own tasks must write that module first rather than duplicating a second scoring implementation — see Decisions below.

## Goals / Non-Goals

- Goal: exactly one scoring implementation in the codebase, shared between the individual (`participant/team-matching`) and bulk (this capability) matching flows.
- Goal: the reshuffle UI is a pure client-side reorder (drag or move-to-team-select) with no intermediate writes — nothing persists until confirm.
- Non-goal: an optimal team-partitioning algorithm (e.g., true bin-packing for skill coverage). A greedy approach — repeatedly pick the highest-scoring available pair/group until the pool is exhausted — is sufficient; `docs/Product Idea.md` explicitly scopes the "AI" framing as a simple rule-based function, not a real optimization solver.

## Decisions

**Greedy grouping algorithm.** Sort the unteamed pool, repeatedly form a team by picking a seed participant (highest trust score first) and adding the highest-`scoreTeammate`-ranked remaining candidates until a target team size (3, matching the seeded data's typical team size per `docs/Data Model.md`'s seeding guidance) or the pool is exhausted, applying the same experience-tier re-rank from `participant/team-matching`'s design.
- *Alternative considered*: true optimal partitioning (maximize total complementarity across all teams simultaneously). Rejected as unnecessary complexity for a demo — greedy produces visibly sensible teams without solver-level engineering, matching the project's "readable, not production-hardened" scope per `../CLAUDE.md`.

**Dependency ordering.** If `src/lib/matching/score-teammate.ts` does not exist yet when this change is applied, this change's task 1 creates it (identical to `participant/team-matching`'s own task 1.1-1.2) rather than blocking — whichever change is implemented first "owns" writing the file; the second one imports it. This is noted explicitly so implementation doesn't silently duplicate the module.

## Risks / Trade-offs

- [Risk] Implementing this change before `participant/team-matching` means the scoring module gets written here first, and that change's own tasks (1.1-1.2) become "verify it already exists and matches design.md" instead of "create it." → Mitigation: called out directly above; whoever applies either change checks for the file's existence first.

## Migration Plan

N/A — new page, nothing existing to migrate. Router stub replaced in this change.
