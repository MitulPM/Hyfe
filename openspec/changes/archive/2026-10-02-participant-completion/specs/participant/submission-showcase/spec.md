# Spec Delta

## ADDED Requirements

### Requirement: Editable, shareable project page
Projects SHALL live at `/projects/:id` for every role. Team members SHALL be able to edit the name, description, demo and repository links, and tech tags, then publish or save as a draft. Drafts SHALL be visible only to the team. Share SHALL copy the link, or explain how to copy it manually when the clipboard is unavailable.

#### Scenario: Draft privacy
- **WHEN** someone outside the team opens a draft project
- **THEN** they see "Project not found"
