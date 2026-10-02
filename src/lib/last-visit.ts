import { useEffect, useState } from "react"
import type { Role } from "@/lib/mock-data/types"

// When each role last opened Today (p2-01), so Today can mark what's new since.
// Per browser, like the session itself; a first visit treats the last day as new.
const key = (role: Role, userId: string) => `hyfe:last-visit:${role}:${userId}`

function readVisit(role: Role, userId: string): string {
  try {
    const value = localStorage.getItem(key(role, userId))
    if (value) return value
  } catch {
    // storage unavailable — fall through to the default
  }
  return new Date(Date.now() - 86_400_000).toISOString()
}

// Returns the previous visit (fixed for this page view) and records this one.
export function useLastVisit(role: Role, userId: string): string {
  const [previous] = useState(() => readVisit(role, userId))
  useEffect(() => {
    try {
      localStorage.setItem(key(role, userId), new Date().toISOString())
    } catch {
      // ignore
    }
  }, [role, userId])
  return previous
}
