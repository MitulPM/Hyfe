# organizer-workspace/wizard-steps

## Purpose

Organizer workspace restructure (Plan v2 P3). This capability records the requirement that resolves it.

## Requirements

### Requirement: Creation wizard
Event creation SHALL be a four-step wizard (Basics, Timeline, Teams & capacity, Sponsorship) with per-step validation and Back/Next.

#### Scenario: Creation wizard
- **WHEN** the organizer clicks Next with a missing title
- **THEN** they stay on Basics with the error inline
