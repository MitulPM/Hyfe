import { useEffect, useState } from "react"
import { Bell, MoreHorizontal, Search } from "lucide-react"
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router"
import { cn } from "cn"
import { PageSkeleton } from "@/components/app/PageSkeleton"
import { ThemeToggle } from "@/components/app/ThemeToggle"
import { CommandPalette } from "@/components/CommandPalette"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Toaster } from "@/components/ui/sonner"
import { useData } from "@/lib/db/store"
import { useResource } from "@/lib/db/use-resource"
import { badgeCounts, NAV, ROLE_LABEL, type NavItem } from "@/lib/nav"
import { usePalette } from "@/lib/palette"
import { useSession } from "@/lib/session"
import { logTask } from "@/lib/task-log"
import { useViewer } from "@/lib/viewer"

const MOBILE_PRIMARY = 4
const PUBLIC_PATHS = /^\/(events|projects)\/[^/]+$/

function CountBadge({ count }: { count: number }) {
  if (count === 0) return null
  return (
    <span className="bg-primary text-primary-foreground ml-auto min-w-5 rounded-full px-1.5 text-center text-[11px] leading-5 font-semibold">
      {count}
    </span>
  )
}

// One shared shell across all four roles — only the destinations and the content
// differ (docs/Pages.md: "same skeleton, role-aware"). Desktop: a left sidebar.
// Mobile: a bottom bar with the role's top destinations and "More" for the rest.
// See openspec/specs/common/app-navigation.
export function DashboardLayout() {
  const { activeRole, setActiveRole, clearSession } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const { user: viewer, userId } = useViewer()
  const data = useData()
  const setPaletteOpen = usePalette((s) => s.setOpen)
  const [moreOpen, setMoreOpen] = useState(false)
  const reduceMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  // First visit to each route shows a skeleton while its data "loads" — the seam a
  // real API would plug into (src/lib/db/use-resource.ts).
  const { isLoading } = useResource(location.pathname)

  // Study mode logs each route visit for usability sessions (p0-01).
  useEffect(() => logTask("route", location.pathname + location.search), [location.pathname, location.search])

  // Hash links (e.g. /events/:id#leaderboard) scroll once the page has rendered.
  useEffect(() => {
    if (isLoading || !location.hash) return
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" })
  }, [isLoading, location.hash, location.pathname, reduceMotion])

  // Event and project pages are shareable: a signed-out visitor (e.g. from the
  // Landing page) reads them in a minimal frame with a way in.
  if (!activeRole) {
    if (!PUBLIC_PATHS.test(location.pathname)) return <Navigate to="/start" replace />
    return (
      <div className="bg-background text-foreground min-h-svh">
        <header className="border-border flex h-14 items-center justify-between border-b px-4">
          <Link to="/" className="text-lg font-semibold tracking-tight">
            Hyfe
          </Link>
          <Button size="sm" asChild>
            <Link to="/start">Enter Hyfe</Link>
          </Button>
        </header>
        <main className="mx-auto w-full max-w-5xl px-4 py-8">
          <Outlet />
        </main>
        <Toaster />
      </div>
    )
  }

  const items = NAV[activeRole]
  const counts = badgeCounts(data, activeRole, userId)
  const unreadCount = data.notifications.filter((n) => n.userId === userId && !n.read).length
  // Participant and organizer are two modes of one student; switching is
  // deliberate, from the user menu (Decision Log), and lands on the new mode's home.
  const canSwitchStudentMode = activeRole === "participant" || activeRole === "organizer"
  const otherStudentMode = activeRole === "participant" ? "organizer" : "participant"

  function switchMode() {
    setActiveRole(otherStudentMode)
    navigate("/dashboard")
  }

  function signOut() {
    clearSession()
    navigate("/start")
  }

  const isActive = (item: NavItem) =>
    item.to === "/dashboard" ? location.pathname === "/dashboard" : location.pathname.startsWith(item.to)

  const userMenu = (
    <DropdownMenuContent align="end" className="w-56">
      <DropdownMenuLabel className="flex flex-col">
        <span>{viewer?.name}</span>
        <span className="text-muted-foreground text-xs font-normal">{ROLE_LABEL[activeRole]}</span>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => navigate("/profile/me")}>Profile</DropdownMenuItem>
      <DropdownMenuItem onSelect={() => navigate("/settings")}>Settings</DropdownMenuItem>
      {canSwitchStudentMode && (
        <DropdownMenuItem onSelect={switchMode}>Switch to {otherStudentMode} mode</DropdownMenuItem>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={signOut}>Sign out</DropdownMenuItem>
    </DropdownMenuContent>
  )

  const avatar = (
    <Avatar className="size-8">
      <AvatarImage src={viewer?.avatar} alt="" />
      <AvatarFallback>{viewer?.name?.slice(0, 2)}</AvatarFallback>
    </Avatar>
  )

  return (
    <div className="bg-background text-foreground min-h-svh md:grid md:grid-cols-[15rem_minmax(0,1fr)] print:block">
      <aside className="border-border sticky top-0 hidden h-svh flex-col gap-6 border-r p-3 md:flex print:hidden">
        <Link to="/dashboard" className="px-2 py-1.5 text-lg font-semibold tracking-tight">
          Hyfe
        </Link>
        <nav aria-label="Primary" className="flex flex-col gap-0.5">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors active:translate-y-px",
                isActive(item) ? "bg-muted font-medium" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              )}
            >
              <item.icon className="size-4" />
              {item.label}
              {item.badge && <CountBadge count={counts[item.badge]} />}
            </NavLink>
          ))}
        </nav>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="hover:bg-muted mt-auto flex items-center gap-2 rounded-md p-2 text-left text-sm transition-colors"
              aria-label="Account menu"
            >
              {avatar}
              <span className="min-w-0">
                <span className="block truncate font-medium">{viewer?.name}</span>
                <span className="text-muted-foreground block text-xs">{ROLE_LABEL[activeRole]}</span>
              </span>
            </button>
          </DropdownMenuTrigger>
          {userMenu}
        </DropdownMenu>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="border-border bg-background/95 sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b px-4 backdrop-blur print:hidden">
          <Link to="/dashboard" className="py-2 text-lg font-semibold tracking-tight md:hidden">
            Hyfe
          </Link>
          <Button
            variant="outline"
            size="sm"
            className="text-muted-foreground hidden w-64 justify-start md:flex"
            onClick={() => setPaletteOpen(true)}
          >
            <Search /> Search or jump to…
            <kbd className="bg-muted ml-auto rounded px-1.5 font-mono text-[10px]">⌘K</kbd>
          </Button>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Search" onClick={() => setPaletteOpen(true)}>
              <Search />
            </Button>
            <ThemeToggle />
            <Button variant="ghost" size="icon" className="relative" asChild>
              <Link to="/notifications" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}>
                <Bell />
                {unreadCount > 0 && (
                  <span className="bg-primary text-primary-foreground absolute -top-0.5 -right-0.5 min-w-4 rounded-full px-1 text-center text-[10px] leading-4 font-semibold">
                    {unreadCount}
                  </span>
                )}
              </Link>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="rounded-full md:hidden" aria-label="Account menu">
                  {avatar}
                </button>
              </DropdownMenuTrigger>
              {userMenu}
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 md:px-8 md:pb-12">
          {isLoading ? (
            <PageSkeleton />
          ) : (
            // A CSS enter animation keyed to the route (the reduced-motion rule in
            // index.css turns it off), so the shell doesn't ship an animation library.
            <div key={location.pathname} className="animate-in fade-in slide-in-from-bottom-1 duration-200 ease-out">
              <Outlet />
            </div>
          )}
        </main>
      </div>

      <nav
        aria-label="Primary (mobile)"
        className="border-border bg-background/95 fixed inset-x-0 bottom-0 z-30 grid border-t pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden print:hidden"
        style={{ gridTemplateColumns: `repeat(${Math.min(items.length, MOBILE_PRIMARY) + (items.length > MOBILE_PRIMARY ? 1 : 0)}, minmax(0, 1fr))` }}
      >
        {items.slice(0, MOBILE_PRIMARY).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={cn(
              "relative flex flex-col items-center gap-0.5 py-2 text-[11px] active:translate-y-px",
              isActive(item) ? "text-foreground font-medium" : "text-muted-foreground"
            )}
          >
            <item.icon className="size-5" />
            {item.label}
            {item.badge && counts[item.badge] > 0 && (
              <span className="bg-primary absolute top-1.5 left-1/2 ml-2 size-2 rounded-full" role="img" aria-label="Needs attention" />
            )}
          </NavLink>
        ))}
        {items.length > MOBILE_PRIMARY && (
          <button
            className="text-muted-foreground flex flex-col items-center gap-0.5 py-2 text-[11px] active:translate-y-px"
            onClick={() => setMoreOpen(true)}
          >
            <MoreHorizontal className="size-5" />
            More
          </button>
        )}
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="pb-[env(safe-area-inset-bottom)]">
          <SheetHeader>
            <SheetTitle>More</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-1 px-4 pb-4">
            {items.slice(MOBILE_PRIMARY).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMoreOpen(false)}
                className="hover:bg-muted flex items-center gap-3 rounded-md px-2 py-2.5 text-sm"
              >
                <item.icon className="size-4" />
                {item.label}
                {item.badge && <CountBadge count={counts[item.badge]} />}
              </Link>
            ))}
          </div>
        </SheetContent>
      </Sheet>

      <CommandPalette />
      <Toaster />
    </div>
  )
}
