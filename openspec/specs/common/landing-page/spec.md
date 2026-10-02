# common/landing-page

## Purpose

The public, logged-out marketing page that pitches Hyfe's mission and routes a visitor into Role Entry — the only page an unauthenticated visitor sees.

## Requirements

### Requirement: Hero headline reveal
The page SHALL render the headline "Hyfe" using a word-by-word (or, for a single word, letter-reveal-equivalent) entrance animation on initial mount, followed by the mission subtext and the "Enter Hyfe" call-to-action, each staggered after the headline per `docs/Style Guide.md`'s motion principles.

#### Scenario: First load
- **WHEN** a visitor loads `/` for the first time in a session
- **THEN** the headline SHALL animate in before the subtext and CTA button become visible, and the CTA SHALL link to `/start`

### Requirement: Who-are-you role cards
The page SHALL show exactly four cards — Participant, Organizer, Recruiter, Investor/Sponsor — each with a one-line value-prop description, and each SHALL link to `/start` (Role Entry does the actual role selection; this page does not pre-select a role via query param).

#### Scenario: Card click
- **WHEN** a visitor clicks any of the four role cards
- **THEN** the browser SHALL navigate to `/start`

### Requirement: Featured events carousel
The page SHALL show a horizontally-scrollable carousel of events with `status: "registration-open"`, each card showing at minimum the event's `title` and `city`; clicking a card SHALL navigate to `/events/:id`.

#### Scenario: No registration-open events exist
- **WHEN** the seeded `Event[]` contains zero events with `status: "registration-open"`
- **THEN** the carousel section SHALL be omitted entirely rather than rendered empty

#### Scenario: Fewer than 3 events available
- **WHEN** only 1-2 events have `status: "registration-open"`
- **THEN** the carousel SHALL still render those cards without looping/duplicating them to fill space

### Requirement: Section reveal on scroll
The "Who are you" and "Open right now" sections SHALL animate into view (fade/slide) the first time each scrolls into the viewport, and SHALL NOT re-trigger the animation on subsequent scroll past the same section within the same page load.

#### Scenario: Scrolling past a section twice
- **WHEN** a visitor scrolls a section into view, scrolls away, then scrolls back to it
- **THEN** the section SHALL remain visible at full opacity without replaying the entrance animation

### Requirement: Footer navigation
The page SHALL include a footer with a link to `/about`.

#### Scenario: Footer link
- **WHEN** a visitor clicks "About Hyfe" in the footer
- **THEN** the browser SHALL navigate to `/about`

### Requirement: Role preselection and value chain teaser
Each "Who are you" option SHALL link to Role Entry with that role highlighted. The page SHALL include a four-step "How it works" summary of the value chain, linking to the About page, and live counts of hackathons, those in tier-3/4/5 cities, and builders.

#### Scenario: Visitor picks Recruiter
- **WHEN** a visitor selects "Recruiter" under "Who are you"
- **THEN** Role Entry opens with the Recruiter option highlighted
