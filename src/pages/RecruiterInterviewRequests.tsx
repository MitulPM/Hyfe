import { useState } from "react"
import { CalendarClock, Plus } from "lucide-react"
import { Link } from "react-router"
import { toast } from "sonner"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { StatusBadge } from "@/components/app/StatusBadge"
import { InterviewRequestDialog } from "@/components/recruiter/InterviewRequestDialog"
import { Button } from "@/components/ui/button"
import { withdrawInterview } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { formatDateTime, formatRelative } from "@/lib/format"
import { getEvent, getUser, type InterviewRequest } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"

type Tab = "open" | "scheduled" | "closed"

const TABS: { key: Tab; label: string; match: (r: InterviewRequest) => boolean }[] = [
  { key: "open", label: "Waiting on candidate", match: (r) => r.status === "requested" },
  { key: "scheduled", label: "Scheduled", match: (r) => r.status === "scheduled" },
  { key: "closed", label: "Declined or withdrawn", match: (r) => r.status === "declined" || r.status === "withdrawn" },
]

// See openspec/specs/recruiter/interview-requests. The recruiter proposes times; the
// candidate picks one in their inbox (Mitul's call), and both sides are notified.
// The recruiter can withdraw a request until it's scheduled.
export function RecruiterInterviewRequests() {
  const { userId: recruiterId } = useViewer()
  const { interviewRequests } = useData()
  const [tab, setTab] = useState<Tab>("open")
  const mine = interviewRequests.filter((r) => r.recruiterId === recruiterId)
  const current = TABS.find((t) => t.key === tab)!
  const requests = mine
    .filter(current.match)
    .sort((a, b) => (tab === "scheduled" ? (a.scheduledAt ?? "").localeCompare(b.scheduledAt ?? "") : b.createdAt.localeCompare(a.createdAt)))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Interviews"
        description="Fast-track anyone on Hyfe — not only finalists from events you sponsored."
        actions={
          <InterviewRequestDialog
            trigger={
              <Button size="sm">
                <Plus /> New request
              </Button>
            }
          />
        }
      />

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Interview status">
        {TABS.map((t) => (
          <Button
            key={t.key}
            size="sm"
            role="tab"
            aria-selected={tab === t.key}
            variant={tab === t.key ? "default" : "outline"}
            onClick={() => setTab(t.key)}
          >
            {t.label} ({mine.filter(t.match).length})
          </Button>
        ))}
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title={mine.length === 0 ? "No requests sent yet" : `Nothing ${current.label.toLowerCase()}`}
          description={mine.length === 0 ? "Find someone worth fast-tracking in the talent directory." : undefined}
          action={
            mine.length === 0 && (
              <Button variant="outline" size="sm" asChild>
                <Link to="/recruiter/talent">Browse talent</Link>
              </Button>
            )
          }
        />
      ) : (
        <ul className="border-border divide-border divide-y rounded-lg border">
          {requests.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start justify-between gap-4 p-4">
              <div className="flex min-w-0 flex-col gap-1 text-sm">
                <span className="flex flex-wrap items-center gap-2">
                  <Link to={`/recruiter/talent/${r.participantId}`} className="font-medium hover:underline">
                    {getUser(r.participantId)?.name}
                  </Link>
                  <StatusBadge status={r.status} />
                </span>
                <span className="text-muted-foreground">
                  {getEvent(r.eventId)?.title ?? "—"} · sent {formatRelative(r.createdAt)}
                </span>
                {r.status === "scheduled" && r.scheduledAt ? (
                  <span className="font-medium">{formatDateTime(r.scheduledAt)}</span>
                ) : (
                  r.status === "requested" && (
                    <span className="text-muted-foreground">Proposed: {r.slots.map((s) => formatDateTime(s)).join(" · ")}</span>
                  )
                )}
                {r.note && <span className="text-muted-foreground italic">“{r.note}”</span>}
              </div>
              {r.status === "requested" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    withdrawInterview(r.id)
                    toast.success("Request withdrawn — the candidate has been told.")
                  }}
                >
                  Withdraw
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
