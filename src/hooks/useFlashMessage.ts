import { useState } from 'react'
import type { FlashContext } from '../types'

export function useFlashMessage() {
  const [flashMessage, setFlashMessage] = useState('')
  const [flashContext, setFlashContext] = useState<FlashContext | null>(null)

  function showMessage(text: string, context: FlashContext = 'global') {
    setFlashMessage(text)
    setFlashContext(context)
    window.setTimeout(() => {
      setFlashMessage('')
      setFlashContext(null)
    }, 2600)
  }

  function dismissMessage() {
    setFlashMessage('')
    setFlashContext(null)
  }

  return { flashMessage, flashContext, showMessage, dismissMessage }
}
