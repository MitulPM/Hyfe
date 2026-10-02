import { BookOpen } from "lucide-react"
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Link } from "react-router"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { StatBlock } from "@/components/app/StatBlock"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Progress } from "@/components/ui/progress"
import { useData } from "@/lib/db/store"
import { formatDate, formatDateShort, formatINR, statusLabel } from "@/lib/format"
import { getEvent, getUser, type Event } from "@/lib/mock-data"
import { focusFit } from "@/lib/matching/focus-fit"
import { rankEventsWithFallback } from "@/lib/matching/rank-events"
import { PLAYBOOK } from "@/lib/playbook"
import { scoreColor } from "@/lib/score-color"
import { bestHackathon, getRecentTopPerformers } from "@/lib/talent-signals"
import { useViewer } from "@/lib/viewer"
import { useNow } from "@/lib/use-now"

// Cumulative registrations per day, from each registrant's real `registeredAt`.
function registrationSeries(event: Event) {
  const days = new Map<string, number>()
  for (const iso of Object.values(event.registeredAt).sort()) {
    const day = iso.slice(0, 10)
    days.set(day, (days.get(day) ?? 0) + 1)
  }
  let total = 0
  return [...days.entries()].map(([day, count]) => {
    total += count
    return { day: formatDateShort(day), registrations: total }
  })
}

const linkClass = "text-sm font-medium underline-offset-4 hover:underline"
const listClass = "border-border divide-border divide-y rounded-lg border"
const rowLinkClass = "hover:bg-muted/60 flex flex-wrap items-center justify-between gap-3 p-3 text-sm transition-colors"

function ParticipantDashboard() {
  const { userId, user: viewerUser, participant } = useViewer()
  const { events, teams, invites, interviewRequests } = useData()
  const myEvents = events.filter((e) => e.registeredParticipantIds.includes(userId))
  const nextDeadline = events
    .filter((e) => e.status === "registration-open")
    .sort((a, b) => a.dates.regDeadline.localeCompare(b.dates.regDeadline))[0]
  // The team at the viewer's soonest still-active event — teams are per event.
  const activeEvents = myEvents
    .filter((e) => e.status !== "past" && e.status !== "judging")
    .sort((a, b) => a.dates.start.localeCompare(b.dates.start))
  const team = activeEvents
    .map((e) => teams.find((t) => t.eventId === e.id && t.members.some((m) => m.userId === userId)))
    .find(Boolean)
  const unteamedEvent = activeEvents.find(
    (e) => !teams.some((t) => t.eventId === e.id && t.members.some((m) => m.userId === userId))
  )
  const pendingInvites = invites.filter((i) => i.candidateUserId === userId).length
  const pendingInterviews = interviewRequests.filter((r) => r.participantId === userId && r.status === "requested").length
  // Same ranking as the full event feed, so "suggested for you" means one thing.
  const suggested =
    viewerUser && participant
      ? rankEventsWithFallback({ city: viewerUser.city, cityTier: viewerUser.cityTier, skills: participant.skills }, events)
          .filter(({ event }) => !event.registeredParticipantIds.includes(userId))
          .slice(0, 3)
      : []
  const trust = participant?.trustScore.overallScore ?? 0

  return (
    <div className="flex flex-col gap-10">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatBlock
          label="Your team"
          value={team ? team.name : "No team yet"}
          hint={
            team
              ? `${team.members.length} members · ${statusLabel(team.status)}`
              : unteamedEvent
                ? `for ${unteamedEvent.title}`
                : "Register for an event"
          }
          to={
            team
              ? `/participant/my-team?eventId=${team.eventId}`
              : unteamedEvent
                ? `/participant/team-matching?eventId=${unteamedEvent.id}`
                : "/participant/feed"
          }
          emphasis={!team && Boolean(unteamedEvent)}
        />
        <StatBlock
          label="Invites & interviews"
          value={pendingInvites + pendingInterviews}
          hint={`${pendingInvites} team invite${pendingInvites === 1 ? "" : "s"} · ${pendingInterviews} interview${pendingInterviews === 1 ? "" : "s"}`}
          to={pendingInterviews ? "/inbox" : "/participant/my-team"}
          emphasis={pendingInvites + pendingInterviews > 0}
        />
        <StatBlock
          label="Next deadline"
          value={nextDeadline ? formatDateShort(nextDeadline.dates.regDeadline) : "—"}
          hint={nextDeadline?.title ?? "No open registrations"}
          to={nextDeadline ? `/events/${nextDeadline.id}` : undefined}
        />
        <StatBlock
          label="Trust score"
          value={<span style={{ color: scoreColor(trust) }}>{trust}</span>}
          hint="See what backs it"
          to="/participant/trust-score"
        />
      </div>

      <Section title="Suggested for you" actions={<Link to="/participant/feed" className={linkClass}>All events →</Link>}>
        {suggested.length === 0 ? (
          <p className="text-muted-foreground text-sm">No new suggestions right now.</p>
        ) : (
          <ul className={listClass}>
            {suggested.map(({ event }) => (
              <li key={event.id}>
                <Link to={`/events/${event.id}`} className={rowLinkClass}>
                  <span className="font-medium">{event.title}</span>
                  <span className="text-muted-foreground">
                    {event.mode === "online" ? "Online" : event.city} · closes {formatDate(event.dates.regDeadline)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Your events" actions={<Link to="/participant/history" className={linkClass}>History →</Link>}>
        {activeEvents.length === 0 ? (
          <p className="text-muted-foreground text-sm">You're not registered for anything coming up.</p>
        ) : (
          <ul className={listClass}>
            {activeEvents.map((e) => (
              <li key={e.id}>
                <Link to={`/participant/my-team?eventId=${e.id}`} className={rowLinkClass}>
                  <span className="font-medium">{e.title}</span>
                  <StatusBadge status={e.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  )
}

function OrganizerDashboard() {
  const { userId, organizer } = useViewer()
  const { events, investments, teams, playbookDone } = useData()
  const mine = events.filter((e) => e.organizerId === userId).sort((a, b) => a.dates.start.localeCompare(b.dates.start))
  // Feature the soonest event that isn't over.
  const featured = mine.find((e) => e.status !== "past") ?? mine[mine.length - 1]
  const pending = featured ? investments.filter((i) => i.eventId === featured.id && i.status === "interested").length : 0
  const featuredTeams = featured ? teams.filter((t) => t.eventId === featured.id) : []
  const teamed = new Set(featuredTeams.filter((t) => t.status === "complete").flatMap((t) => t.members.map((m) => m.userId)))
  const unteamed = featured ? featured.registeredParticipantIds.filter((id) => !teamed.has(id)).length : 0
  const done = featured ? (playbookDone[featured.id] ?? []).length : 0
  const series = featured ? registrationSeries(featured) : []

  return (
    <div className="flex flex-col gap-10">
      {organizer?.isFirstTimeOrganizer && (
        <Link
          to="/organizer/playbook"
          className="border-primary bg-primary/5 hover:bg-primary/10 flex items-center gap-4 rounded-xl border p-4 transition-colors"
          data-testid="playbook-callout"
        >
          <BookOpen className="size-6 shrink-0" />
          <span className="flex flex-1 flex-col gap-1">
            <span className="font-semibold">First hackathon? Follow the playbook</span>
            <span className="text-muted-foreground text-sm">
              Timeline, budget and sponsor outreach — {done} of {PLAYBOOK.length} steps done.
            </span>
            <Progress value={(done / PLAYBOOK.length) * 100} className="h-1.5 max-w-xs" />
          </span>
        </Link>
      )}

      {!featured ? (
        <Section title="Your events">
          <p className="text-muted-foreground text-sm">
            No events yet.{" "}
            <Link to="/organizer/events/new" className="text-foreground font-medium underline-offset-4 hover:underline">
              Create your first hackathon →
            </Link>
          </p>
        </Section>
      ) : (
        <>
          <Section
            title={featured.title}
            description={`${statusLabel(featured.status)} · kickoff ${formatDate(featured.dates.start)}`}
            actions={
              <Link to={`/organizer/events/${featured.id}`} className={linkClass}>
                Open event →
              </Link>
            }
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatBlock
                label="Registered"
                value={`${featured.registeredParticipantIds.length} / ${featured.capacity}`}
                to={`/organizer/events/${featured.id}/roster`}
              />
              <StatBlock
                label="Not on a full team"
                value={unteamed}
                hint="Auto-group them"
                to={`/organizer/events/${featured.id}/auto-group`}
                emphasis={unteamed > 0}
              />
              <StatBlock
                label="Teams"
                value={featuredTeams.length}
                hint={`${featuredTeams.filter((t) => t.status === "complete").length} complete`}
                to={`/organizer/events/${featured.id}/auto-group`}
              />
              <StatBlock
                label="Sponsor replies due"
                value={pending}
                to={`/organizer/events/${featured.id}/sponsors`}
                emphasis={pending > 0}
              />
            </div>
            {series.length > 0 && (
              <div className="border-border rounded-lg border p-4">
                <p className="text-muted-foreground mb-2 text-xs">Registrations over time</p>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={series}>
                    <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} />
                    <YAxis allowDecimals={false} width={28} tickLine={false} axisLine={false} fontSize={11} />
                    <Tooltip
                      cursor={{ fill: "var(--muted)" }}
                      contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                    />
                    <Bar dataKey="registrations" name="Registered" fill="var(--primary)" radius={4} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Section>

          {mine.length > 1 && (
            <Section title="All your events" actions={<Link to="/organizer/events" className={linkClass}>My events →</Link>}>
              <ul className={listClass}>
                {mine.map((e) => (
                  <li key={e.id}>
                    <Link to={`/organizer/events/${e.id}`} className={rowLinkClass}>
                      <span className="font-medium">{e.title}</span>
                      <StatusBadge status={e.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </>
      )}
    </div>
  )
}

function RecruiterDashboard() {
  const { userId: recruiterId } = useViewer()
  const { participantProfiles, judgeInvitations, shortlists, interviewRequests } = useData()
  const now = useNow()
  // Recency is computed, not just claimed — see recruiter/dashboard-widgets spec.
  const { performers, recent } = getRecentTopPerformers(participantProfiles)
  const invites = judgeInvitations.filter((inv) => inv.recruiterId === recruiterId && inv.status !== "declined")
  const mine = interviewRequests.filter((r) => r.recruiterId === recruiterId)
  const awaiting = mine.filter((r) => r.status === "requested").length
  const scheduled = mine
    .filter((r) => r.status === "scheduled" && r.scheduledAt && new Date(r.scheduledAt).getTime() > now)
    .sort((a, b) => (a.scheduledAt ?? "").localeCompare(b.scheduledAt ?? ""))

  return (
    <div className="flex flex-col gap-10">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatBlock label="Shortlisted" value={(shortlists[recruiterId] ?? []).length} to="/recruiter/shortlist" />
        <StatBlock label="Waiting on candidates" value={awaiting} hint="Interview requests sent" to="/recruiter/interviews" />
        <StatBlock
          label="Upcoming interviews"
          value={scheduled.length}
          hint={scheduled[0]?.scheduledAt ? `Next: ${formatDate(scheduled[0].scheduledAt)}` : undefined}
          to="/recruiter/interviews"
          emphasis={scheduled.length > 0}
        />
      </div>

      <Section
        title={recent ? "Top performers this week" : "Top performers"}
        description={
          recent
            ? "From hackathons that ended in the last 7 days, across every event — ranked by placement, then trust."
            : "No hackathons ended this week, so these are the top by trust score across every event."
        }
        actions={<Link to="/recruiter/talent" className={linkClass}>All talent →</Link>}
      >
        <ul className={listClass}>
          {performers.map((p) => {
            const best = bestHackathon(p)
            return (
              <li key={p.userId}>
                <Link to={`/recruiter/talent/${p.userId}`} className={rowLinkClass}>
                  <span>
                    <span className="font-medium">{getUser(p.userId)?.name}</span>
                    <span className="text-muted-foreground"> · {p.skills.join(", ")}</span>
                  </span>
                  <span className="flex items-center gap-3">
                    {best && <span className="text-muted-foreground">{best.outcome}</span>}
                    <span className="font-medium" style={{ color: scoreColor(p.trustScore.overallScore) }}>
                      Trust {p.trustScore.overallScore}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </Section>

      <Section title="Judging">
        {invites.length === 0 ? (
          <p className="text-muted-foreground text-sm">No judging invitations right now.</p>
        ) : (
          <ul className={listClass}>
            {invites.map((inv) => {
              const event = getEvent(inv.eventId)
              return (
                <li key={inv.eventId}>
                  <Link to={inv.status === "pending" ? "/inbox" : `/recruiter/judging/${inv.eventId}`} className={rowLinkClass}>
                    <span className="font-medium">{event?.title}</span>
                    {inv.status === "pending" ? <StatusBadge status="pending" /> : event && <StatusBadge status={event.status} />}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Section>
    </div>
  )
}

function InvestorDashboard() {
  const { userId: investorId, investor } = useViewer()
  const { events, investments } = useData()
  const mine = investments.filter((i) => i.investorId === investorId)
  const committed = mine.filter((i) => i.status === "confirmed")
  const pending = mine.filter((i) => i.status === "interested")
  const backedEvents = new Set(mine.map((i) => i.eventId))
  const focus = investor?.focusAreas ?? []
  const sponsorable = events.filter(
    (e) =>
      (e.status === "upcoming" || e.status === "registration-open" || e.status === "registration-closed") &&
      !backedEvents.has(e.id)
  )
  const focusMatches = sponsorable.filter((e) => focusFit(e, focus) > 0)
  const matches = (focusMatches.length ? focusMatches : sponsorable.filter((e) => e.isUnderservedRegion)).slice(0, 4)
  const reportsReady = committed.filter((i) => getEvent(i.eventId)?.status === "past")
  const sum = (list: typeof mine) => list.reduce((n, i) => n + i.amountMock, 0)

  return (
    <div className="flex flex-col gap-10">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatBlock
          label="Committed"
          value={formatINR(sum(committed))}
          hint={`${committed.length} confirmed sponsorship${committed.length === 1 ? "" : "s"}`}
          to="/investor/portfolio"
        />
        <StatBlock label="Pending" value={formatINR(sum(pending))} hint="Waiting on organizers" to="/investor/portfolio" />
        <StatBlock label="Reports ready" value={reportsReady.length} to="/investor/portfolio" emphasis={reportsReady.length > 0} />
      </div>

      <Section
        title={focusMatches.length ? "Matches your focus areas" : "Underserved-region events"}
        description={
          focusMatches.length
            ? `Open events in ${focus.join(", ")} you haven't backed yet.`
            : "Nothing open in your focus areas right now — these are open events in tier-3/4/5 cities."
        }
        actions={<Link to="/investor/discover" className={linkClass}>Discover →</Link>}
      >
        {matches.length === 0 ? (
          <p className="text-muted-foreground text-sm">No open events to back right now.</p>
        ) : (
          <ul className={listClass}>
            {matches.map((event) => (
              <li key={event.id}>
                <Link to={`/investor/events/${event.id}/sponsor`} className={rowLinkClass}>
                  <span className="font-medium">{event.title}</span>
                  <span className="text-muted-foreground">
                    {event.city} · from {formatINR(Math.min(...event.sponsorshipTiers.map((t) => t.price)))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {mine.length > 0 && (
        <Section title="Your sponsorships">
          <ul className={listClass}>
            {mine.map((i) => {
              const event = getEvent(i.eventId)
              const to =
                i.status === "confirmed"
                  ? event?.status === "past"
                    ? `/investor/investments/${i.id}/report`
                    : `/investor/investments/${i.id}`
                  : `/investor/events/${i.eventId}/sponsor`
              return (
                <li key={i.id}>
                  <Link to={to} className={rowLinkClass}>
                    <span>
                      <span className="font-medium">{event?.title}</span>
                      <span className="text-muted-foreground"> · {i.tier}</span>
                    </span>
                    <StatusBadge status={i.status} />
                  </Link>
                </li>
              )
            })}
          </ul>
        </Section>
      )}
    </div>
  )
}

const HOME_COPY = {
  participant: "Your teams, invites and the events worth your weekend.",
  organizer: "What needs you today across your events.",
  recruiter: "Your pipeline and who's performing across every hackathon.",
  investor: "What you've committed, what's pending, and what's worth backing next.",
}

// See docs/Page Specs - Common.md ("Home / dashboard shell") — one page,
// role-aware content, proving one platform rather than four apps.
export function Dashboard() {
  const { role, user } = useViewer()
  const firstName = user?.name.split(" ")[0]

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={`Hi${firstName ? `, ${firstName}` : ""}`} documentTitle="Home" description={HOME_COPY[role ?? "participant"]} />
      {role === "participant" && <ParticipantDashboard />}
      {role === "organizer" && <OrganizerDashboard />}
      {role === "recruiter" && <RecruiterDashboard />}
      {role === "investor" && <InvestorDashboard />}
    </div>
  )
}
