import { useMemo, useState } from "react"
import Fuse from "fuse.js"
import { Link } from "react-router"
import { Badge } from "@/components/ui/badge"
import { PageHeader } from "@/components/app/PageHeader"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useData } from "@/lib/db/store"
import { getUser } from "@/lib/mock-data"
import { statusLabel } from "@/lib/format"

// Shared filter-and-browse shell — see docs/Page Specs - Common.md ("Search
// / discovery"). Deeper role-specific discovery (talent directory, sponsor
// marketplace, etc.) gets its own dedicated page in later phases; this is
// the generic cross-role finder.
export function Search() {
  const [query, setQuery] = useState("")
  const { events, participantProfiles } = useData()
  // Indexes are rebuilt from live data, so anything created this session is findable.
  const eventFuse = useMemo(
    () => new Fuse(events, { keys: ["title", "theme", "city"], threshold: 0.3, includeScore: true }),
    [events]
  )
  const people = useMemo(
    () => participantProfiles.map((p) => ({ ...p, name: getUser(p.userId)?.name ?? "" })),
    [participantProfiles]
  )
  const peopleFuse = useMemo(
    () => new Fuse(people, { keys: ["name", "skills", "interests"], threshold: 0.3, includeScore: true }),
    [people]
  )

  const eventResults = useMemo(
    () => (query ? eventFuse.search(query).filter((r) => (r.score ?? 1) < 0.4).map((r) => r.item) : events.slice(0, 8)),
    [query, eventFuse, events]
  )
  const peopleResults = useMemo(
    () =>
      query
        ? peopleFuse.search(query).filter((r) => (r.score ?? 1) < 0.4).map((r) => r.item)
        : people.slice(0, 8),
    [query, peopleFuse, people]
  )

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title="Search" description="Events and people across all of Hyfe." />
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search events, skills, people…"
        className="text-base"
        aria-label="Search"
        autoFocus
      />

      <Tabs defaultValue="events">
        <TabsList>
          <TabsTrigger value="events">Events ({eventResults.length})</TabsTrigger>
          <TabsTrigger value="people">People ({peopleResults.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="events" className="mt-4">
          {eventResults.length === 0 ? (
            <p className="text-muted-foreground text-sm">No events match — try a different search.</p>
          ) : (
            <ul className="border-border divide-border divide-y rounded-lg border">
              {eventResults.map((event) => (
                <li key={event.id}>
                  <Link to={`/events/${event.id}`} className="hover:bg-muted/60 flex flex-wrap items-center justify-between gap-3 p-3 text-sm transition-colors">
                    <span className="font-medium">{event.title}</span>
                    <span className="text-muted-foreground">
                      {event.city} · {event.mode} · {statusLabel(event.status)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="people" className="mt-4">
          {peopleResults.length === 0 ? (
            <p className="text-muted-foreground text-sm">No one matches — try a different search.</p>
          ) : (
            <ul className="border-border divide-border divide-y rounded-lg border">
              {peopleResults.map((person) => (
                <li key={person.userId}>
                  <Link to={`/profile/${person.userId}`} className="hover:bg-muted/60 flex flex-wrap items-center justify-between gap-3 p-3 text-sm transition-colors">
                    <span className="font-medium">{person.name}</span>
                    <span className="flex flex-wrap gap-1">
                      {person.skills.map((skill) => (
                        <Badge key={skill} variant="outline">
                          {skill}
                        </Badge>
                      ))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
