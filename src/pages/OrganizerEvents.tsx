import { CalendarPlus, CalendarDays } from "lucide-react"
import { Link, Navigate } from "react-router"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Button } from "@/components/ui/button"
import { useData } from "@/lib/db/store"
import { formatDate } from "@/lib/format"
import { useViewer } from "@/lib/viewer"
import { ListRow } from "@/components/app/ListRow"

// The organizer's home for their events (common/app-navigation): every event they
// run, its status, how full it is and anything waiting on them, one click from
// each event's tools.
export function OrganizerEvents() {
  const { userId } = useViewer()
  const { events, investments } = useData()
  const mine = events
    .filter((e) => e.organizerId === userId)
    .sort((a, b) => b.dates.start.localeCompare(a.dates.start))

  // One event opens straight into its workspace (p3-11); creating another is in
  // the workspace header.
  if (mine.length === 1) return <Navigate to={`/organizer/events/${mine[0].id}`} replace />

  const createButton = (
    <Button asChild>
      <Link to="/organizer/events/new">
        <CalendarPlus /> Create event
      </Link>
    </Button>
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="My events" description="Every hackathon you run, newest first." actions={createButton} />

      {mine.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No events yet"
          description="Create your first hackathon — the playbook walks you through timeline, budget and sponsors."
          action={createButton}
        />
      ) : (
        <ul className="border-border divide-border divide-y rounded-lg border">
          {mine.map((event) => {
            const registered = event.registeredParticipantIds.length
            const pending = investments.filter((i) => i.eventId === event.id && i.status === "interested").length
            return (
              <li key={event.id}>
                <ListRow to={`/organizer/events/${event.id}`}>
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{event.title}</span>
                      <StatusBadge status={event.status} />
                    </div>
                    <span className="text-muted-foreground text-sm">
                      {event.city} · {formatDate(event.dates.start)}
                    </span>
                  </div>
                  <div className="text-muted-foreground flex items-center gap-4 text-sm">
                    <span>
                      <span className="text-foreground font-medium">{registered}</span> / {event.capacity} registered
                    </span>
                    {pending > 0 && (
                      <span className="bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-xs font-medium">
                        {pending} sponsor {pending === 1 ? "reply" : "replies"} due
                      </span>
                    )}
                  </div>
                </ListRow>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
