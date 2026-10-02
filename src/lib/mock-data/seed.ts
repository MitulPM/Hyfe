import { deriveStatus } from "@/lib/rules/event-status"
import { computeTrustScore } from "@/lib/rules/trust"
import * as g from "./generate"
import { applyPersonas, seedInvites } from "./personas"
import type {
  BroadcastItem,
  Event,
  InterviewRequest,
  Investment,
  InvestorProfile,
  JudgeInvitation,
  JudgeScore,
  Message,
  MessageTemplate,
  Notification,
  OrganizerProfile,
  ParticipantProfile,
  PendingInvite,
  RecruiterProfile,
  Submission,
  Team,
  User,
} from "./types"

// Everything the app can change, in one shape. src/lib/db owns the live copy.
export interface DbData {
  users: User[]
  participantProfiles: ParticipantProfile[]
  organizerProfiles: OrganizerProfile[]
  recruiterProfiles: RecruiterProfile[]
  investorProfiles: InvestorProfile[]
  events: Event[]
  teams: Team[]
  broadcastItems: BroadcastItem[]
  messageTemplates: MessageTemplate[]
  investments: Investment[]
  interviewRequests: InterviewRequest[]
  notifications: Notification[]
  judgeInvitations: JudgeInvitation[]
  invites: PendingInvite[]
  submissions: Submission[]
  messages: Message[]
  judging: {
    // eventId -> judgeId -> teamId -> that judge's score. Judges never overwrite
    // each other; the leaderboard averages them (src/lib/rules/leaderboard.ts).
    scores: Record<string, Record<string, Record<string, JudgeScore>>>
    published: Record<string, boolean>
    rubricEnabled: Record<string, boolean> // the optional rubric, switched on per event
  }
  shortlists: Record<string, string[]> // recruiterId -> participant userIds
  playbookDone: Record<string, string[]> // eventId -> completed playbook step ids
  preferences: Record<string, { deadlineReminders: boolean; emailDigest: boolean }>
}

applyPersonas()

// --- final derivation passes (run once, after personas) ---

// Registration times, spread evenly from registration opening to now (or the
// deadline, if it has passed) — so the organizer's registration chart plots real
// records rather than an invented ramp.
for (const event of g.events) {
  const from = new Date(event.dates.regOpen).getTime()
  const to = Math.max(from, Math.min(Date.now(), new Date(event.dates.regDeadline).getTime()))
  const ids = event.registeredParticipantIds
  event.registeredAt = Object.fromEntries(
    ids.map((id, k) => [id, new Date(from + ((to - from) * (k + 1)) / (ids.length + 1)).toISOString()])
  )
}

// Trust scores computed from the breakdown, after history counts were reconciled.
for (const profile of g.participantProfiles) {
  profile.trustScore.overallScore = computeTrustScore(profile.trustScore)
}

// A past event's leaderboard is published; a judging event's is a draft in progress.
// Seeded scores are the organizer's own (as the one judge so far).
const judging: DbData["judging"] = { scores: {}, published: {}, rubricEnabled: {} }
for (const event of g.events) {
  if (event.leaderboard.length === 0) continue
  const scoredAt = event.dates.end
  judging.scores[event.id] = {
    [event.organizerId]: Object.fromEntries(event.leaderboard.map((e) => [e.teamId, { overall: e.score, scoredAt }])),
  }
  judging.published[event.id] = event.status === "past"
}

// Team timelines: a team forms a day after its last founding member registered
// (never after kickoff), and members join an hour apart — so the organizer's team
// progress view plots real, ordered records.
const HOUR = 3_600_000
for (const team of g.teams) {
  const event = g.events.find((e) => e.id === team.eventId)!
  const regTimes = team.members.map((m) => new Date(event.registeredAt[m.userId] ?? event.dates.regOpen).getTime())
  const latest = Math.max(...regTimes, new Date(event.dates.regOpen).getTime())
  const created = Math.min(latest + 24 * HOUR, new Date(event.dates.start).getTime() - HOUR, Date.now())
  if (!team.createdAt) team.createdAt = new Date(created).toISOString()
  team.members.forEach((m, k) => {
    if (!m.joinedAt) m.joinedAt = new Date(created + k * HOUR).toISOString()
  })
}

// Interview slots: three proposed times after the request; a scheduled one took the first.
for (const r of g.interviewRequests) {
  if (r.slots.length === 0) {
    const base = new Date(r.createdAt).getTime()
    r.slots = [2, 3, 5].map((d) => new Date(base + d * 24 * HOUR + 11 * HOUR).toISOString())
  }
  if (r.status === "scheduled" && !r.scheduledAt) r.scheduledAt = r.slots[0]
}

// Sponsor needs per event and open roles per company — hand-picked lists rotated by
// index, rng-free.
const NEEDS: Event["sponsorNeeds"][] = [
  ["Prize money", "Mentors"],
  ["Venue", "Food & logistics"],
  ["Cloud credits", "Mentors", "Swag"],
  ["Prize money", "Food & logistics"],
]
g.events.forEach((e, i) => {
  if (e.sponsorNeeds.length === 0) e.sponsorNeeds = NEEDS[i % NEEDS.length]
  // The top tier is a headline slot: one sponsor only.
  const top = e.sponsorshipTiers[e.sponsorshipTiers.length - 1]
  if (top && top.slots === undefined) top.slots = 1
})
const ROLES = [
  ["Frontend Engineer (React)", "Product Design Intern"],
  ["Backend Engineer (Go)", "Data Analyst"],
  ["ML Engineer", "Developer Advocate"],
  ["Mobile Engineer (Flutter)", "Associate Product Manager"],
]
g.recruiterProfiles.forEach((r, i) => {
  if (r.openRoles.length === 0) r.openRoles = ROLES[i % ROLES.length]
})

for (const event of g.events) {
  event.status = deriveStatus(event.dates, judging.published[event.id] ?? false)
}

const snapshot: DbData = {
  users: g.users,
  participantProfiles: g.participantProfiles,
  organizerProfiles: g.organizerProfiles,
  recruiterProfiles: g.recruiterProfiles,
  investorProfiles: g.investorProfiles,
  events: g.events,
  teams: g.teams,
  broadcastItems: g.broadcastItems,
  messageTemplates: g.messageTemplates,
  investments: g.investments,
  interviewRequests: g.interviewRequests,
  notifications: g.notifications,
  judgeInvitations: g.judgeInvitations,
  invites: seedInvites,
  submissions: g.submissions,
  messages: [],
  judging,
  shortlists: Object.fromEntries(g.recruiterProfiles.map((r) => [r.userId, r.shortlist])),
  playbookDone: {},
  preferences: {},
}

// A fresh, unshared copy every time — reseeding must never alias live state.
export function buildSeed(): DbData {
  return structuredClone(snapshot)
}
