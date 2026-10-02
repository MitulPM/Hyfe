import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Lock } from "lucide-react"
import { Link, useParams } from "react-router"
import { Section } from "@/components/app/Section"
import { StatBlock } from "@/components/app/StatBlock"
import { useData } from "@/lib/db/store"
import { formatDate } from "@/lib/format"
import { getEvent } from "@/lib/mock-data"
import { judgesWhoScored } from "@/lib/rules/leaderboard"
import { groupStatus, teamHealth, visibleGroups, wrapUpLocked } from "@/lib/workspace"
import { ListRow } from "@/components/app/ListRow"

const DAY_MS = 86_400_000

function registrationLabel(event: NonNullable<ReturnType<typeof getEvent>>): { value: string; hint: string } {
  const now = Date.now()
  if (event.status === "upcoming") {
    const days = Math.ceil((new Date(event.dates.regOpen).getTime() - now) / DAY_MS)
    return { value: `Opens in ${days}d`, hint: formatDate(event.dates.regOpen) }
  }
  if (event.status === "registration-open") {
    const days = Math.ceil((new Date(event.dates.regDeadline).getTime() - now) / DAY_MS)
    return { value: days <= 0 ? "Closes today" : `${days}d left`, hint: `Closes ${formatDate(event.dates.regDeadline)}` }
  }
  return { value: "Closed", hint: `Closed ${formatDate(event.dates.regDeadline)}` }
}

// The workspace overview (p3-01, p3-02): status first (in the layout header), then
// what needs the organizer, then the event's tools with a one-line status each,
// then the numbers — every one derived from the event's own records.
export function OrganizerEventDashboard() {
  const { id } = useParams()
  const data = useData()
  const { investments, judging, teams, broadcastItems } = data
  const event = id ? getEvent(id) : undefined
  if (!event) return <p className="text-muted-foreground">Event not found.</p>

  const eventTeams = teams.filter((t) => t.eventId === event.id)
  const teamedIds = new Set(eventTeams.filter((t) => t.status === "complete").flatMap((t) => t.members.map((m) => m.userId)))
  const forming = eventTeams.filter((t) => t.status === "forming").length
  const registered = event.registeredParticipantIds.length
  const teamed = event.registeredParticipantIds.filter((uid) => teamedIds.has(uid)).length
  const unteamed = registered - teamed
  const openSeats = Math.max(0, event.capacity - registered)
  const sponsorships = investments.filter((i) => i.eventId === event.id)
  const confirmed = sponsorships.filter((i) => i.status === "confirmed").length
  const pending = sponsorships.filter((i) => i.status === "interested").length
  const scores = judging.scores[event.id] ?? {}
  const scored = event.teams.filter((teamId) => judgesWhoScored(teamId, scores).length > 0).length
  const published = judging.published[event.id] ?? false
  const posts = broadcastItems.filter((b) => b.eventId === event.id).length
  const reg = registrationLabel(event)
  const base = `/organizer/events/${event.id}`

  // What needs the organizer next, most urgent first.
  const next: { label: string; to: string }[] = []
  const health = teamHealth(data, event)
  const sponsorsOn = !event.sponsorshipsHidden
  if (health.belowMin.length > 0)
    next.push({ label: `${health.belowMin.length} team${health.belowMin.length === 1 ? " is" : "s are"} below the minimum size of ${event.teamSize.min}`, to: `${base}/people/teams` })
  if (health.unteamedNearDeadline.length > 0)
    next.push({ label: `${health.unteamedNearDeadline.length} registrants have no full team and registration closes ${formatDate(health.closesAt!)}`, to: `${base}/people` })
  if (sponsorsOn && pending > 0) next.push({ label: `Reply to ${pending} sponsor${pending === 1 ? "" : "s"} waiting on you`, to: `${base}/sponsorships` })
  if ((event.status === "registration-open" || event.status === "registration-closed") && unteamed > 0)
    next.push({ label: `Place ${unteamed} people who don't have a full team yet`, to: `${base}/people/teams` })
  if (posts === 0 && event.status !== "upcoming") next.push({ label: "Post your first update to registrants", to: `${base}/communication` })
  if (event.judgingEnabled && event.status === "judging" && !published)
    next.push({
      label: scored < event.teams.length ? `Score ${event.teams.length - scored} more teams` : "Publish the results",
      to: `${base}/judging`,
    })
  if (event.status === "past") next.push({ label: "Share the report with your sponsors", to: `${base}/wrap-up` })
  if (sponsorsOn && confirmed === 0 && event.status !== "past") next.push({ label: "Share your investor link to land a first sponsor", to: `${base}/sponsorships` })

  const composition = [
    { label: "On a full team", value: teamed, color: "var(--primary)" },
    { label: "Not yet", value: unteamed, color: "var(--foreground)" },
    { label: "Open seats", value: openSeats, color: "var(--muted-foreground)" },
  ]

  return (
    <div className="flex flex-col gap-10">
      <Section title="Needs your attention">
        {next.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nothing needs you on this event right now.</p>
        ) : (
          <ul className="border-border divide-border divide-y rounded-lg border" data-testid="attention">
            {next.slice(0, 4).map((item, i) => (
              <li key={item.label}>
                <ListRow to={item.to}>
                  <span className={i === 0 ? "font-medium" : undefined}>{item.label}</span>
                </ListRow>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Event tools">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleGroups(event).map((group) => {
            const locked = group.key === "wrap-up" && wrapUpLocked(event)
            return (
              <li key={group.key}>
                <Link
                  to={`${base}/${group.pages[0].path}`}
                  className="border-border hover:border-foreground/30 hover:bg-muted/40 flex h-full flex-col gap-1 rounded-lg border p-4 transition-colors"
                >
                  <span className="flex items-center gap-1.5 text-sm font-medium">
                    {group.label}
                    {locked && <Lock className="text-muted-foreground size-3.5" aria-label="Locked" />}
                  </span>
                  <span className="text-muted-foreground text-xs">{group.blurb}</span>
                  <span className="mt-2 text-sm">{groupStatus(data, event, group.key)}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </Section>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatBlock label="Registered" value={`${registered} / ${event.capacity}`} hint={`${openSeats} seats open`} to={`${base}/people`} />
        <StatBlock label="On a full team" value={teamed} hint={`${eventTeams.length} teams · ${forming} still forming`} to={`${base}/people/teams`} />
        <StatBlock label="Registration" value={reg.value} hint={reg.hint} />
        {sponsorsOn && (
          <StatBlock label="Sponsors" value={`${confirmed} confirmed`} hint={`${pending} awaiting your reply`} to={`${base}/sponsorships`} emphasis={pending > 0} />
        )}
      </div>

      <Section title="Who's in" description="Everyone registered, by whether they're on a team that has reached the minimum size.">
        {registered === 0 ? (
          <p className="text-muted-foreground text-sm">
            {event.status === "upcoming"
              ? `No registrations yet — registration opens ${formatDate(event.dates.regOpen)}.`
              : "No registrations yet. Share the event page to start filling seats."}
          </p>
        ) : (
          <div className="border-border rounded-lg border p-4">
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={composition} layout="vertical" margin={{ left: 8 }}>
                <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} />
                <YAxis type="category" dataKey="label" width={100} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip
                  cursor={{ fill: "var(--muted)" }}
                  contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="value" name="People" radius={4}>
                  {composition.map((entry) => (
                    <Cell key={entry.label} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Section>

    </div>
  )
}
