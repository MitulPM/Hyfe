# participant/submission-showcase

## Purpose

Displays a team's hackathon project as a shareable artifact — the substance recruiters later evaluate via `recruiter/candidate-detail`.

## Requirements

### Requirement: Submission display
The page SHALL show the project title, description, demo link, credited team members, and tech tags for a submission linked to a `Team` and `Event`.

#### Scenario: Viewing a published submission
- **WHEN** a submission's status is `"published"`
- **THEN** all fields SHALL be visible to any viewer, not only team members

### Requirement: Edit access restricted to the team
Only a viewer who is a member of the submission's `Team` SHALL see edit controls.

#### Scenario: Non-member views a submission
- **WHEN** the viewer's `userId` is not among the submission's `Team.members`
- **THEN** no edit affordance SHALL be shown

### Requirement: Share action
The page SHALL provide a "share" action that copies a shareable URL to the clipboard and confirms via toast. It SHALL NOT integrate with any real external sharing API.

#### Scenario: Share clicked
- **WHEN** the viewer clicks "Share"
- **THEN** the current page URL SHALL be copied to the clipboard and a confirmation toast SHALL appear

### Requirement: Editable, shareable project page
Projects SHALL live at `/projects/:id` for every role. Team members SHALL be able to edit the name, description, demo and repository links, and tech tags, then publish or save as a draft. Drafts SHALL be visible only to the team. Share SHALL copy the link, or explain how to copy it manually when the clipboard is unavailable.

#### Scenario: Draft privacy
- **WHEN** someone outside the team opens a draft project
- **THEN** they see "Project not found"
