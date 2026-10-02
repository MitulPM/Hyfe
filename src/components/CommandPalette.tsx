import { useEffect, useMemo, useState } from "react"
import { Command } from "cmdk"
import Fuse from "fuse.js"
import { useNavigate } from "react-router"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { useData } from "@/lib/db/store"
import { NAV } from "@/lib/nav"
import { usePalette } from "@/lib/palette"
import { useViewer } from "@/lib/viewer"

const COMMON_LINKS = [
  { label: "Search", to: "/search" },
  { label: "Notifications", to: "/notifications" },
  { label: "Profile", to: "/profile/me" },
  { label: "Settings", to: "/settings" },
  { label: "How it works", to: "/about" },
]

const itemClass = "cursor-pointer rounded-md px-2 py-2 text-sm data-[selected=true]:bg-accent"
const groupClass = "px-2 py-1 text-xs text-muted-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1"

// Cross-role quick-jump (⌘K, or the header's Search button). A Radix dialog, so focus
// is trapped and Escape/outside-click close it. Destinations follow the active role;
// the event index is built from live data, so new events are findable.
export function CommandPalette() {
  const { open, setOpen } = usePalette()
  const [query, setQuery] = useState("")
  const navigate = useNavigate()
  const { role } = useViewer()
  const { events } = useData()
  const fuse = useMemo(
    () => new Fuse(events, { keys: ["title", "theme", "city"], threshold: 0.3, includeScore: true }),
    [events]
  )

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen(!usePalette.getState().open)
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [setOpen])

  const links = useMemo(() => {
    const all = [...(role ? NAV[role].map((n) => ({ label: n.label, to: n.to })) : []), ...COMMON_LINKS]
    const q = query.trim().toLowerCase()
    return q ? all.filter((l) => l.label.toLowerCase().includes(q)) : all
  }, [role, query])

  const eventResults = useMemo(
    () =>
      query
        ? fuse
            .search(query)
            .filter((r) => (r.score ?? 1) < 0.35)
            .slice(0, 6)
            .map((r) => r.item)
        : events.slice(0, 4),
    [query, fuse, events]
  )

  function go(route: string) {
    setOpen(false)
    setQuery("")
    navigate(route)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setQuery("")
      }}
    >
      <DialogContent className="top-24 translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-lg" showCloseButton={false}>
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <Command shouldFilter={false} className="bg-popover text-popover-foreground">
          <Command.Input
            autoFocus
            value={query}
            onValueChange={setQuery}
            placeholder="Jump to a page or search events..."
            className="w-full border-b border-border bg-transparent px-4 py-3 text-sm outline-none"
          />
          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="text-muted-foreground px-2 py-6 text-center text-sm">No matches.</Command.Empty>
            {links.length > 0 && (
              <Command.Group heading="Go to" className={groupClass}>
                {links.map((link) => (
                  <Command.Item key={link.to} value={link.to} onSelect={() => go(link.to)} className={itemClass}>
                    {link.label}
                  </Command.Item>
                ))}
              </Command.Group>
            )}
            {eventResults.length > 0 && (
              <Command.Group heading="Events" className={groupClass}>
                {eventResults.map((event) => (
                  <Command.Item key={event.id} value={event.id} onSelect={() => go(`/events/${event.id}`)} className={itemClass}>
                    {event.title} <span className="text-muted-foreground">— {event.city}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
