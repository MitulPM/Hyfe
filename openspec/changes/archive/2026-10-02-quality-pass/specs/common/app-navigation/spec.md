# Spec Delta

## ADDED Requirements

### Requirement: Fast, accessible shell
Pages outside the shell SHALL load on demand with a skeleton fallback. Links SHALL use foreground text, never the accent color, for contrast. Smooth scrolling, confetti and animations SHALL be disabled when the user prefers reduced motion. Event covers SHALL fall back to a local image when the remote one fails. Printing a page SHALL omit the navigation.

#### Scenario: Offline cover
- **WHEN** an event cover image fails to load
- **THEN** a neutral pattern is shown instead of a broken image
