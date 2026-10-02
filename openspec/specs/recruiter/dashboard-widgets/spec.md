# recruiter/dashboard-widgets

## Purpose

Defines the recruiter-specific widget content shown inside the shared dashboard shell, so the "top performers this week" claim is actually computed from recency rather than a static top-5 list mislabeled as time-bound.

## Requirements

### Requirement: Recency-accurate top performers
The "Top performers" widget SHALL rank `ParticipantProfile`s by `trustScore.overallScore` filtered to those whose most recent `pastHackathons` entry's `eventId` resolves to an `Event` with `dates.end` within the last 7 days of the current date, showing at most 5.

#### Scenario: Recent performers exist
- **WHEN** one or more candidates have a qualifying event ending within the last 7 days
- **THEN** the widget SHALL show up to 5 of them, ranked by trust score descending, labeled "Top performers this week"

#### Scenario: No recent performers
- **WHEN** zero candidates have a qualifying event ending within the last 7 days
- **THEN** the widget SHALL fall back to the top 5 candidates by trust score overall, and SHALL relabel itself (e.g., "Top performers") rather than keep the "this week" label on data that isn't from this week

### Requirement: Saved searches display
The widget SHALL show the count of the viewing recruiter's `RecruiterProfile.savedSearches`, or an explicit "no saved searches yet" state when empty.

#### Scenario: No saved-search creation flow exists yet
- **WHEN** the recruiter has never had a way to create a saved search anywhere in the product (true for the current page inventory)
- **THEN** this widget SHALL correctly show the empty state rather than implying a feature exists that cannot be reached

### Requirement: Pipeline at a glance
The recruiter dashboard SHALL show linked counts for shortlisted candidates, requests waiting on candidates, and upcoming scheduled interviews (with the next date). Top performers SHALL rank by placement, then trust. Judging invitations SHALL show whether each is pending.

#### Scenario: Interview booked
- **WHEN** a candidate picks a proposed time
- **THEN** "Upcoming interviews" increases and shows the next date
