# recruiter/shortlist

## Purpose

Lets a recruiter save candidates for later action, staying in sync whether toggled from this page or from Candidate Detail.

## Requirements

### Requirement: Add and remove candidates
The recruiter SHALL be able to add a candidate to, or remove a candidate from, their shortlist from either this page or the Candidate Detail page, and both entry points SHALL reflect the same underlying state.

#### Scenario: Toggled from Candidate Detail reflects here
- **WHEN** the recruiter shortlists a candidate from `/recruiter/talent/:id`
- **THEN** that candidate SHALL appear in `/recruiter/shortlist` without a page reload being required

#### Scenario: Remove from shortlist
- **WHEN** the recruiter removes a candidate from this page
- **THEN** the candidate's card SHALL be removed from the list, and Candidate Detail's shortlist action SHALL reflect the un-shortlisted state on next visit

### Requirement: Quick-compare
The recruiter SHALL be able to select two or more shortlisted candidates and view a side-by-side comparison of `skills`, `trustScore.overallScore`, and `experienceLevel`.

#### Scenario: Compare with fewer than two selected
- **WHEN** zero or one candidate is selected for compare
- **THEN** the compare action SHALL be disabled rather than opening an unusable comparison view

### Requirement: Empty shortlist state
The page SHALL show an explicit empty state when the shortlist has zero candidates, with a path back to the Talent Directory.

#### Scenario: New recruiter, empty shortlist
- **WHEN** `RecruiterProfile.shortlist` is empty
- **THEN** the empty state SHALL show instead of an empty grid

### Requirement: Compare and act on the selection
Selecting two or more shortlisted candidates SHALL show a comparison of trust, best result, hackathons and wins, placements, usual role, skills, experience, city and tier, and verified sources. Any selection SHALL be messageable together. Removing someone SHALL offer undo.

#### Scenario: Messaging a selection
- **WHEN** the recruiter selects three people and chooses "Message 3 selected"
- **THEN** the composer opens with exactly those three as recipients
