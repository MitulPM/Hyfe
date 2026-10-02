import { useRef } from "react"
import { Download, Link2 } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { Section } from "@/components/app/Section"
import { Button } from "@/components/ui/button"
import { copyText } from "@/lib/clipboard"

// See openspec/specs/organizer/investor-qr-signup-link. The URL is built from
// window.location.origin at render time so it's right wherever Hyfe is deployed
// (a localhost origin isn't scannable from a phone in local dev — Decision Log).
// The QR downloads as an SVG for posters and slides.
export function InvestorLinkGenerator({ eventId }: { eventId: string }) {
  const url = `${window.location.origin}/invest/${eventId}`
  const qrRef = useRef<HTMLDivElement>(null)

  function download() {
    const svg = qrRef.current?.querySelector("svg")
    if (!svg) return
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" })
    const href = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = href
    a.download = `hyfe-investor-qr-${eventId}.svg`
    a.click()
    URL.revokeObjectURL(href)
  }

  return (
    <Section title="Your investor link" description="Anyone who scans or opens it lands on your event's packages and can sign up in under a minute.">
      <div className="border-border flex flex-wrap items-center gap-5 rounded-lg border p-4">
        <div ref={qrRef} className="rounded-md bg-white p-2">
          <QRCodeSVG value={url} size={112} title={`QR code for ${url}`} role="img" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <code className="bg-muted rounded px-2 py-1 text-xs break-all">{url}</code>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => void copyText(url, "Investor link copied.")}>
              <Link2 /> Copy link
            </Button>
            <Button size="sm" variant="outline" onClick={download}>
              <Download /> Download QR
            </Button>
          </div>
        </div>
      </div>
    </Section>
  )
}
