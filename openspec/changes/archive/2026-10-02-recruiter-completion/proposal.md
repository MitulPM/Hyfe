# Proposal

## Why
Critique 04 (all seven recruiter specs) and STATUS.md W6. Grounded in docs/Features.md: cross-event talent directory, candidate detail, interview fast-track, judge invitation.

## What Changes
Decision with Mitul (2026-10): **interview scheduling.** The recruiter proposes up to three times, and the candidate picks one or declines.

Changes by area:
- **Directory:**
  - Filters: tier-3/4/5 cities, experience, best result, skills (any or all), current events among the options.
  - A trust range with a min > max error.
  - Sort by trust, placement or name.
  - A star (shortlist with undo) on every row.
  - A mobile filter sheet.
  - Option lists from live data.
- **Candidate detail:** the shared CandidateActions (shortlist, plus a request dialog with event, three times and a note), projects shown inline, the trust breakdown, and history with roles.
- **Shortlist:** a richer compare (trust, best result, hackathons and wins, placements, usual role, skills, experience, city and tier, verified sources), "Message selected", per-row actions, and remove with undo.
- **Interviews:** tabs (waiting, scheduled, declined or withdrawn), proposed or scheduled times, withdraw (which notifies the candidate), and a searchable "New request" dialog.
- **Mass message:**
  - Delivers to each recipient's inbox with `{name}` filled in, and notifies them.
  - Recipients come from the shortlist (`?to=`) or the directory filters.
  - Confirms before messaging everyone.
  - The preview cycles through recipients.
  - Sent history.
- **Judging:** accept or decline the invite (also in the Inbox), score in the shared panel as your own judge, and team members link to Candidate Detail.
- **Dashboard:** pipeline (shortlisted, waiting on candidates, upcoming interviews), top performers ranked by placement then trust, and judging invitations with status. The saved-searches widget is removed until that backlog item is built.
