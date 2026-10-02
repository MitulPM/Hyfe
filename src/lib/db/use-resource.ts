import { useEffect, useState } from "react"

// The seam where a real API would plug in (platform-foundations). Today data is
// local, so this only models the first load of a page: a short latency on mount,
// which is what makes skeleton states genuine rather than decorative. Later visits
// within the session render immediately, as a cached response would.
const LATENCY_MS = 280
const loaded = new Set<string>()

export function useResource(key: string): { isLoading: boolean } {
  const [isLoading, setLoading] = useState(() => !loaded.has(key))
  useEffect(() => {
    if (!isLoading) return
    const timer = setTimeout(() => {
      loaded.add(key)
      setLoading(false)
    }, LATENCY_MS)
    return () => clearTimeout(timer)
  }, [key, isLoading])
  return { isLoading }
}
