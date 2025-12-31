import type { Article, TranslationLanguage } from '../types'

export async function translateText(q: string, source: TranslationLanguage, target: TranslationLanguage): Promise<string> {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=${source}|${target}`
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data: any = await res.json()
  let text = data?.responseData?.translatedText
  if (typeof text !== 'string' || !text) throw new Error('Bad response')
  
  // Fix all-caps translations from MyMemory
  if (text === text.toUpperCase() && text.length > 1) {
    text = text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()
  }

  if (target === 'de') {
    // Try Wiktionary-based article before heuristics
    const article = await fetchArticleFromWiktionary(text)
    if (article) {
      const noun = text.charAt(0).toUpperCase() + text.slice(1)
      return `${article} ${noun}`
    }
    return text
  }
  return text
}

export async function fetchTranslationOptions(q: string, source: TranslationLanguage, target: TranslationLanguage): Promise<string[]> {
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=${source}|${target}`
    const res = await fetch(url, { headers: { Accept: 'application/json' } })
    if (!res.ok) return []
    const data: any = await res.json()
    const options = new Set<string>()
    const primary = data?.responseData?.translatedText
    if (typeof primary === 'string' && primary.trim()) options.add(primary.trim())
    const matches: any[] = Array.isArray(data?.matches) ? data.matches : []
    for (const m of matches) {
      const t = typeof m?.translation === 'string' ? m.translation.trim() : ''
      if (t) options.add(t)
    }
    return Array.from(options)
  } catch {
    return []
  }
}

export async function fetchArticleFromWiktionary(_: string): Promise<Article | null> {
  // Deprecated due to CORS/501. Keep signature for fallback compatibility.
  return null
}

export async function fetchArticleFromWikidata(word: string): Promise<Article | null> {
  const clean = word.replace(/^(der|die|das)\s+/i, '').trim()
  if (!clean) return null

  const genderMap: Record<string, Article> = {
    // Wikidata items for grammatical gender
    // masculine (Q499327)
    Q499327: 'der',
    // feminine (Q1775415)
    Q1775415: 'die',
    // neuter (Q1775461)
    Q1775461: 'das',
  }

  try {
    // Search lexeme first
    const searchUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(clean)}&language=de&type=lexeme&limit=1&format=json&origin=*`
    const searchRes = await fetch(searchUrl, { headers: { Accept: 'application/json' } })
    if (!searchRes.ok) return null
    const searchData: any = await searchRes.json()
    const id = searchData?.search?.[0]?.id
    if (!id) return null

    // Fetch lexeme entity
    const entityUrl = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${id}&languages=de&format=json&origin=*`
    const entityRes = await fetch(entityUrl, { headers: { Accept: 'application/json' } })
    if (!entityRes.ok) return null
    const entityData: any = await entityRes.json()
    const entity = entityData?.entities?.[id]
    if (!entity) return null

    // Gender can appear in claims P5185 or in forms features
    const claims: any = entity.claims || {}
    const genderClaims: any[] = Array.isArray(claims.P5185) ? claims.P5185 : []
    for (const g of genderClaims) {
      const idVal = g?.mainsnak?.datavalue?.value?.id
      if (idVal && genderMap[idVal]) return genderMap[idVal]
    }

    // Check forms features
    const forms: any[] = Array.isArray(entity.forms) ? entity.forms : []
    for (const f of forms) {
      const feats: string[] = Array.isArray(f?.grammaticalFeatures) ? f.grammaticalFeatures : []
      for (const ft of feats) {
        if (genderMap[ft]) return genderMap[ft]
      }
    }

    return null
  } catch {
    return null
  }
}
