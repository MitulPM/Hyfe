import { LiveCount } from "@/components/app/LiveCount"
import { radioGroupKeys } from "@/lib/a11y"
import { useState } from "react"
import { Compass } from "lucide-react"
import { Link } from "react-router"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useData } from "@/lib/db/store"
import { formatDate } from "@/lib/format"
import { rankEventsWithFallback, type MatchReason } from "@/lib/matching/rank-events"
import { useViewer } from "@/lib/viewer"
import { CoverImage } from "@/components/app/CoverImage"

const REASON_LABEL: Record<MatchReason, string> = {
  skill: "Matches your skills",
  city: "Near you",
  tier: "In your region",
  online: "Online — open to everyone",
  none: "",
}

type ModeFilter = "all" | "online" | "offline" | "hybrid"

// See docs/Page Specs - Participant.md ("Event feed") and
// openspec/specs/participant/event-feed. Ranked by location and skill (no search
// needed), and each card carries what decides "should I sign up?": dates, the
// deadline, the top prize and whether you're already in.
export function ParticipantEventFeed() {
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all")
  const { userId, user: viewerUser, participant: viewerProfile } = useViewer()
  const { events } = useData()
  if (!viewerUser || !viewerProfile) return <p className="text-muted-foreground">No participant profile.</p>

  const ranked = rankEventsWithFallback(
    { city: viewerUser.city, cityTier: viewerUser.cityTier, skills: viewerProfile.skills },
    events
  ).filter((r) => modeFilter === "all" || r.event.mode === modeFilter)

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title="Events for you" description={`Ranked for ${viewerUser.city} and your skills (${viewerProfile.skills.join(", ")}).`} />

      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Mode" onKeyDown={radioGroupKeys}>
        {(["all", "online", "offline", "hybrid"] as ModeFilter[]).map((mode) => (
          <Button
            key={mode}
            size="sm"
            role="radio"
            aria-checked={modeFilter === mode}
            variant={modeFilter === mode ? "default" : "outline"}
            onClick={() => setModeFilter(mode)}
            className="capitalize"
          >
            {mode}
          </Button>
        ))}
      </div>

      <LiveCount>{`${ranked.length} event${ranked.length === 1 ? "" : "s"} shown`}</LiveCount>
      {ranked.length === 0 ? (
        <EmptyState icon={Compass} title="No events match" description="Try another mode — new events open every week." />
      ) : (
        <ul className="flex flex-col gap-3">
          {ranked.map(({ event, reason }) => {
            const registered = event.registeredParticipantIds.includes(userId)
            return (
              <li key={event.id}>
                <Link
                  to={`/events/${event.id}`}
                  className="border-border hover:border-foreground/30 flex gap-4 overflow-hidden rounded-xl border p-3 transition-colors active:translate-y-px"
                >
                  <CoverImage src={event.coverImage} className="bg-muted hidden h-24 w-36 shrink-0 rounded-lg object-cover sm:block" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{event.title}</span>
                      <StatusBadge status={event.status} />
                      {registered && <Badge variant="outline">Registered</Badge>}
                    </div>
                    <span className="text-muted-foreground text-sm">
                      {event.mode === "online" ? "Online" : event.city} · {formatDate(event.dates.start)} –{" "}
                      {formatDate(event.dates.end)}
                    </span>
                    <span className="text-muted-foreground text-sm">
                      {event.status === "upcoming"
                        ? `Registration opens ${formatDate(event.dates.regOpen)}`
                        : `Registration closes ${formatDate(event.dates.regDeadline)}`}
                      {event.prizes[0] && ` · ${event.prizes[0]}`}
                    </span>
                    {reason !== "none" && <span className="text-xs font-medium">{REASON_LABEL[reason]}</span>}
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
