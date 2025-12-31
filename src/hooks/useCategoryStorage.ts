import { useState, useEffect } from 'react'
import { CATEGORIES_KEY } from '../constants'

export function useCategoryStorage() {
  const [categories, setCategories] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(CATEGORIES_KEY)
      const arr = raw ? JSON.parse(raw) : []
      return Array.isArray(arr) ? arr.filter((c) => typeof c === 'string').slice(0, 200) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories))
  }, [categories])

  return { categories, setCategories }
}
