import { PieChart } from "lucide-react"
import { Link } from "react-router"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { StatBlock } from "@/components/app/StatBlock"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Button } from "@/components/ui/button"
import { useData } from "@/lib/db/store"
import { formatDate, formatINR } from "@/lib/format"
import { getEvent, type Investment } from "@/lib/mock-data"
import { eventReport } from "@/lib/report"
import { useViewer } from "@/lib/viewer"

// See docs/Page Specs - Investor.md ("Portfolio view") and
// openspec/specs/investor/portfolio-view. Committed money and pending interest are
// never added together; declined interest stays visible. The impact line is the
// reason this persona is here: builders reached, and how many in tier-3+ cities.
export function InvestorPortfolioView() {
  const { userId } = useViewer()
  const data = useData()
  const mine = data.investments.filter((i) => i.investorId === userId)

  if (mine.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Portfolio" />
        <EmptyState
          icon={PieChart}
          title="You haven't backed any events yet"
          description="Find a hackathon worth backing — especially in the cities the walled networks miss."
          action={
            <Button asChild>
              <Link to="/investor/discover">Discover events</Link>
            </Button>
          }
        />
      </div>
    )
  }

  const committed = mine.filter((i) => i.status === "confirmed")
  const pending = mine.filter((i) => i.status === "interested")
  const declined = mine.filter((i) => i.status === "declined")
  const sum = (list: Investment[]) => list.reduce((n, i) => n + i.amountMock, 0)
  const reports = committed.map((i) => eventReport(i.eventId, data)).filter((r) => r !== undefined)
  const reached = reports.reduce((n, r) => n + r.registered, 0)
  const smallCity = reports.reduce((n, r) => n + r.fromSmallCities, 0)

  const groups: { title: string; list: Investment[] }[] = [
    { title: "Committed", list: committed },
    { title: "Pending — waiting on the organizer", list: pending },
    { title: "Declined", list: declined },
  ]

  return (
    <div className="flex max-w-4xl flex-col gap-10">
      <PageHeader title="Portfolio" description="Every event you've backed or asked to back." />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatBlock label="Committed" value={formatINR(sum(committed))} hint={`${committed.length} sponsorship${committed.length === 1 ? "" : "s"}`} />
        <StatBlock label="Pending" value={formatINR(sum(pending))} hint={`${pending.length} awaiting a reply`} />
        <StatBlock label="Builders reached" value={reached} hint="Registered at events you back" />
        <StatBlock label="In tier-3+ cities" value={smallCity} hint={reached ? `${Math.round((smallCity / reached) * 100)}% of them` : undefined} emphasis={smallCity > 0} />
      </div>

      {groups
        .filter((g) => g.list.length > 0)
        .map((g) => (
          <Section key={g.title} title={g.title}>
            <ul className="border-border divide-border divide-y rounded-lg border">
              {g.list.map((investment) => {
                const event = getEvent(investment.eventId)
                const to =
                  investment.status === "confirmed"
                    ? event?.status === "past"
                      ? `/investor/investments/${investment.id}/report`
                      : `/investor/investments/${investment.id}`
                    : `/investor/events/${investment.eventId}/sponsor`
                return (
                  <li key={investment.id}>
                    <Link to={to} className="hover:bg-muted/60 flex flex-wrap items-center justify-between gap-3 p-3 text-sm transition-colors">
                      <span className="flex min-w-0 flex-col">
                        <span className="font-medium">{event?.title ?? "Unknown event"}</span>
                        <span className="text-muted-foreground">
                          {event?.city} · {event && formatDate(event.dates.start)} · {investment.tier}
                        </span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="font-medium">{formatINR(investment.amountMock)}</span>
                        <StatusBadge status={investment.status} />
                        {investment.status === "confirmed" && event?.status === "past" && (
                          <span className="text-xs font-medium underline-offset-4">Report ready</span>
                        )}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </Section>
        ))}
    </div>
  )
}
