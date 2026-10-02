# Spec Delta

## ADDED Requirements

### Requirement: Region, experience and result filters
The directory SHALL filter by:
- tier-3/4/5 cities only
- city
- experience level
- best result (finalist or better; has won)
- skills, matching any or all
- event
- a trust range, flagging a minimum above the maximum

It SHALL sort by trust, placement or name. All option lists SHALL come from live data. Every result SHALL offer a one-click shortlist with undo. On narrow screens the filters SHALL open in a sheet.

#### Scenario: Tier-3 winners
- **WHEN** the recruiter turns on "Tier-3/4/5 cities only" and picks "Has won"
- **THEN** only winners from tier-3/4/5 cities are listed
