import { useState, type KeyboardEvent } from "react"
import { SendHorizontal } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { sendMessage } from "@/lib/db/actions"

// Enter sends, Shift+Enter adds a line; the box grows with the text (p1-06).
export function Composer({ conversationId, viewerId }: { conversationId: string; viewerId: string }) {
  const [body, setBody] = useState("")
  function send() {
    if (!body.trim()) return
    const result = sendMessage(conversationId, viewerId, body)
    if (result.ok) setBody("")
    else toast.error(result.reason)
  }
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      send()
    }
  }
  return (
    <form
      className="border-border flex items-end gap-2 border-t p-3"
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
    >
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={onKeyDown}
        rows={1}
        placeholder="Write a message"
        aria-label="Message"
        className="field-sizing-content max-h-40 min-h-10 resize-none"
      />
      <Button type="submit" size="icon" disabled={!body.trim()} aria-label="Send">
        <SendHorizontal />
      </Button>
    </form>
  )
}
