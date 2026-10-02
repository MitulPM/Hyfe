# common/company-firm-profile

## Purpose

One shared public-facing profile template for both recruiter companies and investor firms, so a participant or organizer can see who's behind a recruiter/investor interaction.

## Requirements

### Requirement: Recruiter company body
When `:id` resolves to a user with a `RecruiterProfile`, the page SHALL show `companyName`, `companyLogo`, and `industryTags`.

#### Scenario: Viewing a recruiter's company page
- **WHEN** `/company/:id` resolves to a `RecruiterProfile`
- **THEN** the page SHALL render that profile's `companyName`, logo, and industry tags, and SHALL NOT render any investor-specific field

### Requirement: Investor firm body
When `:id` resolves to a user with an `InvestorProfile`, the page SHALL show `firmName`, `firmLogo`, and `focusAreas`.

#### Scenario: Viewing an investor's firm page
- **WHEN** `/company/:id` resolves to an `InvestorProfile`
- **THEN** the page SHALL render that profile's `firmName`, logo, and focus areas, and SHALL NOT render any recruiter-specific field

### Requirement: Unknown or mismatched id
When `:id` matches neither a `RecruiterProfile` nor an `InvestorProfile`, the page SHALL show a "profile not found" state rather than rendering an empty template.

#### Scenario: Id belongs to a participant, not a recruiter/investor
- **WHEN** `:id` resolves to a `User` with only a `ParticipantProfile`/`OrganizerProfile`
- **THEN** the page SHALL show the not-found state, not a blank recruiter/investor card

### Requirement: Substance a counterpart can act on
A company page SHALL show its open roles, industries and the events its recruiters have judged. A firm page SHALL show its focus areas and the events it has backed (confirmed sponsorships), including how many are in tier-3/4/5 cities.

#### Scenario: Organizer vetting a sponsor
- **WHEN** an organizer opens an interested firm's page
- **THEN** they see which events the firm has backed before
