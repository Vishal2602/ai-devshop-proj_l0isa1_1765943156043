import { useState, useEffect, useRef, useCallback } from 'react'
import useTestStore from './stores/testStore'
import useSettingsStore from './stores/settingsStore'
import Header from './components/Layout/Header'
import Footer from './components/Layout/Footer'
import englishWords from './data/wordlists/english.json'
import './App.css'

// Utility to shuffle array
const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5)

// Generate words based on settings
const generateWords = (count = 50, punctuation = false, numbers = false) => {
  let words = shuffle(englishWords.words).slice(0, count)

  if (punctuation) {
    words = words.map((word, i) => {
      if (Math.random() < 0.15) word = word.charAt(0).toUpperCase() + word.slice(1)
      if (Math.random() < 0.1) word += ['!', '.', ',', '?', ';'][Math.floor(Math.random() * 5)]
      return word
    })
  }

  if (numbers) {
    words = words.map(word => {
      if (Math.random() < 0.1) return String(Math.floor(Math.random() * 1000))
      return word
    })
  }

  return words
}

// Mode Selector Component
function ModeSelector() {
  const { mode, setMode, subMode, setSubMode, duration, setDuration, wordCount, setWordCount } = useTestStore()
  const timeOptions = [15, 30, 60, 120]
  const wordOptions = [10, 25, 50, 100]

  return (
    <div className="mode-selector">
      <div className="mode-row">
        <div className="mode-group">
          <button
            className={`mode-btn ${subMode.punctuation ? 'active' : ''}`}
            onClick={() => setSubMode('punctuation', !subMode.punctuation)}
          >@ punctuation</button>
          <button
            className={`mode-btn ${subMode.numbers ? 'active' : ''}`}
            onClick={() => setSubMode('numbers', !subMode.numbers)}
          ># numbers</button>
        </div>
        <div className="mode-divider" />
        <div className="mode-group">
          <button className={`mode-btn ${mode === 'time' ? 'active' : ''}`} onClick={() => setMode('time')}>time</button>
          <button className={`mode-btn ${mode === 'words' ? 'active' : ''}`} onClick={() => setMode('words')}>words</button>
          <button className={`mode-btn ${mode === 'quote' ? 'active' : ''}`} onClick={() => setMode('quote')}>quote</button>
          <button className={`mode-btn ${mode === 'zen' ? 'active' : ''}`} onClick={() => setMode('zen')}>zen</button>
          <button className={`mode-btn ${mode === 'custom' ? 'active' : ''}`} onClick={() => setMode('custom')}>custom</button>
        </div>
        <div className="mode-divider" />
        <div className="mode-group">
          {mode === 'time' && timeOptions.map(t => (
            <button key={t} className={`mode-btn ${duration === t ? 'active' : ''}`} onClick={() => setDuration(t)}>{t}</button>
          ))}
          {mode === 'words' && wordOptions.map(w => (
            <button key={w} className={`mode-btn ${wordCount === w ? 'active' : ''}`} onClick={() => setWordCount(w)}>{w}</button>
          ))}
        </div>
      </div>
    </div>
  )
}

// Typing Test Component
function TypingTest() {
  const inputRef = useRef(null)
  const wordsRef = useRef(null)
  const {
    mode, words, setWords, currentWordIndex, input, updateInput,
    isActive, isFinished, startTest, endTest, moveToNextWord,
    handleCharTyped, duration, timeLeft, updateTimeLeft, resetTest,
    subMode, wordCount, customText, setCustomText
  } = useTestStore()

  // Initialize words
  useEffect(() => {
    if (mode === 'custom' && customText) {
      setWords(customText.split(/\s+/).filter(Boolean))
    } else if (mode === 'zen') {
      setWords([])
    } else {
      const count = mode === 'words' ? wordCount : 50
      setWords(generateWords(count, subMode.punctuation, subMode.numbers))
    }
  }, [mode, subMode, wordCount, setWords, customText])

  // Timer
  useEffect(() => {
    if (!isActive || mode !== 'time') return
    const interval = setInterval(() => {
      updateTimeLeft(timeLeft - 1)
    }, 1000)
    return () => clearInterval(interval)
  }, [isActive, mode, timeLeft, updateTimeLeft])

  // Handle keyboard input
  const handleKeyDown = useCallback((e) => {
    if (isFinished) return

    // Restart shortcut
    if (e.shiftKey && e.key === 'Enter') {
      e.preventDefault()
      resetTest()
      setWords(generateWords(mode === 'words' ? wordCount : 50, subMode.punctuation, subMode.numbers))
      return
    }

    // End test shortcut
    if (e.key === 'Escape') {
      if (isActive) endTest()
      return
    }

    // Time selection shortcuts
    if (!isActive && e.key >= '1' && e.key <= '4') {
      const times = [15, 30, 60, 120]
      useTestStore.getState().setDuration(times[parseInt(e.key) - 1])
      return
    }
  }, [isFinished, isActive, resetTest, setWords, mode, wordCount, subMode, endTest])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  const handleInputChange = (e) => {
    const value = e.target.value

    if (!isActive && value.length > 0 && mode !== 'zen') {
      startTest()
    }

    // Space = next word
    if (value.endsWith(' ')) {
      const typedWord = value.trim()
      if (mode === 'zen') {
        updateInput('')
        return
      }

      const currentWord = words[currentWordIndex] || ''

      // Log each character
      for (let i = 0; i < Math.max(typedWord.length, currentWord.length); i++) {
        const typed = typedWord[i] || ''
        const expected = currentWord[i] || ''
        handleCharTyped(typed, expected, typed === expected)
      }

      moveToNextWord(typedWord)
      return
    }

    updateInput(value)
  }

  const focusInput = () => inputRef.current?.focus()

  // Auto-scroll words
  useEffect(() => {
    if (wordsRef.current && currentWordIndex > 0) {
      const activeWord = wordsRef.current.children[currentWordIndex]
      if (activeWord) {
        const container = wordsRef.current
        const wordTop = activeWord.offsetTop
        const containerHeight = container.clientHeight
        if (wordTop > containerHeight / 2) {
          container.scrollTop = wordTop - containerHeight / 3
        }
      }
    }
  }, [currentWordIndex])

  if (isFinished) {
    return <Results />
  }

  return (
    <div className="typing-test" onClick={focusInput}>
      {mode === 'time' && (
        <div className="timer">{timeLeft !== null ? timeLeft : duration}</div>
      )}

      {mode === 'custom' && !customText && (
        <div className="custom-input-container">
          <textarea
            className="custom-text-input"
            placeholder="Enter your custom text here..."
            onChange={(e) => setCustomText(e.target.value)}
          />
        </div>
      )}

      {mode !== 'zen' ? (
        <div className="words-container" ref={wordsRef}>
          {words.map((word, wordIdx) => (
            <span
              key={wordIdx}
              className={`word ${wordIdx === currentWordIndex ? 'active' : ''} ${wordIdx < currentWordIndex ? 'typed' : ''}`}
            >
              {word.split('').map((char, charIdx) => {
                let charClass = ''
                if (wordIdx < currentWordIndex) {
                  // Already typed word
                  const typedWord = useTestStore.getState().typedHistory[wordIdx] || ''
                  if (charIdx < typedWord.length) {
                    charClass = typedWord[charIdx] === char ? 'correct' : 'incorrect'
                  } else {
                    charClass = 'missed'
                  }
                } else if (wordIdx === currentWordIndex) {
                  // Current word
                  if (charIdx < input.length) {
                    charClass = input[charIdx] === char ? 'correct' : 'incorrect'
                  } else if (charIdx === input.length) {
                    charClass = 'caret'
                  }
                }
                return (
                  <span key={charIdx} className={`char ${charClass}`}>{char}</span>
                )
              })}
              {wordIdx === currentWordIndex && input.length > word.length && (
                <span className="char extra">{input.slice(word.length)}</span>
              )}
            </span>
          ))}
        </div>
      ) : (
        <div className="zen-container">
          <div className="zen-text">{input || 'Start typing...'}</div>
        </div>
      )}

      <input
        ref={inputRef}
        className="hidden-input"
        value={input}
        onChange={handleInputChange}
        autoFocus
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck="false"
      />
    </div>
  )
}

// Results Component
function Results() {
  const { getResults, resetTest, setWords, mode, subMode, wordCount } = useTestStore()
  const results = getResults()

  const restart = () => {
    resetTest()
    setWords(generateWords(mode === 'words' ? wordCount : 50, subMode.punctuation, subMode.numbers))
  }

  if (!results) return <div className="results">No results available</div>

  return (
    <div className="results">
      <div className="results-main">
        <div className="result-stat">
          <span className="result-label">wpm</span>
          <span className="result-value primary">{results.wpm}</span>
        </div>
        <div className="result-stat">
          <span className="result-label">acc</span>
          <span className="result-value">{results.accuracy}%</span>
        </div>
      </div>
      <div className="results-secondary">
        <div className="result-detail">
          <span className="detail-label">test type</span>
          <span className="detail-value">{useTestStore.getState().mode} {useTestStore.getState().duration}s</span>
        </div>
        <div className="result-detail">
          <span className="detail-label">raw</span>
          <span className="detail-value">{results.rawWpm}</span>
        </div>
        <div className="result-detail">
          <span className="detail-label">characters</span>
          <span className="detail-value">
            <span className="correct">{results.correctChars}</span>/
            <span className="incorrect">{results.incorrectChars}</span>/
            <span className="extra">{results.extraChars}</span>/
            <span className="missed">{results.missedChars}</span>
          </span>
        </div>
        <div className="result-detail">
          <span className="detail-label">consistency</span>
          <span className="detail-value">{results.consistency}%</span>
        </div>
        <div className="result-detail">
          <span className="detail-label">time</span>
          <span className="detail-value">{results.duration}s</span>
        </div>
      </div>
      <button className="restart-btn" onClick={restart}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M1 4v6h6M23 20v-6h-6" />
          <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15" />
        </svg>
        restart
      </button>
    </div>
  )
}

// Settings Panel
function SettingsPanel() {
  const { showSettings, closeSettings, theme, setTheme, smoothCaret, setSmoothCaret, getAllThemes } = useSettingsStore()
  const themes = getAllThemes()

  if (!showSettings) return null

  return (
    <div className="settings-overlay" onClick={closeSettings}>
      <div className="settings-panel" onClick={e => e.stopPropagation()}>
        <h2>Settings</h2>
        <div className="setting-group">
          <label>Theme</label>
          <div className="theme-grid">
            {Object.entries(themes).map(([key, t]) => (
              <button
                key={key}
                className={`theme-btn ${theme === key ? 'active' : ''}`}
                style={{ backgroundColor: t.background, color: t.text, borderColor: t.primary }}
                onClick={() => setTheme(key)}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>
        <div className="setting-group">
          <label>
            <input
              type="checkbox"
              checked={smoothCaret}
              onChange={(e) => setSmoothCaret(e.target.checked)}
            />
            Smooth caret
          </label>
        </div>
        <button className="close-btn" onClick={closeSettings}>Close</button>
      </div>
    </div>
  )
}

// Main App
export default function App() {
  const { applyTheme } = useSettingsStore()

  useEffect(() => {
    applyTheme()
  }, [applyTheme])

  return (
    <div className="app">
      <Header />
      <main className="main-content">
        <ModeSelector />
        <TypingTest />
      </main>
      <Footer />
      <SettingsPanel />
    </div>
  )
}
