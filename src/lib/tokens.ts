// The one token resolver for every templated message (broadcast composer, the
// participant feed, the recruiter mass message). Unknown tokens are left visible so
// a typo is obviously wrong rather than silently dropped.
export const KNOWN_TOKENS = ["name", "eventTitle", "roundNumber"] as const
export type Token = (typeof KNOWN_TOKENS)[number]
export type TokenContext = Partial<Record<Token, string | number>>

const TOKEN_PATTERN = /\{(\w+)\}/g

export function resolveTokens(body: string, context: TokenContext): string {
  return body.replace(TOKEN_PATTERN, (match, token: string) => {
    const value = context[token as Token]
    return value === undefined ? match : String(value)
  })
}

export function unknownTokens(body: string): string[] {
  const found = [...body.matchAll(TOKEN_PATTERN)].map((m) => m[1])
  return [...new Set(found.filter((t) => !(KNOWN_TOKENS as readonly string[]).includes(t)))]
}
