import type { Card } from '../types'

type FlashcardProps = {
  currentCard: Card | undefined
  showBack: boolean
  onToggleBack: () => void
  onNext: () => void
  onGrade: (isCorrect: boolean) => void
  onShuffle: () => void
  hasCards: boolean
  reviewCategory: string | null
  categories: string[]
  onSelectReviewCategory: (value: string) => void
}

export function Flashcard({
  currentCard,
  showBack,
  onToggleBack,
  onNext,
  onGrade,
  onShuffle,
  hasCards,
  reviewCategory,
  categories,
  onSelectReviewCategory
}: FlashcardProps) {
  return (
    <div className="flashcard">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Review</p>
          <h2>Flash card</h2>
        </div>
        <div className="mini-actions">
          <label className="inline-field">
            <span>Deck</span>
            <select value={reviewCategory || ''} onChange={(e) => onSelectReviewCategory(e.target.value)}>
              <option value="">All</option>
              <option value="__uncategorized__">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>
          <button className="ghost" onClick={onToggleBack} disabled={!currentCard}>
            {showBack ? 'Hide' : 'Reveal'}
          </button>
          <button className="ghost" onClick={onNext} disabled={!hasCards}>
            Next
          </button>
        </div>
      </div>

      {currentCard ? (
        <div className="card-face" onClick={onToggleBack}>
          <p className="card-label">{showBack ? 'English' : 'Deutsch'}</p>
          <p className="card-word">{showBack ? currentCard.english || 'No translation yet' : currentCard.german}</p>
          {!showBack && currentCard.variants && currentCard.variants.length > 0 && (
            <p className="card-variants">
              {currentCard.variants.map((variant, idx) => (
                <span key={idx}>{variant}<br /></span>
              ))}
            </p>
          )}
          {currentCard.note && showBack && <p className="card-note">{currentCard.note}</p>}
        </div>
      ) : (
        <div className="empty">Add cards to start reviewing.</div>
      )}

      <div className="panel-actions">
        <button className="ghost" onClick={onShuffle} disabled={!hasCards}>
          Shuffle
        </button>
        <button className="secondary" onClick={() => onGrade(false)} disabled={!hasCards}>
          Need practice
        </button>
        <button className="primary" onClick={() => onGrade(true)} disabled={!hasCards}>
          I knew it
        </button>
      </div>
    </div>
  )
}
