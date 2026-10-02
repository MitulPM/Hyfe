# Spec Delta

## Purpose

One profile template, role-aware body and actions, used both for self-management (`/profile/me`) and viewing anyone else (`/profile/:id`).

## ADDED Requirements

### Requirement: Role-specific body sections
The page SHALL render a card per profile type the viewed user has: a `ParticipantProfile` card (skills, trust score with `scoreColor`-driven badge, hackathon count, experience level), an `OrganizerProfile` card (org name, events-run count, first-time-organizer badge), a `RecruiterProfile` card (company name, industry tags), and an `InvestorProfile` card (firm name, focus areas) — a dual-mode user (both participant and organizer) SHALL show both cards.

#### Scenario: Viewing a dual-mode user
- **WHEN** the viewed user has both a `ParticipantProfile` and an `OrganizerProfile`
- **THEN** both cards SHALL render, participant card first

#### Scenario: Unknown user id
- **WHEN** the `:id` route param matches no seeded `User`
- **THEN** the page SHALL show a "profile not found" state

### Requirement: Own-profile edit action
When `userId` resolves to the fixed demo viewer identity, the page SHALL show an "Edit profile" action that navigates to `/settings`, and SHALL show a "You" badge next to the name.

#### Scenario: Viewing your own profile
- **WHEN** `/profile/me` is visited (or `/profile/:id` where `:id` is the demo viewer's id)
- **THEN** the "Edit profile" action and "You" badge SHALL both be shown, and no other-user action (shortlist/follow) SHALL appear

### Requirement: Role-dependent actions on someone else's profile
Viewing a profile that is not the demo viewer's own SHALL show an action appropriate to the *viewer's* active session role and the *viewed* user's profile type:
- Active role "recruiter" viewing a user with a `ParticipantProfile`: "Shortlist" and "Request interview" actions.
- Active role "investor" viewing a user with an `OrganizerProfile`: "Follow" and "Express interest" actions.
- Any other combination (e.g. participant viewing participant, or recruiter viewing an organizer): no special action shown — the profile card content alone is sufficient.

#### Scenario: Recruiter viewing a participant
- **WHEN** the active session role is "recruiter" and the viewed profile has a `ParticipantProfile`
- **THEN** "Shortlist" and "Request interview" SHALL both be visible, and the "You"/"Edit profile" affordances SHALL NOT appear

#### Scenario: Participant viewing another participant
- **WHEN** the active session role is "participant" and the viewed profile (not the viewer's own) has a `ParticipantProfile`
- **THEN** no shortlist/interview/follow action SHALL be shown
