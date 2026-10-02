import { db } from "./store"

// Small non-reactive lookups used across pages and libs. Call them from a component
// that subscribed via useData() (or useViewer()), so they re-run on every change.

export function getParticipant(userId: string) {
  return db().participantProfiles.find((p) => p.userId === userId)
}

export function getInvestorProfile(userId: string) {
  return db().investorProfiles.find((p) => p.userId === userId)
}

export function getRecruiterProfile(userId: string) {
  return db().recruiterProfiles.find((p) => p.userId === userId)
}

export function getTeam(teamId: string) {
  return db().teams.find((t) => t.id === teamId)
}

export function getSubmission(id: string) {
  return db().submissions.find((s) => s.id === id)
}

export function getSubmissionByTeam(teamId: string) {
  return db().submissions.find((s) => s.teamId === teamId)
}
