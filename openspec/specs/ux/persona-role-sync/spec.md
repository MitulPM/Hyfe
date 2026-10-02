# ux/persona-role-sync

## Purpose

Team member roles still show seed-time skills for the pinned student. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Roles match skills
A pinned persona's role on every team SHALL be one of their current skills.

#### Scenario: Roles match skills
- **WHEN** Aarav's team is shown
- **THEN** his role reads Frontend or Product, never a skill he doesn't have
