// Deterministic mock-data generator. No backend — this produces realistic,
// stable-across-reloads seed data purely client-side, per docs/Data Model.md
// seeding guidance (enough volume that feeds/filters never look empty).

import {
  CITIES,
  COMPANY_NAMES,
  EVENT_THEMES,
  FIRM_NAMES,
  FIRST_NAMES,
  INTERESTS,
  LAST_NAMES,
  SKILLS,
} from "./pools"
import { DEFAULT_TEAM_SIZE } from "@/lib/rules/team"
import type {
  BroadcastItem,
  Event,
  EventMode,
  EventStatus,
  ExperienceLevel,
  InterviewRequest,
  Investment,
  InvestorProfile,
  MessageTemplate,
  Notification,
  OrganizerProfile,
  ParticipantProfile,
  RecruiterProfile,
  Submission,
  Team,
  User,
} from "./types"

// --- seeded RNG (mulberry32) so the demo is stable across reloads ---
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rng = mulberry32(42)

function pick<T>(arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)]
}
function pickN<T>(arr: T[], n: number): T[] {
  const pool = [...arr]
  const out: T[] = []
  for (let i = 0; i < n && pool.length > 0; i++) {
    const idx = Math.floor(rng() * pool.length)
    out.push(pool.splice(idx, 1)[0])
  }
  return out
}
function randInt(min: number, max: number) {
  return Math.floor(rng() * (max - min + 1)) + min
}
function daysFromNow(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

// --- users ---
const STUDENT_COUNT = 34
const RECRUITER_COUNT = 6
const INVESTOR_COUNT = 5

export const users: User[] = []
export const participantProfiles: ParticipantProfile[] = []
export const organizerProfiles: OrganizerProfile[] = []
export const recruiterProfiles: RecruiterProfile[] = []
export const investorProfiles: InvestorProfile[] = []

for (let i = 0; i < STUDENT_COUNT; i++) {
  const first = pick(FIRST_NAMES)
  const last = pick(LAST_NAMES)
  const [city, cityTier] = pick(CITIES)
  const isOrganizer = i % 6 === 0 // ~1 in 6 students also organizes — the dual-mode identity
  const user: User = {
    id: `user-${i}`,
    name: `${first} ${last}`,
    avatar: `https://api.dicebear.com/9.x/notionists/svg?seed=${first}${last}${i}`,
    email: `${first.toLowerCase()}.${last.toLowerCase()}@example.com`,
    city,
    cityTier,
    roles: isOrganizer ? ["participant", "organizer"] : ["participant"],
    joinedDate: daysFromNow(-randInt(30, 400)),
  }
  users.push(user)

  const experienceLevel: ExperienceLevel = pick(["newcomer", "intermediate", "experienced"])
  const github = randInt(0, 40) > 8
  const linkedin = randInt(0, 40) > 12
  // Unconnected sources still get realistic values (rng-free, from the index) so
  // connecting one reveals real numbers instead of zeros (critique 02, trust-score P0).
  const potential = {
    github: { reposShown: 4 + ((i * 7) % 30), contributionsShown: 80 + ((i * 53) % 700), starsShown: (i * 11) % 90 },
    linkedin: { endorsementsShown: 3 + ((i * 5) % 22), connectionsShown: 60 + ((i * 37) % 400) },
  }
  participantProfiles.push({
    userId: user.id,
    skills: pickN(SKILLS, randInt(1, 3)),
    interests: pickN(INTERESTS, randInt(1, 3)),
    experienceLevel,
    portfolioLinks: {
      github: github ? `https://github.com/${first.toLowerCase()}${last.toLowerCase()}` : undefined,
      linkedin: linkedin ? `https://linkedin.com/in/${first.toLowerCase()}-${last.toLowerCase()}` : undefined,
    },
    trustScore: {
      // The overall score is computed from the breakdown in a final pass (see the
      // trust formula in src/lib/rules/trust.ts). This draw is kept, unused, only so
      // the rng stream — and so every value seeded after it — stays unchanged.
      overallScore: github || linkedin ? randInt(45, 97) : 0,
      github: github
        ? { reposShown: randInt(3, 40), contributionsShown: randInt(50, 900), starsShown: randInt(0, 120) }
        : potential.github,
      linkedin: linkedin
        ? { endorsementsShown: randInt(2, 30), connectionsShown: randInt(50, 500) }
        : potential.linkedin,
      hackathonHistory: { wins: randInt(0, 4), participations: randInt(1, 9) },
      connected: { github, linkedin },
    },
    pastHackathons: [],
  })

  if (isOrganizer) {
    organizerProfiles.push({
      userId: user.id,
      orgName: `${last} Tech Community, ${city}`,
      isFirstTimeOrganizer: cityTier >= 3,
      eventsRun: [],
    })
  }
}

for (let i = 0; i < RECRUITER_COUNT; i++) {
  const first = pick(FIRST_NAMES)
  const last = pick(LAST_NAMES)
  const [city, cityTier] = pick(CITIES)
  const user: User = {
    id: `recruiter-${i}`,
    name: `${first} ${last}`,
    avatar: `https://api.dicebear.com/9.x/notionists/svg?seed=recruiter${i}`,
    email: `${first.toLowerCase()}@${COMPANY_NAMES[i % COMPANY_NAMES.length].split(" ")[0].toLowerCase()}.com`,
    city,
    cityTier,
    roles: ["recruiter"],
    joinedDate: daysFromNow(-randInt(30, 400)),
  }
  users.push(user)
  recruiterProfiles.push({
    userId: user.id,
    companyName: COMPANY_NAMES[i % COMPANY_NAMES.length],
    companyLogo: `https://api.dicebear.com/9.x/shapes/svg?seed=${COMPANY_NAMES[i % COMPANY_NAMES.length]}`,
    industryTags: pickN(INTERESTS, 2),
    savedSearches: [],
    shortlist: [],
    openRoles: [],
  })
}

for (let i = 0; i < INVESTOR_COUNT; i++) {
  const first = pick(FIRST_NAMES)
  const last = pick(LAST_NAMES)
  const [city, cityTier] = pick(CITIES)
  const user: User = {
    id: `investor-${i}`,
    name: `${first} ${last}`,
    avatar: `https://api.dicebear.com/9.x/notionists/svg?seed=investor${i}`,
    email: `${first.toLowerCase()}@${FIRM_NAMES[i % FIRM_NAMES.length].split(" ")[0].toLowerCase()}.vc`,
    city,
    cityTier,
    roles: ["investor"],
    joinedDate: daysFromNow(-randInt(30, 400)),
  }
  users.push(user)
  investorProfiles.push({
    userId: user.id,
    firmName: FIRM_NAMES[i % FIRM_NAMES.length],
    firmLogo: `https://api.dicebear.com/9.x/shapes/svg?seed=${FIRM_NAMES[i % FIRM_NAMES.length]}`,
    focusAreas: pickN(INTERESTS, 2),
    followedEvents: [],
    investments: [],
  })
}

const organizerUserIds = organizerProfiles.map((o) => o.userId)

// --- events ---
const EVENT_COUNT = 18
const STATUSES: EventStatus[] = [
  "upcoming", "registration-open", "registration-open", "live", "judging", "past", "past",
]
const MODES: EventMode[] = ["online", "offline", "hybrid"]

export const events: Event[] = []
for (let i = 0; i < EVENT_COUNT; i++) {
  const organizerId = organizerUserIds[i % organizerUserIds.length]
  const organizerUser = users.find((u) => u.id === organizerId)!
  const mode = pick(MODES)
  const [city, cityTier] =
    mode === "online" ? pick(CITIES) : [organizerUser.city, organizerUser.cityTier]
  const status = pick(STATUSES)
  const regDeadlineOffset = status === "past" ? -randInt(10, 60) : randInt(3, 30)
  const capacity = randInt(40, 200)
  const theme = pick(EVENT_THEMES)

  const event: Event = {
    id: `event-${i}`,
    title: `${theme} 2026`,
    theme,
    description:
      "A community-run hackathon bringing builders together to ship a working prototype in 36 hours.",
    rules: "Teams of 2-5. Original work only. Submit code + a 3-minute demo video.",
    coverImage: `https://picsum.photos/seed/event${i}/800/400`,
    mode,
    city,
    cityTier,
    isUnderservedRegion: cityTier >= 3,
    dates: {
      regOpen: daysFromNow(regDeadlineOffset - 20),
      regDeadline: daysFromNow(regDeadlineOffset),
      start: daysFromNow(regDeadlineOffset + 5),
      end: daysFromNow(regDeadlineOffset + 7),
    },
    status,
    organizerId,
    capacity,
    registeredParticipantIds: [],
    registeredAt: {},
    teamSize: { ...DEFAULT_TEAM_SIZE },
    sponsorNeeds: [],
    prizes: ["₹50,000 cash prize", "Incubation offer", "Direct recruiter interviews for top 3"],
    sponsors: [],
    sponsorshipTiers: [
      { id: `${i}-tier-1`, name: "Community", price: 10000, perks: ["Logo on site", "Social shoutout"] },
      { id: `${i}-tier-2`, name: "Growth", price: 50000, perks: ["Logo on site", "Mentor slot", "Booth"] },
      { id: `${i}-tier-3`, name: "Anchor", price: 150000, perks: ["Keynote slot", "First access to talent data", "Booth", "Logo everywhere"] },
    ],
    teams: [],
    leaderboard: [],
    judgingEnabled: false,
  }
  // Registration is event-scoped but participants can register for multiple events —
  // pick a realistic-sized subset of the seeded pool rather than an unrelated random
  // number, so the registered count always matches real backing data (see Decision Log).
  const registered = pickN(participantProfiles, randInt(6, Math.min(20, participantProfiles.length)))
  event.registeredParticipantIds = registered.map((p) => p.userId)

  events.push(event)
  organizerProfiles.find((o) => o.userId === organizerId)?.eventsRun.push(event.id)
}

// --- teams (formed for events that are live/judging/past, drawn only from that
// event's own registrants, tracked per-event so the same participant can be
// unassigned at one event and teamed at another) ---
export const teams: Team[] = []
let teamCounter = 0
const unassignedByEvent = new Map<string, ParticipantProfile[]>(
  events.map((event) => [
    event.id,
    event.registeredParticipantIds
      .map((userId) => participantProfiles.find((p) => p.userId === userId)!)
      .filter(Boolean),
  ])
)

for (const event of events) {
  if (event.status === "upcoming") continue
  const unassignedParticipants = unassignedByEvent.get(event.id)!
  const teamsForEvent = randInt(2, 5)
  for (let t = 0; t < teamsForEvent; t++) {
    if (unassignedParticipants.length < 2) break
    const size = randInt(2, 4)
    const members = pickN(unassignedParticipants, Math.min(size, unassignedParticipants.length))
    members.forEach((m) => {
      const idx = unassignedParticipants.findIndex((p) => p.userId === m.userId)
      if (idx >= 0) unassignedParticipants.splice(idx, 1)
    })
    const team: Team = {
      id: `team-${teamCounter++}`,
      eventId: event.id,
      name: `Team ${pick(["Nimbus", "Catalyst", "Orbit", "Ember", "Pulse", "Vertex", "Loop"])}`,
      members: members.map((m) => ({ userId: m.userId, role: m.skills[0] ?? "Generalist", joinedAt: "" })),
      status: members.length >= 2 ? "complete" : "forming",
      formedVia: rng() > 0.5 ? "auto-grouped" : "self-formed",
      createdAt: "", // derived in seed.ts from registration times
      tasks: [],
      links: [],
    }
    teams.push(team)
    event.teams.push(team.id)
    members.forEach((m) => {
      m.pastHackathons.push({ eventId: event.id, teamId: team.id, outcome: pick(["Finalist", "Participant", "Winner", "Runner-up"]) })
    })
  }
  if (event.status === "judging" || event.status === "past") {
    event.leaderboard = event.teams
      .map((teamId, idx) => ({ teamId, score: randInt(60, 100), rank: idx + 1 }))
      .sort((a, b) => b.score - a.score)
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }))
  }
}

// --- broadcast items (a handful per live/judging event) ---
export const broadcastItems: BroadcastItem[] = []
let broadcastCounter = 0
for (const event of events.filter((e) => e.status === "live" || e.status === "judging")) {
  broadcastItems.push({
    id: `broadcast-${broadcastCounter++}`,
    eventId: event.id,
    authorId: event.organizerId,
    createdAt: daysFromNow(-1),
    type: "text",
    content: `Welcome to ${event.title}! Check-in is open, grab your badge and find your team.`,
  })
  broadcastItems.push({
    id: `broadcast-${broadcastCounter++}`,
    eventId: event.id,
    authorId: event.organizerId,
    createdAt: daysFromNow(-1),
    type: "template",
    content: "Hey {name}, Round 1 starts in 6 hours — make sure your repo is public before judging.",
  })
  for (const teamId of event.teams.slice(0, 3)) {
    broadcastItems.push({
      id: `broadcast-${broadcastCounter++}`,
      eventId: event.id,
      authorId: event.organizerId,
      createdAt: daysFromNow(-1),
      type: "group",
      content: `${teams.find((t) => t.id === teamId)?.name} is ready to build!`,
      teamId,
    })
  }
  broadcastItems.push({
    id: `broadcast-${broadcastCounter++}`,
    eventId: event.id,
    authorId: event.organizerId,
    createdAt: daysFromNow(-1),
    type: "timer",
    content: "Submission deadline",
    timerEndsAt: daysFromNow(1),
  })
}

// --- message templates ---
export const messageTemplates: MessageTemplate[] = organizerUserIds.slice(0, 4).flatMap((organizerId, i) => [
  { id: `template-${i}-1`, organizerId, label: "Round reminder", body: "Hey {name}, round {roundNumber} of {eventTitle} starts soon — push your latest code before it does." },
  { id: `template-${i}-2`, organizerId, label: "Welcome", body: "Welcome to {eventTitle}, {name}! Glad to have you." },
])

// --- investments / sponsor interest ---
export const investments: Investment[] = []
investorProfiles.forEach((investor, i) => {
  const event = events[(i * 3) % events.length]
  const tier = pick(event.sponsorshipTiers)
  const investment: Investment = {
    id: `investment-${i}`,
    eventId: event.id,
    investorId: investor.userId,
    tier: tier.name,
    amountMock: tier.price,
    status: rng() > 0.4 ? "confirmed" : "interested",
    createdAt: daysFromNow(-(i + 3)),
    history: [],
    expenseLedger: [
      { label: "Venue deposit", amountMock: Math.round(tier.price * 0.3), milestoneReached: true },
      { label: "Sponsor kits", amountMock: Math.round(tier.price * 0.2), milestoneReached: event.status !== "upcoming" },
      { label: "Prize payout", amountMock: Math.round(tier.price * 0.5), milestoneReached: event.status === "past" },
    ],
    roiSnapshot: { impressions: randInt(2000, 40000), engagement: randInt(100, 3000), leadsMock: randInt(5, 80) },
  }
  investments.push(investment)
  investor.investments.push(investment.id)
  event.sponsors.push({ name: investor.firmName, logo: investor.firmLogo, tier: tier.name })
})

// The modulo spread above never lands any investor on a "past" event, which made
// investor/roi-report's unlocked state unreachable in the real demo. Give the demo
// investor one completed sponsorship. Deterministic values only — consuming rng()
// here would shift every seeded value generated after this point.
const pastEvent = events.find((e) => e.status === "past")
if (pastEvent) {
  const demoInvestorProfile = investorProfiles[0]
  const tier = pastEvent.sponsorshipTiers[1]
  const pastInvestment: Investment = {
    id: "investment-past-demo",
    eventId: pastEvent.id,
    investorId: demoInvestorProfile.userId,
    tier: tier.name,
    amountMock: tier.price,
    status: "confirmed",
    createdAt: pastEvent.dates.regOpen,
    history: [],
    expenseLedger: [
      { label: "Venue deposit", amountMock: Math.round(tier.price * 0.3), milestoneReached: true },
      { label: "Sponsor kits", amountMock: Math.round(tier.price * 0.2), milestoneReached: true },
      { label: "Prize payout", amountMock: Math.round(tier.price * 0.5), milestoneReached: true },
    ],
    roiSnapshot: { impressions: 18400, engagement: 1260, leadsMock: 34 },
  }
  investments.push(pastInvestment)
  demoInvestorProfile.investments.push(pastInvestment.id)
  pastEvent.sponsors.push({ name: demoInvestorProfile.firmName, logo: demoInvestorProfile.firmLogo, tier: tier.name })
}

// --- interview requests ---
export const interviewRequests: InterviewRequest[] = []
recruiterProfiles.forEach((recruiter, i) => {
  const candidate = participantProfiles[(i * 5) % participantProfiles.length]
  interviewRequests.push({
    id: `interview-${i}`,
    recruiterId: recruiter.userId,
    participantId: candidate.userId,
    eventId: events[i % events.length].id,
    status: pick(["requested", "scheduled", "declined"]),
    createdAt: daysFromNow(-(i + 2)),
    slots: [],
    history: [],
  })
})

// --- notifications: seeded per pinned persona in personas.ts ---
export const notifications: Notification[] = []

// --- team-name uniqueness pass ---
// Seeded team names are picked from a small pool, so 7 of 18 events ended up with
// two different teams sharing a name — which makes a leaderboard ambiguous. Rename
// later duplicates (first occurrence keeps its name) to an unused name from a wider
// pool. Deterministic and rng-free so no other seeded value shifts.
const TEAM_NAME_POOL = [
  "Nimbus", "Catalyst", "Orbit", "Ember", "Pulse", "Vertex", "Loop",
  "Quasar", "Lattice", "Prism", "Beacon", "Comet", "Forge", "Drift",
]
for (const event of events) {
  const used = new Set<string>()
  for (const teamId of event.teams) {
    const team = teams.find((t) => t.id === teamId)
    if (!team) continue
    if (used.has(team.name)) {
      const free = TEAM_NAME_POOL.map((n) => `Team ${n}`).find((n) => !used.has(n))
      if (free) team.name = free
    }
    used.add(team.name)
  }
}
for (const item of broadcastItems) {
  if (item.type !== "group" || !item.teamId) continue
  const team = teams.find((t) => t.id === item.teamId)
  if (team) item.content = `${team.name} is ready to build!`
}


// --- reconcile trust-score hackathon counts with actual on-platform history ---
// trustScore.hackathonHistory is seeded before any team exists, so it could claim
// "0 wins" for someone whose pastHackathons shows two Winner placements — a
// contradiction a recruiter sees side by side on Candidate Detail. The seeded counts
// may include off-platform events, so they're floors, never lower than what Hyfe
// itself recorded. Derived, no rng() — downstream seeded values are unchanged.
for (const profile of participantProfiles) {
  const hyfeWins = profile.pastHackathons.filter((h) => h.outcome === "Winner").length
  const history = profile.trustScore.hackathonHistory
  history.wins = Math.max(history.wins, hyfeWins)
  history.participations = Math.max(history.participations, profile.pastHackathons.length, history.wins)
}

// --- one forming team ---
// Every seeded team has at least two members, so none was ever "forming" — which
// left the organizer roster's main manual-assign path (add someone to a team that's
// still recruiting) unreachable. Seed one: a registrant at the demo organizer's
// registration-open event who has started a team and is still looking. Picks a
// participant with no team anywhere, so no other seeded state changes. rng-free.
const formingEvent = events.find((e) => e.organizerId === "user-0" && e.status === "registration-open")
if (formingEvent) {
  const founder = formingEvent.registeredParticipantIds
    .map((id) => participantProfiles.find((p) => p.userId === id))
    .find((p) => p && !teams.some((t) => t.members.some((m) => m.userId === p.userId)))
  if (founder) {
    const usedNames = new Set(formingEvent.teams.map((id) => teams.find((t) => t.id === id)?.name))
    const name = ["Team Prism", "Team Beacon", "Team Comet"].find((n) => !usedNames.has(n)) ?? "Team Prism"
    const formingTeam: Team = {
      id: "team-forming-seed",
      eventId: formingEvent.id,
      name,
      members: [{ userId: founder.userId, role: founder.skills[0] ?? "Generalist", joinedAt: "" }],
      status: "forming",
      formedVia: "self-formed",
      createdAt: "",
      tasks: [],
      links: [],
    }
    teams.push(formingTeam)
    formingEvent.teams.push(formingTeam.id)
  }
}

// --- judge invitations (recruiter/judge-invitation) ---
// The demo recruiter is invited to judge the first event currently in judging; a
// second recruiter gets the first live event. Any other live/judging event stays
// un-invited for the demo recruiter, so the gate's "not yet invited" state is
// reachable from Event Detail too. Derived from existing data, no rng().
export const judgeInvitations: import("./types").JudgeInvitation[] = []
const judgingEvent = events.find((e) => e.status === "judging" && e.teams.length > 0)
const liveEvent = events.find((e) => e.status === "live" && e.teams.length > 0)
if (judgingEvent)
  judgeInvitations.push({ eventId: judgingEvent.id, recruiterId: recruiterProfiles[0].userId, status: "pending", createdAt: daysFromNow(-2), history: [] })
if (liveEvent && recruiterProfiles[1])
  judgeInvitations.push({ eventId: liveEvent.id, recruiterId: recruiterProfiles[1].userId, status: "accepted", createdAt: daysFromNow(-4), history: [] })

// --- status/date consistency pass ---
// Status was picked independently of the dates, so several events contradicted
// themselves ("judging" and "live" events that hadn't started, a "registration-open"
// event whose registration hadn't opened). Re-anchor only the contradictory events'
// dates to their status, keeping the seeded spacing (registration opens 20 days
// before the deadline; kickoff 5 days after it; a 2-day event). Deterministic,
// rng-free. "upcoming" means registration hasn't opened yet (product decision —
// see Decision Log), so its regOpen must be in the future.
const DAY = 86_400_000
const atOffset = (days: number) => new Date(Date.now() + days * DAY).toISOString()
events.forEach((event, i) => {
  const now = Date.now()
  const t = (iso: string) => new Date(iso).getTime()
  const d = event.dates
  const consistent =
    (event.status === "upcoming" && t(d.regOpen) > now) ||
    (event.status === "registration-open" && t(d.regOpen) <= now && now < t(d.regDeadline)) ||
    (event.status === "live" && t(d.start) <= now && now <= t(d.end)) ||
    ((event.status === "judging" || event.status === "past") && t(d.end) < now)
  if (consistent) return
  const deadlineOffset = {
    upcoming: 22 + (i % 6),
    "registration-open": 3 + (i % 15),
    "registration-closed": 2,
    live: -6,
    judging: -8 - (i % 3),
    past: -30 - (i % 20),
  }[event.status]
  event.dates = {
    regOpen: atOffset(deadlineOffset - 20),
    regDeadline: atOffset(deadlineOffset),
    start: atOffset(deadlineOffset + 5),
    end: atOffset(deadlineOffset + 7),
  }
})

// --- upcoming events have no registrants ---
// Registration hasn't opened for an "upcoming" event, so nobody can be registered.
// Cleared here, after seeding, rather than by skipping the pickN() call in the event
// loop — skipping it would shift every rng-derived value seeded after it. Upcoming
// events never get teams (the team loop skips them), so nothing else references
// these registrants.
for (const event of events) {
  if (event.status !== "upcoming") continue
  event.registeredParticipantIds = []
}

// --- submissions: one per complete team, varied rather than boilerplate ---
// Deterministic from the team's index so they're stable; no rng() (it would shift
// nothing now, but keeps the "append-only, rng-free" rule simple).
const PROJECT_IDEAS = [
  { title: "KisanLedger", description: "A voice-first credit ledger for small farmers, working offline and syncing over SMS when a signal appears.", tags: ["React Native", "SQLite", "Twilio"] },
  { title: "ClassPulse", description: "Lets teachers in low-bandwidth schools see which concepts a class is stuck on, from three-question check-ins.", tags: ["Next.js", "PostgreSQL", "Prisma"] },
  { title: "AirWatch Bharat", description: "Crowdsourced air-quality map that fuses cheap sensor readings with satellite data for towns without monitors.", tags: ["Python", "FastAPI", "Leaflet"] },
  { title: "MediQueue", description: "Token-based queueing for district hospitals: patients get an SMS when their turn is near instead of waiting in line.", tags: ["Node.js", "Redis", "React"] },
  { title: "SignBridge", description: "Real-time Indian Sign Language to text in the browser, trained on a small open dataset the team extended.", tags: ["TensorFlow.js", "MediaPipe", "React"] },
  { title: "Mandi Prices", description: "Daily wholesale crop prices from public data, explained in the farmer's language with a seven-day trend.", tags: ["Flutter", "Firebase", "Python"] },
  { title: "OpenRoute", description: "Shared-auto route finder for small cities where no transit app has route data, built from rider check-ins.", tags: ["React", "Mapbox", "Supabase"] },
  { title: "SkillSwap Campus", description: "Students trade an hour of something they know for an hour of something they want to learn.", tags: ["SvelteKit", "PostgreSQL"] },
  { title: "GrainChain", description: "Tamper-evident records for ration distribution, so a family can verify what was actually delivered.", tags: ["Solidity", "Hardhat", "React"] },
  { title: "Saathi", description: "A WhatsApp assistant that walks first-time applicants through government scholarship forms.", tags: ["Python", "LangChain", "WhatsApp API"] },
]
export const submissions: Submission[] = teams
  .filter((t) => t.status === "complete")
  .map((team, i) => {
    const idea = PROJECT_IDEAS[i % PROJECT_IDEAS.length]
    const slug = idea.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")
    return {
      id: `submission-${team.id}`,
      teamId: team.id,
      eventId: team.eventId,
      title: idea.title,
      description: idea.description,
      demoLink: `https://${slug}.vercel.app`,
      repoLink: `https://github.com/${team.name.toLowerCase().replace(/\s+/g, "-")}/${slug}`,
      techTags: idea.tags,
      status: "published" as const,
    }
  })
