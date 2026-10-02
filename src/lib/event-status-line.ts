import type { Event } from "@/lib/mock-data/types"
import { formatDate } from "@/lib/format"

const DAY = 86_400_000

const inDays = (iso: string, now: number) => Math.ceil((new Date(iso).getTime() - now) / DAY)
const when = (days: number) => (days <= 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`)

// One sentence on where the event is in its life (p3-01): the first thing the
// organizer reads in the workspace.
export function eventStatusLine(event: Event, now = Date.now()): string {
  switch (event.status) {
    case "upcoming":
      return `Registration opens ${when(inDays(event.dates.regOpen, now))} (${formatDate(event.dates.regOpen)})`
    case "registration-open":
      return `Registration is open — closes ${when(inDays(event.dates.regDeadline, now))} (${formatDate(event.dates.regDeadline)})`
    case "registration-closed":
      return `Registration closed — kickoff ${when(inDays(event.dates.start, now))}`
    case "live":
      return `Live now — ends ${when(inDays(event.dates.end, now))}`
    case "judging":
      return event.judgingEnabled ? "The event has ended — judging is under way" : "The event has ended"
    case "past":
      return `Ended ${formatDate(event.dates.end)} — the report is ready`
  }
}
