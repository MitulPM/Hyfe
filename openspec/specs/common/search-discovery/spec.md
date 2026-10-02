# common/search-discovery

## Purpose

A generic, role-agnostic fuzzy search over events and participants — deliberately not role-specific filtering, which lives in each role's own dedicated discovery page instead.

## Requirements

### Requirement: Two-tab result scope
The page SHALL offer exactly two tabs, "Events" and "People," searching `Event[]` (by `title`/`theme`/`city`) and `ParticipantProfile[]` (by the linked user's `name`, `skills`, `interests`) respectively. The same search input and query SHALL drive both tabs.

#### Scenario: Switching tabs preserves the query
- **WHEN** a visitor types a query, sees Events results, then clicks the People tab
- **THEN** the People tab SHALL show results for the same query without the visitor re-typing it

### Requirement: Relevance-thresholded results
Both tabs SHALL exclude fuzzy-search matches scoring worse than a fixed relevance threshold, rather than showing a fixed top-N regardless of match quality — a query matching nothing well SHALL yield zero results, not weakly-related ones.

#### Scenario: Empty query
- **WHEN** the search input is empty
- **THEN** each tab SHALL show a default unfiltered slice (not empty, not requiring a query to see anything)

#### Scenario: No-match query
- **WHEN** the query matches no event or person above the relevance threshold
- **THEN** the corresponding tab SHALL show an explicit "nothing matches, try a different search" empty state, not a blank list
