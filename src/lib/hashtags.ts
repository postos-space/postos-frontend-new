/** Strips any leading `#`/whitespace so callers can add exactly one. */
export function bareTag(tag: string): string {
  return tag.trim().replace(/^#+/, "")
}

/** A single display-ready hashtag, e.g. `#contentmarketing`. */
export function displayTag(tag: string): string {
  return `#${bareTag(tag)}`
}

/** De-duplicated, non-empty tags with no `#` prefix. */
export function normalizeTags(tags: readonly string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of tags) {
    const tag = bareTag(raw)
    if (!tag) continue
    const key = tag.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(tag)
  }
  return out
}

/** The exact text that would be posted: body plus a trailing hashtag line. */
export function bodyWithTags(body: string, tags: readonly string[]): string {
  const normalized = normalizeTags(tags)
  if (normalized.length === 0) return body
  return `${body}\n\n${normalized.map(displayTag).join(" ")}`
}
