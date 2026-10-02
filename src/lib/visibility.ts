import type { DbData } from "@/lib/mock-data/seed"
import type { ParticipantProfile, ProfileVisibility } from "@/lib/mock-data/types"

// Participants decide whether recruiters can find and contact them (p4b-04).
// Both default to on: the platform exists to be discovered.
export const visibilityOf = (p: ParticipantProfile): ProfileVisibility => p.visibility ?? { discoverable: true, openToContact: true }

export const canContact = (d: Pick<DbData, "participantProfiles">, userId: string) => {
  const p = d.participantProfiles.find((x) => x.userId === userId)
  return !p || visibilityOf(p).openToContact
}
