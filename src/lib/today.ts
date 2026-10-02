import type { DbData } from "@/lib/mock-data/seed"
import type { Conversation, RequestKind, Role } from "@/lib/mock-data/types"
import { formatDateTime } from "@/lib/format"
import { awaitingUser, threadsFor } from "@/lib/inbox"
import { judgesWhoScored } from "@/lib/rules/leaderboard"
import { teamForUserAtEvent } from "@/lib/rules/team"

// What needs each role today (p2-02 … p2-05). Everything is derived from the
// store — the same records the Inbox, event workspace and pipeline read — so an
// item disappears the moment it's resolved anywhere. Nothing is manufactured: no
// pending work means an empty list.

export interface TodayItem {
  id: string
  title: string
  detail?: string
  to: string
  action: string
  at: string // when it arose, for ordering and the "new" marker
}

const HOUR = 3_600_000
const DAY = 24 * HOUR

const nameOf = (d: DbData, id: string) => d.users.find((u) => u.id === id)?.name ?? "Someone"
const companyOf = (d: DbData, id: string) => d.recruiterProfiles.find((r) => r.userId === id)?.companyName
const firmOf = (d: DbData, id: string) => d.investorProfiles.find((p) => p.userId === id)?.firmName ?? nameOf(d, id)
const eventTitle = (d: DbData, id: string) => d.events.find((e) => e.id === id)?.title ?? "an event"

// Requests waiting on this person, wherever they came from, each linked to its thread.
// Participant and organizer are one student in two modes, so requests are split by
// the hat they're addressed to.
const REQUESTS_FOR: Record<Role, RequestKind[]> = {
  participant: ["interview", "team-invite"],
  organizer: ["sponsorship"],
  recruiter: ["judge-invite"],
  investor: [],
}

function requestItems(d: DbData, role: Role, userId: string): TodayItem[] {
  const items: TodayItem[] = []
  for (const m of d.messages) {
    if (!m.request || !REQUESTS_FOR[role].includes(m.request.kind) || awaitingUser(d, m.request.kind, m.request.id) !== userId) continue
    const to = `/inbox/${m.conversationId}`
    const base = { id: `req-${m.request.id}`, to, at: m.createdAt }
    switch (m.request.kind) {
      case "interview": {
        const r = d.interviewRequests.find((x) => x.id === m.request!.id)!
        items.push({ ...base, title: `${companyOf(d, r.recruiterId) ?? nameOf(d, r.recruiterId)} wants to interview you`, detail: `Pick one of ${r.slots.length} times`, action: "Pick a time" })
        break
      }
      case "team-invite": {
        const inv = d.invites.find((x) => x.id === m.request!.id)!
        items.push({ ...base, title: `${nameOf(d, inv.senderUserId)} invited you to team up`, detail: eventTitle(d, inv.eventId), action: "Reply" })
        break
      }
      case "sponsorship": {
        const i = d.investments.find((x) => x.id === m.request!.id)!
        items.push({ ...base, title: `${firmOf(d, i.investorId)} wants to sponsor ${eventTitle(d, i.eventId)}`, detail: `${i.tier} tier — accept or decline`, action: "Reply" })
        break
      }
      case "judge-invite": {
        const [eventId] = m.request.id.split(":")
        const event = d.events.find((e) => e.id === eventId)
        items.push({ ...base, title: `You're invited to judge ${eventTitle(d, eventId)}`, detail: event ? `from ${nameOf(d, event.organizerId)}` : undefined, action: "Reply" })
        break
      }
    }
  }
  return items
}

// Which hat a thread belongs to, for the student who is both participant and organizer.
function isOrganizerThread(d: DbData, c: Conversation, userId: string): boolean {
  if (c.context?.kind === "sponsorship" || c.context?.kind === "judging") return true
  return c.context?.kind === "event" && d.events.find((e) => e.id === c.context!.id)?.organizerId === userId
}

// Unread conversations that aren't already covered by another item.
function messageItems(d: DbData, role: Role, userId: string, covered: Set<string>): TodayItem[] {
  return threadsFor(d, userId)
    .filter((t) => role !== "participant" && role !== "organizer" ? true : isOrganizerThread(d, t.conversation, userId) === (role === "organizer"))
    .filter((t) => t.unread && !t.needsMe && t.last && !covered.has(t.conversation.id))
    .map((t) => ({
      id: `msg-${t.conversation.id}`,
      title: `New message from ${t.conversation.kind === "team" ? "your team" : nameOf(d, t.last!.authorId)}`,
      detail: t.last!.body.length > 80 ? `${t.last!.body.slice(0, 77)}…` : t.last!.body,
      to: `/inbox/${t.conversation.id}`,
      action: "Open",
      at: t.last!.createdAt,
    }))
}

function participantItems(d: DbData, userId: string, since: string, now: number): TodayItem[] {
  const items: TodayItem[] = []
  const mine = d.events.filter((e) => e.registeredParticipantIds.includes(userId))
  for (const e of mine) {
    const team = teamForUserAtEvent(d.teams, userId, e.id)
    const closesIn = new Date(e.dates.regDeadline).getTime() - now
    if (e.status === "registration-open" && closesIn > 0 && closesIn <= 2 * DAY && team?.status !== "complete")
      items.push({
        id: `deadline-${e.id}`,
        title: `Registration for ${e.title} closes ${formatDateTime(e.dates.regDeadline)}`,
        detail: team ? `${team.name} still needs members` : "You don't have a team yet",
        to: `/participant/team-matching?eventId=${e.id}`,
        action: "Find teammates",
        at: new Date(now).toISOString(), // time-sensitive: sorts to the top
      })
    const startsIn = new Date(e.dates.start).getTime() - now
    if (startsIn > 0 && startsIn <= 2 * DAY)
      items.push({
        id: `start-${e.id}`,
        title: `${e.title} starts ${formatDateTime(e.dates.start)}`,
        detail: team ? `With ${team.name}` : undefined,
        to: `/participant/events/${e.id}#updates`,
        action: "See updates",
        at: new Date(now).toISOString(),
      })
    const updates = d.broadcastItems.filter(
      (b) => b.eventId === e.id && b.createdAt > since && (!b.teamId || b.teamId === team?.id)
    )
    if (updates.length)
      items.push({
        id: `updates-${e.id}`,
        title: `${updates.length} new update${updates.length === 1 ? "" : "s"} in ${e.title}`,
        detail: updates[updates.length - 1].content.slice(0, 80),
        to: `/participant/events/${e.id}#updates`,
        action: "Read",
        at: updates.map((u) => u.createdAt).sort().at(-1)!,
      })
  }
  for (const n of d.notifications.filter((x) => x.userId === userId && x.type === "results" && !x.read))
    items.push({ id: n.id, title: n.message, to: n.linkTo, action: "See results", at: n.createdAt })
  return items
}

function organizerItems(d: DbData, userId: string, now: number): TodayItem[] {
  const items: TodayItem[] = []
  for (const e of d.events.filter((x) => x.organizerId === userId)) {
    const base = `/organizer/events/${e.id}`
    const eventTeams = d.teams.filter((t) => t.eventId === e.id)
    if (e.status === "registration-open" || e.status === "registration-closed") {
      const teamed = new Set(eventTeams.filter((t) => t.status === "complete").flatMap((t) => t.members.map((m) => m.userId)))
      const unteamed = e.registeredParticipantIds.filter((u) => !teamed.has(u)).length
      if (unteamed > 0)
        items.push({
          id: `unteamed-${e.id}`,
          title: `${unteamed} ${unteamed === 1 ? "person doesn't" : "people don't"} have a full team for ${e.title}`,
          detail: `Registration closes ${formatDateTime(e.dates.regDeadline)}`,
          to: `${base}/people/teams`,
          action: "Group them",
          at: e.dates.regOpen,
        })
      const startsIn = new Date(e.dates.start).getTime() - now
      const atRisk = eventTeams.filter((t) => t.status === "forming").length
      if (atRisk > 0 && startsIn > 0 && startsIn <= 3 * DAY)
        items.push({
          id: `risk-${e.id}`,
          title: `${atRisk} team${atRisk === 1 ? " is" : "s are"} still below the minimum size`,
          detail: `${e.title} starts ${formatDateTime(e.dates.start)}`,
          to: `${base}/people`,
          action: "Review teams",
          at: new Date(now).toISOString(),
        })
    }
    if (e.judgingEnabled && e.status === "judging" && !(d.judging.published[e.id] ?? false)) {
      const scores = d.judging.scores[e.id] ?? {}
      const scored = e.teams.filter((t) => judgesWhoScored(t, scores).length > 0).length
      items.push({
        id: `judging-${e.id}`,
        title: scored < e.teams.length ? `${e.teams.length - scored} of ${e.teams.length} teams still need scores` : `Every team is scored — publish the results`,
        detail: e.title,
        to: `${base}/judging`,
        action: scored < e.teams.length ? "Score" : "Publish",
        at: e.dates.end,
      })
    }
  }
  return items
}

function recruiterItems(d: DbData, userId: string, since: string, now: number): TodayItem[] {
  const items: TodayItem[] = []
  const today = new Date(now).toDateString()
  for (const r of d.interviewRequests.filter((x) => x.recruiterId === userId)) {
    const thread = d.messages.find((m) => m.request?.kind === "interview" && m.request.id === r.id)?.conversationId
    const to = thread ? `/inbox/${thread}` : "/recruiter/pipeline"
    const last = r.history.at(-1)
    if (last && last.by === r.participantId && last.at > since)
      items.push({
        id: `reply-${r.id}`,
        title: `${nameOf(d, r.participantId)} ${r.status === "scheduled" ? "picked a time" : "declined your interview request"}`,
        detail: r.status === "scheduled" && r.scheduledAt ? formatDateTime(r.scheduledAt) : undefined,
        to,
        action: "Open",
        at: last.at,
      })
    if (r.status === "scheduled" && r.scheduledAt && new Date(r.scheduledAt).toDateString() === today)
      items.push({ id: `today-${r.id}`, title: `Interview with ${nameOf(d, r.participantId)} today`, detail: formatDateTime(r.scheduledAt), to, action: "Open", at: r.scheduledAt })
  }
  for (const j of d.judgeInvitations.filter((x) => x.recruiterId === userId && x.status === "accepted")) {
    const e = d.events.find((x) => x.id === j.eventId)
    if (!e || !e.judgingEnabled || e.status !== "judging" || d.judging.published[e.id]) continue
    const mine = d.judging.scores[e.id]?.[userId] ?? {}
    const left = e.teams.filter((t) => !mine[t]).length
    if (left > 0)
      items.push({ id: `score-${e.id}`, title: `Score ${left} team${left === 1 ? "" : "s"} at ${e.title}`, to: `/recruiter/judging/${e.id}`, action: "Score", at: e.dates.end })
  }
  return items
}

function investorItems(d: DbData, userId: string, since: string, now: number): TodayItem[] {
  const items: TodayItem[] = []
  for (const i of d.investments.filter((x) => x.investorId === userId)) {
    const e = d.events.find((x) => x.id === i.eventId)
    if (!e) continue
    const thread = d.messages.find((m) => m.request?.kind === "sponsorship" && m.request.id === i.id)?.conversationId
    const last = i.history.at(-1)
    if (last && last.by === e.organizerId && last.at > since && (i.status === "confirmed" || i.status === "declined"))
      items.push({
        id: `answer-${i.id}`,
        title: `${e.title} ${i.status === "confirmed" ? "confirmed" : "declined"} your ${i.tier} sponsorship`,
        to: thread ? `/inbox/${thread}` : `/investor/sponsorships/${e.id}`,
        action: "Open",
        at: last.at,
      })
    if (i.status !== "confirmed") continue
    for (const entry of i.expenseLedger.filter((x) => x.reachedAt && x.reachedAt > since))
      items.push({
        id: `milestone-${i.id}-${entry.label}`,
        title: `${entry.label} released for ${e.title}`,
        detail: "A spending milestone was reached",
        to: `/investor/sponsorships/${i.eventId}#spend`,
        action: "Track spending",
        at: entry.reachedAt!,
      })
    const endedAgo = now - new Date(e.dates.end).getTime()
    if (e.status === "past" && endedAgo < 30 * DAY)
      items.push({ id: `report-${i.id}`, title: `The report for ${e.title} is ready`, detail: "Reach, teams and talent from your sponsorship", to: `/investor/sponsorships/${i.eventId}#report`, action: "Read report", at: e.dates.end })
  }
  return items
}

export function todayItems(d: DbData, role: Role, userId: string, since: string, now = Date.now()): TodayItem[] {
  const requests = requestItems(d, role, userId)
  const covered = new Set(requests.map((r) => r.to.replace("/inbox/", "")))
  const roleItems =
    role === "participant"
      ? participantItems(d, userId, since, now)
      : role === "organizer"
        ? organizerItems(d, userId, now)
        : role === "recruiter"
          ? recruiterItems(d, userId, since, now)
          : investorItems(d, userId, since, now)
  const covers = new Set(roleItems.map((i) => i.to.replace("/inbox/", "")))
  return [...requests, ...roleItems, ...messageItems(d, role, userId, new Set([...covered, ...covers]))].sort((a, b) => b.at.localeCompare(a.at))
}
