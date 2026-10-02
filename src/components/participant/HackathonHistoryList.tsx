import { Link } from "react-router"
import { Badge } from "@/components/ui/badge"
import { getSubmissionByTeam } from "@/lib/db/selectors"
import { useData } from "@/lib/db/store"
import { formatDate } from "@/lib/format"
import type { ParticipantProfile } from "@/lib/mock-data"

// A participant's hackathons, newest first by the event's real dates: where, which
// team, what role they played, how it went, and the project they shipped. Shared by
// Profile, Candidate Detail and History so a person's record reads the same
// everywhere (the "portable reputation" promise in docs/Features.md).
export function HackathonHistoryList({ profile, limit }: { profile: ParticipantProfile; limit?: number }) {
  const { events, teams } = useData()
  const entries = profile.pastHackathons
    .map((h) => ({ ...h, event: events.find((e) => e.id === h.eventId), team: teams.find((t) => t.id === h.teamId) }))
    .sort((a, b) => (b.event?.dates.end ?? "").localeCompare(a.event?.dates.end ?? ""))
    .slice(0, limit)

  if (entries.length === 0) return <p className="text-muted-foreground text-sm">No hackathons on Hyfe yet.</p>

  return (
    <ul className="border-border divide-border divide-y rounded-lg border">
      {entries.map((entry) => {
        const role = entry.team?.members.find((m) => m.userId === profile.userId)?.role
        const submission = getSubmissionByTeam(entry.teamId)
        const finished = entry.event?.status === "past" || entry.event?.status === "judging"
        return (
          <li key={`${entry.eventId}-${entry.teamId}`} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
            <div className="flex min-w-0 flex-col gap-0.5">
              <Link to={`/events/${entry.eventId}`} className="font-medium hover:underline">
                {entry.event?.title ?? "Unknown event"}
              </Link>
              <span className="text-muted-foreground">
                {entry.event && formatDate(entry.event.dates.start)} · {entry.team?.name}
                {role && ` · ${role}`}
              </span>
            </div>
            <div className="flex items-center gap-3">
              {submission && (
                <Link to={`/projects/${submission.id}`} className="underline-offset-4 hover:underline">
                  {submission.title}
                </Link>
              )}
              <Badge variant={entry.outcome === "Winner" ? "default" : "secondary"}>
                {finished ? entry.outcome : "In progress"}
              </Badge>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
