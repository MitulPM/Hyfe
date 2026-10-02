# Proposal

## Why

`docs/Problem Statement.md` confirms a genuine white-space gap for investors/sponsors: a general two-sided sponsorship marketplace category already exists (e.g. SponsorPitch) but has never been applied to hackathons, and MLH's own version of this mechanism is walled to its own network. `docs/Product Idea.md`'s underserved-cities mission depends on investors being able to actually find events in tier-3/4/5 cities, not just metro ones. `docs/Page Specs - Investor.md` ("Event discovery / browse") already sketches this page; it currently exists only as a router stub. This change turns that sketch into a precise, testable spec.

## What Changes

- New page `/investor/discover` listing events open for sponsorship, replacing the router stub.
- Filter controls for size (capacity/registeredCount), theme, location/city, and mode (online/offline/hybrid).
- A dedicated, prominently placed underserved-region filter (not buried among the others) surfacing `Event.isUnderservedRegion`, making the equity mission an actual product feature rather than only narrative.
- Result cards showing expected reach and audience-profile summary per event.

## Capabilities

### New Capabilities
- `investor/event-discovery`: the filterable event-discovery feed for investors/sponsors, including the underserved-region filter.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/InvestorEventDiscovery.tsx` (or equivalent).
- Router: `src/router.tsx` — replace the `/investor/discover` stub.
- Reads existing `Event[]` from `src/lib/mock-data`; no schema changes.
- Reuses `fuse.js` filtering pattern already established in `src/pages/Search.tsx` per `docs/Tech Stack.md`.
