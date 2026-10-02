# organizer-workspace/legacy-redirects

## Purpose

Organizer workspace restructure (Plan v2 P3). This capability records the requirement that resolves it.

## Requirements

### Requirement: Old organizer URLs redirect
Every former organizer tab URL SHALL redirect to its group in the workspace.

#### Scenario: Old organizer URLs redirect
- **WHEN** someone opens /organizer/events/:id/roster
- **THEN** they land on the People group's roster
