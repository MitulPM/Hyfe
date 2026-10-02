# ux/score-color-contrast

## Purpose

Trust score text in yellow/orange fails WCAG contrast. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Accessible score colors
Trust score colors SHALL meet a 4.5:1 contrast ratio against the page background in both themes.

#### Scenario: Accessible score colors
- **WHEN** a score of 40 is shown in light theme
- **THEN** its text color passes axe color-contrast
