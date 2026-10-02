# Spec Delta

## ADDED Requirements

### Requirement: Old organizer URLs redirect
Every former organizer tab URL SHALL redirect to its group in the workspace.

#### Scenario: Old organizer URLs redirect
- **WHEN** someone opens /organizer/events/:id/roster
- **THEN** they land on the People group's roster
