import { useState } from "react"
import { Link, useSearchParams } from "react-router"
import { toast } from "sonner"
import { StatusBadge } from "@/components/app/StatusBadge"
import { HackathonHistoryList } from "@/components/participant/HackathonHistoryList"
import { CandidateActions } from "@/components/recruiter/CandidateActions"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { closeCandidate, reopenCandidate } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { formatDate } from "@/lib/format"
import { OUTCOMES, pipelineCard } from "@/lib/pipeline"
import { scoreColor } from "@/lib/score-color"
import { useViewer } from "@/lib/viewer"
import { visibilityOf } from "@/lib/visibility"

// The candidate, in a drawer beside the list (p5-04): their record, where they are
// in your pipeline and how they got there (p5-05), and every action — so sourcing
// and managing never lose your place. Opened with ?candidate=<id>.
export function useCandidateDrawer() {
  const [params, setParams] = useSearchParams()
  const candidateId = params.get("candidate")
  const open = (id: string) => {
    const next = new URLSearchParams(params)
    next.set("candidate", id)
    setParams(next, { replace: true })
  }
  const close = () => {
    const next = new URLSearchParams(params)
    next.delete("candidate")
    setParams(next, { replace: true })
  }
  return { candidateId, open, close }
}

export function CandidateDrawer({ candidateId, onClose }: { candidateId: string | null; onClose: () => void }) {
  const { userId: recruiterId } = useViewer()
  const data = useData()
  const [outcome, setOutcome] = useState<string>(OUTCOMES[0])
  const profile = data.participantProfiles.find((p) => p.userId === candidateId)
  const user = data.users.find((u) => u.id === candidateId)
  const card = candidateId ? pipelineCard(data, recruiterId, candidateId) : undefined
  const inPipeline = card && card.history.length > 0

  return (
    <Sheet open={!!profile} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {profile && user && card && (
          <>
            <SheetHeader>
              <div className="flex items-center gap-3">
                <Avatar className="size-12">
                  <AvatarImage src={user.avatar} alt="" />
                  <AvatarFallback>{user.name.slice(0, 2)}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <SheetTitle>{user.name}</SheetTitle>
                  <SheetDescription>
                    {user.city} (tier {user.cityTier}) · {profile.experienceLevel}
                  </SheetDescription>
                </div>
              </div>
            </SheetHeader>
            <div className="flex flex-col gap-6 px-4 pb-8">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium" style={{ color: scoreColor(profile.trustScore.overallScore) }}>
                  Trust {profile.trustScore.overallScore}
                </span>
                {!visibilityOf(profile).openToContact && <Badge variant="outline">Not open to contact</Badge>}
                {profile.skills.map((s) => (
                  <Badge key={s} variant="secondary">
                    {s}
                  </Badge>
                ))}
              </div>
              <CandidateActions candidateId={profile.userId} />

              {inPipeline && (
                <section className="flex flex-col gap-3" aria-label="Your pipeline">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-medium">In your pipeline</h3>
                    <StatusBadge status={card.stage} />
                  </div>
                  <ol className="flex flex-col">
                    {card.history.map((h) => (
                      <li key={`${h.label}-${h.at}`} className="border-border flex justify-between gap-3 border-l-2 py-1.5 pl-3 text-sm">
                        <span>{h.label}</span>
                        <span className="text-muted-foreground">{formatDate(h.at)}</span>
                      </li>
                    ))}
                  </ol>
                  {card.stage === "Closed" ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="self-start"
                      onClick={() => {
                        reopenCandidate(recruiterId, profile.userId)
                        toast.success(`${user.name} reopened.`)
                      }}
                    >
                      Reopen
                    </Button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <Select value={outcome} onValueChange={setOutcome}>
                        <SelectTrigger size="sm" className="w-40" aria-label="Outcome">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {OUTCOMES.map((o) => (
                            <SelectItem key={o} value={o}>
                              {o}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          closeCandidate(recruiterId, profile.userId, outcome)
                          toast.success(`${user.name} closed — ${outcome.toLowerCase()}.`)
                        }}
                      >
                        Record outcome & close
                      </Button>
                    </div>
                  )}
                </section>
              )}

              <section className="flex flex-col gap-3" aria-label="Hackathons">
                <h3 className="text-sm font-medium">Hackathons</h3>
                <HackathonHistoryList profile={profile} />
              </section>
              <Link to={`/recruiter/talent/${profile.userId}`} className="text-sm font-medium underline-offset-4 hover:underline">
                Full profile →
              </Link>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
