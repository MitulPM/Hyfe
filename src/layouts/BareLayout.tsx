import { useEffect } from "react"
import { Outlet, useLocation } from "react-router"
import { logTask } from "@/lib/task-log"
import { Toaster } from "@/components/ui/sonner"

// No nav chrome — landing, role entry, onboarding, and the investor
// QR-signup landing page all use this. See docs/Page Specs - Common.md.
export function BareLayout() {
  const location = useLocation()
  useEffect(() => logTask("route", location.pathname + location.search), [location.pathname, location.search])
  return (
    <div className="min-h-svh bg-background text-foreground">
      <main>
        <Outlet />
      </main>
      <Toaster />
    </div>
  )
}
