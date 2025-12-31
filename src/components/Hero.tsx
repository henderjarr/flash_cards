import { Toast } from './Toast'

type HeroProps = {
  stats: {
    total: number
    correct: number
    wrong: number
    accuracy: number
  }
  onSample: () => void
  onShuffle: () => void
  hasCards: boolean
  flashMessage: string
  flashContext: 'global' | 'import' | 'single' | null
  onDismiss: () => void
}

export function Hero({ stats, onSample, onShuffle, hasCards, flashMessage, flashContext, onDismiss }: HeroProps) {
  return (
    <header className="hero">
      <div>
        <p className="eyebrow">Deutsch lernen</p>
        <h1>Flash cards built for fast copy and paste</h1>
        <p className="lede">
          Paste vocab in bulk, store it locally, and flip through cards to stay sharp. Nothing leaves your browser.
        </p>
        <div className="hero-actions">
          <button className="primary" onClick={onSample}>Load sample list</button>
          <button className="ghost" onClick={onShuffle} disabled={!hasCards}>
            Shuffle deck
          </button>
        </div>
        {flashMessage && (!flashContext || flashContext === 'global') && (
          <Toast message={flashMessage} onDismiss={onDismiss} />
        )}
      </div>
      <div className="hero-stats">
        <div className="stat">
          <p className="label">Saved words</p>
          <p className="value">{stats.total}</p>
        </div>
        <div className="stat">
          <p className="label">Reviewed</p>
          <p className="value">{stats.correct + stats.wrong}</p>
        </div>
        <div className="stat">
          <p className="label">Accuracy</p>
          <p className="value">{stats.accuracy}%</p>
        </div>
      </div>
    </header>
  )
}
