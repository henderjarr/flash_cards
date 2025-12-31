import { useState, useEffect } from 'react'
import { SETTINGS_KEY } from '../constants'

export function useSettings() {
  const [includeArticle, setIncludeArticle] = useState<boolean>(() => {
    try {
      const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')
      return !!s.includeArticle
    } catch {
      return true
    }
  })

  const [singleColumnSource, setSingleColumnSource] = useState<'de' | 'en'>(() => {
    try {
      const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')
      return s.singleColumnSource === 'en' ? 'en' : 'de'
    } catch {
      return 'de'
    }
  })

  useEffect(() => {
    const s = { includeArticle, singleColumnSource }
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
  }, [includeArticle, singleColumnSource])

  return { includeArticle, setIncludeArticle, singleColumnSource, setSingleColumnSource }
}
