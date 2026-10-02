export interface PlaybookItem {
  id: string
  section: "Timeline" | "Budget" | "Sponsor outreach"
  title: string
  detail: string
}

// Every item is grounded in something this project already established — the
// seeded event timeline, the seeded prize and tier prices, or the real-world
// organizer findings in docs/Problem Statement.md (MLH's own playbook) — rather
// than invented advice.
export const PLAYBOOK: PlaybookItem[] = [
  {
    id: "open-reg",
    section: "Timeline",
    title: "Open registration about four weeks out",
    detail: "Give people ~3 weeks to register and ~5 days after registration closes to form teams before kickoff.",
  },
  {
    id: "close-reg",
    section: "Timeline",
    title: "Close registration five days before kickoff",
    detail: "Use those days to place anyone still unteamed — auto-grouping does it in one pass.",
  },
  {
    id: "briefing",
    section: "Timeline",
    title: "Send one consolidated briefing 48 hours before kickoff",
    detail:
      "Every link, credential, and FAQ in a single post — the fix experienced organizers use instead of a dozen chat messages.",
  },
  {
    id: "prize-pool",
    section: "Budget",
    title: "Set the prize pool first",
    detail: "A ₹50,000 top prize is a credible headline for a community hackathon; everything else is sized around it.",
  },
  {
    id: "tiers",
    section: "Budget",
    title: "Price sponsorship in steps",
    detail:
      "Community ₹10,000 · Growth ₹50,000 · Anchor ₹1,50,000. One Anchor sponsor covers the prize pool and core costs; Community tiers widen who can join.",
  },
  {
    id: "first-email",
    section: "Sponsor outreach",
    title: "Keep the first cold email plain",
    detail: "No links or attachments in the first message — they trip spam filters before anyone reads it.",
  },
  {
    id: "follow-up",
    section: "Sponsor outreach",
    title: "Follow up every 1–2 weeks, up to three times",
    detail: "Most replies come after a follow-up. Stop after the third.",
  },
  {
    id: "investor-link",
    section: "Sponsor outreach",
    title: "Share your investor link alongside outreach",
    detail: "Your event's QR/link drops a sponsor straight onto its sponsorship tiers — no account setup first.",
  },
  {
    id: "report",
    section: "Sponsor outreach",
    title: "Send sponsors the post-event report",
    detail: "Show reach, engagement, and standout teams after the event — it's what earns the next sponsorship.",
  },
]

// Progress lives in the persisted data layer (togglePlaybookStep in src/lib/db/actions.ts).
