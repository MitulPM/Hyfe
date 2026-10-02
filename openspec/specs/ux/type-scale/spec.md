# ux/type-scale

## Purpose

Page titles at 24px blur into section text. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Clear type scale
Page titles SHALL be at least 30px, with a visible jump to section headings and body text.

#### Scenario: Clear type scale
- **WHEN** any app page renders
- **THEN** its H1 is at least 30px and visibly larger than every other heading
