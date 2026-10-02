import { Compass } from "lucide-react"
import { Link, useSearchParams } from "react-router"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useData } from "@/lib/db/store"
import { formatDate, formatINR } from "@/lib/format"
import { focusFit } from "@/lib/matching/focus-fit"
import type { EventMode } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"
import { CoverImage } from "@/components/app/CoverImage"

const ALL = "all"

// See docs/Page Specs - Investor.md ("Event discovery / browse") and
// openspec/specs/investor/event-discovery. Events a sponsor can still meaningfully
// back — upcoming, registration open or closed; running events are left out
// (Mitul's call) — ranked by fit to the investor's focus areas. Filters live in the
// URL so Back returns to the same view. Cards open the packages directly.
export function InvestorEventDiscovery() {
  const [params, setParams] = useSearchParams()
  const { userId, investor } = useViewer()
  const { events, investments } = useData()
  const mode = (params.get("mode") as EventMode | null) ?? ALL
  const city = params.get("city") ?? ALL
  const theme = params.get("theme") ?? ALL
  const underservedOnly = params.get("small") === "1"
  const focus = investor?.focusAreas ?? []

  function set(key: string, value: string | undefined) {
    const next = new URLSearchParams(params)
    if (value && value !== ALL) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const sponsorable = events.filter(
    (e) => !e.sponsorshipsHidden && (e.status === "upcoming" || e.status === "registration-open" || e.status === "registration-closed")
  )
  const cities = [...new Set(sponsorable.map((e) => e.city))].sort()
  const themes = [...new Set(sponsorable.map((e) => e.theme))].sort()
  const results = sponsorable
    .filter((e) => mode === ALL || e.mode === mode)
    .filter((e) => city === ALL || e.city === city)
    .filter((e) => theme === ALL || e.theme === theme)
    .filter((e) => !underservedOnly || e.isUnderservedRegion)
    .map((e) => ({ event: e, fit: focusFit(e, focus) }))
    .sort((a, b) => b.fit - a.fit || a.event.dates.start.localeCompare(b.event.dates.start))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Discover events"
        description={focus.length ? `Events you can still back, ranked by fit with ${focus.join(", ")}.` : "Events you can still back, soonest first."}
      />

      <div className="flex flex-wrap items-center gap-2">
        <label className="border-border flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm">
          <Switch checked={underservedOnly} onCheckedChange={(v) => set("small", v ? "1" : undefined)} aria-label="Underserved regions only" />
          Tier-3/4/5 cities only
        </label>
        <Select value={mode} onValueChange={(v) => set("mode", v)}>
          <SelectTrigger className="w-36" aria-label="Mode">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any mode</SelectItem>
            <SelectItem value="offline">In person</SelectItem>
            <SelectItem value="hybrid">Hybrid</SelectItem>
            <SelectItem value="online">Online</SelectItem>
          </SelectContent>
        </Select>
        <Select value={city} onValueChange={(v) => set("city", v)}>
          <SelectTrigger className="w-40" aria-label="City">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any city</SelectItem>
            {cities.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={theme} onValueChange={(v) => set("theme", v)}>
          <SelectTrigger className="w-52" aria-label="Theme">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any theme</SelectItem>
            {themes.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {params.toString() && (
          <Button variant="ghost" size="sm" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
            Clear
          </Button>
        )}
      </div>

      <p className="text-muted-foreground text-sm" aria-live="polite">
        {results.length} {results.length === 1 ? "event" : "events"}
      </p>

      {results.length === 0 ? (
        <EmptyState icon={Compass} title="No events match these filters" description="Try loosening them — new events open every week." />
      ) : (
        <ul className="flex flex-col gap-3">
          {results.map(({ event, fit }) => {
            const mine = investments.find((i) => i.eventId === event.id && i.investorId === userId)
            const sponsors = investments.filter((i) => i.eventId === event.id && i.status === "confirmed").length
            const cheapest = Math.min(...event.sponsorshipTiers.map((t) => t.price))
            return (
              <li key={event.id}>
                <Link
                  to={`/investor/events/${event.id}/sponsor`}
                  className="border-border hover:border-foreground/30 flex gap-4 overflow-hidden rounded-xl border p-3 transition-colors active:translate-y-px"
                >
                  <CoverImage src={event.coverImage} className="bg-muted hidden h-24 w-36 shrink-0 rounded-lg object-cover sm:block" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{event.title}</span>
                      <StatusBadge status={event.status} />
                      {event.isUnderservedRegion && <Badge variant="outline">Tier {event.cityTier} city</Badge>}
                      {fit > 0 && <Badge variant="outline">Matches your focus</Badge>}
                      {mine && <StatusBadge status={mine.status} />}
                    </div>
                    <span className="text-muted-foreground text-sm">
                      {event.city} · {formatDate(event.dates.start)} · {event.registeredParticipantIds.length} of {event.capacity} registered
                    </span>
                    <span className="text-sm">
                      From <span className="font-semibold">{formatINR(cheapest)}</span> · {sponsors} sponsor{sponsors === 1 ? "" : "s"} so far
                    </span>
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
