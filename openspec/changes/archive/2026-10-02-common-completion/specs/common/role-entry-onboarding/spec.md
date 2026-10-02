# Spec Delta

## ADDED Requirements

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
