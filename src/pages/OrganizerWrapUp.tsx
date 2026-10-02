import { Lock } from "lucide-react"
import { useParams } from "react-router"
import { EmptyState } from "@/components/app/EmptyState"
import { useData } from "@/lib/db/store"
import { formatDate } from "@/lib/format"
import { wrapUpLocked } from "@/lib/workspace"
import { OrganizerPostEventReport } from "./OrganizerPostEventReport"

// Wrap-up is a lifecycle phase (p3-04): it unlocks once the event has ended.
export function OrganizerWrapUp() {
  const { id } = useParams()
  const event = useData().events.find((e) => e.id === id)
  if (!event) return <p className="text-muted-foreground">Event not found.</p>
  if (wrapUpLocked(event))
    return (
      <EmptyState
        icon={Lock}
        title="Wrap-up unlocks after the event"
        description={`On ${formatDate(event.dates.end)} you'll get the report to share with sponsors: registrations, teams, reach and results.`}
      />
    )
  return <OrganizerPostEventReport />
}
