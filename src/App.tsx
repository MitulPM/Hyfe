import { useEffect } from "react"
import { ThemeProvider } from "next-themes"
import { RouterProvider } from "react-router"
import { refreshStatuses } from "@/lib/db/store"
import { SessionProvider } from "@/lib/session"
import { router } from "@/router"

// Event status follows the clock (src/lib/rules/event-status.ts), so re-derive it
// every minute while the app is open, as well as on load.
const STATUS_REFRESH_MS = 60_000

function App() {
  useEffect(() => {
    const timer = setInterval(() => refreshStatuses(), STATUS_REFRESH_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    // Follows the OS color scheme by default; the toggle stores an override.
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
    </ThemeProvider>
  )
}

export default App
