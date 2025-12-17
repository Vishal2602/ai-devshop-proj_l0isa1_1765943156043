import { create } from 'zustand'

const useTestStore = create((set, get) => ({
  // Mode settings
  mode: 'time', // 'words', 'time', 'quote', 'custom', 'zen'
  subMode: {
    punctuation: false,
    numbers: false,
  },
  duration: 30, // seconds for time mode
  wordCount: 25, // for words mode
  customText: '',

  // Live test state
  words: [],
  currentWordIndex: 0,
  currentCharIndex: 0,
  input: '',
  typedHistory: [], // array of typed words
  charLog: [], // per-character tracking

  // Timing
  startTime: null,
  endTime: null,
  timeLeft: null,
  isActive: false,
  isFinished: false,

  // Actions
  setMode: (mode) => set({ mode, isFinished: false }),

  setSubMode: (key, value) => set((state) => ({
    subMode: { ...state.subMode, [key]: value }
  })),

  setDuration: (duration) => set({ duration, timeLeft: duration }),

  setWordCount: (wordCount) => set({ wordCount }),

  setCustomText: (customText) => set({ customText }),

  setWords: (words) => set({
    words,
    currentWordIndex: 0,
    currentCharIndex: 0,
    input: '',
    typedHistory: [],
    charLog: [],
    isFinished: false,
    startTime: null,
    endTime: null
  }),

  startTest: () => {
    const state = get()
    set({
      isActive: true,
      startTime: Date.now(),
      timeLeft: state.mode === 'time' ? state.duration : null
    })
  },

  endTest: () => {
    set({
      isActive: false,
      isFinished: true,
      endTime: Date.now()
    })
  },

  updateInput: (input) => set({ input }),

  handleCharTyped: (char, expected, correct) => {
    set((state) => ({
      charLog: [...state.charLog, {
        expected,
        typed: char,
        timestamp: Date.now(),
        correct
      }],
      currentCharIndex: state.currentCharIndex + 1
    }))
  },

  moveToNextWord: (typedWord) => {
    set((state) => {
      const newIndex = state.currentWordIndex + 1
      const isLastWord = newIndex >= state.words.length

      return {
        currentWordIndex: newIndex,
        currentCharIndex: 0,
        input: '',
        typedHistory: [...state.typedHistory, typedWord],
        isFinished: isLastWord && state.mode !== 'time',
        endTime: isLastWord && state.mode !== 'time' ? Date.now() : state.endTime
      }
    })
  },

  updateTimeLeft: (timeLeft) => {
    if (timeLeft <= 0) {
      set({ timeLeft: 0, isActive: false, isFinished: true, endTime: Date.now() })
    } else {
      set({ timeLeft })
    }
  },

  resetTest: () => {
    const state = get()
    set({
      currentWordIndex: 0,
      currentCharIndex: 0,
      input: '',
      typedHistory: [],
      charLog: [],
      startTime: null,
      endTime: null,
      timeLeft: state.mode === 'time' ? state.duration : null,
      isActive: false,
      isFinished: false
    })
  },

  // Calculate results
  getResults: () => {
    const state = get()
    const { charLog, startTime, endTime, typedHistory, words } = state

    if (!startTime || charLog.length === 0) {
      return null
    }

    const duration = ((endTime || Date.now()) - startTime) / 1000 / 60 // minutes
    const correctChars = charLog.filter(c => c.correct).length
    const incorrectChars = charLog.filter(c => !c.correct).length
    const totalChars = charLog.length

    // Count extra characters (typed more than expected)
    let extraChars = 0
    typedHistory.forEach((typed, i) => {
      if (words[i] && typed.length > words[i].length) {
        extraChars += typed.length - words[i].length
      }
    })

    // Count missed characters
    let missedChars = 0
    typedHistory.forEach((typed, i) => {
      if (words[i] && typed.length < words[i].length) {
        missedChars += words[i].length - typed.length
      }
    })

    // WPM: correct characters / 5 / minutes
    const wpm = Math.round((correctChars / 5) / duration) || 0
    const rawWpm = Math.round((totalChars / 5) / duration) || 0

    // Accuracy
    const accuracy = totalChars > 0
      ? Math.round((correctChars / totalChars) * 100 * 10) / 10
      : 0

    // Consistency - calculate standard deviation of WPM over time
    const wpmSamples = []
    let sampleStart = startTime
    const sampleInterval = 1000 // 1 second samples

    charLog.forEach((entry, i) => {
      if (entry.timestamp - sampleStart >= sampleInterval) {
        const sampleChars = charLog
          .slice(0, i + 1)
          .filter(c => c.timestamp <= entry.timestamp && c.timestamp > sampleStart - sampleInterval)
          .filter(c => c.correct).length
        const sampleWpm = (sampleChars / 5) / (sampleInterval / 60000)
        wpmSamples.push(sampleWpm)
        sampleStart = entry.timestamp
      }
    })

    let consistency = 100
    if (wpmSamples.length > 1) {
      const mean = wpmSamples.reduce((a, b) => a + b, 0) / wpmSamples.length
      const variance = wpmSamples.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / wpmSamples.length
      const stdDev = Math.sqrt(variance)
      // Convert to percentage (lower stdDev = higher consistency)
      consistency = Math.max(0, Math.round(100 - (stdDev / mean) * 100)) || 100
    }

    return {
      wpm,
      rawWpm,
      accuracy,
      consistency,
      correctChars,
      incorrectChars,
      extraChars,
      missedChars,
      totalChars,
      duration: Math.round(duration * 60), // back to seconds
      wpmHistory: wpmSamples
    }
  }
}))

export default useTestStore
