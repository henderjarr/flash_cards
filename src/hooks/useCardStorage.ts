import { useState, useEffect } from 'react'
import type { Card } from '../types'
import { STORAGE_KEY } from '../constants'

export function useCardStorage() {
  const [cards, setCards] = useState<Card[]>(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY)
      return cached ? (JSON.parse(cached) as Card[]) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cards))
  }, [cards])

  return { cards, setCards }
}
