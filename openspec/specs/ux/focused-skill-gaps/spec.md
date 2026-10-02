# ux/focused-skill-gaps

## Purpose

Without a team, every unowned skill is listed as a gap. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Focused skill gaps
Team matching SHALL show at most three most-needed gaps, prioritised by the event theme's skills, with the remainder behind a 'show all' control.

#### Scenario: Focused skill gaps
- **WHEN** a participant with no team opens matching for a fintech event
- **THEN** at most three gaps are shown first, led by the theme's key skills
