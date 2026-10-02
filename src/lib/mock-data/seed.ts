import { deriveStatus } from "@/lib/rules/event-status"
import { computeTrustScore } from "@/lib/rules/trust"
import * as g from "./generate"
import { addMessage, ensureConversation, ensureTeamConversation } from "@/lib/threads"
import { starterTasks } from "@/lib/rules/team-tasks"
import { applyPersonas, RECRUITER_ID, seedInvites, STUDENT_ID } from "./personas"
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
  Conversation,
  PipelineEntry,
  TeamInvite,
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
  invites: TeamInvite[]
  submissions: Submission[]
  conversations: Conversation[]
  messages: Message[]
  readMarkers: Record<string, Record<string, string>> // conversationId -> userId -> last read time
  blocks: Record<string, string[]> // userId -> the people they've blocked
  reports: { id: string; by: string; conversationId: string; reason: string; at: string }[]
  judging: {
    // eventId -> judgeId -> teamId -> that judge's score. Judges never overwrite
    // each other; the leaderboard averages them (src/lib/rules/leaderboard.ts).
    scores: Record<string, Record<string, Record<string, JudgeScore>>>
    published: Record<string, boolean>
    rubricEnabled: Record<string, boolean> // the optional rubric, switched on per event
  }
  shortlists: Record<string, string[]> // recruiterId -> participant userIds
  pipeline: Record<string, Record<string, PipelineEntry>> // recruiterId -> candidateId -> when added, outcome (p5)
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
const DAY = 24 * HOUR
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
  // Judging is opt-in (p3-03): on wherever it's already in use.
  event.judgingEnabled =
    judging.scores[event.id] !== undefined || event.status === "judging" || g.judgeInvitations.some((j) => j.eventId === event.id)
}

// --- request histories and conversations (p1-01, p1-02) ---
// Every request becomes a thread between the two people, opening with its card,
// followed by the reply its current state implies. Times are derived from the
// request's own dates.
const later = (iso: string, hours: number) => new Date(new Date(iso).getTime() + hours * HOUR).toISOString()
const threadData = { conversations: [] as Conversation[], messages: [] as Message[] }
const nameOf = (id: string) => g.users.find((u) => u.id === id)?.name.split(" ")[0] ?? "there"

for (const r of g.interviewRequests) {
  r.history = [{ state: "requested", at: r.createdAt, by: r.recruiterId }]
  const conv = ensureConversation(threadData, r.recruiterId, r.participantId, { kind: "candidate", id: r.participantId }, r.createdAt)
  addMessage(threadData, conv, r.recruiterId, r.note ?? `Hi ${nameOf(r.participantId)} — your hackathon work stood out. Could we set up a short interview?`, { kind: "interview", id: r.id }, r.createdAt)
  if (r.status === "scheduled" && r.scheduledAt) {
    r.history.push({ state: "scheduled", at: later(r.createdAt, 3), by: r.participantId })
    addMessage(threadData, conv, r.participantId, "Thanks! That time works for me.", undefined, later(r.createdAt, 3))
  } else if (r.status === "declined") {
    r.history.push({ state: "declined", at: later(r.createdAt, 5), by: r.participantId })
    addMessage(threadData, conv, r.participantId, "Thank you for reaching out — I'll pass for now.", undefined, later(r.createdAt, 5))
  }
}
// A little real conversation between the pinned recruiter and student, if they have a thread.
const pinnedThread = threadData.conversations.find((c) => c.participantIds.includes(RECRUITER_ID) && c.participantIds.includes(STUDENT_ID))
if (pinnedThread) {
  const first = threadData.messages.find((m) => m.conversationId === pinnedThread.id)!
  addMessage(threadData, pinnedThread.id, STUDENT_ID, "Happy to — should I bring anything?", undefined, later(first.createdAt, 6))
  addMessage(threadData, pinnedThread.id, RECRUITER_ID, "Just a quick walkthrough of your project. See you then!", undefined, later(first.createdAt, 7))
}

for (const i of g.investments) {
  const event = g.events.find((e) => e.id === i.eventId)!
  i.history = [{ state: "interested", at: i.createdAt, by: i.investorId }]
  const conv = ensureConversation(threadData, i.investorId, event.organizerId, { kind: "sponsorship", id: event.id }, i.createdAt)
  addMessage(threadData, conv, i.investorId, `We'd like to support ${event.title} at the ${i.tier} tier.`, { kind: "sponsorship", id: i.id }, i.createdAt)
  if (i.status === "confirmed") {
    i.history.push({ state: "confirmed", at: later(i.createdAt, 20), by: event.organizerId })
    addMessage(threadData, conv, event.organizerId, "Confirmed — thank you for backing us!", undefined, later(i.createdAt, 20))
  }
}

for (const j of g.judgeInvitations) {
  const event = g.events.find((e) => e.id === j.eventId)!
  j.history = [{ state: "pending", at: j.createdAt, by: event.organizerId }]
  const conv = ensureConversation(threadData, event.organizerId, j.recruiterId, { kind: "judging", id: event.id }, j.createdAt)
  addMessage(threadData, conv, event.organizerId, `Would you judge ${event.title}? You'd score the teams' projects.`, { kind: "judge-invite", id: `${j.eventId}:${j.recruiterId}` }, j.createdAt)
  if (j.status === "accepted") {
    j.history.push({ state: "accepted", at: later(j.createdAt, 4), by: j.recruiterId })
    addMessage(threadData, conv, j.recruiterId, "Happy to judge.", undefined, later(j.createdAt, 4))
  }
}

for (const inv of seedInvites) {
  inv.history = [{ state: "pending", at: inv.createdAt, by: inv.senderUserId }]
  const conv = ensureConversation(threadData, inv.senderUserId, inv.candidateUserId, { kind: "event", id: inv.eventId }, inv.createdAt)
  addMessage(threadData, conv, inv.senderUserId, "Want to team up? Our skills fit well.", { kind: "team-invite", id: inv.id }, inv.createdAt)
}

// --- project states follow the event (p4-12): nothing exists before kickoff, a
// live event's projects are drafts, judging-stage ones are submitted, and past
// events' projects are public.
const seededSubmissions = g.submissions.flatMap((sub): Submission[] => {
  const event = g.events.find((e) => e.id === sub.eventId)!
  const submittedAt = later(event.dates.end, -2)
  switch (event.status) {
    case "live":
      return [{ ...sub, status: "draft" as const }]
    case "judging":
      return [{ ...sub, status: "submitted" as const, submittedAt }]
    case "past":
      return [{ ...sub, status: "published" as const, submittedAt }]
    default:
      return []
  }
})

// --- team space (p4-06 … p4-10): a checklist matching how far the event has got,
// and a group thread per team. The pinned student's team has a little history.
const DONE_BY_STAGE: Record<string, number> = { upcoming: 0, "registration-open": 1, "registration-closed": 2, live: 3, judging: 5, past: 5 }
for (const team of g.teams) {
  const event = g.events.find((e) => e.id === team.eventId)!
  team.tasks = starterTasks(DONE_BY_STAGE[event.status] ?? 0)
  if (team.members.length > 1) ensureTeamConversation(threadData, team.id, team.members.map((m) => m.userId), team.createdAt || event.dates.regOpen)
}
const studentTeam = g.teams.find((t) => t.members.some((m) => m.userId === STUDENT_ID) && t.members.length > 1)
if (studentTeam) {
  const conv = threadData.conversations.find((c) => c.kind === "team" && c.context?.id === studentTeam.id)!
  const mate = studentTeam.members.find((m) => m.userId !== STUDENT_ID)!.userId
  const at = conv.createdAt
  addMessage(threadData, conv.id, mate, "Hey team! I set up the repo — link is pinned.", undefined, later(at, 2))
  addMessage(threadData, conv.id, STUDENT_ID, "Nice. I'll take the frontend and the demo video.", undefined, later(at, 3))
  studentTeam.links = [{ id: "link-seed-1", kind: "repo", url: `https://github.com/hyfe-demo/${studentTeam.name.toLowerCase().replace(/\s+/g, "-")}` }]
  studentTeam.tasks[1] = { ...studentTeam.tasks[1], ownerId: mate }
  studentTeam.tasks[2] = { ...studentTeam.tasks[2], ownerId: STUDENT_ID }
}

// Everything seeded is read, except a request still waiting on its recipient.
const readMarkers: DbData["readMarkers"] = {}
for (const c of threadData.conversations) {
  const msgs = threadData.messages.filter((m) => m.conversationId === c.id)
  const last = msgs[msgs.length - 1]?.createdAt ?? c.createdAt
  readMarkers[c.id] = Object.fromEntries(c.participantIds.map((p) => [p, last]))
}
const pendingFor: [string, string][] = [
  ...g.interviewRequests.filter((r) => r.status === "requested").map((r) => [r.id, r.participantId] as [string, string]),
  ...seedInvites.map((i) => [i.id, i.candidateUserId] as [string, string]),
  ...g.judgeInvitations.filter((j) => j.status === "pending").map((j) => [`${j.eventId}:${j.recruiterId}`, j.recruiterId] as [string, string]),
  ...g.investments.filter((i) => i.status === "interested").map((i) => [i.id, g.events.find((e) => e.id === i.eventId)!.organizerId] as [string, string]),
]
for (const [requestId, userId] of pendingFor) {
  const m = threadData.messages.find((x) => x.request?.id === requestId)
  if (m) readMarkers[m.conversationId][userId] = new Date(new Date(m.createdAt).getTime() - 1000).toISOString()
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
  submissions: seededSubmissions,
  conversations: threadData.conversations,
  messages: threadData.messages,
  readMarkers,
  blocks: {},
  reports: [],
  judging,
  shortlists: Object.fromEntries(g.recruiterProfiles.map((r) => [r.userId, r.shortlist])),
  pipeline: Object.fromEntries(
    g.recruiterProfiles.map((r) => [r.userId, Object.fromEntries(r.shortlist.map((c, i) => [c, { addedAt: new Date(Date.now() - (i + 2) * 2 * DAY).toISOString() }]))])
  ),
  playbookDone: {},
  preferences: {},
}

// A fresh, unshared copy every time — reseeding must never alias live state.
export function buildSeed(): DbData {
  return structuredClone(snapshot)
}
