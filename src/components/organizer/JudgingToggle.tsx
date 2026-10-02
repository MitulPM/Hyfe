import { useState } from "react"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/app/ConfirmDialog"
import { Button } from "@/components/ui/button"
import { setJudgingEnabled } from "@/lib/db/actions"
import type { Event } from "@/lib/mock-data"

// Judging is an optional add-on (Mitul's call; p3-03). Switching it either way
// says what happens first: on enables scoring and results, off hides them but
// keeps every score.
export function JudgingToggle({ event, size = "sm" }: { event: Event; size?: "sm" | "default" }) {
  const [open, setOpen] = useState(false)
  const on = event.judgingEnabled
  return (
    <>
      <Button size={size} variant={on ? "outline" : "default"} onClick={() => setOpen(true)}>
        {on ? "Turn off judging" : "Turn on judging"}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={on ? "Turn off judging?" : "Turn on judging?"}
        description={
          on
            ? "Scoring and results will be hidden from you, your judges and participants. Every score is kept — turn judging back on and they're restored."
            : "You and any judges you invite will score each team (one overall score, or the optional four-part rubric). Scores are averaged, and you decide when to publish the results to participants."
        }
        confirmLabel={on ? "Turn off" : "Turn on"}
        destructive={on}
        onConfirm={() => {
          setJudgingEnabled(event.id, !on)
          toast.success(on ? "Judging is off. Scores are kept." : "Judging is on.")
        }}
      />
    </>
  )
}
