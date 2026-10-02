import { useData } from "./db/store"
import { INVESTOR_ID, RECRUITER_ID, STUDENT_ID } from "./mock-data/personas"
import type {
  InvestorProfile,
  OrganizerProfile,
  ParticipantProfile,
  RecruiterProfile,
  Role,
  User,
} from "./mock-data/types"
import { useSession } from "./session"

export interface Viewer {
  role: Role | null
  userId: string
  user: User | undefined
  participant: ParticipantProfile | undefined
  organizer: OrganizerProfile | undefined
  recruiter: RecruiterProfile | undefined
  investor: InvestorProfile | undefined
}

// The one answer to "who is acting right now" (platform-foundations). Participant and
// organizer are two modes of the same student; recruiter and investor are their own
// accounts. No page hard-codes a viewer id.
export function useViewer(): Viewer {
  const { activeRole, investorId } = useSession()
  const data = useData()
  const userId =
    activeRole === "recruiter" ? RECRUITER_ID : activeRole === "investor" ? investorId : STUDENT_ID
  // A QR-signup investor id from a previous dataset (e.g. after Reset data) falls
  // back to the pinned investor rather than resolving to nobody.
  const resolvedId =
    activeRole === "investor" && !data.investorProfiles.some((p) => p.userId === userId) ? INVESTOR_ID : userId
  return {
    role: activeRole,
    userId: resolvedId,
    user: data.users.find((u) => u.id === resolvedId),
    participant: data.participantProfiles.find((p) => p.userId === resolvedId),
    organizer: data.organizerProfiles.find((p) => p.userId === resolvedId),
    recruiter: data.recruiterProfiles.find((p) => p.userId === resolvedId),
    investor: data.investorProfiles.find((p) => p.userId === resolvedId),
  }
}
