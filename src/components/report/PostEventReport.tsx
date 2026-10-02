import { Crown } from "lucide-react"
import { Link } from "react-router"
import { cn } from "cn"
import { Section } from "@/components/app/Section"
import { StatBlock } from "@/components/app/StatBlock"
import { useData } from "@/lib/db/store"
import { formatINR } from "@/lib/format"
import { getUser } from "@/lib/mock-data"
import { eventReport } from "@/lib/report"

interface PostEventReportProps {
  eventId: string
  // The sponsor-facing framing: aggregates only, no participant contact details.
  sponsorView: boolean
  // When set, the report adds this sponsor's own figures (the investor's ROI view).
  investmentId?: string
}

// The post-event report body, shared by the organizer's report, the public sponsor
// link (/events/:id/report) and the investor's ROI page — one model, one set of
// numbers (src/lib/report.ts). See openspec/specs/organizer/post-event-report.
export function PostEventReport({ eventId, sponsorView, investmentId }: PostEventReportProps) {
  const data = useData()
  const report = eventReport(eventId, data)
  if (!report) return <p className="text-muted-foreground">Event not found.</p>
  const { event } = report

  if (event.status !== "past") {
    return (
      <p className="border-border text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
        The report for {event.title} becomes available once the event is over and results are in.
      </p>
    )
  }

  const investment = investmentId ? report.confirmed.find((i) => i.id === investmentId) : undefined
  const leads = report.talentLeads.length
  const fill = Math.round((report.registered / Math.max(1, report.capacity)) * 100)
  const smallShare = report.registered ? Math.round((report.fromSmallCities / report.registered) * 100) : 0

  return (
    <div className="flex flex-col gap-10 print:gap-6">
      {investment && (
        <Section title="Your sponsorship">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatBlock label="Package" value={investment.tier} hint={formatINR(investment.amountMock)} />
            <StatBlock label="Cost per builder reached" value={report.registered ? formatINR(Math.round(investment.amountMock / report.registered)) : "—"} />
            <StatBlock label="Cost per talent lead" value={leads ? formatINR(Math.round(investment.amountMock / leads)) : "—"} hint="Finalists or better" emphasis />
          </div>
        </Section>
      )}

      <Section title="Reach" description="Who the event put your name in front of.">
        <div className="grid gap-3 sm:grid-cols-3">
          <StatBlock label="Builders registered" value={report.registered} hint={sponsorView ? undefined : `${fill}% of ${report.capacity} capacity`} />
          <StatBlock label="From tier-3+ cities" value={`${smallShare}%`} hint={`${report.fromSmallCities} builders`} emphasis={smallShare >= 30} />
          <StatBlock
            label="Logo impressions"
            value={report.estimatedImpressions > 0 ? report.estimatedImpressions.toLocaleString("en-IN") : "—"}
            hint={report.estimatedImpressions > 0 ? "Estimate, organizer-reported" : "Not reported"}
          />
        </div>
        {report.topSkills.length > 0 && (
          <p className="text-muted-foreground text-sm">Skills in the room: {report.topSkills.map(([s, n]) => `${s} (${n})`).join(" · ")}</p>
        )}
      </Section>

      <Section title="Engagement" description="How much building actually happened.">
        <div className="grid gap-3 sm:grid-cols-3">
          <StatBlock label="Teams" value={report.teams} hint={`${report.autoGrouped} grouped by the organizer`} />
          <StatBlock label="Projects shipped" value={report.projects.length} hint="Published on Hyfe" />
          <StatBlock label="Updates posted" value={report.updatesPosted} hint="To the event feed" />
        </div>
      </Section>

      <Section title="Talent discovery" description="Builders who placed as a finalist or better — the people a sponsor came to meet.">
        {leads === 0 ? (
          <p className="text-muted-foreground text-sm">No placements recorded.</p>
        ) : (
          <p className="text-sm">
            <span className="text-2xl font-semibold tracking-tight">{leads}</span>{" "}
            <span className="text-muted-foreground">
              {sponsorView
                ? "builders — browse them in the talent directory."
                : `builders: ${report.talentLeads.slice(0, 6).map((p) => getUser(p.userId)?.name).join(", ")}${leads > 6 ? "…" : ""}`}
            </span>
          </p>
        )}
      </Section>

      <Section title="Outcomes" description="What the teams built, and how judges ranked them.">
        {report.podium.length === 0 ? (
          <p className="text-muted-foreground text-sm">{event.judgingEnabled ? "Results weren't published for this event." : "This event didn't run judging."}</p>
        ) : (
          <ol className="border-border divide-border divide-y rounded-lg border" data-testid="report-top-three">
            {report.podium.map((entry) => {
              const team = data.teams.find((t) => t.id === entry.teamId)
              const project = report.projects.find((p) => p.teamId === entry.teamId)
              return (
                <li key={entry.teamId} className={cn("flex flex-wrap items-center justify-between gap-3 p-3 text-sm", entry.rank === 1 && "bg-primary/10")}>
                  <span className="flex items-center gap-2">
                    <span className="text-muted-foreground w-6 font-mono">#{entry.rank}</span>
                    {entry.rank === 1 && <Crown className="size-4" />}
                    <span className="font-medium">{team?.name}</span>
                    {project && (
                      <Link to={`/projects/${project.id}`} className="text-muted-foreground hover:text-foreground hover:underline">
                        · {project.title}
                      </Link>
                    )}
                  </span>
                  <span className="font-semibold">{entry.score}</span>
                </li>
              )
            })}
          </ol>
        )}
      </Section>

      {!sponsorView && (
        <Section title="Sponsors">
          {report.confirmed.length === 0 ? (
            <p className="text-muted-foreground text-sm">No confirmed sponsors for this event.</p>
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {report.confirmed.map((i) => (
                <li key={i.id}>
                  {data.investorProfiles.find((p) => p.userId === i.investorId)?.firmName} · {i.tier} · {formatINR(i.amountMock)}
                </li>
              ))}
            </ul>
          )}
          <p className="text-muted-foreground text-sm">{report.updatesPosted} updates posted to the event feed.</p>
        </Section>
      )}
      <Section title="How these are measured">
        <dl className="text-muted-foreground grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
          <dt className="text-foreground font-medium">Builders registered</dt>
          <dd>People who registered on Hyfe. Hyfe doesn't record check-ins, so this isn't attendance.</dd>
          <dt className="text-foreground font-medium">Tier-3+ cities</dt>
          <dd>From each builder's home city, using India's city-tier classification.</dd>
          <dt className="text-foreground font-medium">Logo impressions</dt>
          <dd>An estimate the organizer reports. Hyfe can't measure it, so it's never added to other numbers.</dd>
          <dt className="text-foreground font-medium">Projects shipped</dt>
          <dd>Team projects published on Hyfe; drafts and unpublished submissions aren't counted.</dd>
          <dt className="text-foreground font-medium">Talent leads</dt>
          <dd>Builders whose team placed as finalist, runner-up or winner here. Hiring outcomes aren't tracked.</dd>
          <dt className="text-foreground font-medium">Outcomes</dt>
          <dd>The published leaderboard: each team's average score across judges.</dd>
        </dl>
      </Section>
    </div>
  )
}
