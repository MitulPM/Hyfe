# Proposal

## Why
Critique 01 (all eleven common specs) and STATUS.md W3. The common pages carried the last common P0: participants could never set their skills. They also had dead ends: Register wasn't idempotent, Event Detail had no dates, the profile didn't show a person's record, Settings had no role fields, the Inbox had only half its threads, and the company page had no substance. Grounded in docs/Page Specs - Common.md and docs/Features.md (portable reputation; sponsor-facing event detail).

## What Changes
- **Landing:**
  - "Who are you" cards pre-select the role on Role Entry.
  - A four-step "How it works" teaser and live platform numbers.
  - A flat layout and event cards with cover and deadline.
- **Role entry:** each tile shows the account it continues as.
- **Onboarding:** saves to the account. Participants choose skills, interests, experience and GitHub; organizers set their community name; recruiters their company and industries; investors their firm and focus areas. City comes from the known list, which carries the city tier.
- **Profile:** a participant's public profile shows skills, links, the trust breakdown and the full hackathon history (team, role, outcome, project). Recruiter actions come from the shared CandidateActions.
- **Event Detail:**
  - Start/end dates and a timeline.
  - Sponsor logos.
  - Register leads to "Find teammates".
  - The feed preview renders through `BroadcastFeedItem`.
  - An audience section for investors.
  - A signed-out read-only frame.
  - A single investor action.
  - "View leaderboard" only once judging has started.
- **Notifications:** grouped (last 24 hours / earlier), relative times, a "mark all" action that appears only when something is unread, and an empty state.
- **Inbox:**
  - Participants pick one of the recruiter's proposed interview times, or decline, and read recruiter messages.
  - Recruiters see sent requests (and can withdraw them) plus judging invitations to accept or decline.
  - Organizers answer sponsorship interest; the first acceptance celebrates.
- **Settings:** role fields saved to the account, persisted notification preferences (deadline reminders are honored by the reminder job), appearance, and a reset behind a confirm dialog.
- **Company page:** open roles and judging involvement for companies; backed events and underserved reach for firms.
- **Data model** (one schema bump, version 2, covering waves 3–7): team and member timestamps, per-judge scores with an optional rubric, interview slots, the withdrawn and declined statuses, messages, judge-invite status, sponsor needs, tier slots, a per-event playbook, preferences, open roles, and an investment creation time.
