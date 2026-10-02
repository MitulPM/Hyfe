import { Check } from "lucide-react"
import { cn } from "cn"

export type MilestoneState = "done" | "current" | "upcoming" | "optional" | "n/a"
export interface Milestone {
  key: string
  label: string
  state: MilestoneState
}

// A row of stages with done / now / later / not used / skipped states — the
// participant's event journey (p4-02) and the investor's sponsorship room (p6-02).
const MILESTONE_HINT: Record<Milestone["state"], string> = {
  done: "Done",
  current: "Now",
  upcoming: "Later",
  optional: "Not used",
  "n/a": "Skipped",
}

export function Milestones({ steps, label = "Your progress" }: { steps: Milestone[]; label?: string }) {
  return (
    <ol className="grid grid-flow-col auto-cols-fr gap-1" aria-label={label}>
      {steps.map((m) => (
        <li key={m.key} className="flex flex-col gap-1.5" aria-current={m.state === "current" ? "step" : undefined}>
          <span
            className={cn(
              "h-1.5 rounded-full",
              m.state === "done" ? "bg-foreground" : m.state === "current" ? "bg-primary" : "bg-muted",
              (m.state === "optional" || m.state === "n/a") && "bg-muted/50"
            )}
          />
          <span className={cn("flex items-center gap-1 text-xs", m.state === "current" ? "font-medium" : "text-muted-foreground")}>
            {m.state === "done" && <Check className="size-3" />}
            {m.label}
          </span>
          <span className="text-muted-foreground text-[11px]">{MILESTONE_HINT[m.state]}</span>
        </li>
      ))}
    </ol>
  )
}

