import type { Article } from '../types'

export function generateFeminineForm(word: string): string | null {
  const lower = word.toLowerCase()
  
  // Words ending in -er: er → erin (Kellner → Kellnerin, Lehrer → Lehrerin)
  if (lower.endsWith('er')) {
    return word.slice(0, -2) + 'erin'
  }
  
  // Words ending in -or: or → orin (Direktor → Direktorin)
  if (lower.endsWith('or')) {
    return word.slice(0, -2) + 'orin'
  }
  
  // Words ending in -ent: ent → entin (Präsident → Präsidentin, Student → Studentin)
  if (lower.endsWith('ent')) {
    return word.slice(0, -3) + 'entin'
  }
  
  // Words ending in -ist: ist → istin (Journalist → Journalistin)
  if (lower.endsWith('ist')) {
    return word.slice(0, -3) + 'istin'
  }
  
  // Words ending in -ig: ig → igin (König → Königin)
  if (lower.endsWith('ig')) {
    return word.slice(0, -2) + 'in'
  }
  
  // Words ending in -ling: ling → ??? (no clear feminine, skip)
  if (lower.endsWith('ling')) {
    return null
  }
  
  return null
}

export function guessGermanGender(word: string): Article {
  const lower = word.toLowerCase()
  // Neuter endings first
  if (/chen$|lein$|ment$|um$|ma$/.test(lower)) return 'das'
  // Feminine: check specific endings before general -in, -e
  // Order matters: longer/more specific patterns first
  if (/erin$|orin$|entin$|istin$/.test(lower)) return 'die'
  if (/keit$|heit$|ung$|schaft$|tät$|tion$|ik$|ie$|ur$|enz$|anz$/.test(lower)) return 'die'
  if (/in$/.test(lower)) return 'die'
  if (lower.endsWith('e')) return 'die'
  // Masculine endings - but exclude if already matched feminine
  if (/ist$|ling$|or$|us$|ich$|er$/.test(lower)) return 'der'
  return 'der'
}

export function withArticleIfNeeded(german: string, includeArticle: boolean): string {
  if (!includeArticle) return german
  const w = german.trim()
  if (!w) return w
  if (/^(der|die|das)\s+/i.test(w)) return w
  
  const firstChar = w[0]
  const isCapitalized = firstChar === firstChar.toUpperCase() && firstChar !== firstChar.toLowerCase()
  if (!isCapitalized) return w
  
  const article = guessGermanGender(w)
  const noun = w.slice(0, 1).toUpperCase() + w.slice(1)
  return `${article} ${noun}`
}

export function getMasculineFeminineWithArticles(word: string, includeArticle: boolean): { masculine: string; feminine: string } | null {
  // Strip any existing article first
  const cleanWord = word.replace(/^(der|die|das)\s+/i, '').trim()
  const lower = cleanWord.toLowerCase()
  // Capitalize properly for nouns
  const capitalize = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
  
  let mascWord = cleanWord
  let femWord: string | null = null
  
  // Detect if input is feminine and convert to masculine
  if (lower.endsWith('erin')) {
    mascWord = capitalize(cleanWord.slice(0, -4) + 'er')
    femWord = capitalize(cleanWord)
  } else if (lower.endsWith('orin')) {
    mascWord = capitalize(cleanWord.slice(0, -4) + 'or')
    femWord = capitalize(cleanWord)
  } else if (lower.endsWith('entin')) {
    mascWord = capitalize(cleanWord.slice(0, -5) + 'ent')
    femWord = capitalize(cleanWord)
  } else if (lower.endsWith('istin')) {
    mascWord = capitalize(cleanWord.slice(0, -5) + 'ist')
    femWord = capitalize(cleanWord)
  } else if (lower.endsWith('in') && !lower.endsWith('erin') && !lower.endsWith('orin') && !lower.endsWith('entin') && !lower.endsWith('istin')) {
    const base = cleanWord.slice(0, -2)
    if (/[aeiouäöü][a-z]*$/.test(base)) {
      mascWord = capitalize(base + 'ig')
      femWord = capitalize(cleanWord)
    }
  }
  
  // If not feminine, generate feminine from masculine
  if (!femWord) {
    const femForm = generateFeminineForm(mascWord)
    if (!femForm) return null
    femWord = capitalize(femForm)
  }
  
  // Add articles
  const masculineWithArticle = withArticleIfNeeded(mascWord, includeArticle)
  const feminineWithArticle = withArticleIfNeeded(femWord, includeArticle)
  
  return { masculine: masculineWithArticle, feminine: feminineWithArticle }
}
