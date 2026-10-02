import { ExternalLink, Link2 } from "lucide-react"
import { Link, useParams } from "react-router"
import { PageHeader } from "@/components/app/PageHeader"
import { PostEventReport } from "@/components/report/PostEventReport"
import { Button } from "@/components/ui/button"
import { copyText } from "@/lib/clipboard"

// See docs/Page Specs - Organizer.md ("Post-event report"). The sponsor-facing
// version lives at the public /events/:id/report link, which needs no login
// (Mitul's call) — that's the address "Share with sponsors" copies.
export function OrganizerPostEventReport() {
  const { id = "" } = useParams()
  const publicUrl = `/events/${id}/report`

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Post-event report"
        as="h2"
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link to={publicUrl} target="_blank" rel="noreferrer">
                <ExternalLink /> Sponsor view
              </Link>
            </Button>
            <Button size="sm" onClick={() => void copyText(`${window.location.origin}${publicUrl}`, "Sponsor report link copied.")}>
              <Link2 /> Share with sponsors
            </Button>
          </>
        }
      />
      <PostEventReport eventId={id} sponsorView={false} />
    </div>
  )
}
