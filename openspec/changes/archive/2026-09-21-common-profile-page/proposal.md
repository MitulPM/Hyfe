# Proposal

## Why

Profile is used both for self-management and for every cross-role "view someone else" flow (recruiter viewing a candidate, investor viewing an organizer, a teammate viewing another teammate) per `docs/Page Specs - Common.md`. It has a working Phase 1 implementation (`src/pages/Profile.tsx`) that renders all four role-specific card bodies correctly, but on read-through it is missing every primary action the page spec calls for: no "edit" affordance on the viewer's own profile, and no role-dependent "contact / shortlist / connect" action when viewing someone else's. This proposal specs those actions precisely so the page stops being purely read-only.

## What Changes

- Adds an "Edit profile" action on the own-profile view, linking to `/settings` (where profile editing already lives per the `common-settings-account` capability) rather than duplicating inline edit fields here.
- Adds role-dependent actions on a public (someone else's) profile view: a recruiter viewing a participant gets "Shortlist" / "Request interview"; an investor viewing an organizer gets "Follow" / "Express interest" (routed to the organizer's event, once known); a participant viewing another participant gets no special action beyond what team-matching already provides elsewhere.
- These new actions link to pages covered by other, separately-tracked changes (recruiter shortlist/interview-requests, investor event-sponsor flows) that may not exist yet at apply time — same routing-ahead approach as `common-event-detail`.

## Capabilities

### New Capabilities
- `common/profile-page`: the shared own/public profile template and its role-dependent primary actions.

### Modified Capabilities
(none)

## Impact

- `src/pages/Profile.tsx` (adds the missing action affordances; existing card-body rendering is correct as-is per read-through).
- No data model changes.
