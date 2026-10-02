# recruiter/talent-directory

## Purpose

Lets a recruiter browse and filter the entire cross-event participant pool — the confirmed unsolved gap per `docs/Problem Statement.md`, since every existing hiring-hackathon tool scopes visibility to one company's own events.

## Requirements

### Requirement: Cross-event scope
The directory SHALL include every `ParticipantProfile` in the seeded data set regardless of which `Event`(s) that participant has been part of, and SHALL NOT filter by the viewing recruiter's own company or any event the recruiter's company has sponsored — there is no such restriction anywhere in the query.

#### Scenario: Candidate from an unaffiliated event is visible
- **WHEN** a candidate's only `pastHackathons` entry references an event this recruiter's company never sponsored or ran
- **THEN** that candidate SHALL still appear in the unfiltered directory result set

### Requirement: Filter by location, skill, trust score range, and event
The filter bar SHALL support: city (matches `User.city`), one or more skill tags (matches any of `ParticipantProfile.skills`), a trust score minimum/maximum range (matches `trustScore.overallScore`), and a specific event (matches any `pastHackathons[].eventId`). Filters SHALL combine with AND logic across categories and OR logic within a multi-select category (e.g., selecting two skills shows candidates matching either skill).

#### Scenario: Combined filter narrows correctly
- **WHEN** the recruiter sets city to "Bengaluru" and skill tags to ["Backend", "ML/AI"] and trust score range to 70-100
- **THEN** only candidates whose `User.city` is "Bengaluru" AND whose `skills` includes "Backend" or "ML/AI" AND whose `trustScore.overallScore` is between 70 and 100 inclusive SHALL appear

#### Scenario: No results
- **WHEN** the combined filters match zero candidates
- **THEN** the page SHALL show an explicit no-results state with a suggestion to loosen filters, distinct from the initial unfiltered view — not a blank list

### Requirement: Free-text fuzzy search
The recruiter SHALL be able to fuzzy-search by name or skill text in addition to structured filters, combining with any active structured filters (AND logic).

#### Scenario: Typo-tolerant search
- **WHEN** the recruiter types a search term that is a close but not exact match to a candidate's name or skill (per `fuse.js` default fuzzy matching)
- **THEN** that candidate SHALL still appear in results

### Requirement: Active filter set carries to downstream actions
The currently active filter/search state SHALL be derivable by the Mass-Message Composer (a separate capability) so it can resolve "send to everyone currently filtered" without the recruiter re-entering filters.

#### Scenario: Navigate to mass-message with filters applied
- **WHEN** the recruiter has an active filter set and opens the mass-message action
- **THEN** the composer SHALL receive the same filtered candidate set the directory was showing at that moment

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
