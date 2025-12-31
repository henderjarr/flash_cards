import { useEffect, useMemo, useState } from 'react'
import './App.css'
import type { Card, FlashContext } from './types'
import { normalize, buildId, parseGermanVariants } from './utils/text'
import { isLikelyVerb, getInfinitive, conjugateVerb } from './utils/verbs'
import { getMasculineFeminineWithArticles, withArticleIfNeeded } from './utils/german'
import { translateText, fetchTranslationOptions, fetchArticleFromWikidata, fetchArticleFromWiktionary } from './utils/translation'
import { validateGermanWord } from './utils/validation'
import { useFlashMessage } from './hooks/useFlashMessage'
import { useCardStorage } from './hooks/useCardStorage'
import { useCategoryStorage } from './hooks/useCategoryStorage'
import { useSettings } from './hooks/useSettings'
import { Hero } from './components/Hero'
import { CategoriesPanel } from './components/CategoriesPanel'
import { Flashcard } from './components/Flashcard'
import { Toast } from './components/Toast'

function App() {
  const { cards, setCards } = useCardStorage()
  const { categories, setCategories } = useCategoryStorage()
  const { includeArticle, setIncludeArticle, singleColumnSource, setSingleColumnSource } = useSettings()
  const { flashMessage, flashContext, showMessage, dismissMessage } = useFlashMessage()

  const [pasteText, setPasteText] = useState('')
  const [manualGerman, setManualGerman] = useState('')
  const [manualEnglish, setManualEnglish] = useState('')
  const [manualNote, setManualNote] = useState('')
  const [manualVariants, setManualVariants] = useState('')
  const [manualCategory, setManualCategory] = useState('')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showBack, setShowBack] = useState(false)
  const [translating, setTranslating] = useState(false)
  const [editingCardId, setEditingCardId] = useState<string | null>(null)
  const [editTranslation, setEditTranslation] = useState('')
  const [editNote, setEditNote] = useState('')
  const [editVariants, setEditVariants] = useState('')
  const [editCategory, setEditCategory] = useState('')
  const [newCategory, setNewCategory] = useState('')
  const [reviewCategory, setReviewCategory] = useState<string | null>(null)
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({})
  const [translationOptions, setTranslationOptions] = useState<string[]>([])
  const [translationOptionsTarget, setTranslationOptionsTarget] = useState<'en' | 'de' | null>(null)

  const filteredCards = useMemo(() => {
    if (!reviewCategory) return cards
    if (reviewCategory === '__uncategorized__') return cards.filter((c) => !c.category)
    return cards.filter((c) => c.category === reviewCategory)
  }, [cards, reviewCategory])

  const groupedByCategory = useMemo(() => {
    const groups: Record<string, Card[]> = {}
    for (const card of cards) {
      const key = card.category?.trim() || '__uncategorized__'
      if (!groups[key]) groups[key] = []
      groups[key].push(card)
    }
    return Object.entries(groups).map(([key, list]) => ({
      key,
      label: key === '__uncategorized__' ? 'Uncategorized' : key,
      cards: list,
    }))
  }, [cards])

  

  useEffect(() => {
    if (filteredCards.length === 0) {
      setCurrentIndex(0)
      setShowBack(false)
      return
    }
    if (currentIndex > filteredCards.length - 1) {
      setCurrentIndex(0)
      setShowBack(false)
    }
  }, [filteredCards, currentIndex])

  useEffect(() => {
    setCurrentIndex(0)
    setShowBack(false)
  }, [reviewCategory])

  const stats = useMemo(() => {
    const total = cards.length
    const correct = cards.reduce((sum, card) => sum + card.correct, 0)
    const wrong = cards.reduce((sum, card) => sum + card.wrong, 0)
    const accuracy = correct + wrong === 0 ? 0 : Math.round((correct / (correct + wrong)) * 100)
    return { total, correct, wrong, accuracy }
  }, [cards])

  const currentCard = filteredCards[currentIndex]

  function clearTranslationOptions() {
    setTranslationOptions([])
    setTranslationOptionsTarget(null)
  }

  function addCards(entries: { german: string; english: string; variants?: string; note?: string; category?: string }[], context: FlashContext = 'global') {
    if (!entries.length) {
      showMessage('Nothing to add', context)
      return
    }

    setCards((prev) => {
      const seen = new Set(prev.map((c) => `${normalize(c.german)}|${normalize(c.english)}|${normalize(c.category || '')}`))
      const toAdd: Card[] = []

      entries.forEach((entry) => {
        const key = `${normalize(entry.german)}|${normalize(entry.english)}|${normalize(entry.category || '')}`
        if (seen.has(key)) return
        seen.add(key)
        const variantsList = entry.variants
          ? entry.variants
              .split(/\s*\|\s*/)
              .map((v) => v.trim())
              .filter((v) => v && v !== entry.german)
          : undefined
        toAdd.push({
          id: buildId(entry.german),
          german: entry.german.trim(),
          english: entry.english.trim(),
          variants: variantsList && variantsList.length > 0 ? variantsList : undefined,
          category: entry.category?.trim() || undefined,
          note: entry.note?.trim(),
          correct: 0,
          wrong: 0,
          createdAt: Date.now(),
        })
      })

      if (!toAdd.length) {
        showMessage('All entries already stored', context)
        return prev
      }

      showMessage(`Added ${toAdd.length} new card${toAdd.length === 1 ? '' : 's'}`, context)
      return [...toAdd, ...prev]
    })
  }

  async function handlePasteImport(category?: string) {
    // Parse lines and automatically extract/generate masculine/feminine pairs or verb conjugations
    const rawEntries = pasteText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        // Try tab separator
        const tabSplit = line.split('\t')
        if (tabSplit.length === 2) {
          const { main } = parseGermanVariants(tabSplit[0])
          return { german: main, english: tabSplit[1] }
        }
        // Try dash separator
        const dashMatch = line.split(/\s*-\s*/)
        if (dashMatch.length === 2) {
          const { main } = parseGermanVariants(dashMatch[0])
          return { german: main, english: dashMatch[1] }
        }
        // Try comma separator
        const commaMatch = line.split(/,\s*/)
        if (commaMatch.length === 2) {
          const { main } = parseGermanVariants(commaMatch[0])
          return { german: main, english: commaMatch[1] }
        }
        // Single column
        const { main } = parseGermanVariants(line)
        return { german: main, english: '' }
      })
      .filter((entry) => entry.german.trim().length > 0)

    if (!rawEntries.length) {
      showMessage('Nothing to add', 'import')
      return
    }
    
    setTranslating(true)
    try {
      const filled: { german: string; english: string; variants?: string; note?: string; category?: string }[] = []
      let skipped = 0
      
      for (const e of rawEntries) {
        let g = e.german
        let en = e.english
        
        // Translate if needed
        if (g && !en) {
          try {
            en = await translateText(g, 'de', 'en')
          } catch {}
        } else if (!g && en) {
          try {
            g = await translateText(en, 'en', 'de')
          } catch {}
        } else if (!g && !en) {
          const text = e.german || e.english
          if (text) {
            if (singleColumnSource === 'de') {
              g = text
              try {
                en = await translateText(g, 'de', 'en')
              } catch {}
            } else {
              en = text
              try {
                g = await translateText(en, 'en', 'de')
              } catch {}
            }
          }
        }
        
        // Validate base German word before processing
        const baseGerman = (g || e.german || '').replace(/^(der|die|das)\s+/i, '')
        const isValidBase = await validateGermanWord(baseGerman)
        if (!isValidBase) {
          skipped += 1
          continue
        }

        // Process German word to get variants (with validation)
        const { main: germanMain, variants: germanVariants } = await processGermanWord(g || e.german)
        
        filled.push({
          german: germanMain,
          english: en || e.english,
          variants: germanVariants.length > 0 ? germanVariants.join(' | ') : undefined,
          category,
        })
      }
      
      addCards(filled, 'import')
      if (skipped > 0) {
        showMessage(`Skipped ${skipped} invalid entr${skipped === 1 ? 'y' : 'ies'} (unrecognized)`, 'import') 
      }
      setPasteText('')
    } finally {
      setTranslating(false)
    }
  }

  function clearManualInputs() {
    setManualGerman('')
    setManualEnglish('')
    setManualNote('')
    setManualVariants('')
    setManualCategory('')
    clearTranslationOptions()
  }

  function handleAddCategory() {
    const name = newCategory.trim()
    if (!name) {
      showMessage('Enter a category name', 'global')
      return
    }
    const exists = categories.some((c) => normalize(c) === normalize(name))
    if (exists) {
      showMessage('Category already exists', 'global')
      return
    }
    setCategories((prev) => [name, ...prev].slice(0, 200))
    setNewCategory('')
    showMessage('Category added', 'global')
  }

  function handleRemoveCategory(name: string) {
    setCategories((prev) => prev.filter((c) => normalize(c) !== normalize(name)))
    if (normalize(manualCategory) === normalize(name)) {
      setManualCategory('')
    }
  }

  async function handleManualAdd(categoryOverride?: string) {
    if (!manualGerman.trim()) {
      showMessage('Add a German word')
      return
    }
    
    // Parse any manual variants the user provided
    const { main: baseWord, variants: parsedVariants } = parseGermanVariants(manualGerman)
    
    // Check if this word already exists in the deck
    const normalizedGerman = normalize(baseWord)
    const normalizedEnglish = normalize(manualEnglish)
    const normalizedCategory = normalize(categoryOverride || manualCategory)
    const alreadyExists = cards.some((c) => 
      normalize(c.german) === normalizedGerman && normalize(c.english) === normalizedEnglish && normalize(c.category || '') === normalizedCategory
    )
    
    if (alreadyExists) {
      showMessage('Card already exists', 'single')
      clearManualInputs()
      return
    }
    
    // First, validate that the word exists in German
    const wordToValidate = baseWord.replace(/^(der|die|das)\s+/i, '')
    const wordExists = await validateGermanWord(wordToValidate)
    
    if (!wordExists) {
      showMessage('Rejected: unknown word', 'single')
      // Clear inputs when the entry is rejected
      setManualGerman('')
      setManualEnglish('')
      setManualNote('')
      setManualVariants('')
      return
    }
    
    // Process the German word (validate generated forms)
    const { main: germanMain, variants: germanVariants } = await processGermanWord(baseWord)
    
    // Add any other manually parsed variants
    germanVariants.push(...parsedVariants)
    
    addCards([{ 
      german: germanMain, 
      english: manualEnglish, 
      variants: germanVariants.length > 0 ? germanVariants.join(' | ') : manualVariants,
      note: manualNote,
      category: categoryOverride || manualCategory
    }], 'single')
    setManualGerman('')
    setManualEnglish('')
    setManualNote('')
    setManualVariants('')
    setManualCategory('')
    clearTranslationOptions()
  }

  

  async function addArticleSmart(word: string) {
    const article = (await fetchArticleFromWikidata(word)) || (await fetchArticleFromWiktionary(word))
    if (article) {
      const clean = word.replace(/^(der|die|das)\s+/i, '').trim()
      const noun = clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : word
      return `${article} ${noun}`
    }
    // No article found from authoritative source; leave unchanged and inform user
    showMessage('Could not fetch article; please add manually', 'global')
    return word
  }

  async function processGermanWord(word: string): Promise<{ main: string; variants: string[] }> {
    const clean = word.replace(/^(der|die|das)\s+/i, '').trim()
    if (!clean) return { main: withArticleIfNeeded(word, includeArticle), variants: [] }

    // If the (article-stripped) word is capitalized or a phrase, treat as noun/phrase and skip verb path
    const firstChar = clean[0]
    const isCapitalized = firstChar === firstChar.toUpperCase() && firstChar !== firstChar.toLowerCase()
    if (isCapitalized || clean.includes(' ')) {
      const main = await addArticleSmart(word)
      return { main, variants: [] }
    }

    if (isLikelyVerb(clean)) {
      const infinitive = getInfinitive(word)
      // Validate the infinitive exists before conjugating
      const isValidVerb = await validateGermanWord(infinitive)
      if (isValidVerb) {
        return { main: infinitive, variants: conjugateVerb(infinitive) }
      }
      // If not a valid verb, treat as noun
      const main = await addArticleSmart(word)
      return { main, variants: [] }
    }
    const mfPair = getMasculineFeminineWithArticles(word, includeArticle)
    if (mfPair) {
      const femForm = mfPair.feminine.replace(/^(der|die|das)\s+/i, '')
      const isValid = await validateGermanWord(femForm)
      return {
        main: mfPair.masculine,
        variants: isValid ? [mfPair.feminine] : []
      }
    }
    
    const main = await addArticleSmart(word)
    return { main, variants: [] }
  }

  async function handleManualTranslate() {
    if (translating) return
    try {
      setTranslating(true)
      if (manualGerman && !manualEnglish) {
        const options = await fetchTranslationOptions(manualGerman, 'de', 'en')
        setTranslationOptions(options)
        setTranslationOptionsTarget('en')
        const chosen = options[0] || ''
        setManualEnglish(chosen)
        
        // Also process the German word to add article if needed
        const { main: baseWord } = parseGermanVariants(manualGerman)
        if (isLikelyVerb(baseWord)) {
          const infinitive = getInfinitive(baseWord)
          setManualGerman(infinitive)
        } else {
          const mfPair = getMasculineFeminineWithArticles(baseWord, includeArticle)
          if (mfPair) {
            setManualGerman(mfPair.masculine)
            // Show feminine form in note field
            setManualNote(mfPair.feminine)
          } else {
            const withArticle = await addArticleSmart(baseWord)
            setManualGerman(withArticle)
          }
        }
        
        showMessage('Translated to English', 'single')
        return
      }
      if (manualEnglish && !manualGerman) {
        const options = await fetchTranslationOptions(manualEnglish, 'en', 'de')
        setTranslationOptions(options)
        setTranslationOptionsTarget('de')
        const first = options[0]
        if (first) {
          const withArticle = await addArticleSmart(first)
          setManualGerman(withArticle)
        }
        
        // Process to show feminine variant in note if applicable
        const mfPair = getMasculineFeminineWithArticles(first || '', includeArticle)
        if (mfPair) {
          setManualGerman(mfPair.masculine)
          setManualNote(mfPair.feminine)
        }
        
        showMessage('Translated to German', 'single')
        return
      }
      showMessage('Enter a word on one side to translate', 'single')
    } finally {
      setTranslating(false)
    }
  }

  async function testTranslator() {
    try {
      setTranslating(true)
      const result = await translateText('Haus', 'de', 'en')
      if (result && typeof result === 'string') {
        showMessage('Translator OK')
      }
    } catch {
      // translateText already shows a toast
    } finally {
      setTranslating(false)
    }
  }

  function handleDelete(id: string) {
    setCards((prev) => prev.filter((card) => card.id !== id))
    showMessage('Removed card')
  }

  function startEditCard(card: Card) {
    setEditingCardId(card.id)
    setEditTranslation(card.english)
    setEditNote(card.note || '')
    setEditVariants(card.variants ? card.variants.join(' | ') : '')
    setEditCategory(card.category || '')
  }

  function saveEditCard() {
    if (!editingCardId) return
    const variantsList = editVariants
      .split(/\s*\|\s*/)
      .map((v) => v.trim())
      .filter((v) => v)
    setCards((prev) =>
      prev.map((card) =>
        card.id === editingCardId
          ? {
              ...card,
              english: editTranslation,
              note: editNote || undefined,
              variants: variantsList.length > 0 ? variantsList : undefined,
              category: editCategory.trim() ? editCategory.trim() : undefined,
            }
          : card,
      ),
    )
    setEditingCardId(null)
    setEditTranslation('')
    setEditNote('')
    setEditVariants('')
    setEditCategory('')
    showMessage('Card updated')
  }

  function cancelEditCard() {
    setEditingCardId(null)
    setEditTranslation('')
    setEditNote('')
    setEditVariants('')
    setEditCategory('')
  }

  function handleShuffle() {
    setCards((prev) => {
      const copy = [...prev]
      const pool = reviewCategory
        ? copy.filter((c) => (reviewCategory === '__uncategorized__' ? !c.category : c.category === reviewCategory))
        : copy
      for (let i = pool.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[pool[i], pool[j]] = [pool[j], pool[i]]
      }
      if (!reviewCategory) return pool
      // merge shuffled pool back keeping other categories order
      const result: Card[] = []
      const poolQueue = [...pool]
      for (const c of copy) {
        const match = reviewCategory === '__uncategorized__' ? !c.category : c.category === reviewCategory
        if (match) {
          const next = poolQueue.shift()
          if (next) result.push(next)
        } else {
          result.push(c)
        }
      }
      return result
    })
    setCurrentIndex(0)
    setShowBack(false)
    showMessage('Shuffled')
  }

  function toggleCategoryCollapse(key: string) {
    setCollapsedCategories((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  function handleSelectReviewCategory(value: string) {
    if (!value) {
      setReviewCategory(null)
      return
    }
    setReviewCategory(value)
  }

  function nextCard() {
    if (!filteredCards.length) return
    setShowBack(false)
    setCurrentIndex((prev) => (prev + 1) % filteredCards.length)
  }

  function handleGrade(isCorrect: boolean) {
    if (!currentCard) return
    setCards((prev) =>
      prev.map((card) =>
        card.id === currentCard.id
          ? {
              ...card,
              correct: card.correct + (isCorrect ? 1 : 0),
              wrong: card.wrong + (isCorrect ? 0 : 1),
            }
          : card,
      ),
    )
    nextCard()
  }

  function handleResetStats() {
    setCards((prev) => prev.map((card) => ({ ...card, correct: 0, wrong: 0 })))
    showMessage('Stats reset')
  }

  function handleClearAll() {
    if (!confirm('Remove all stored cards?')) return
    setCards([])
    setCurrentIndex(0)
    setShowBack(false)
    showMessage('Cleared all cards')
  }

  function handleSample() {
    setPasteText(
      ['Guten Morgen - Good morning', 'Entschuldigung - , includeArticleSorry', 'Ich verstehe nicht - I do not understand', 'Wie viel kostet das? - How much is that?', 'Der Bahnhof - The train station', 'die Rechnung - the bill', 'links - left', 'rechts - right', 'oben - up'].join('\n'),
    )
  }

  return (
    <div className="shell">
      <Hero
        stats={stats}
        onSample={handleSample}
        onShuffle={handleShuffle}
        hasCards={cards.length > 0}
        flashMessage={flashMessage}
        flashContext={flashContext}
        onDismiss={dismissMessage}
      />

      <CategoriesPanel
        categories={categories}
        newCategory={newCategory}
        onNewCategoryChange={setNewCategory}
        onAdd={handleAddCategory}
        onRemove={handleRemoveCategory}
      />

      <section className="panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Import</p>
            <h2>Quick paste</h2>
          </div>
          <div className="panel-actions">
            <button className="ghost" onClick={() => setPasteText('')} disabled={!pasteText.trim()}>
              Clear text
            </button>
            <button className="ghost" onClick={handleSample}>Sample</button>
            <button className="primary" onClick={() => handlePasteImport(undefined)} disabled={!pasteText.trim() || translating}>
              {translating ? 'Translating...' : 'Translate + add (uncategorized)'}
            </button>
          </div>
        </div>
        <p className="helper">One word per line. Use "word - translation" or tab/comma pairs. Or paste single-column and let me translate.</p>
        <div className="translator-controls">
          <label className="inline-field">
            <span>Single-column source</span>
            <select value={singleColumnSource} onChange={(e) => setSingleColumnSource(e.target.value as 'de' | 'en')}>
              <option value="de">German</option>
              <option value="en">English</option>
            </select>
          </label>
          <label className="inline-checkbox">
            <input type="checkbox" checked={includeArticle} onChange={(e) => setIncludeArticle(e.target.checked)} />
            <span>Add article to German nouns (beta)</span>
          </label>
          <button className="ghost" onClick={testTranslator} disabled={translating}>Test</button>
          <span className="warn-text">Using MyMemory (free). Large pastes may be rate-limited.</span>
        </div>
        <div className="category-actions">
          <p className="helper">Add to category:</p>
          <div className="option-list">
            {categories.length === 0 && <span className="warn-text">Create a category above to file imports.</span>}
            {categories.map((cat) => (
              <button
                key={cat}
                className="ghost"
                disabled={!pasteText.trim() || translating}
                onClick={() => handlePasteImport(cat)}
              >
                Translate + add to {cat}
              </button>
            ))}
            <button
              className="ghost"
              disabled={!pasteText.trim() || translating}
              onClick={() => handlePasteImport(undefined)}
            >
              Translate + add (uncategorized)
            </button>
          </div>
        </div>
        {flashMessage && flashContext === 'import' && (
          <Toast message={flashMessage} onDismiss={dismissMessage} />
        )}
        <textarea
          className="paste-area"
          rows={6}
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          placeholder="der Hund - the dog\nIch habe Hunger - I am hungry"
        />
      </section>

      <section className="panel grid">
        <div>
          <div className="panel-header">
            <div>
              <p className="eyebrow">Add one</p>
              <h2>Single entry</h2>
            </div>
          </div>
          <div className="form-grid">
            <label className="field">
              <span>German</span>
              <input value={manualGerman} onChange={(e) => setManualGerman(e.target.value)} placeholder="das Haus" />
            </label>
            <label className="field">
              <span>Translation</span>
              <input value={manualEnglish} onChange={(e) => setManualEnglish(e.target.value)} placeholder="the house" />
            </label>
            <label className="field">
              <span>Variants (gender/form)</span>
              <input value={manualVariants} onChange={(e) => setManualVariants(e.target.value)} placeholder="die Häuser, etc." />
            </label>
            <label className="field">
              <span>Note</span>
              <input value={manualNote} onChange={(e) => setManualNote(e.target.value)} placeholder="plural: die Haeuser" />
            </label>
          </div>
          {flashMessage && flashContext === 'single' && (
            <Toast message={flashMessage} onDismiss={dismissMessage} />
          )}
          {translationOptions.length > 0 && (
            <div className="translation-options">
              <p className="helper">Pick a translation option:</p>
              <div className="option-list">
                {translationOptions.map((opt, idx) => (
                  <button
                    key={idx}
                    className="ghost"
                    onClick={async () => {
                      if (translationOptionsTarget === 'en') {
                        setManualEnglish(opt)
                      } else if (translationOptionsTarget === 'de') {
                        const withArticle = await addArticleSmart(opt)
                        setManualGerman(withArticle)
                      }
                    }}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="category-actions">
            <p className="helper">Save directly to a category:</p>
            <div className="option-list">
              {categories.length === 0 && <span className="warn-text">Create a category above to file cards.</span>}
              {categories.map((cat) => (
                <button
                  key={cat}
                  className="ghost"
                  disabled={!manualGerman.trim()}
                  onClick={() => handleManualAdd(cat)}
                >
                  Save to {cat}
                </button>
              ))}
              <button
                className="ghost"
                disabled={!manualGerman.trim()}
                onClick={() => handleManualAdd('')}
              >
                Save uncategorized
              </button>
            </div>
          </div>
          <div className="panel-actions">
            <button className="ghost" onClick={clearManualInputs} disabled={!manualGerman && !manualEnglish && !manualNote && !manualVariants}>
              Clear
            </button>
            <button className="ghost" onClick={handleManualTranslate} disabled={translating}>
              {translating ? 'Translating...' : 'Translate'}
            </button>
          </div>
          <div className="panel-actions"><button className="primary" onClick={() => handleManualAdd(manualCategory)}>Save card</button></div>
        </div>

        <Flashcard
          currentCard={currentCard}
          showBack={showBack}
          onToggleBack={() => setShowBack((prev) => !prev)}
          onNext={nextCard}
          onGrade={handleGrade}
          onShuffle={handleShuffle}
          hasCards={filteredCards.length > 0}
          reviewCategory={reviewCategory}
          categories={categories}
          onSelectReviewCategory={handleSelectReviewCategory}
        />
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Library</p>
            <h2>Stored cards</h2>
          </div>
          <div className="panel-actions">
            <button className="ghost" onClick={handleResetStats} disabled={!cards.length}>
              Reset stats
            </button>
            <button className="ghost" onClick={handleClearAll} disabled={!cards.length}>
              Clear all
            </button>
          </div>
        </div>
        {cards.length === 0 ? (
          <div className="empty">No cards yet. Paste some words to begin.</div>
        ) : (
          <div className="table">
            {groupedByCategory.map((group) => {
              const collapsed = !!collapsedCategories[group.key]
              return (
                <div className="table-group" key={group.key}>
                  <div className="table-group-header">
                    <button className="ghost" onClick={() => toggleCategoryCollapse(group.key)}>
                      {collapsed ? '▶' : '▼'} {group.label} ({group.cards.length})
                    </button>
                  </div>
                  {!collapsed && (
                    <>
                      <div className="table-head">
                        <span>German</span>
                        <span>Translation</span>
                        <span>Note</span>
                        <span>Category</span>
                        <span>Score</span>
                        <span></span>
                      </div>
                      {group.cards.map((card) => (
                        <div className="table-row" key={card.id}>
                          <span>{card.german}</span>
                          {editingCardId === card.id ? (
                            <>
                              <input
                                className="edit-input"
                                value={editTranslation}
                                onChange={(e) => setEditTranslation(e.target.value)}
                                placeholder="Translation"
                              />
                              <input
                                className="edit-input"
                                value={editVariants}
                                onChange={(e) => setEditVariants(e.target.value)}
                                placeholder="Variants (comma/slash separated)"
                              />
                              <input
                                className="edit-input"
                                value={editNote}
                                onChange={(e) => setEditNote(e.target.value)}
                                placeholder="Note"
                              />
                              <input
                                className="edit-input"
                                value={editCategory}
                                onChange={(e) => setEditCategory(e.target.value)}
                                placeholder="Category"
                              />
                              <span>
                                {card.correct} / {card.wrong}
                              </span>
                              <span className="edit-actions">
                                <button className="ghost" onClick={saveEditCard}>Save</button>
                                <button className="ghost" onClick={cancelEditCard}>Cancel</button>
                              </span>
                            </>
                          ) : (
                            <>
                              <span>{card.english || '--'}</span>
                              <span className="note-col">{card.variants ? card.variants.join(' | ') : '--'}</span>
                              <span className="note-col">{card.category || '--'}</span>
                              <span>
                                {card.correct} / {card.wrong}
                              </span>
                              <span>
                                <button className="ghost" onClick={() => startEditCard(card)}>Edit</button>
                                <button className="ghost danger" onClick={() => handleDelete(card.id)}>Delete</button>
                              </span>
                            </>
                          )}
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

export default App
