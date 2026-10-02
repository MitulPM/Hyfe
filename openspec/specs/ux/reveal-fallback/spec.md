# ux/reveal-fallback

## Purpose

Scroll-reveal sections stay invisible for print, previews and full-page capture. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Content visible without scroll triggers
Sections SHALL be visible by default; entrance animation SHALL be an enhancement that never hides content when IntersectionObserver doesn't fire or motion is reduced.

#### Scenario: Content visible without scroll triggers
- **WHEN** the landing page is captured full-page without scrolling
- **THEN** every section's content is visible
