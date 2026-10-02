import { format, formatDistanceToNowStrict } from "date-fns"
import type { EventStatus, Investment, InterviewRequest, Team } from "@/lib/mock-data/types"

// One date style across the app.
export function formatDate(iso: string): string {
  return format(new Date(iso), "d MMM yyyy")
}

export function formatDateShort(iso: string): string {
  return format(new Date(iso), "d MMM")
}

export function formatDateTime(iso: string): string {
  return format(new Date(iso), "d MMM yyyy, h:mm a")
}

export function formatRelative(iso: string): string {
  return formatDistanceToNowStrict(new Date(iso), { addSuffix: true })
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`
}

const STATUS_LABELS: Record<string, string> = {
  upcoming: "Upcoming",
  "registration-open": "Registration open",
  "registration-closed": "Registration closed",
  live: "Live",
  judging: "Judging",
  past: "Ended",
  forming: "Forming",
  complete: "Complete",
  interested: "Interest sent",
  confirmed: "Confirmed",
  declined: "Declined",
  requested: "Requested",
  scheduled: "Scheduled",
  withdrawn: "Withdrawn",
  pending: "Pending",
  expired: "Expired",
  completed: "Completed",
  accepted: "Accepted",
  draft: "Draft",
  published: "Published",
}

type KnownStatus = EventStatus | Team["status"] | Investment["status"] | InterviewRequest["status"]

// Raw enums never reach the UI — every status badge goes through this.
export function statusLabel(status: KnownStatus | string): string {
  return STATUS_LABELS[status] ?? status
}
