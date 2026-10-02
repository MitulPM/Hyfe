import { Link, useParams } from "react-router"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { PostEventReport } from "@/components/report/PostEventReport"
import { Button } from "@/components/ui/button"
import { useData } from "@/lib/db/store"
import { getEvent } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"

// See docs/Page Specs - Investor.md ("ROI / visibility report") and
// openspec/specs/investor/roi-report. The same report the organizer shares
// (src/lib/report.ts), plus this sponsor's own figures: cost per builder reached and
// per talent lead.
export function InvestorRoiReport() {
  const { id } = useParams()
  const { userId } = useViewer()
  const { investments } = useData()
  const investment = investments.find((i) => i.id === id)

  if (!investment || investment.investorId !== userId || investment.status !== "confirmed") {
    return (
      <EmptyState
        title="Report not available"
        description="Reports are for your confirmed sponsorships."
        action={
          <Button variant="outline" asChild>
            <Link to="/investor/portfolio">Your portfolio</Link>
          </Button>
        }
      />
    )
  }

  const event = getEvent(investment.eventId)

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageHeader
        title="What your sponsorship delivered"
        back={{ to: "/investor/portfolio", label: "Portfolio" }}
        description={event?.title}
        documentTitle={`ROI · ${event?.title ?? "report"}`}
      />
      <PostEventReport eventId={investment.eventId} sponsorView investmentId={investment.id} />
    </div>
  )
}
