import type { TeamTask } from "@/lib/mock-data/types"

// Every new team starts with the steps most hackathon teams follow (p4-06), so the
// checklist is useful on day one; members edit, assign and add their own.
export const STARTER_TASKS = ["Agree on the idea", "Set up the repo", "Build the demo", "Record a 3-minute video", "Submit the project"]

let counter = 0
export const taskId = () => `task-${Date.now().toString(36)}-${(counter++).toString(36)}`

export function starterTasks(doneCount = 0): TeamTask[] {
  return STARTER_TASKS.map((title, i) => ({ id: taskId(), title, done: i < doneCount }))
}

export const MAX_LINKS = 5
