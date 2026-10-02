import { Link, useParams } from "react-router"
import { PageHeader } from "@/components/app/PageHeader"
import { PostEventReport } from "@/components/report/PostEventReport"
import { getEvent } from "@/lib/mock-data"

// The link organizers send sponsors: readable without an account (Mitul's call),
// aggregate figures only — no participant contact details.
export function PublicEventReport() {
  const { id = "" } = useParams()
  const event = getEvent(id)

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8">
      <Link to="/" className="text-lg font-semibold tracking-tight">
        Hyfe
      </Link>
      <PageHeader
        title="What your sponsorship delivered"
        description={event ? `${event.title} · ${event.city}` : undefined}
        documentTitle={event ? `${event.title} report` : "Event report"}
      />
      <PostEventReport eventId={id} sponsorView />
    </div>
  )
}
