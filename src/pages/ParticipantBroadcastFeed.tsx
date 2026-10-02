import { Megaphone } from "lucide-react"
import { Link, useParams } from "react-router"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { BroadcastFeedItem } from "@/components/broadcast/BroadcastFeedItem"
import { useData } from "@/lib/db/store"
import { getEvent } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"


// See docs/Page Specs - Participant.md ("Event broadcast feed (viewer)") and
// openspec/specs/participant/event-broadcast-viewer. Rendering
// itself is entirely delegated to the shared BroadcastFeedItem component (owned by
// organizer/broadcast-feed-composer) — this page only fetches, sorts, and lists.
export function ParticipantBroadcastFeed() {
  const { id: eventId } = useParams()
  const { userId } = useViewer()
  const { broadcastItems } = useData()
  const items = broadcastItems
    .filter((item) => item.eventId === eventId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  const event = eventId ? getEvent(eventId) : undefined

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader
        title="Event updates"
        description={event && <Link to={`/events/${event.id}`} className="hover:underline">{event.title}</Link>}
        documentTitle={event ? `${event.title} updates` : "Event updates"}
      />
      {items.length === 0 ? (
        <EmptyState icon={Megaphone} title="Nothing posted yet" description="The organizer's announcements, timers and team cards appear here." />
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((item) => (
            <BroadcastFeedItem key={item.id} item={item} viewerUserId={userId} />
          ))}
        </div>
      )}
    </div>
  )
}
