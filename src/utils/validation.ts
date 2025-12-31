export async function validateGermanWord(word: string): Promise<boolean> {
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=de|en`
    const res = await fetch(url, { headers: { Accept: 'application/json' } })
    if (!res.ok) return false
    const data: any = await res.json()
    const translation = data?.responseData?.translatedText
    // Relax validation: skip strict match threshold, keep basic sanity checks
    const normalizeInput = (s: string) => s.toLowerCase().replace(/^(der|die|das)\s+/i, '').replace(/[^a-zäöüß]/g, '')
    const normalizedInput = normalizeInput(word)

    // Check if we got a valid translation
    if (typeof translation !== 'string' || !translation.length) return false

    // If translation is the same as input (or very similar), it's likely not a real word
    const normalizedTranslation = translation.toLowerCase().replace(/[^a-z]/g, '')
    if (normalizedTranslation === normalizedInput) return false
    if (normalizedTranslation.length < 2) return false
    // Reject if translation just contains the input (garbage echo)
    if (normalizedTranslation.includes(normalizedInput) && normalizedInput.length > 5) return false

    return true
  } catch {
    return false
  }
}
