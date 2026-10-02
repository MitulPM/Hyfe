import { Outlet } from "react-router"
import { Toaster } from "@/components/ui/sonner"

// No nav chrome — landing, role entry, onboarding, and the investor
// QR-signup landing page all use this. See docs/Page Specs - Common.md.
export function BareLayout() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <main>
        <Outlet />
      </main>
      <Toaster />
    </div>
  )
}
