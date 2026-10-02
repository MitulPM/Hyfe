# ux/theme-provider

## Purpose

next-themes renders an inline script that React 19 warns about on every page. This capability records the UI/UX upgrade rule that fixes it (see docs/UI-UX Audit.md).

## Requirements

### Requirement: Theme without console warnings
The app SHALL apply the system, light or dark theme without rendering a script tag during React rendering, and SHALL remember the choice.

#### Scenario: Theme without console warnings
- **WHEN** any page loads
- **THEN** no console error is logged and the stored theme is applied before content is visible
