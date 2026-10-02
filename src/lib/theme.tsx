import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"

export type Theme = "system" | "light" | "dark"
const KEY = "theme"
const query = () => window.matchMedia("(prefers-color-scheme: dark)")

function read(): Theme {
  try {
    const v = localStorage.getItem(KEY)
    return v === "light" || v === "dark" ? v : "system"
  } catch {
    return "system"
  }
}

function apply(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && query().matches)
  document.documentElement.classList.toggle("dark", dark)
  document.documentElement.style.colorScheme = dark ? "dark" : "light"
}

const ThemeContext = createContext<{ theme: Theme; resolved: "light" | "dark"; setTheme: (t: Theme) => void } | null>(null)

// System by default, with a remembered override (Mitul's call). The initial class is
// set by an inline script in index.html before React loads, so there's no flash and
// nothing renders a <script> during React rendering.
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(read)
  const [systemDark, setSystemDark] = useState(() => query().matches)

  useEffect(() => {
    const mq = query()
    const onChange = () => setSystemDark(mq.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  useEffect(() => apply(theme), [theme, systemDark])

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t)
    try {
      if (t === "system") localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, t)
    } catch {
      // the choice just won't persist
    }
  }, [])

  const resolved = theme === "dark" || (theme === "system" && systemDark) ? "dark" : "light"
  return <ThemeContext.Provider value={{ theme, resolved, setTheme }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider")
  return ctx
}
