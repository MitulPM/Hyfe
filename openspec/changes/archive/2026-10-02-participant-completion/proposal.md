# Proposal

## Why
Critique 02 (all eight participant specs) and STATUS.md W4. Team matching had no eligibility rules. My Team showed one team for someone teamed at several events. Trust "connect" revealed zeros. History wasn't chronological. The project page had a dead Edit button and boilerplate content. The event feed's cards lacked the facts that decide whether to sign up. Several pages were dead ends. Grounded in docs/Page Specs - Participant.md and docs/Features.md (portable reputation, verified trust).

## What Changes
- **Team matching:**
  - Asks which event when none is given.
  - Only registrants match, and only while registration is open or closed (until kickoff).
  - The skill gap is the viewer's team at this event.
  - Candidate rows link to the person and show the trust breakdown on hover.
  - Inviting is blocked when the viewer's team is full.
- **My Team:**
  - Per-event tabs.
  - Invites with links to the sender.
  - The YOUR GROUP card through the shared feed item.
  - Members linked to profiles.
  - Next steps: event updates, find more teammates while there's room, and start or open the team project.
- **Trust score:**
  - Each source's points out of its weight, from the documented formula.
  - Connect and disconnect.
  - Concrete ways to raise the score.
- **History:** newest first by real dates, with team, role, outcome and project links, and summary counts. It's the same list as Profile and Candidate Detail.
- **Project page (`/projects/:id`):**
  - A real editor for team members.
  - Publish and save-draft (drafts are team-only).
  - Repo and demo links, and a safe Share.
  - Ten distinct seeded projects.
- **Event feed:** cards with a cover, dates, the registration deadline or opening date, the top prize, and a "Registered" marker.
- **Event updates:** a page header linking to the event, plus an empty state.
- **Dashboard:**
  - Linked stats: team, invites and interviews, next deadline, trust.
  - Suggestions that exclude events already joined.
  - "Your events", with every widget linking onward.
