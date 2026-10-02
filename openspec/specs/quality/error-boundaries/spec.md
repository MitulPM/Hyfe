# quality/error-boundaries

## Purpose

Quality and evidence (Plan v2 P7). This capability records the requirement that resolves it.

## Requirements

### Requirement: Route error boundaries
Each route SHALL catch render errors and show a recoverable error state.

#### Scenario: Route error boundaries
- **WHEN** a page throws
- **THEN** an error state with Retry and Home appears instead of a blank screen
