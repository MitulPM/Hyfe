# Proposal

## Why

`docs/Page Specs - Common.md` describes Search as having filter fields and result cards that "vary by role." The actual, deliberate build decision (recorded in `src/pages/Search.tsx`'s own header comment) is narrower and correct: this page is intentionally a generic, role-agnostic Events/People finder, while deeper role-specific discovery (recruiter talent directory, investor event marketplace, organizer sponsor search) each get their own dedicated page in a separate change. This proposal formalizes the *actual* intended behavior rather than the looser doc wording, so the generic scope reads as a decision, not a gap.

## What Changes

- Formalizes the two-tab (Events / People) fuzzy-search behavior as the complete, intentional scope of this capability — not a placeholder for role-specific filtering that belongs here.
- Specifies the relevance-threshold filtering behavior precisely (matching the same threshold-based fix already applied to the command palette per `docs/Decision Log.md`), so results never include weak/irrelevant matches.

## Capabilities

### New Capabilities
- `common/search-discovery`: the generic, role-agnostic Events/People fuzzy search page.

### Modified Capabilities
(none)

## Impact

- `src/pages/Search.tsx` (formalized, not functionally changed — existing behavior already matches this spec on read-through).
- No data model changes.
