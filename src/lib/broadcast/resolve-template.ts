import { resolveTokens } from "@/lib/tokens"

export interface TemplateContext {
  name: string
  eventTitle: string
  roundNumber?: string | number
}

// Kept as the broadcast feed's entry point; delegates to the app's one token
// resolver (src/lib/tokens.ts).
export function resolveTemplate(body: string, context: TemplateContext): string {
  return resolveTokens(body, context)
}
