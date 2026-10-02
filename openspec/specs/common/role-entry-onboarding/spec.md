# common/role-entry-onboarding

## Purpose

Replaces login: lets a visitor declare which of the four roles they're using Hyfe as, either directly (Role Entry) or after filling a short profile-setup form (Onboarding).

## Requirements

### Requirement: Four distinct role tiles
The Role Entry page (`/start`) SHALL show exactly four separate, equally-weighted tiles — Participant, Organizer, Recruiter, Investor/Sponsor — never a merged "Participant/Organizer" tile and never a toggle control on this page.

#### Scenario: Selecting a tile
- **WHEN** a visitor clicks any tile
- **THEN** the system SHALL set that role as the active session role and navigate to `/dashboard`

### Requirement: Onboarding link from Role Entry
The Role Entry page SHALL include a visible link to `/onboarding` for first-time visitors, separate from the four role tiles.

#### Scenario: New visitor
- **WHEN** a visitor clicks "Set up your profile first"
- **THEN** the browser SHALL navigate to `/onboarding`

### Requirement: Role-conditional onboarding fields
The Onboarding page SHALL always collect `name` and `city`, plus role-specific fields selected via a role picker on the same page: Organizer additionally shows a "first-time organizer" toggle (default on); Recruiter additionally shows a required company-name field; Investor additionally shows a required firm-name field. Participant shows no additional field beyond name/city on this form (skills/interests/experience are captured later, on the participant's own profile/trust-score flow, not here).

#### Scenario: Switching role mid-form
- **WHEN** a visitor changes the role picker after having typed into a role-specific field
- **THEN** the previously-entered role-specific field SHALL be hidden (not submitted) and the newly-relevant role-specific field(s) SHALL be shown empty

### Requirement: Submission validation
The Onboarding form SHALL block submission and show an inline error (toast) if `name` or `city` is empty, or if the active role's required role-specific field (company name for Recruiter, firm name for Investor) is empty.

#### Scenario: Recruiter submits without a company name
- **WHEN** the role picker is set to Recruiter, `name` and `city` are filled, and the company-name field is empty
- **THEN** submission SHALL be blocked with an error toast naming the missing field

### Requirement: Onboarding does not persist a new user
Submitting the Onboarding form SHALL NOT create a new entry in the seeded mock-data arrays. It SHALL show a success confirmation (toast), set the chosen role as the active session role, and navigate to `/dashboard` — consistent with the rest of the app's use of a fixed demo viewer identity.

#### Scenario: Successful submission
- **WHEN** all required fields for the selected role are filled and the visitor submits
- **THEN** the system SHALL show a success toast, set the session's active role, and navigate to `/dashboard` without adding any record to `src/lib/mock-data`

### Requirement: Onboarding saves the profile
Onboarding SHALL save what's entered to the chosen role's account: name and city (from the known city list, which carries the tier), plus the role's fields:
- **Participants:** at least one skill, interests, experience level, and an optional GitHub link.
- **Organizers:** community name and whether this is their first event.
- **Recruiters:** company and industries.
- **Investors:** firm and focus areas.

Role Entry tiles SHALL name the account each one continues as.

#### Scenario: New participant
- **WHEN** a participant finishes onboarding with skills Frontend and Design
- **THEN** their profile and team matching use those skills
