# Proposal

## Why

Per `docs/Page Specs - Recruiter.md` and `docs/Page Specs - Investor.md`, both recruiter and investor personas have a public-facing "company/firm profile" page sharing one template — listed in `docs/Pages.md` as a single common capability (`/company/:id`) rather than duplicated per role. It currently only exists as a router `stub()`. This proposal specs the shared template precisely, since it's easy for two separately-built role areas to silently diverge if each assumes it owns this page.

## What Changes

- New page at `/company/:id` rendering either a `RecruiterProfile` or `InvestorProfile` body (whichever the `:id` resolves to), reusing the Profile page's card visual pattern rather than inventing a new one.
- Own-view (edit) vs. public-view distinction, same pattern as `common/profile-page`.

## Capabilities

### New Capabilities
- `common/company-firm-profile`: the shared recruiter/investor public-facing company or firm profile page.

### Modified Capabilities
(none)

## Impact

- New file `src/pages/CompanyProfile.tsx`.
- Router: replace the `/company/:id` stub in `src/router.tsx`.
- Reads `RecruiterProfile`/`InvestorProfile` from `src/lib/mock-data`; no schema changes.
