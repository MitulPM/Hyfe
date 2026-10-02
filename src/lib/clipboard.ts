import { toast } from "sonner"

// navigator.clipboard is undefined on insecure origins (e.g. a LAN IP), so guard it
// before calling — `navigator.clipboard?.writeText(...).then` would still throw.
export async function copyText(text: string, successMessage = "Copied."): Promise<boolean> {
  try {
    if (!navigator.clipboard) throw new Error("Clipboard unavailable")
    await navigator.clipboard.writeText(text)
    toast.success(successMessage)
    return true
  } catch {
    toast.error("Couldn't copy automatically — select the link and copy it manually.")
    return false
  }
}
