# Design

## Context

See `proposal.md` - Why. `docs/Page Specs - Recruiter.md` already names the Mass-Message Composer route as `/recruiter/talent/message?filters=`, implying filter state is meant to travel via the URL rather than a separate store.

## Goals / Non-Goals

- Goal: filter state that is shareable/bookmarkable and requires no new global state mechanism.
- Non-goal: persisting filter state across sessions (no `localStorage`) — a fresh visit starts unfiltered.

## Decisions

**Filter state lives in the URL query string, not a store.** Encode active filters (`city`, `skills`, `scoreMin`, `scoreMax`, `eventId`, `q`) as query params on `/recruiter/talent`. The "open mass-message" action navigates to `/recruiter/talent/message` carrying the same query string forward, and that page re-derives the filtered set by re-running the same filter function against the params — no separate store needed, and it matches the route shape already specified in `docs/Page Specs - Recruiter.md`.
- *Alternative considered*: a Zustand store (like `participant-team-matching`'s pending-invites store). Rejected here — that store exists because invite state must be written by one page and read by an unrelated route later, with no natural way to encode it in a URL. Here the "shared" thing is just filter criteria, which is exactly what query strings are for; introducing a store would be needless indirection for state that's naturally a URL concern.

## Risks / Trade-offs

- [Risk] Re-deriving the filtered set on the message-composer page duplicates the filter function's call site. → Mitigation: extract the pure filter function once (`src/lib/filter-talent.ts`) and import it from both pages — no logic duplication, only the call site repeats.
