import { CalendarDays, MapPin, Trophy, Users } from "lucide-react"
import { Link, useParams } from "react-router"
import { toast } from "sonner"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { StatBlock } from "@/components/app/StatBlock"
import { StatusBadge } from "@/components/app/StatusBadge"
import { BroadcastFeedItem } from "@/components/broadcast/BroadcastFeedItem"
import { PublicLeaderboard } from "@/components/judging/JudgingPanel"
import { Button } from "@/components/ui/button"
import { registerForEvent } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { getEventActions } from "@/lib/event-actions"
import { formatDate, formatDateTime } from "@/lib/format"
import { getEvent } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"
import { CoverImage } from "@/components/app/CoverImage"
import { useNow } from "@/lib/use-now"

// See docs/Page Specs - Common.md ("Event detail"): the most-shared page — every
// role lands here with a different action bar, and a signed-out visitor (from the
// Landing page) gets a read-only view with a way in.
export function EventDetail() {
  const { id } = useParams()
  const { role: activeRole, userId: viewerId } = useViewer()
  const { teams, broadcastItems, events, participantProfiles, organizerProfiles, users } = useData()
  const event = id ? getEvent(id) : undefined
  const now = useNow()

  if (!event) {
    return (
      <EmptyState
        title="Event not found"
        description="It may have been removed, or the link is wrong."
        action={
          <Button variant="outline" asChild>
            <Link to="/search">Search events</Link>
          </Button>
        }
      />
    )
  }

  const registered = event.registeredParticipantIds.length
  const isRegistered = event.registeredParticipantIds.includes(viewerId)
  const isOnTeamForEvent = teams.some((t) => t.eventId === event.id && t.members.some((m) => m.userId === viewerId))
  const isOwningOrganizer = activeRole === "organizer" && event.organizerId === viewerId
  const canSeeBroadcastPreview = (activeRole === "participant" && isRegistered) || isOwningOrganizer
  const eventBroadcasts = broadcastItems
    .filter((b) => b.eventId === event.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3)
  const organizer = organizerProfiles.find((o) => o.userId === event.organizerId)
  const actions = getEventActions(activeRole, event, viewerId, isOnTeamForEvent, isRegistered)

  // For sponsors deciding whether to back the event (Features.md: "expected reach,
  // past attendance, audience profile") — all derived from registrations.
  const registrants = participantProfiles.filter((p) => event.registeredParticipantIds.includes(p.userId))
  const skillCounts = new Map<string, number>()
  registrants.forEach((p) => p.skills.forEach((s) => skillCounts.set(s, (skillCounts.get(s) ?? 0) + 1)))
  const topSkills = [...skillCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)
  const fromSmallCities = event.registeredParticipantIds.filter(
    (uid) => (users.find((u) => u.id === uid)?.cityTier ?? 1) >= 3
  ).length
  const organizerPast = events.filter((e) => e.organizerId === event.organizerId && e.status === "past")

  function handleAction(item: (typeof actions)[number]) {
    if (item.action !== "register") return
    const result = registerForEvent(event!.id, viewerId)
    if (result.ok) toast.success(`You're registered for ${event!.title}. Next: find your teammates.`)
    else toast.error(result.reason)
  }

  const timeline = [
    { label: "Registration opens", at: event.dates.regOpen },
    { label: "Registration closes", at: event.dates.regDeadline },
    { label: "Kickoff", at: event.dates.start },
    { label: "Ends", at: event.dates.end },
  ]

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-5">
        <CoverImage src={event.coverImage} className="bg-muted h-48 w-full rounded-xl object-cover sm:h-60" />
        <PageHeader
          title={event.title}
          description={
            <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <StatusBadge status={event.status} />
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" /> {event.mode === "online" ? "Online" : `${event.city} · ${event.mode}`}
              </span>
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3.5" /> {formatDate(event.dates.start)} – {formatDate(event.dates.end)}
              </span>
              {event.isUnderservedRegion && <span>Tier-{event.cityTier} city</span>}
            </span>
          }
        />
      </div>

      {!activeRole ? (
        <div className="border-border bg-background/95 sticky top-2 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 backdrop-blur">
          <span className="text-sm">Sign in to register, sponsor, or judge.</span>
          <Button asChild>
            <Link to="/start">Enter Hyfe</Link>
          </Button>
        </div>
      ) : (
        actions.length > 0 && (
          <div className="border-border bg-background/95 sticky top-16 z-10 flex flex-wrap gap-2 rounded-xl border p-3 backdrop-blur">
            {actions.map((item) =>
              item.to ? (
                <Button key={item.label} asChild>
                  <Link to={item.to}>{item.label}</Link>
                </Button>
              ) : (
                <Button key={item.label} disabled={item.disabled} onClick={() => handleAction(item)}>
                  {item.label}
                </Button>
              )
            )}
            {isRegistered && !isOnTeamForEvent && <span className="text-muted-foreground self-center text-sm">You're registered.</span>}
          </div>
        )
      )}

      {/* Main column plus a side rail on wide screens (ux-17): the facts people
          glance at (numbers, dates) sit beside the content they read. */}
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-10">

      <Section title="About">
        <p className="text-sm leading-relaxed">{event.description}</p>
        {organizer && (
          <p className="text-muted-foreground text-sm">
            Organized by{" "}
            <Link to={`/profile/${organizer.userId}`} className="text-foreground underline-offset-4 hover:underline">
              {organizer.orgName}
            </Link>
          </p>
        )}
      </Section>

      <Section title="Rules & prizes">
        <p className="text-muted-foreground text-sm">{event.rules}</p>
        <ul className="flex flex-col gap-1.5 text-sm">
          {event.prizes.map((prize) => (
            <li key={prize} className="flex items-center gap-2">
              <Trophy className="text-muted-foreground size-4" /> {prize}
            </li>
          ))}
        </ul>
      </Section>

      <PublicLeaderboard event={event} />

      {activeRole === "investor" && (
        <Section title="Audience" description="Who a sponsor reaches here, from this event's registrations.">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatBlock label="Builders registered" value={registered} />
            <StatBlock
              label="From tier-3+ cities"
              value={registered ? `${Math.round((fromSmallCities / registered) * 100)}%` : "—"}
              hint={`${fromSmallCities} of ${registered} builders`}
            />
            <StatBlock
              label="Organizer's past events"
              value={organizerPast.length}
              hint={organizerPast.length ? `${organizerPast.reduce((n, e) => n + e.registeredParticipantIds.length, 0)} builders registered across them` : "First event"}
            />
          </div>
          {topSkills.length > 0 && (
            <p className="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
              <Users className="size-4" /> Top skills:{" "}
              {topSkills.map(([skill, n]) => `${skill} (${n})`).join(" · ")}
            </p>
          )}
        </Section>
      )}

      {event.sponsors.length > 0 && (
        <Section title="Sponsors">
          <ul className="flex flex-wrap gap-3">
            {event.sponsors.map((sponsor) => (
              <li key={sponsor.name} className="border-border flex items-center gap-3 rounded-lg border p-3 pr-4">
                <img src={sponsor.logo} alt="" className="bg-muted size-9 rounded-md" />
                <span className="flex flex-col">
                  <span className="text-sm font-medium">{sponsor.name}</span>
                  <span className="text-muted-foreground text-xs">{sponsor.tier}</span>
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {canSeeBroadcastPreview && (
        <Section
          title="Latest updates"
          actions={
            <Link
              to={isOwningOrganizer ? `/organizer/events/${event.id}/communication` : `/participant/events/${event.id}#updates`}
              className="text-sm underline-offset-4 hover:underline"
            >
              {isOwningOrganizer ? "Open the feed composer →" : "View full feed →"}
            </Link>
          }
        >
          {eventBroadcasts.length === 0 ? (
            <p className="text-muted-foreground text-sm">Nothing posted yet.</p>
          ) : (
            eventBroadcasts.map((item) => <BroadcastFeedItem key={item.id} item={item} viewerUserId={viewerId} />)
          )}
        </Section>
      )}
        </div>
        <aside className="flex flex-col gap-10 xl:sticky xl:top-20 xl:self-start">
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
        <StatBlock label="Registered" value={`${registered} / ${event.capacity}`} hint={`${Math.max(0, event.capacity - registered)} seats left`} />
        <StatBlock label="Team size" value={`${event.teamSize.min}–${event.teamSize.max}`} hint={`${event.teams.length} teams so far`} />
        <StatBlock label="Theme" value={<span className="text-lg">{event.theme}</span>} />
      </div>

      <Section title="Timeline">
        <ol className="flex flex-col gap-0">
          {timeline.map((step) => {
            const done = new Date(step.at).getTime() <= now
            return (
              <li key={step.label} className="border-border flex items-center gap-3 border-l-2 py-2 pl-4 text-sm">
                <span className={done ? "text-muted-foreground line-through decoration-1" : "font-medium"}>{step.label}</span>
                <span className="text-muted-foreground ml-auto">{formatDateTime(step.at)}</span>
              </li>
            )
          })}
        </ol>
      </Section>
        </aside>
      </div>
    </div>
  )
}
