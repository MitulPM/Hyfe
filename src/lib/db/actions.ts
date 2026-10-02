// Every write in the app goes through here (platform-foundations). Each action that
// affects another person notifies them in the same update — the "connected
// platform" is only real if the other side actually hears about it.
import type {
  BroadcastItem,
  CityTier,
  Event,
  ExperienceLevel,
  InterviewRequest,
  InvestorProfile,
  JudgeScore,
  MessageTemplate,
  SponsorshipTier,
  Submission,
  Team,
  User,
} from "@/lib/mock-data/types"
import { deriveStatus } from "@/lib/rules/event-status"
import { computeLeaderboard } from "@/lib/rules/leaderboard"
import { isTeamFull, teamForUserAtEvent, teamStatusFor } from "@/lib/rules/team"
import { computeTrustScore } from "@/lib/rules/trust"
import { logTask } from "@/lib/task-log"
import { db, notify, update, type DbData } from "./store"

export interface ActionResult {
  ok: boolean
  reason?: string
}

const ok: ActionResult = { ok: true }
const fail = (reason: string): ActionResult => ({ ok: false, reason })

let idCounter = 0
const newId = (prefix: string) => `${prefix}-${Date.now()}-${idCounter++}`

const nameOf = (d: DbData, userId: string) => d.users.find((u) => u.id === userId)?.name ?? "Someone"
const findEvent = (d: DbData, eventId: string) => d.events.find((e) => e.id === eventId)

const TEAM_NAMES = [
  "Nimbus", "Catalyst", "Orbit", "Ember", "Pulse", "Vertex", "Loop", "Quasar", "Lattice", "Prism",
  "Beacon", "Comet", "Forge", "Drift", "Aurora", "Kite", "Ion", "Summit", "Tidal", "Zenith",
]

function freeTeamName(d: DbData, eventId: string): string {
  const used = new Set(d.teams.filter((t) => t.eventId === eventId).map((t) => t.name))
  const free = TEAM_NAMES.map((n) => `Team ${n}`).find((n) => !used.has(n))
  return free ?? `Team ${used.size + 1}`
}

function addMember(d: DbData, event: Event, team: Team, userId: string) {
  const profile = d.participantProfiles.find((p) => p.userId === userId)
  team.members.push({ userId, role: profile?.skills[0] ?? "Generalist", joinedAt: new Date().toISOString() })
  team.status = teamStatusFor(event, team.members.length)
}

// ---------- registration ----------

export function registerForEvent(eventId: string, userId: string): ActionResult {
  logTask("action", "registerForEvent")
  const event = getEventNow(eventId)
  if (!event) return fail("Event not found.")
  if (event.registeredParticipantIds.includes(userId)) return fail("You're already registered.")
  if (event.status !== "registration-open") return fail("Registration isn't open for this event.")
  if (event.registeredParticipantIds.length >= event.capacity) return fail("This event is full.")
  update((d) => {
    const e = findEvent(d, eventId)!
    e.registeredParticipantIds.push(userId)
    e.registeredAt[userId] = new Date().toISOString()
  })
  return ok
}

// ---------- team invites ----------

export function sendInvite(eventId: string, candidateUserId: string, senderUserId: string): ActionResult {
  logTask("action", "sendInvite")
  const d0 = db()
  if (d0.invites.some((i) => i.eventId === eventId && i.candidateUserId === candidateUserId && i.senderUserId === senderUserId))
    return fail("Invite already sent.")
  const event = findEvent(d0, eventId)
  if (!event) return fail("Event not found.")
  const senderTeam = teamForUserAtEvent(d0.teams, senderUserId, eventId)
  if (senderTeam && isTeamFull(event, senderTeam)) return fail("Your team is already full.")
  update((d) => {
    d.invites.push({ id: newId("invite"), eventId, candidateUserId, senderUserId })
    notify(d, candidateUserId, "invite", `${nameOf(d, senderUserId)} invited you to team up for ${event.title}.`, `/participant/my-team?eventId=${eventId}`)
  })
  return ok
}

export function acceptInvite(inviteId: string): ActionResult {
  logTask("action", "acceptInvite")
  const d0 = db()
  const invite = d0.invites.find((i) => i.id === inviteId)
  if (!invite) return fail("This invite is no longer available.")
  const event = findEvent(d0, invite.eventId)
  if (!event) return fail("Event not found.")
  if (teamForUserAtEvent(d0.teams, invite.candidateUserId, event.id))
    return fail("You're already on a team for this event.")
  const senderTeam = teamForUserAtEvent(d0.teams, invite.senderUserId, event.id)
  if (senderTeam && isTeamFull(event, senderTeam)) return fail(`${senderTeam.name} is already full.`)

  update((d) => {
    const e = findEvent(d, event.id)!
    let team = d.teams.find((t) => t.id === senderTeam?.id)
    if (!team) {
      team = {
        id: newId("team"),
        eventId: e.id,
        name: freeTeamName(d, e.id),
        members: [],
        status: "forming",
        formedVia: "self-formed",
        createdAt: new Date().toISOString(),
      }
      addMember(d, e, team, invite.senderUserId)
      d.teams.push(team)
      e.teams.push(team.id)
    }
    addMember(d, e, team, invite.candidateUserId)
    // Accepting one invite settles this event: other invites to this person here go.
    d.invites = d.invites.filter((i) => !(i.eventId === e.id && i.candidateUserId === invite.candidateUserId))
    notify(d, invite.senderUserId, "team", `${nameOf(d, invite.candidateUserId)} joined ${team.name} for ${e.title}.`, `/participant/my-team?eventId=${e.id}`)
  })
  return ok
}

export function declineInvite(inviteId: string) {
  logTask("action", "declineInvite")
  update((d) => {
    const invite = d.invites.find((i) => i.id === inviteId)
    if (!invite) return
    d.invites = d.invites.filter((i) => i.id !== inviteId)
    const event = findEvent(d, invite.eventId)
    notify(d, invite.senderUserId, "team", `${nameOf(d, invite.candidateUserId)} declined your invite for ${event?.title ?? "an event"}.`, `/participant/team-matching?eventId=${invite.eventId}`)
  })
}

// ---------- organizer: teams ----------

export function assignToTeam(teamId: string, userId: string): ActionResult {
  logTask("action", "assignToTeam")
  const d0 = db()
  const team = d0.teams.find((t) => t.id === teamId)
  const event = team && findEvent(d0, team.eventId)
  if (!team || !event) return fail("Team not found.")
  if (teamForUserAtEvent(d0.teams, userId, event.id)) return fail(`${nameOf(d0, userId)} is already on a team here.`)
  if (isTeamFull(event, team)) return fail(`${team.name} is full (max ${event.teamSize.max}).`)
  update((d) => {
    const t = d.teams.find((x) => x.id === teamId)!
    addMember(d, findEvent(d, event.id)!, t, userId)
    notify(d, userId, "team", `The organizer added you to ${t.name} for ${event.title}.`, `/participant/my-team?eventId=${event.id}`)
  })
  return ok
}

// Turns reviewed auto-grouping proposals into teams. Anyone who joined a team since
// the proposal was made is skipped rather than double-teamed.
export function formTeams(eventId: string, groups: string[][]): Team[] {
  logTask("action", "formTeams")
  const created: Team[] = []
  update((d) => {
    const e = findEvent(d, eventId)
    if (!e) return
    for (const group of groups) {
      const members = group.filter((userId) => !teamForUserAtEvent(d.teams, userId, eventId)).slice(0, e.teamSize.max)
      if (members.length === 0) continue
      const team: Team = {
        id: newId("team"),
        eventId,
        name: freeTeamName(d, eventId),
        members: [],
        status: "forming",
        formedVia: "auto-grouped",
        createdAt: new Date().toISOString(),
      }
      members.forEach((userId) => addMember(d, e, team, userId))
      d.teams.push(team)
      e.teams.push(team.id)
      d.broadcastItems.push({
        id: newId("broadcast"),
        eventId,
        authorId: e.organizerId,
        createdAt: new Date().toISOString(),
        type: "group",
        content: `${team.name} was formed by auto-grouping — say hi to your new team!`,
        teamId: team.id,
      })
      members.forEach((userId) =>
        notify(d, userId, "team", `You've been grouped into ${team.name} for ${e.title}.`, `/participant/my-team?eventId=${eventId}`)
      )
      created.push(structuredClone(team))
    }
  })
  return created
}

// ---------- organizer: broadcasts & templates ----------

export function postBroadcast(item: Omit<BroadcastItem, "id" | "createdAt">): BroadcastItem {
  logTask("action", "postBroadcast")
  const posted: BroadcastItem = { ...item, id: newId("broadcast"), createdAt: new Date().toISOString() }
  update((d) => {
    d.broadcastItems.push(posted)
    const e = findEvent(d, item.eventId)
    if (!e) return
    for (const userId of e.registeredParticipantIds) {
      notify(d, userId, "broadcast", `New update from ${e.title}.`, `/participant/events/${e.id}/feed`)
    }
  })
  return posted
}

export function createTemplate(organizerId: string, label: string, body: string) {
  update((d) => {
    d.messageTemplates.push({ id: newId("template"), organizerId, label, body })
  })
}

export function updateTemplate(id: string, patch: Pick<MessageTemplate, "label" | "body">) {
  update((d) => {
    const t = d.messageTemplates.find((x) => x.id === id)
    if (t) Object.assign(t, patch)
  })
}

export function deleteTemplate(id: string) {
  update((d) => {
    d.messageTemplates = d.messageTemplates.filter((t) => t.id !== id)
  })
}

// ---------- organizer: events ----------

export function createEvent(event: Event) {
  logTask("action", "createEvent")
  update((d) => {
    const status = deriveStatus(event.dates, false)
    d.events.push({ ...event, status })
    d.organizerProfiles.find((o) => o.userId === event.organizerId)?.eventsRun.push(event.id)
  })
}

export function updateEvent(eventId: string, patch: Partial<Event>) {
  logTask("action", "updateEvent")
  update((d) => {
    const e = findEvent(d, eventId)
    if (!e) return
    Object.assign(e, patch)
    e.status = deriveStatus(e.dates, d.judging.published[e.id] ?? false)
  })
}

// ---------- sponsorship ----------

export function expressInterest(investorId: string, eventId: string, tier: SponsorshipTier): ActionResult {
  logTask("action", "expressInterest")
  const existing = db().investments.find((i) => i.investorId === investorId && i.eventId === eventId)
  if (existing?.status === "confirmed") return fail("Your sponsorship here is already confirmed.")
  const event = getEventNow(eventId)
  const tierTaken =
    event &&
    tier.slots !== undefined &&
    db().investments.filter((i) => i.eventId === eventId && i.tier === tier.name && i.status === "confirmed").length >= tier.slots
  if (tierTaken) return fail(`The ${tier.name} tier is already taken.`)
  update((d) => {
    const e = findEvent(d, eventId)
    const firm = d.investorProfiles.find((p) => p.userId === investorId)?.firmName ?? "An investor"
    const current = d.investments.find((i) => i.id === existing?.id)
    if (current) {
      current.tier = tier.name
      current.amountMock = tier.price
      current.status = "interested" // re-expressing after a decline reopens it
    } else {
      const id = newId("investment")
      d.investments.push({
        id,
        eventId,
        investorId,
        tier: tier.name,
        amountMock: tier.price,
        status: "interested",
        createdAt: new Date().toISOString(),
        expenseLedger: [],
        roiSnapshot: { impressions: 0, engagement: 0, leadsMock: 0 },
      })
      d.investorProfiles.find((p) => p.userId === investorId)?.investments.push(id)
    }
    if (e) {
      const verb =
        existing?.status === "interested"
          ? `switched their interest to the ${tier.name} tier`
          : `is interested in the ${tier.name} tier`
      notify(d, e.organizerId, "interest", `${firm} ${verb} for ${e.title}.`, `/organizer/events/${e.id}/sponsors`)
    }
  })
  return ok
}

// Returns whether this was the event's first confirmed sponsor (a confetti moment).
export function confirmSponsorship(investmentId: string): { firstSponsor: boolean } {
  let firstSponsor = false
  update((d) => {
    const inv = d.investments.find((i) => i.id === investmentId)
    if (!inv || inv.status === "confirmed") return
    firstSponsor = !d.investments.some((i) => i.eventId === inv.eventId && i.status === "confirmed")
    inv.status = "confirmed"
    // The spend plan a confirmed sponsorship is tracked against (investment-tracking
    // dashboard). Milestones are marked reached as the event actually progresses.
    if (inv.expenseLedger.length === 0) {
  logTask("action", "confirmSponsorship")
      inv.expenseLedger = [
        { label: "Venue deposit", amountMock: Math.round(inv.amountMock * 0.3), milestoneReached: false },
        { label: "Sponsor kits", amountMock: Math.round(inv.amountMock * 0.2), milestoneReached: false },
        { label: "Prize payout", amountMock: Math.round(inv.amountMock * 0.5), milestoneReached: false },
      ]
    }
    const e = findEvent(d, inv.eventId)
    const firm = d.investorProfiles.find((p) => p.userId === inv.investorId)
    if (e && firm && !e.sponsors.some((s) => s.name === firm.firmName)) {
      e.sponsors.push({ name: firm.firmName, logo: firm.firmLogo, tier: inv.tier })
    }
    notify(d, inv.investorId, "sponsorship", `${e?.title ?? "The organizer"} confirmed your ${inv.tier} sponsorship.`, `/investor/investments/${inv.id}`)
  })
  return { firstSponsor }
}

// Declined interest stays on the investor's record, marked Declined (Mitul's call);
// they're told, and can express interest again.
export function declineSponsorship(investmentId: string) {
  logTask("action", "declineSponsorship")
  update((d) => {
    const inv = d.investments.find((i) => i.id === investmentId)
    if (!inv || inv.status !== "interested") return
    inv.status = "declined"
    const e = findEvent(d, inv.eventId)
    notify(d, inv.investorId, "sponsorship", `${e?.title ?? "An event"} declined your ${inv.tier} interest.`, `/investor/events/${inv.eventId}/sponsor`)
  })
}

// QR signup: a new firm becomes a real investor account.
export function createInvestorAccount(firmName: string, focusArea: string): string {
  logTask("action", "createInvestorAccount")
  const userId = newId("user-investor")
  update((d) => {
    const avatar = `https://api.dicebear.com/9.x/shapes/svg?seed=${encodeURIComponent(firmName)}`
    const user: User = {
      id: userId,
      name: firmName,
      avatar,
      email: `${firmName.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@example.com`,
      city: "",
      cityTier: 1,
      roles: ["investor"],
      joinedDate: new Date().toISOString(),
    }
    const profile: InvestorProfile = {
      userId,
      firmName,
      firmLogo: avatar,
      focusAreas: focusArea ? [focusArea] : [],
      followedEvents: [],
      investments: [],
    }
    d.users.push(user)
    d.investorProfiles.push(profile)
  })
  return userId
}

// ---------- judging ----------

function refreshLeaderboard(d: DbData, eventId: string) {
  const e = findEvent(d, eventId)
  if (e) e.leaderboard = computeLeaderboard(e, d.judging.scores[eventId] ?? {}, d.judging.rubricEnabled[eventId] ?? false)
}

// Each judge's score is their own; clearing it removes only theirs.
export function setScore(eventId: string, judgeId: string, teamId: string, score: Omit<JudgeScore, "scoredAt"> | null) {
  logTask("action", "setScore")
  update((d) => {
    const byJudge = ((d.judging.scores[eventId] ??= {})[judgeId] ??= {})
    if (score === null) delete byJudge[teamId]
    else byJudge[teamId] = { ...score, scoredAt: new Date().toISOString() }
    refreshLeaderboard(d, eventId)
  })
}

export function setRubricEnabled(eventId: string, enabled: boolean) {
  update((d) => {
    d.judging.rubricEnabled[eventId] = enabled
    refreshLeaderboard(d, eventId)
  })
}

export function publishLeaderboard(eventId: string) {
  logTask("action", "publishLeaderboard")
  update((d) => {
    d.judging.published[eventId] = true
    const e = findEvent(d, eventId)
    if (!e) return
    e.status = deriveStatus(e.dates, true)
    const members = new Set(d.teams.filter((t) => t.eventId === eventId).flatMap((t) => t.members.map((m) => m.userId)))
    members.forEach((userId) => notify(d, userId, "results", `Results for ${e.title} are out.`, `/events/${e.id}#leaderboard`))
    d.judgeInvitations
      .filter((j) => j.eventId === eventId && j.status === "accepted")
      .forEach((j) => notify(d, j.recruiterId, "results", `${e.title}'s organizer published the results you helped judge.`, `/events/${e.id}#leaderboard`))
  })
}

// Pulls results back to a draft to correct them.
export function unpublishLeaderboard(eventId: string) {
  update((d) => {
    d.judging.published[eventId] = false
    const e = findEvent(d, eventId)
    if (e) e.status = deriveStatus(e.dates, false)
  })
}

export function inviteJudge(eventId: string, recruiterId: string): ActionResult {
  logTask("action", "inviteJudge")
  if (db().judgeInvitations.some((j) => j.eventId === eventId && j.recruiterId === recruiterId && j.status !== "declined"))
    return fail("Already invited.")
  update((d) => {
    d.judgeInvitations = d.judgeInvitations.filter((j) => !(j.eventId === eventId && j.recruiterId === recruiterId))
    d.judgeInvitations.push({ eventId, recruiterId, status: "pending", createdAt: new Date().toISOString() })
    const e = findEvent(d, eventId)
    notify(d, recruiterId, "judging", `You've been invited to judge ${e?.title ?? "an event"}.`, `/recruiter/judging/${eventId}`)
  })
  return ok
}

export function respondToJudgeInvite(eventId: string, recruiterId: string, accept: boolean) {
  logTask("action", "respondToJudgeInvite")
  update((d) => {
    const inv = d.judgeInvitations.find((j) => j.eventId === eventId && j.recruiterId === recruiterId)
    if (!inv || inv.status !== "pending") return
    inv.status = accept ? "accepted" : "declined"
    const e = findEvent(d, eventId)
    const company = d.recruiterProfiles.find((r) => r.userId === recruiterId)?.companyName ?? "A recruiter"
    if (e)
      notify(d, e.organizerId, "judging", `${nameOf(d, recruiterId)} (${company}) ${accept ? "accepted" : "declined"} your invite to judge ${e.title}.`, `/organizer/events/${e.id}/judging`)
  })
}

// ---------- recruiter ----------

export function sendInterviewRequest(
  recruiterId: string,
  participantId: string,
  eventId: string,
  slots: string[],
  note?: string
): InterviewRequest | undefined {
  logTask("action", "sendInterviewRequest")
  const active = db().interviewRequests.find(
    (r) =>
      r.recruiterId === recruiterId &&
      r.participantId === participantId &&
      (r.status === "requested" || r.status === "scheduled")
  )
  if (active || !eventId || slots.length === 0) return undefined
  const request: InterviewRequest = {
    id: newId("interview"),
    recruiterId,
    participantId,
    eventId,
    status: "requested",
    createdAt: new Date().toISOString(),
    slots: slots.slice(0, 3),
    ...(note?.trim() ? { note: note.trim() } : {}),
  }
  update((d) => {
    d.interviewRequests.push(request)
    const company = d.recruiterProfiles.find((r) => r.userId === recruiterId)?.companyName ?? "A company"
    notify(d, participantId, "interview", `${company} wants to fast-track you to an interview — pick a time.`, "/inbox")
  })
  return request
}

// The participant answers (Mitul's call): picking one of the proposed slots
// schedules the interview; no slot means declined.
export function respondToInterview(id: string, slot: string | null) {
  logTask("action", "respondToInterview")
  update((d) => {
    const r = d.interviewRequests.find((x) => x.id === id)
    if (!r || r.status !== "requested") return
    if (slot && r.slots.includes(slot)) {
      r.status = "scheduled"
      r.scheduledAt = slot
    } else {
      r.status = "declined"
    }
    const when = r.scheduledAt
      ? ` for ${new Date(r.scheduledAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`
      : ""
    const outcome = r.status === "scheduled" ? `scheduled your interview${when}` : "declined your interview request"
    notify(d, r.recruiterId, "interview", `${nameOf(d, r.participantId)} ${outcome}.`, "/recruiter/interviews")
  })
}

export function withdrawInterview(id: string) {
  logTask("action", "withdrawInterview")
  update((d) => {
    const r = d.interviewRequests.find((x) => x.id === id)
    if (!r || r.status === "declined" || r.status === "withdrawn") return
    r.status = "withdrawn"
    const company = d.recruiterProfiles.find((p) => p.userId === r.recruiterId)?.companyName ?? "The recruiter"
    notify(d, r.participantId, "interview", `${company} withdrew their interview request.`, "/inbox")
  })
}

// Recruiter outreach: one message per recipient, each delivered to their inbox.
export function sendMessages(fromUserId: string, toUserIds: string[], bodyFor: (userId: string) => string): number {
  logTask("action", "sendMessages")
  update((d) => {
    const company = d.recruiterProfiles.find((r) => r.userId === fromUserId)?.companyName ?? nameOf(d, fromUserId)
    for (const toUserId of toUserIds) {
      d.messages.push({ id: newId("message"), fromUserId, toUserId, body: bodyFor(toUserId), createdAt: new Date().toISOString(), read: false })
      notify(d, toUserId, "interview", `New message from ${company}.`, "/inbox")
    }
  })
  return toUserIds.length
}

export function markMessagesRead(userId: string, fromUserId: string) {
  update((d) => {
    d.messages.forEach((m) => {
      if (m.toUserId === userId && m.fromUserId === fromUserId) m.read = true
    })
  })
}

export function toggleShortlist(recruiterId: string, participantId: string) {
  logTask("action", "toggleShortlist")
  update((d) => {
    const list = (d.shortlists[recruiterId] ??= [])
    const i = list.indexOf(participantId)
    if (i >= 0) list.splice(i, 1)
    else list.push(participantId)
  })
}

// ---------- notifications, playbook, profile ----------

export function markNotificationRead(id: string) {
  update((d) => {
    const n = d.notifications.find((x) => x.id === id)
    if (n) n.read = true
  })
}

export function markAllNotificationsRead(userId: string) {
  update((d) => {
    d.notifications.forEach((n) => {
      if (n.userId === userId) n.read = true
    })
  })
}

export function togglePlaybookStep(eventId: string, stepId: string) {
  update((d) => {
    const done = (d.playbookDone[eventId] ??= [])
    const i = done.indexOf(stepId)
    if (i >= 0) done.splice(i, 1)
    else done.push(stepId)
  })
}

export function setTrustConnection(userId: string, source: "github" | "linkedin", connected: boolean) {
  logTask("action", "setTrustConnection")
  update((d) => {
    const p = d.participantProfiles.find((x) => x.userId === userId)
    if (!p) return
    p.trustScore.connected[source] = connected
    p.trustScore.overallScore = computeTrustScore(p.trustScore)
  })
}

function getEventNow(eventId: string) {
  return db().events.find((e) => e.id === eventId)
}

export function updateUser(userId: string, patch: { name?: string; city?: string; cityTier?: CityTier }) {
  update((d) => {
    const u = d.users.find((x) => x.id === userId)
    if (u) Object.assign(u, patch)
  })
}

export function updateParticipantProfile(
  userId: string,
  patch: {
    skills?: string[]
    interests?: string[]
    experienceLevel?: ExperienceLevel
    portfolioLinks?: { github?: string; linkedin?: string; website?: string }
  }
) {
  update((d) => {
    const p = d.participantProfiles.find((x) => x.userId === userId)
    if (p) Object.assign(p, patch)
  })
}

export function updateOrganizerProfile(userId: string, patch: { orgName?: string; isFirstTimeOrganizer?: boolean }) {
  update((d) => {
    const p = d.organizerProfiles.find((x) => x.userId === userId)
    if (p) Object.assign(p, patch)
  })
}

export function updateRecruiterProfile(
  userId: string,
  patch: { companyName?: string; industryTags?: string[]; openRoles?: string[] }
) {
  update((d) => {
    const p = d.recruiterProfiles.find((x) => x.userId === userId)
    if (p) Object.assign(p, patch)
  })
}

export function updateInvestorProfile(userId: string, patch: { firmName?: string; focusAreas?: string[] }) {
  update((d) => {
    const p = d.investorProfiles.find((x) => x.userId === userId)
    if (p) Object.assign(p, patch)
  })
}

export function setPreferences(userId: string, patch: Partial<{ deadlineReminders: boolean; emailDigest: boolean }>) {
  update((d) => {
    const current = d.preferences[userId] ?? { deadlineReminders: true, emailDigest: true }
    d.preferences[userId] = { ...current, ...patch }
  })
}

export function updateSubmission(
  id: string,
  patch: Partial<Pick<Submission, "title" | "description" | "demoLink" | "repoLink" | "techTags" | "status">>
) {
  logTask("action", "updateSubmission")
  update((d) => {
    const sub = d.submissions.find((x) => x.id === id)
    if (sub) Object.assign(sub, patch)
  })
}

// A team's project record, created the first time someone on the team starts it.
export function createSubmission(teamId: string, eventId: string, title: string): string {
  logTask("action", "createSubmission")
  const id = `submission-${teamId}`
  update((d) => {
    if (d.submissions.some((x) => x.id === id)) return
    d.submissions.push({ id, teamId, eventId, title, description: "", demoLink: "", techTags: [], status: "draft" })
  })
  return id
}
