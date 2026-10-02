# ux/reveal-fallback

## Purpose

See the archived change for context.

## Requirements

### Requirement: Content visible without scroll triggers
Sections SHALL be visible by default; entrance animation SHALL be an enhancement that never hides content when IntersectionObserver doesn't fire or motion is reduced.

#### Scenario: Content visible without scroll triggers
- **WHEN** the landing page is captured full-page without scrolling
- **THEN** every section's content is visible
