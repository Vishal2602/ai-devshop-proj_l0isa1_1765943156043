# MonkeyType Clone - Technical Architecture

## Tech Stack

| Layer | Technology | Rationale |
|-------|------------|-----------|
| Framework | React 18 | Component model fits typing test UI perfectly |
| Build Tool | Vite | Fast HMR, minimal config, just works |
| Styling | CSS Modules | Scoped styles, theming via CSS variables, no runtime cost |
| State | Zustand | Lightweight, no boilerplate hell like Redux |
| Storage | localStorage | No backend needed for MVP, user data persists |
| Testing | Vitest | Vite-native, fast, same API as Jest |

**No backend.** This is a typing test, not a social network. localStorage handles history, themes, and settings. If we need sync later, we add it later.

---

## Core Components

```
src/
├── components/
│   ├── TypingTest/
│   │   ├── TypingArea.tsx      # The main typing interface
│   │   ├── WordDisplay.tsx     # Shows words to type (inline with input)
│   │   ├── Caret.tsx           # Smooth animated caret
│   │   └── Timer.tsx           # Countdown/stopup timer
│   │
│   ├── ModeSelector/
│   │   ├── ModeSelector.tsx    # Words/Time/Punctuation/Numbers/Quote/Custom
│   │   ├── TimeSelector.tsx    # 15/30/60/120 + custom
│   │   └── WordCountSelector.tsx
│   │
│   ├── Results/
│   │   ├── ResultsPanel.tsx    # WPM, accuracy, chars, consistency
│   │   ├── WpmChart.tsx        # Performance over time (optional)
│   │   └── HistoryList.tsx     # Past test results
│   │
│   ├── Settings/
│   │   ├── ThemeSelector.tsx   # Theme picker + custom theme builder
│   │   ├── CaretSettings.tsx   # Smooth caret toggle, style
│   │   └── LanguageSelector.tsx # Language/wordlist selection
│   │
│   ├── ZenMode/
│   │   └── ZenMode.tsx         # Freeform typing, no prompts
│   │
│   └── Layout/
│       ├── Header.tsx          # Minimal nav, mode display
│       └── Footer.tsx          # Hotkey hints
│
├── stores/
│   ├── testStore.ts            # Current test state
│   ├── settingsStore.ts        # User preferences
│   └── historyStore.ts         # Test results history
│
├── hooks/
│   ├── useTypingTest.ts        # Core typing logic
│   ├── useTimer.ts             # Timer management
│   ├── useKeyboard.ts          # Hotkey handling
│   └── useTheme.ts             # Theme application
│
├── data/
│   ├── wordlists/
│   │   ├── english.json        # British English default
│   │   ├── english-us.json     # American English option
│   │   └── quotes.json         # Quote collection
│   └── themes/
│       └── presets.ts          # Built-in themes
│
├── utils/
│   ├── wpm.ts                  # WPM calculation
│   ├── accuracy.ts             # Accuracy/consistency math
│   └── storage.ts              # localStorage wrapper
│
└── types/
    └── index.ts                # TypeScript interfaces
```

---

## Data Model

### TestState
```typescript
interface TestState {
  mode: 'words' | 'time' | 'quote' | 'custom' | 'zen';
  subMode: {
    punctuation: boolean;
    numbers: boolean;
  };
  duration: number;           // seconds (15, 30, 60, 120, custom)
  wordCount: number;          // for word mode

  // Live state
  words: string[];            // words to type
  currentIndex: number;       // current word index
  input: string;              // current input
  startTime: number | null;
  endTime: number | null;

  // Per-character tracking for accuracy
  charLog: CharEntry[];
}

interface CharEntry {
  expected: char;
  typed: char;
  timestamp: number;
  correct: boolean;
}
```

### TestResult (persisted)
```typescript
interface TestResult {
  id: string;
  timestamp: number;
  mode: string;
  duration: number;

  // Metrics
  wpm: number;                // words per minute
  rawWpm: number;             // without error penalty
  accuracy: number;           // percentage
  consistency: number;        // std deviation of WPM over time

  // Detailed
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;

  // Optional: WPM over time for charts
  wpmHistory?: number[];
}
```

### UserSettings (persisted)
```typescript
interface UserSettings {
  theme: string;              // theme ID or 'custom'
  customTheme?: ThemeConfig;

  smoothCaret: boolean;
  caretStyle: 'line' | 'block' | 'underline';

  soundEnabled: boolean;
  language: string;           // wordlist selection

  // Defaults
  defaultDuration: number;
  defaultMode: string;
}

interface ThemeConfig {
  background: string;
  text: string;
  primary: string;
  secondary: string;
  error: string;
  caret: string;
}
```

---

## Key Implementation Details

### Inline Typing (Words + Input in Same Space)
The core UX feature. User types directly over the displayed words:
- Words render as spans with character-level styling
- Input is invisible but captures keystrokes
- Correct chars: primary color
- Current position: caret
- Errors: error color
- Untyped: muted color

### Hotkeys
Global keyboard shortcuts (MonkeyType standard):
- `Tab + Enter`: Restart test
- `Esc`: End test / Exit mode
- Numbers 1-4: Quick duration select

### Smooth Caret
CSS transition on caret position. Calculate position from current character index, animate with `transform: translateX()`.

### WPM Calculation
```
WPM = (correctChars / 5) / minutes
Raw WPM = (totalChars / 5) / minutes
```
Standard "5 chars = 1 word" convention.

### Consistency
Standard deviation of WPM samples taken every second. Lower = more consistent.

---

## Performance Considerations

1. **No unnecessary re-renders**: Character tracking in refs, not state
2. **Memoize word components**: Only re-render changed words
3. **requestAnimationFrame for timer**: Smooth countdown
4. **Debounce localStorage writes**: Don't write on every keystroke

---

## What We're NOT Building (MVP)

- User accounts / authentication
- Leaderboards
- Multiplayer
- Backend API
- Social features

These can be added later if needed. Right now, ship a solid typing test.

---

## File Size Estimates

- Core app: ~50KB gzipped
- Wordlists: ~100KB (lazy load non-default)
- Total: Under 200KB for fast load

---

## Theme System

CSS variables at `:root`, swapped on theme change:
```css
:root {
  --bg-color: #323437;
  --text-color: #d1d0c5;
  --primary-color: #e2b714;
  --error-color: #ca4754;
  --caret-color: #e2b714;
}
```

Custom themes override these. Stored in localStorage, applied on load.
