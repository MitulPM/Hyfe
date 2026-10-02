import { useEffect, useState } from "react"

// "Now" for time-relative UI (what's past, what's upcoming), read once per render
// and refreshed every minute — rather than calling Date.now() during render.
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])
  return now
}
