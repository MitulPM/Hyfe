# ux/landmarks-links-focus

## Purpose

Bare pages lack a main landmark; inline links aren't distinguishable; focus is faint. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Landmarks, link styling and focus
Every page SHALL have one main landmark. Links inside running text SHALL be underlined. Every focusable element SHALL show a visible focus ring.

#### Scenario: Landmarks, link styling and focus
- **WHEN** a keyboard user tabs through the landing page
- **THEN** each link and button shows a clear focus ring and the content is inside main
