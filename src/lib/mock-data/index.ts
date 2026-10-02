// Types and seed only. Live data lives in the persisted store (src/lib/db) — read it
// with useData() in components or db() in plain functions.
export * from "./types"
export { STUDENT_ID, RECRUITER_ID, INVESTOR_ID } from "./personas"
export { getEvent, getUser } from "@/lib/db/store"
