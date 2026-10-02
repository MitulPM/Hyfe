import { Star } from "lucide-react"
import { Link } from "react-router"
import { toast } from "sonner"
import { MessageButton } from "@/components/app/MessageButton"
import { InterviewRequestDialog } from "@/components/recruiter/InterviewRequestDialog"
import { Button } from "@/components/ui/button"
import { toggleShortlist } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { getUser } from "@/lib/mock-data"
import { statusLabel } from "@/lib/format"
import { useViewer } from "@/lib/viewer"
import { canContact } from "@/lib/visibility"

// Shortlist, interview and message actions for one candidate, the same on Candidate Detail
// and on a participant's public Profile.
export function CandidateActions({ candidateId }: { candidateId: string }) {
  const { userId: recruiterId } = useViewer()
  const { shortlists, interviewRequests, participantProfiles } = useData()
  const shortlisted = (shortlists[recruiterId] ?? []).includes(candidateId)
  const active = interviewRequests.find(
    (r) => r.recruiterId === recruiterId && r.participantId === candidateId && (r.status === "requested" || r.status === "scheduled")
  )
  const name = getUser(candidateId)?.name
  const contactable = canContact({ participantProfiles }, candidateId)

  function onShortlist() {
    toggleShortlist(recruiterId, candidateId)
    toast.success(shortlisted ? `${name} removed from shortlist` : `${name} added to shortlist`, {
      action: { label: "Undo", onClick: () => toggleShortlist(recruiterId, candidateId) },
    })
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant={shortlisted ? "outline" : "default"} size="sm" onClick={onShortlist} aria-pressed={shortlisted}>
        <Star className={shortlisted ? "fill-current" : undefined} />
        {shortlisted ? "Shortlisted" : "Shortlist"}
      </Button>
      {!contactable ? (
        <span className="text-muted-foreground self-center text-sm">Not open to contact</span>
      ) : active ? (
        <Button variant="outline" size="sm" asChild>
          <Link to="/recruiter/interviews">Interview {statusLabel(active.status).toLowerCase()}</Link>
        </Button>
      ) : (
        <InterviewRequestDialog
          candidateId={candidateId}
          trigger={
            <Button variant="outline" size="sm">
              Request interview
            </Button>
          }
        />
      )}
      {contactable && <MessageButton from={recruiterId} to={candidateId} context={{ kind: "candidate", id: candidateId }} />}
    </div>
  )
}
