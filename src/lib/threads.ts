import type { DbData } from "@/lib/mock-data/seed"
import type { Conversation, Message, RequestKind } from "@/lib/mock-data/types"

// Conversation helpers shared by the seed and the data-layer actions (p1-02). They
// mutate the data they're given — an immer draft in actions, plain seed data in
// seed.ts — so the same rules apply to both.

let counter = 0
const id = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x))

// The direct conversation between two people about one context (an event, a
// candidate, a sponsorship), created on first use. One thread per pair + context.
export function ensureConversation(
  d: Pick<DbData, "conversations">,
  a: string,
  b: string,
  context?: Conversation["context"],
  at = new Date().toISOString()
): string {
  const existing = d.conversations.find(
    (c) =>
      c.kind === "direct" &&
      sameSet(c.participantIds, [a, b]) &&
      (c.context?.kind ?? "") === (context?.kind ?? "") &&
      (c.context?.id ?? "") === (context?.id ?? "")
  )
  if (existing) return existing.id
  const conv: Conversation = { id: id("conv"), participantIds: [a, b], kind: "direct", context, createdAt: at }
  d.conversations.push(conv)
  return conv.id
}

// A team's group thread, kept in step with its members (p4-10).
export function ensureTeamConversation(d: Pick<DbData, "conversations">, teamId: string, memberIds: string[], at = new Date().toISOString()): string {
  const existing = d.conversations.find((c) => c.kind === "team" && c.context?.id === teamId)
  if (existing) {
    existing.participantIds = [...memberIds]
    return existing.id
  }
  const conv: Conversation = { id: id("conv"), participantIds: [...memberIds], kind: "team", context: { kind: "team", id: teamId }, createdAt: at }
  d.conversations.push(conv)
  return conv.id
}

export function addMessage(
  d: Pick<DbData, "messages">,
  conversationId: string,
  authorId: string,
  body: string,
  request?: { kind: RequestKind; id: string },
  at = new Date().toISOString()
): Message {
  const message: Message = { id: id("msg"), conversationId, authorId, body, createdAt: at, ...(request ? { request } : {}) }
  d.messages.push(message)
  return message
}

export function conversationOfRequest(d: Pick<DbData, "messages">, kind: RequestKind, requestId: string): string | undefined {
  return d.messages.find((m) => m.request?.kind === kind && m.request.id === requestId)?.conversationId
}
