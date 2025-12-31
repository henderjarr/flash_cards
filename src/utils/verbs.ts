export function isLikelyVerb(word: string): boolean {
  const lower = word.toLowerCase()
  
  // Exclude capitalized words - they're nouns
  if (word[0] === word[0].toUpperCase()) return false
  
  // German infinitives end in -en or -n (but not just any -n)
  if (lower.endsWith('en')) return true
  if (lower.endsWith('eln') || lower.endsWith('ern')) return true
  
  // Only check for conjugated forms if the word is NOT capitalized and has common verb endings
  // Avoid matching nouns that just happen to end in these letters
  if (/^(ge)?[a-zäöüß]+(st|en|et)$/.test(lower)) return true
  
  // Very specific check for -e ending (ich form) - must be at least 4 letters to avoid false positives
  if (lower.length >= 4 && lower.endsWith('e') && !lower.endsWith('ie') && !lower.endsWith('ue')) {
    // Common verb stems
    if (/^(geh|komm|mach|sag|hab|werd|seh|steh|nehm|geb|lieg|fall|kauf|lern|spiel|arbeit|wohn|leb)e$/.test(lower)) return true
  }
  
  return false
}

export function getInfinitive(word: string): string {
  const lower = word.toLowerCase()
  
  // Already infinitive
  if (lower.endsWith('en') || (lower.endsWith('n') && !lower.endsWith('en'))) {
    return lower
  }
  
  // Common irregular verbs - map conjugated forms to infinitive
  const irregulars: Record<string, string> = {
    'bin': 'sein', 'bist': 'sein', 'ist': 'sein', 'sind': 'sein', 'seid': 'sein',
    'habe': 'haben', 'hast': 'haben', 'hat': 'haben', 'habt': 'haben',
    'werde': 'werden', 'wirst': 'werden', 'wird': 'werden', 'werdet': 'werden',
    'gehe': 'gehen', 'gehst': 'gehen', 'geht': 'gehen',
    'komme': 'kommen', 'kommst': 'kommen', 'kommt': 'kommen',
    'mache': 'machen', 'machst': 'machen', 'macht': 'machen',
  }
  
  if (irregulars[lower]) return irregulars[lower]
  
  // Try to guess infinitive from conjugated form
  if (lower.endsWith('st')) return lower.slice(0, -2) + 'en'
  if (lower.endsWith('t') && lower.length > 2) return lower.slice(0, -1) + 'en'
  if (lower.endsWith('e')) return lower.slice(0, -1) + 'en'
  
  return lower + 'en'
}

export function conjugateVerb(infinitive: string): string[] {
  const lower = infinitive.toLowerCase()
  
  // Handle irregular verbs
  if (lower === 'sein') {
    return ['ich bin', 'du bist', 'er, sie, es ist', 'wir sind', 'ihr seid', 'sie, Sie sind']
  }
  if (lower === 'haben') {
    return ['ich habe', 'du hast', 'er, sie, es hat', 'wir haben', 'ihr habt', 'sie, Sie haben']
  }
  if (lower === 'werden') {
    return ['ich werde', 'du wirst', 'er, sie, es wird', 'wir werden', 'ihr werdet', 'sie, Sie werden']
  }
  
  // Regular verb conjugation
  const stem = lower.endsWith('en') ? lower.slice(0, -2) : lower.slice(0, -1)
  
  return [
    `ich ${stem}e`,
    `du ${stem}st`,
    `er, sie, es ${stem}t`,
    `wir ${stem}en`,
    `ihr ${stem}t`,
    `sie, Sie ${stem}en`
  ]
}
