# ux/talent-density

## Purpose

Talent renders 34 tall rows and the filters scroll away. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Scannable talent list
The talent list SHALL show 20 results at a time with a 'show more' control, use compact rows, and keep filters visible while scrolling on desktop.

#### Scenario: Scannable talent list
- **WHEN** a recruiter scrolls the talent list
- **THEN** filters stay in view and only 20 rows render until they ask for more
