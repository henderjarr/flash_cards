export type Card = {
  id: string
  german: string
  english: string
  variants?: string[]
  note?: string
  category?: string
  correct: number
  wrong: number
  createdAt: number
}

export type FlashContext = 'global' | 'import' | 'single'

export type TranslationLanguage = 'de' | 'en'

export type Article = 'der' | 'die' | 'das'
