import { useEffect, useRef } from "react"
import { ExternalLink, Pencil } from "lucide-react"
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate, useParams } from "react-router"
import { cn } from "cn"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useData } from "@/lib/db/store"
import { formatDate } from "@/lib/format"
import { useViewer } from "@/lib/viewer"

const TABS = [
  { label: "Overview", path: "" },
  { label: "Feed", path: "feed/compose" },
  { label: "Teams", path: "auto-group" },
  { label: "Roster", path: "roster" },
  { label: "Judging", path: "judging" },
  { label: "Sponsors", path: "sponsors" },
  { label: "Report", path: "report" },
]

// Shared frame for every /organizer/events/:id/* page (common/app-navigation):
// the event's identity, a switcher to the organizer's other events, and a tab per
// tool — so the tools travel with the event instead of crowding the sidebar.
// Only the event's own organizer gets in; anyone else sees the public page.
export function OrganizerEventLayout() {
  const { id = "" } = useParams()
  const { userId } = useViewer()
  const { events } = useData()
  const location = useLocation()
  const navigate = useNavigate()
  const event = events.find((e) => e.id === id)
  const tabsRef = useRef<HTMLElement>(null)

  // On narrow screens the tab row scrolls; keep the active tab in view (ux-11).
  useEffect(() => {
    tabsRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: "center", block: "nearest" })
  }, [location.pathname])

  if (!event) return <p className="text-muted-foreground">Event not found.</p>
  if (event.organizerId !== userId) return <Navigate to={`/events/${event.id}`} replace />

  const myEvents = events.filter((e) => e.organizerId === userId)
  const base = `/organizer/events/${event.id}`
  const currentTool = location.pathname.slice(base.length).replace(/^\//, "")

  function switchTo(eventId: string) {
    navigate(`/organizer/events/${eventId}${currentTool ? `/${currentTool}` : ""}`)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">{event.title}</h1>
              <StatusBadge status={event.status} />
            </div>
            <p className="text-muted-foreground text-sm">
              {event.city} · {event.mode} · {formatDate(event.dates.start)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {myEvents.length > 1 && (
              <Select value={event.id} onValueChange={switchTo}>
                <SelectTrigger size="sm" className="w-48" aria-label="Switch event">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {myEvents.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button variant="outline" size="sm" asChild>
              <Link to={`/events/${event.id}`}>
                <ExternalLink /> Public page
              </Link>
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link to={`${base}/edit`}>
                <Pencil /> Edit
              </Link>
            </Button>
          </div>
        </div>
        <nav
          ref={tabsRef}
          aria-label="Event tools"
          className="border-border -mx-4 flex gap-1 overflow-x-auto border-b px-4 [scrollbar-width:none] [mask-image:linear-gradient(to_right,transparent,black_20px,black_calc(100%-28px),transparent)] md:[mask-image:none] print:hidden"
        >
          {TABS.map((tab) => (
            <NavLink
              key={tab.label}
              to={tab.path ? `${base}/${tab.path}` : base}
              end={!tab.path}
              className={({ isActive }) =>
                cn(
                  "-mb-px border-b-2 px-3 py-2 text-sm whitespace-nowrap transition-colors",
                  isActive
                    ? "border-primary text-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground border-transparent"
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>
      <Outlet />
    </div>
  )
}
