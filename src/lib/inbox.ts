import type { DbData } from "@/lib/mock-data/seed"
import type { Conversation, Message, RequestKind, TeamInvite } from "@/lib/mock-data/types"
import { isTeamFull, teamForUserAtEvent } from "@/lib/rules/team"

// Read-side of conversations and requests (p1-01, p1-02, p1-09, p1-11, p1-13).
// Everything here is derived from the store, so the inbox list, the nav badge and
// "Needs your response" can never disagree.

type Data = Pick<
  DbData,
  "conversations" | "messages" | "readMarkers" | "interviewRequests" | "investments" | "invites" | "judgeInvitations" | "events" | "teams"
>

// A team invite can no longer be accepted once the sender's team is full, the
// event has started (teams are locked), or the invitee has joined a team there.
export function inviteExpired(d: Pick<DbData, "events" | "teams">, invite: TeamInvite): boolean {
  const event = d.events.find((e) => e.id === invite.eventId)
  if (!event) return true
  if (["live", "judging", "past"].includes(event.status)) return true
  if (teamForUserAtEvent(d.teams, invite.candidateUserId, event.id)) return true
  const senderTeam = teamForUserAtEvent(d.teams, invite.senderUserId, event.id)
  return !!senderTeam && isTeamFull(event, senderTeam)
}

export function inviteState(d: Pick<DbData, "events" | "teams">, invite: TeamInvite): TeamInvite["status"] | "expired" {
  return invite.status === "pending" && inviteExpired(d, invite) ? "expired" : invite.status
}

// Who, if anyone, a request is waiting on.
export function awaitingUser(d: Data, kind: RequestKind, id: string): string | undefined {
  switch (kind) {
    case "interview": {
      const r = d.interviewRequests.find((x) => x.id === id)
      return r?.status === "requested" ? r.participantId : undefined
    }
    case "sponsorship": {
      const i = d.investments.find((x) => x.id === id)
      return i?.status === "interested" ? d.events.find((e) => e.id === i.eventId)?.organizerId : undefined
    }
    case "team-invite": {
      const inv = d.invites.find((x) => x.id === id)
      return inv && inv.status === "pending" && !inviteExpired(d, inv) ? inv.candidateUserId : undefined
    }
    case "judge-invite": {
      const [eventId, recruiterId] = id.split(":")
      const j = d.judgeInvitations.find((x) => x.eventId === eventId && x.recruiterId === recruiterId)
      return j?.status === "pending" ? j.recruiterId : undefined
    }
  }
}

export interface ThreadSummary {
  conversation: Conversation
  others: string[]
  last?: Message
  unread: boolean
  needsMe: boolean
  hasRequest: boolean
}

export function messagesOf(d: Pick<DbData, "messages">, conversationId: string): Message[] {
  return d.messages.filter((m) => m.conversationId === conversationId)
}

export function isUnread(d: Pick<DbData, "messages" | "readMarkers">, conversationId: string, userId: string): boolean {
  const marker = d.readMarkers[conversationId]?.[userId] ?? ""
  return d.messages.some((m) => m.conversationId === conversationId && m.authorId !== userId && m.createdAt > marker)
}

export function threadsFor(d: Data, userId: string): ThreadSummary[] {
  return d.conversations
    .filter((c) => c.participantIds.includes(userId))
    .map((c) => {
      const msgs = messagesOf(d, c.id)
      const requests = msgs.filter((m) => m.request)
      return {
        conversation: c,
        others: c.participantIds.filter((p) => p !== userId),
        last: msgs[msgs.length - 1],
        unread: isUnread(d, c.id, userId),
        needsMe: requests.some((m) => awaitingUser(d, m.request!.kind, m.request!.id) === userId),
        hasRequest: requests.length > 0,
      }
    })
    .sort((a, b) => (b.last?.createdAt ?? b.conversation.createdAt).localeCompare(a.last?.createdAt ?? a.conversation.createdAt))
}

// The nav badge: threads that are unread or hold a request waiting on the viewer.
export function inboxBadge(d: Data, userId: string): number {
  return threadsFor(d, userId).filter((t) => t.unread || t.needsMe).length
}

export function openInvitesFor(d: Pick<DbData, "invites" | "events" | "teams">, userId: string, eventId?: string): TeamInvite[] {
  return d.invites.filter(
    (i) => i.candidateUserId === userId && i.status === "pending" && (!eventId || i.eventId === eventId) && !inviteExpired(d, i)
  )
}
