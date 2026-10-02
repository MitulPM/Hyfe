import { MessageSquare } from "lucide-react"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { getOrCreateConversation, isBlocked } from "@/lib/db/actions"
import { db } from "@/lib/db/store"
import type { Conversation } from "@/lib/mock-data/types"

// Opens the viewer's thread with someone about one context, creating it on first
// use (p1-16). The same person + context always lands in the same thread.
export function MessageButton({
  from,
  to,
  context,
  label = "Message",
  variant = "outline",
}: {
  from: string
  to: string
  context?: Conversation["context"]
  label?: string
  variant?: "outline" | "ghost" | "default"
}) {
  const navigate = useNavigate()
  if (from === to) return null
  return (
    <Button
      variant={variant}
      size="sm"
      onClick={() => {
        if (isBlocked(db(), from, to)) return toast.error("You can't message this person.")
        navigate(`/inbox/${getOrCreateConversation(from, to, context)}`)
      }}
    >
      <MessageSquare /> {label}
    </Button>
  )
}
