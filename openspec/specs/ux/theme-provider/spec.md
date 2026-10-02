# ux/theme-provider

## Purpose

See the archived change for context.

## Requirements

### Requirement: Theme without console warnings
The app SHALL apply the system, light or dark theme without rendering a script tag during React rendering, and SHALL remember the choice.

#### Scenario: Theme without console warnings
- **WHEN** any page loads
- **THEN** no console error is logged and the stored theme is applied before content is visible
