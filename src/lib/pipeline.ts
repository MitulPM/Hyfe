import type { DbData } from "@/lib/mock-data/seed"
import type { InterviewRequest } from "@/lib/mock-data/types"

// A recruiter's pipeline (p5-01, p5-05): everyone they've shortlisted, contacted or
// asked to interview, each at a stage derived from those records — so the board
// can never disagree with the Inbox or the interview cards. Only "Closed" is
// recorded directly, with its outcome.

export const STAGES = ["Shortlisted", "Contacted", "Interview requested", "Scheduled", "Closed"] as const
export type Stage = (typeof STAGES)[number]

export const OUTCOMES = ["Moved forward", "Hired", "Not now", "Not a fit"] as const

export interface StageEvent {
  label: string
  at: string
}

export interface PipelineCard {
  candidateId: string
  stage: Stage
  outcome?: string
  lastActivity: string
  interview?: InterviewRequest
  history: StageEvent[]
}

function contactedAt(d: DbData, recruiterId: string, candidateId: string): string | undefined {
  const conv = d.conversations.find((c) => c.context?.kind === "candidate" && c.context.id === candidateId && c.participantIds.includes(recruiterId))
  // A plain message counts; an interview card is its own step.
  return conv ? d.messages.find((m) => m.conversationId === conv.id && m.authorId === recruiterId && !m.request)?.createdAt : undefined
}

export function pipelineCard(d: DbData, recruiterId: string, candidateId: string): PipelineCard {
  const entry = d.pipeline[recruiterId]?.[candidateId]
  const interviews = d.interviewRequests
    .filter((r) => r.recruiterId === recruiterId && r.participantId === candidateId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const interview = interviews.at(-1)
  const contacted = contactedAt(d, recruiterId, candidateId)

  const history: StageEvent[] = []
  if (entry?.addedAt) history.push({ label: "Shortlisted", at: entry.addedAt })
  if (contacted) history.push({ label: "Contacted", at: contacted })
  for (const r of interviews)
    for (const h of r.history)
      history.push({
        label: h.state === "requested" ? "Interview requested" : h.state === "scheduled" ? "Interview scheduled" : `Interview ${h.state}`,
        at: h.at,
      })
  if (entry?.closedAt) history.push({ label: `Closed — ${entry.outcome ?? "no outcome"}`, at: entry.closedAt })
  history.sort((a, b) => a.at.localeCompare(b.at))

  const stage: Stage = entry?.closedAt
    ? "Closed"
    : interview?.status === "scheduled"
      ? "Scheduled"
      : interview?.status === "requested"
        ? "Interview requested"
        : contacted || interview
          ? "Contacted"
          : "Shortlisted"

  return { candidateId, stage, outcome: entry?.closedAt ? entry.outcome : undefined, lastActivity: history.at(-1)?.at ?? "", interview, history }
}

export function pipelineFor(d: DbData, recruiterId: string): PipelineCard[] {
  const ids = new Set<string>([
    ...(d.shortlists[recruiterId] ?? []),
    ...Object.keys(d.pipeline[recruiterId] ?? {}),
    ...d.interviewRequests.filter((r) => r.recruiterId === recruiterId).map((r) => r.participantId),
    ...d.conversations
      .filter((c) => c.context?.kind === "candidate" && c.participantIds.includes(recruiterId))
      .filter((c) => d.messages.some((m) => m.conversationId === c.id && m.authorId === recruiterId))
      .map((c) => c.context!.id),
  ])
  return [...ids]
    .filter((id) => d.participantProfiles.some((p) => p.userId === id))
    .map((id) => pipelineCard(d, recruiterId, id))
    .sort((a, b) => b.lastActivity.localeCompare(a.lastActivity))
}
