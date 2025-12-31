export function normalize(text: string): string {
  return text.trim().toLowerCase()
}

export function buildId(base: string): string {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}-${base}`
}

export function parseGermanVariants(germanInput: string): { main: string; variants: string[] } {
  const trimmed = germanInput.trim()
  const parts = trimmed.split(/\s*[/|,;]\s*/).filter(Boolean)
  if (parts.length === 1) {
    return { main: trimmed, variants: [] }
  }
  const main = parts[0].trim()
  const variants = parts.slice(1).map((v) => v.trim())
  return { main, variants }
}
