import type { Event, EventStatus } from "@/lib/mock-data/types"

// How long after the end an unpublished event stays in "judging" before it's
// treated as over regardless.
const JUDGING_GRACE_DAYS = 14
const DAY_MS = 86_400_000

// Status follows the dates (Mitul's call, platform-foundations), so time passing
// moves an event along exactly as it would in a real app. "registration-closed"
// covers the gap between the deadline and kickoff.
export function deriveStatus(
  dates: Event["dates"],
  leaderboardPublished: boolean,
  now = Date.now()
): EventStatus {
  const t = (iso: string) => new Date(iso).getTime()
  if (now < t(dates.regOpen)) return "upcoming"
  if (now < t(dates.regDeadline)) return "registration-open"
  if (now < t(dates.start)) return "registration-closed"
  if (now <= t(dates.end)) return "live"
  if (leaderboardPublished || now - t(dates.end) > JUDGING_GRACE_DAYS * DAY_MS) return "past"
  return "judging"
}

// The four dates must run in order; returns a message for the first violation.
export function datesOrderError(dates: Event["dates"]): string | null {
  const t = (iso: string) => new Date(iso).getTime()
  if (!(t(dates.regOpen) < t(dates.regDeadline))) return "Registration must open before it closes."
  if (!(t(dates.regDeadline) <= t(dates.start))) return "Registration must close before the event starts."
  if (!(t(dates.start) < t(dates.end))) return "The event must end after it starts."
  return null
}
