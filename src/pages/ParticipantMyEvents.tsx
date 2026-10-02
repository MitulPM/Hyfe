import { CalendarDays } from "lucide-react"
import { Link, Navigate, useSearchParams } from "react-router"
import { EmptyState } from "@/components/app/EmptyState"
import { ListRow, listClass } from "@/components/app/ListRow"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Button } from "@/components/ui/button"
import { useData } from "@/lib/db/store"
import { formatDate } from "@/lib/format"
import { journeyContext, milestones, nextAction } from "@/lib/journey"
import { useViewer } from "@/lib/viewer"

// My events (p4-04): every event the participant is in, upcoming first, each with
// where they are and what's next, opening its journey page.
export function ParticipantMyEvents() {
  const { userId } = useViewer()
  const data = useData()
  const mine = data.events.filter(
    (e) => e.registeredParticipantIds.includes(userId) || data.teams.some((t) => t.eventId === e.id && t.members.some((m) => m.userId === userId))
  )
  const active = mine.filter((e) => e.status !== "past").sort((a, b) => a.dates.start.localeCompare(b.dates.start))
  const past = mine.filter((e) => e.status === "past").sort((a, b) => b.dates.start.localeCompare(a.dates.start))

  const row = (eventId: string) => {
    const ctx = journeyContext(data, eventId, userId)!
    const current = milestones(ctx).find((m) => m.state === "current")
    const next = nextAction(data, ctx, userId)
    return (
      <li key={eventId}>
        <ListRow to={`/participant/events/${eventId}`}>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{ctx.event.title}</span>
              <StatusBadge status={ctx.event.status} />
            </span>
            <span className="text-muted-foreground">
              {formatDate(ctx.event.dates.start)} · {ctx.team ? ctx.team.name : "No team"}
              {current && ` · ${current.label}`}
            </span>
          </span>
          <span className="text-muted-foreground shrink-0 text-xs">{next.label} →</span>
        </ListRow>
      </li>
    )
  }

  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <PageHeader title="My events" description="Each event you're in, with your team, project and what's next." />
      {mine.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="You're not in any events yet"
          description="Find one near you or online — registering takes a click."
          action={
            <Button asChild>
              <Link to="/participant/feed">Browse events</Link>
            </Button>
          }
        />
      ) : (
        <>
          {active.length > 0 && (
            <Section title="Coming up and in progress">
              <ul className={listClass}>{active.map((e) => row(e.id))}</ul>
            </Section>
          )}
          {past.length > 0 && (
            <Section title="Past">
              <ul className={listClass}>{past.map((e) => row(e.id))}</ul>
            </Section>
          )}
        </>
      )}
    </div>
  )
}

// /participant/my-team?eventId= now lives on the journey page's Team section (p4-16).
export function LegacyMyTeamRedirect() {
  const [params] = useSearchParams()
  const eventId = params.get("eventId")
  return <Navigate to={eventId ? `/participant/events/${eventId}#team` : "/participant/events"} replace />
}
