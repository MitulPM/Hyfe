import { AlertTriangle, Check, Circle } from "lucide-react"
import { Link, useParams } from "react-router"
import { cn } from "cn"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { StatBlock } from "@/components/app/StatBlock"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { useData } from "@/lib/db/store"
import { formatDate, formatINR } from "@/lib/format"
import { getEvent } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"

// When each spend-plan milestone happens, in event terms (matches the milestone
// stages in src/lib/db/store.ts refreshStatuses).
const MILESTONE_WHEN = ["Once registration opens", "Before kickoff", "When results are published"]

// See docs/Page Specs - Investor.md ("Investment tracking dashboard") and
// openspec/specs/investor/investment-tracking-dashboard. A designed transparency
// concept, never a real audited fund-tracking system — the disclosure below is
// load-bearing, not decorative: don't remove or soften it (Decision Log).
export function InvestorInvestmentTrackingDashboard() {
  const { id } = useParams()
  const { userId } = useViewer()
  const { investments } = useData()
  const investment = investments.find((i) => i.id === id)

  if (!investment || investment.investorId !== userId) {
    return (
      <EmptyState
        title="Sponsorship not found"
        description="It may belong to another account."
        action={
          <Button variant="outline" asChild>
            <Link to="/investor/portfolio">Your portfolio</Link>
          </Button>
        }
      />
    )
  }

  const event = getEvent(investment.eventId)
  const header = (
    <PageHeader
      title="Investment tracking"
      back={{ to: "/investor/portfolio", label: "Portfolio" }}
      description={
        <span className="flex flex-wrap items-center gap-2">
          {event?.title} · {investment.tier} · {formatINR(investment.amountMock)}
          <StatusBadge status={investment.status} />
        </span>
      }
    />
  )

  if (investment.status !== "confirmed") {
    return (
      <div className="flex max-w-3xl flex-col gap-6">
        {header}
        <EmptyState
          title={investment.status === "declined" ? "The organizer declined this interest" : "Waiting for the organizer"}
          description={
            investment.status === "declined"
              ? "Nothing was committed. You can express interest in another package."
              : "Spending is tracked once the organizer confirms your sponsorship. You'll get a notification."
          }
          action={
            <Button variant="outline" asChild>
              <Link to={`/investor/events/${investment.eventId}/sponsor`}>See the packages</Link>
            </Button>
          }
        />
      </div>
    )
  }

  const spent = investment.expenseLedger.filter((e) => e.milestoneReached).reduce((n, e) => n + e.amountMock, 0)
  const reached = investment.expenseLedger.filter((e) => e.milestoneReached).length
  const next = investment.expenseLedger.find((e) => !e.milestoneReached)

  return (
    <div className="flex max-w-3xl flex-col gap-10">
      {header}

      <div className="border-warning/50 bg-warning/10 flex items-start gap-3 rounded-xl border p-4">
        <AlertTriangle className="text-warning mt-0.5 size-4 shrink-0" />
        <p className="text-sm">
          This is a designed transparency concept, not an audited or verified guarantee of fund usage. Real fraud
          prevention would require escrow, audited disbursement, and KYC — infrastructure this project does not build.
          Treat the ledger below as illustrative only.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatBlock label="Released" value={formatINR(spent)} hint={`of ${formatINR(investment.amountMock)} committed`} />
        <StatBlock label="Milestones reached" value={`${reached} of ${investment.expenseLedger.length}`} />
        <StatBlock label="Next" value={<span className="text-lg">{next?.label ?? "All done"}</span>} hint={event ? `Event ${formatDate(event.dates.start)}` : undefined} />
      </div>

      <Progress value={(spent / Math.max(1, investment.amountMock)) * 100} className="h-2" aria-label="Share of the sponsorship released" />

      <Section title="Spend plan">
        <ol className="flex flex-col">
          {investment.expenseLedger.map((entry, i) => (
            <li key={entry.label} className={cn("flex items-start gap-3 border-l-2 py-3 pl-4", entry.milestoneReached ? "border-foreground" : "border-border")}>
              {entry.milestoneReached ? (
                <span className="bg-foreground text-background mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full" role="img" aria-label="Reached">
                  <Check className="size-3" />
                </span>
              ) : (
                <Circle className="text-muted-foreground mt-0.5 size-5 shrink-0" role="img" aria-label="Not yet" />
              )}
              <span className="flex flex-1 flex-col gap-0.5">
                <span className={cn("text-sm font-medium", !entry.milestoneReached && "text-muted-foreground")}>{entry.label}</span>
                <span className="text-muted-foreground text-xs">{MILESTONE_WHEN[i] ?? ""}</span>
              </span>
              <span className={cn("text-sm", !entry.milestoneReached && "text-muted-foreground")}>{formatINR(entry.amountMock)}</span>
            </li>
          ))}
        </ol>
      </Section>

      {event?.status === "past" && (
        <Button className="self-start" asChild>
          <Link to={`/investor/investments/${investment.id}/report`}>See what it delivered</Link>
        </Button>
      )}
    </div>
  )
}
