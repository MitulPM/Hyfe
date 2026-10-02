import { radioGroupKeys } from "@/lib/a11y"
import { CandidateDrawer, useCandidateDrawer } from "@/components/recruiter/CandidateDrawer"
import { visibilityOf } from "@/lib/visibility"
import { useState } from "react"
import { Mail, SlidersHorizontal, Star, Users } from "lucide-react"
import { Link, useSearchParams } from "react-router"
import { toast } from "sonner"
import { ChipSelect } from "@/components/app/ChipSelect"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { toggleShortlist } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { hasActiveTalentFilters, parseTalentFilters, resolveTalent, scoreRangeError } from "@/lib/filter-talent"
import { getEvent, getUser } from "@/lib/mock-data"
import { SKILLS } from "@/lib/mock-data/pools"
import { scoreColor } from "@/lib/score-color"
import { bestHackathon } from "@/lib/talent-signals"
import { useViewer } from "@/lib/viewer"

const ANY = "any"

// See openspec/specs/recruiter/talent-directory. Deliberately cross-event: every
// builder on Hyfe is in scope, not just people from events the recruiter's company
// sponsored. Filter state lives in the URL, so the mass-message composer re-derives
// the identical set and a search can be bookmarked or shared.
export function RecruiterTalentDirectory() {
  const drawer = useCandidateDrawer()
  const [searchParams, setSearchParams] = useSearchParams()
  const { userId: recruiterId } = useViewer()
  const { participantProfiles, users, events, shortlists } = useData()
  const [filtersOpen, setFiltersOpen] = useState(false)
  // Paging keeps the list scannable (ux-15); it resets when the query changes.
  const PAGE = 20
  const [shownFor, setShownFor] = useState({ key: "", count: PAGE })
  const filters = parseTalentFilters(searchParams)
  const rangeError = scoreRangeError(filters)
  const results = rangeError ? [] : resolveTalent(participantProfiles, filters)
  const filtered = hasActiveTalentFilters(filters)
  // The open drawer isn't part of the search: it mustn't reset paging or reach the composer.
  const queryString = (() => {
    const q = new URLSearchParams(searchParams)
    q.delete("candidate")
    return q.toString()
  })()
  const shown = shownFor.key === queryString ? shownFor.count : PAGE
  const shortlist = shortlists[recruiterId] ?? []

  // Option lists come from live data, so people and events added this session appear.
  const cities = [...new Set(participantProfiles.map((p) => users.find((u) => u.id === p.userId)?.city).filter(Boolean))].sort() as string[]
  const eventIds = new Set(participantProfiles.flatMap((p) => p.pastHackathons.map((h) => h.eventId)))
  const eventOptions = events.filter((e) => eventIds.has(e.id)).sort((a, b) => b.dates.start.localeCompare(a.dates.start))

  function update(mutate: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(searchParams)
    mutate(next)
    setSearchParams(next, { replace: true })
  }
  const setParam = (key: string, value: string | undefined) => update((next) => (value ? next.set(key, value) : next.delete(key)))

  function onShortlist(candidateId: string) {
    const name = getUser(candidateId)?.name
    const was = shortlist.includes(candidateId)
    toggleShortlist(recruiterId, candidateId)
    toast.success(was ? `${name} removed from shortlist` : `${name} shortlisted`, {
      action: { label: "Undo", onClick: () => toggleShortlist(recruiterId, candidateId) },
    })
  }

  const filterPanel = (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label>Skills</Label>
        <ChipSelect
          label="Skills"
          options={SKILLS}
          value={filters.skills ?? []}
          onChange={(skills) =>
            update((next) => {
              next.delete("skill")
              skills.forEach((s) => next.append("skill", s))
            })
          }
        />
        {(filters.skills?.length ?? 0) > 1 && (
          <div className="flex gap-2 text-sm" role="radiogroup" aria-label="Skill match" onKeyDown={radioGroupKeys}>
            {(["any", "all"] as const).map((m) => (
              <Button
                key={m}
                size="xs"
                role="radio"
                aria-checked={filters.skillMatch === m}
                variant={filters.skillMatch === m ? "default" : "outline"}
                onClick={() => setParam("match", m === "all" ? "all" : undefined)}
              >
                {m === "any" ? "Any of these" : "All of these"}
              </Button>
            ))}
          </div>
        )}
      </div>
      <label className="flex items-center justify-between gap-3 text-sm">
        <span>
          <span className="font-medium">Tier-3/4/5 cities only</span>
          <span className="text-muted-foreground block text-xs">Talent the walled networks don't reach.</span>
        </span>
        <Switch checked={Boolean(filters.smallCities)} onCheckedChange={(v) => setParam("small", v ? "1" : undefined)} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select value={filters.city ?? ANY} onValueChange={(v) => setParam("city", v === ANY ? undefined : v)}>
          <SelectTrigger className="w-full" aria-label="City">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any city</SelectItem>
            {cities.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filters.experience ?? ANY} onValueChange={(v) => setParam("exp", v === ANY ? undefined : v)}>
          <SelectTrigger className="w-full" aria-label="Experience">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any experience</SelectItem>
            <SelectItem value="newcomer">Newcomer</SelectItem>
            <SelectItem value="intermediate">Intermediate</SelectItem>
            <SelectItem value="experienced">Experienced</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filters.outcome ?? ANY} onValueChange={(v) => setParam("outcome", v === ANY ? undefined : v)}>
          <SelectTrigger className="w-full" aria-label="Best result">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any result</SelectItem>
            <SelectItem value="placed">Finalist or better</SelectItem>
            <SelectItem value="won">Has won</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filters.eventId ?? ANY} onValueChange={(v) => setParam("eventId", v === ANY ? undefined : v)}>
          <SelectTrigger className="w-full" aria-label="Event">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any event</SelectItem>
            {eventOptions.map((e) => (
              <SelectItem key={e.id} value={e.id}>
                {e.title} — {e.city}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label>Trust score</Label>
        <div className="flex items-center gap-2 text-sm">
          <Input
            type="number"
            min={0}
            max={100}
            value={filters.scoreMin ?? ""}
            onChange={(e) => setParam("scoreMin", e.target.value || undefined)}
            placeholder="0"
            className="w-20"
            aria-label="Minimum trust score"
            aria-invalid={Boolean(rangeError) || undefined}
          />
          <span className="text-muted-foreground">to</span>
          <Input
            type="number"
            min={0}
            max={100}
            value={filters.scoreMax ?? ""}
            onChange={(e) => setParam("scoreMax", e.target.value || undefined)}
            placeholder="100"
            className="w-20"
            aria-label="Maximum trust score"
            aria-invalid={Boolean(rangeError) || undefined}
          />
        </div>
        {rangeError && (
          <p className="text-destructive text-xs" role="alert">
            {rangeError}
          </p>
        )}
      </div>
      {filtered && (
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}>
          Clear all filters
        </Button>
      )}
    </div>
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Talent"
        description="Every builder on Hyfe, across every event — not just the ones you sponsored."
        actions={
          <Button size="sm" disabled={results.length === 0} asChild={results.length > 0}>
            {results.length > 0 ? (
              <Link to={`/recruiter/talent/message${queryString ? `?${queryString}` : ""}`}>
                <Mail /> Message these {results.length}
              </Link>
            ) : (
              <span>Message these</span>
            )}
          </Button>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-20 max-h-[calc(100svh-6rem)] overflow-y-auto pb-4">{filterPanel}</div>
        </aside>

        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={filters.q ?? ""}
              onChange={(e) => setParam("q", e.target.value || undefined)}
              placeholder="Search by name or skill…"
              className="min-w-0 flex-1"
              aria-label="Search talent"
            />
            <Select value={filters.sort ?? "trust"} onValueChange={(v) => setParam("sort", v === "trust" ? undefined : v)}>
              <SelectTrigger className="w-40" aria-label="Sort">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="trust">Highest trust</SelectItem>
                <SelectItem value="placement">Best placement</SelectItem>
                <SelectItem value="name">Name</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
              <SlidersHorizontal /> Filters
            </Button>
          </div>

          <p className="text-muted-foreground text-sm" aria-live="polite">
            {results.length} {results.length === 1 ? "builder" : "builders"}
            {filtered && " match"}
          </p>

          {results.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No one matches"
              description={rangeError ?? "Try removing a skill, widening the trust range, or clearing the event."}
              action={
                <Button variant="outline" size="sm" onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <ul className="border-border divide-border divide-y rounded-lg border">
              {results.slice(0, shown).map((candidate) => {
                const user = getUser(candidate.userId)
                const best = bestHackathon(candidate)
                const isShortlisted = shortlist.includes(candidate.userId)
                return (
                  <li key={candidate.userId} className="hover:bg-muted/40 flex items-center gap-3 px-3 py-2.5 transition-colors">
                    <Avatar>
                      <AvatarImage src={user?.avatar} alt="" />
                      <AvatarFallback>{user?.name?.slice(0, 2)}</AvatarFallback>
                    </Avatar>
                    <button onClick={() => drawer.open(candidate.userId)} className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-medium hover:underline">{user?.name}</span>
                        <span className="text-xs font-medium" style={{ color: scoreColor(candidate.trustScore.overallScore) }}>
                          Trust {candidate.trustScore.overallScore}
                        </span>
                      </span>
                      <span className="text-muted-foreground truncate text-sm">
                        {candidate.skills.join(", ")} · {user?.city}
                        {user && user.cityTier >= 3 && ` (tier ${user.cityTier})`}
                      </span>
                      {best && (
                        <span className="truncate text-sm">
                          {best.outcome} · {getEvent(best.eventId)?.title ?? "Unknown event"}
                        </span>
                      )}
                      {!visibilityOf(candidate).openToContact && <span className="text-muted-foreground text-xs">Not open to contact</span>}
                    </button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-pressed={isShortlisted}
                      aria-label={isShortlisted ? `Remove ${user?.name} from shortlist` : `Shortlist ${user?.name}`}
                      onClick={() => onShortlist(candidate.userId)}
                    >
                      <Star className={isShortlisted ? "fill-current" : undefined} />
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
          {results.length > shown && (
            <Button variant="outline" className="self-center" onClick={() => setShownFor({ key: queryString, count: shown + PAGE })}>
              Show {Math.min(PAGE, results.length - shown)} more of {results.length - shown}
            </Button>
          )}
        </div>
      </div>

      <CandidateDrawer candidateId={drawer.candidateId} onClose={drawer.close} />

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="bottom" className="max-h-[85svh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-6">{filterPanel}</div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
