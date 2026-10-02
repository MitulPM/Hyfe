# Spec Delta

## ADDED Requirements

### Requirement: Validated, date-driven events
Publishing or saving SHALL validate each field inline:
- name, theme, description and city are required
- capacity is a whole number that fits at least one full team and is never below current registrants
- the team size minimum is no greater than the maximum
- the four dates are present and ordered (opens < closes ≤ kickoff < ends)
- at least one sponsorship package exists

Status SHALL follow the dates. New events SHALL default to the playbook timeline and the Community/Growth/Anchor packages. A new event can be saved as a draft before publishing.

#### Scenario: Dates out of order
- **WHEN** the organizer sets kickoff before registration closes and publishes
- **THEN** the form shows the ordering error next to the dates and nothing is published
