# common/app-navigation

## Purpose

How people move through Hyfe: each role's navigation, the gates between role areas, the organizer's per-event workspace, role-neutral and public pages, and the theme and motion of the shell.

## Requirements

### Requirement: Per-role primary navigation
The shell SHALL show the active role's destinations:

| Role | Destinations |
|---|---|
| Participant | Home, Events, My team, History, Trust score, Inbox |
| Organizer | Home, My events, Templates, Playbook, Inbox |
| Recruiter | Home, Talent, Shortlist, Interviews, Inbox |
| Investor | Home, Discover, Portfolio, Inbox |

On desktop they SHALL appear in a left sidebar. On narrow screens they SHALL appear in a bottom bar showing the first four destinations, with a "More" control opening the rest. The current destination SHALL be visibly active. Inbox SHALL show a count of threads awaiting the viewer's reply.

#### Scenario: Inbox is reachable
- **WHEN** a participant opens any page
- **THEN** Inbox is one click away in the navigation, with a badge if a reply is pending

### Requirement: Role areas are gated
Routes under `/participant`, `/organizer`, `/recruiter` and `/investor` SHALL render only for their role. Other roles SHALL be redirected to `/dashboard`. Organizer event routes SHALL render only for the event's organizer. Others SHALL be redirected to the public event page.

#### Scenario: Wrong role
- **WHEN** a recruiter opens `/organizer/templates`
- **THEN** they land on `/dashboard`

### Requirement: Organizer event area
Every `/organizer/events/:id/*` page SHALL share an event header containing:
- the title
- a status label
- a switcher listing the organizer's other events
- Edit and View public page actions
- tabs: Overview, Feed, Teams, Roster, Judging, Sponsors, Report

`/organizer/events` SHALL list the organizer's events with status and registration counts, plus a Create event action.

#### Scenario: Reaching an event's tools
- **WHEN** the organizer opens My events and selects an event
- **THEN** its Overview opens with the tab row, and each tab opens that tool for the same event

### Requirement: Role-neutral project and public report pages
Submissions SHALL be viewable at `/projects/:id` by any role. The post-event sponsor report SHALL be viewable without signing in at `/events/:id/report`, showing aggregate figures only. Organizer share actions SHALL copy that public URL.

#### Scenario: Recruiter views a project
- **WHEN** a recruiter selects "View project" on Candidate Detail
- **THEN** `/projects/:id` opens inside the recruiter's shell

### Requirement: Theme and motion
The app SHALL follow the system color scheme by default and offer a light/dark/system toggle. Route changes SHALL animate in, except when the user prefers reduced motion. The first visit to a route in a session SHALL show a skeleton until its data resolves.

#### Scenario: Reduced motion
- **WHEN** the OS requests reduced motion
- **THEN** route changes render without movement, and celebrations don't fire confetti

### Requirement: Fast, accessible shell
Pages outside the shell SHALL load on demand with a skeleton fallback. Links SHALL use foreground text, never the accent color, for contrast. Smooth scrolling, confetti and animations SHALL be disabled when the user prefers reduced motion. Event covers SHALL fall back to a local image when the remote one fails. Printing a page SHALL omit the navigation.

#### Scenario: Offline cover
- **WHEN** an event cover image fails to load
- **THEN** a neutral pattern is shown instead of a broken image
