import { AlertTriangle } from "lucide-react"
import { useData } from "@/lib/db/store"
import { formatDateTime } from "@/lib/format"
import type { Event } from "@/lib/mock-data"
import { teamHealth } from "@/lib/workspace"

// Team health flags for the People tools (p3-10): teams below the minimum size,
// and registrants without a full team when registration is about to close.
export function TeamHealthBanner({ event }: { event: Event }) {
  const health = teamHealth(useData(), event)
  const flags: string[] = []
  if (health.belowMin.length)
    flags.push(`${health.belowMin.length} team${health.belowMin.length === 1 ? " is" : "s are"} below the minimum of ${event.teamSize.min} members.`)
  if (health.unteamedNearDeadline.length)
    flags.push(`${health.unteamedNearDeadline.length} registrant${health.unteamedNearDeadline.length === 1 ? " has" : "s have"} no full team, and registration closes ${formatDateTime(health.closesAt!)}.`)
  if (!flags.length) return null
  return (
    <div role="status" className="border-warning/40 bg-warning/10 flex gap-3 rounded-lg border p-3 text-sm">
      <AlertTriangle className="text-warning mt-0.5 size-4 shrink-0" />
      <ul className="flex flex-col gap-1">
        {flags.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
    </div>
  )
}
