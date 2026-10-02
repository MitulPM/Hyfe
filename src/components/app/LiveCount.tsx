// Announces a changing result count to screen readers without showing it twice
// (p7-03). Visible counts elsewhere on the page stay as they are.
export function LiveCount({ children }: { children: string }) {
  return (
    <p className="sr-only" aria-live="polite" aria-atomic="true">
      {children}
    </p>
  )
}
