import { useState } from "react"
import { ShieldCheck, X } from "lucide-react"
import { Button } from "@/components/ui/button"

const key = (userId: string) => `hyfe:safety-tips-dismissed:${userId}`
const readDismissed = (userId: string) => {
  try {
    return localStorage.getItem(key(userId)) === "1"
  } catch {
    return false
  }
}

// Short guidance on teaming up with people you've just met (p4b-06). Dismissible
// per person; it stays reachable from Me.
export function SafetyTips({ userId, dismissible = true }: { userId: string; dismissible?: boolean }) {
  const [dismissed, setDismissed] = useState(() => dismissible && readDismissed(userId))
  if (dismissed) return null
  return (
    <aside className="border-border flex gap-3 rounded-lg border p-4 text-sm" aria-label="Teaming up safely">
      <ShieldCheck className="mt-0.5 size-4 shrink-0" />
      <div className="flex flex-1 flex-col gap-1.5">
        <p className="font-medium">Teaming up with people you've just met</p>
        <ul className="text-muted-foreground flex list-disc flex-col gap-1 pl-4">
          <li>Meet at the venue or on a video call before sharing anything personal.</li>
          <li>Never share passwords, OTPs or payment details — no teammate or recruiter needs them.</li>
          <li>Keep agreements about code and prizes written down in your team thread.</li>
          <li>If something feels off, use Report or Block from the conversation's menu.</li>
        </ul>
      </div>
      {dismissible && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Dismiss safety tips"
          onClick={() => {
            try {
              localStorage.setItem(key(userId), "1")
            } catch {
              // fine — it just shows again next time
            }
            setDismissed(true)
          }}
        >
          <X />
        </Button>
      )}
    </aside>
  )
}
