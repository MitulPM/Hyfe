# Proposal

## Why

Role Entry and Onboarding are the two small, tightly-coupled steps of the same "get into the app" flow — Role Entry is the direct/returning path, Onboarding is the "new here" path that also picks a role — and are grouped into one capability per `docs/Page Specs - Common.md`. Both already have Phase 0/1 implementations (`src/pages/RoleEntry.tsx`, `src/pages/Onboarding.tsx`) that were never formalized as OpenSpec capabilities. This proposal also corrects the page spec doc, which still describes a stale "participant/organizer shown as one tile with a mode toggle" design that `docs/Decision Log.md` explicitly reversed (four distinct tiles, switching happens later via the avatar menu, never a toggle here) — the spec below reflects the corrected, currently-implemented behavior, not the stale doc line.

## What Changes

- Formalizes Role Entry's four-distinct-tiles behavior (no merged Participant/Organizer tile, no toggle) as the binding spec, superseding the stale wording in the page spec doc.
- Formalizes Onboarding's role-conditional field set and its "simulate, don't persist" submission behavior (toast + session role set + redirect, no new mock user actually created, per `docs/Product Idea.md`'s frontend-only scope).
- Closes a validation gap: the current implementation validates `name`/`city` before submit but leaves the recruiter's company-name and investor's firm-name fields completely unvalidated and uncontrolled (no `value`/`onChange`) — this spec requires those fields to be required-and-validated for their respective roles too.

## Capabilities

### New Capabilities
- `common/role-entry-onboarding`: the "continue as..." role-selection screen and the profile-setup form that precedes it for new visitors.

### Modified Capabilities
(none)

## Impact

- `src/pages/RoleEntry.tsx` (behavior formalized, no functional gap found on read-through).
- `src/pages/Onboarding.tsx` (functional gap: company/firm name fields need controlled state + validation).
- No data model changes.
