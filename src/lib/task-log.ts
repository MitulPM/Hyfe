// Study mode (p0-01): an opt-in, local log of route visits and key actions, so a
// usability session can be timed and compared (baseline vs restructure). Nothing
// leaves the browser; the tester exports it as CSV from Settings.
const ENABLED = "hyfe:study-mode"
const LOG = "hyfe:task-log"
const MAX = 2000

export interface TaskLogEntry {
  at: string
  kind: "route" | "action"
  name: string
  detail?: string
}

export function isStudyMode(): boolean {
  try {
    return localStorage.getItem(ENABLED) === "1"
  } catch {
    return false
  }
}

export function setStudyMode(on: boolean) {
  try {
    if (on) localStorage.setItem(ENABLED, "1")
    else localStorage.removeItem(ENABLED)
  } catch {
    // unavailable storage: study mode simply stays off
  }
}

function read(): TaskLogEntry[] {
  try {
    return JSON.parse(localStorage.getItem(LOG) ?? "[]") as TaskLogEntry[]
  } catch {
    return []
  }
}

export function logTask(kind: TaskLogEntry["kind"], name: string, detail?: string) {
  if (!isStudyMode()) return
  const entries = [...read(), { at: new Date().toISOString(), kind, name, ...(detail ? { detail } : {}) }].slice(-MAX)
  try {
    localStorage.setItem(LOG, JSON.stringify(entries))
  } catch {
    // full storage: drop the entry rather than break the app
  }
}

export function taskLogCount(): number {
  return read().length
}

export function clearTaskLog() {
  try {
    localStorage.removeItem(LOG)
  } catch {
    // nothing to clear
  }
}

export function exportTaskLogCsv() {
  const rows = [["at", "kind", "name", "detail"], ...read().map((e) => [e.at, e.kind, e.name, e.detail ?? ""])]
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n")
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }))
  const a = document.createElement("a")
  a.href = url
  a.download = `hyfe-task-log-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
