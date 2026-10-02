# Proposal

## Why

Per `docs/Page Specs - Common.md`, About is "the narrative home" for the mission and the MLH-walled-network positioning central to `docs/Product Idea.md`. It has a working Phase 1 implementation (`src/pages/About.tsx`) that was never formalized as an OpenSpec capability. This proposal specs it precisely so its content stays anchored to the actual research claims in `docs/Problem Statement.md` rather than drifting into vaguer marketing language over time.

## What Changes

- Formalizes the mission narrative content requirements (the tier-3/4/5-city framing, the MLH-walled-network comparison) as precise, must-include claims rather than free-form copy.
- Formalizes the value-chain diagram's four nodes and three edges (participant→organizer, organizer→recruiter, organizer→investor) as the exact mechanism it must depict, matching `docs/Product Idea.md`'s "one spine" framing.

## Capabilities

### New Capabilities
- `common/about-how-it-works`: the mission/mechanism explainer page.

### Modified Capabilities
(none)

## Impact

- `src/pages/About.tsx` (formalized, not functionally changed).
- No data model changes; static content plus the existing `reactflow` diagram, already lazy-loaded per `docs/Decision Log.md`'s bundle-size fix — that lazy-loading behavior is preserved, not part of this page's own spec (it's a build/perf concern, not observable page behavior).
