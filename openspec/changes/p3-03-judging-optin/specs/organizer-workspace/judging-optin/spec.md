# Spec Delta

## ADDED Requirements

### Requirement: Judging is opt-in
Judging SHALL be off by default per event; switching it on SHALL explain what it enables and that turning it off hides but keeps scores.

#### Scenario: Judging is opt-in
- **WHEN** a new event is created
- **THEN** the Judging group shows 'Off · Turn on' with an explanation
