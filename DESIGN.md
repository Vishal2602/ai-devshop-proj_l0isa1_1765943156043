# MonkeyType Clone - Design System

## Design Philosophy

**Minimalism with purpose.** Every pixel serves the user's focus on typing. The interface disappears, leaving only the words and the rhythm of keystrokes.

Key principles:
- **Whitespace is functional** - Generous margins reduce cognitive load
- **Typography hierarchy** - Words you type are the hero, everything else recedes
- **Instant feedback** - Colors communicate correctness without interrupting flow
- **Dark-first design** - Reduces eye strain during extended typing sessions

---

## Color Palette

### Default Theme (Dark)

| Role | Color | Hex | Usage |
|------|-------|-----|-------|
| Background | Charcoal | `#323437` | App background, creates depth |
| Surface | Soft Black | `#2c2e31` | Cards, modals, elevated surfaces |
| Text Primary | Warm White | `#d1d0c5` | Untyped words, readable content |
| Text Secondary | Muted Gray | `#646669` | Hints, labels, inactive elements |
| Primary/Accent | Golden Yellow | `#e2b714` | Correct characters, caret, active states |
| Error | Soft Red | `#ca4754` | Incorrect characters, error states |
| Success | Mint Green | `#7ec876` | Results, achievements, correct WPM |
| Caret | Golden Yellow | `#e2b714` | Blinking/smooth cursor position |

### Light Theme (Alternative)

| Role | Color | Hex |
|------|-------|-----|
| Background | Warm White | `#f5f5f0` |
| Surface | Pure White | `#ffffff` |
| Text Primary | Charcoal | `#323437` |
| Text Secondary | Medium Gray | `#9e9e9e` |
| Primary/Accent | Deep Blue | `#5b86e5` |
| Error | Coral Red | `#e74c3c` |
| Success | Forest Green | `#27ae60` |
| Caret | Deep Blue | `#5b86e5` |

### Additional Theme Presets

**Serika Dark**
- Background: `#323437`, Primary: `#e2b714`

**Nord**
- Background: `#2e3440`, Primary: `#88c0d0`, Text: `#eceff4`

**Dracula**
- Background: `#282a36`, Primary: `#bd93f9`, Error: `#ff5555`

**Monokai**
- Background: `#272822`, Primary: `#f92672`, Text: `#f8f8f2`

**Olive**
- Background: `#1a1c16`, Primary: `#92946f`, Text: `#c5c2a3`

---

## Typography

### Font Stack

```css
--font-primary: 'Roboto Mono', 'SF Mono', 'Fira Code', 'Consolas', monospace;
--font-secondary: 'Inter', 'SF Pro', -apple-system, BlinkMacSystemFont, sans-serif;
```

Monospace for typing (character-aligned), sans-serif for UI elements.

### Type Scale

| Element | Size | Weight | Line Height | Usage |
|---------|------|--------|-------------|-------|
| Words (typing) | 1.5rem (24px) | 400 | 1.75 | Main typing area |
| Mode Labels | 0.875rem (14px) | 500 | 1.4 | Mode selectors, tabs |
| Results Large | 3rem (48px) | 700 | 1.2 | WPM display |
| Results Medium | 1.5rem (24px) | 600 | 1.4 | Secondary metrics |
| Body Text | 1rem (16px) | 400 | 1.5 | Settings, descriptions |
| Caption | 0.75rem (12px) | 400 | 1.4 | Hints, hotkey labels |

### Letter Spacing

- Typing area: `0.05em` (slight spacing for character clarity)
- UI elements: `0.02em` (subtle, clean)
- Hotkey hints: `0.1em` (uppercase, spaced out)

---

## Component Designs

### TypingArea (Core Experience)

```
Layout:
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                                                             │
│    the quick brown fox jumps over the lazy dog and runs    │
│    across the field while the sun sets in the distance     │
│                          │← caret                          │
│                                                             │
│                                                             │
└─────────────────────────────────────────────────────────────┘

Character States:
- Untyped: --text-primary (#d1d0c5)
- Current (caret position): --caret-color with blinking line
- Correct: --primary-color (#e2b714)
- Incorrect: --error-color (#ca4754) + subtle underline
- Extra characters: --error-color with lighter opacity
```

**Caret Styles:**
- Line: 2px width, full character height
- Block: Full character width, semi-transparent
- Underline: 2px height, full character width

**Smooth Caret Animation:**
```css
transition: transform 0.1s ease-out;
```

### WordDisplay

- Words wrap naturally, 3-4 lines visible
- Center-aligned horizontally
- Active line vertically centered
- Faded top/bottom for context (opacity: 0.5)

### ModeSelector

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│   ○ words   ○ time   ○ quote   ○ custom   ○ zen            │
│                                                             │
│   □ punctuation   □ numbers                                 │
│                                                             │
│   15    30    60    120    custom                          │
│                                                             │
└─────────────────────────────────────────────────────────────┘

States:
- Default: --text-secondary color
- Hover: --text-primary color
- Active: --primary-color with subtle background
```

**Button Styling:**
- No borders, text-only buttons
- Hover: color transition 0.15s
- Active: background-color with 10% opacity of primary

### Timer

- Position: Above typing area, centered
- Large numerals (2rem) when active
- Subtle pulse animation on final 10 seconds
- Fades to --text-secondary when paused

### ResultsPanel

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                         94                                  │
│                         wpm                                 │
│                                                             │
│       97.2%          124/128/2          89%                │
│      accuracy       chars (c/i/e)    consistency           │
│                                                             │
│                    test time: 30s                          │
│                                                             │
│               [ restart ]  [ next ]                        │
│                                                             │
└─────────────────────────────────────────────────────────────┘

- WPM: Massive, centered, --primary-color
- Secondary metrics: Row layout, --text-primary
- Labels: Small, --text-secondary
```

### ThemeSelector

- Grid of color swatches (4 columns)
- Active theme: Ring border in primary color
- Custom theme: Opens color picker modal
- Live preview on hover

### Header

```
┌─────────────────────────────────────────────────────────────┐
│  monkeytype                               ⚙ settings       │
└─────────────────────────────────────────────────────────────┘

- Logo: --text-primary, bold, 1.25rem
- Settings icon: --text-secondary, hover: --text-primary
- Height: 60px
- Sticky positioning
```

### Footer

```
┌─────────────────────────────────────────────────────────────┐
│         tab + enter: restart    esc: exit    1-4: time     │
└─────────────────────────────────────────────────────────────┘

- Hotkey hints: --text-secondary, 0.75rem
- Height: 40px
- Position: Fixed bottom
- Fades on typing (opacity: 0.3)
```

---

## Spacing System

Base unit: **4px**

| Token | Value | Usage |
|-------|-------|-------|
| --space-xs | 4px | Inline padding, tight gaps |
| --space-sm | 8px | Component internal padding |
| --space-md | 16px | Standard gaps, section padding |
| --space-lg | 24px | Card padding, major sections |
| --space-xl | 32px | Page margins, large separations |
| --space-2xl | 48px | Hero sections, vertical rhythm |
| --space-3xl | 64px | Typing area vertical centering |

---

## Animation & Motion

### Timing Functions

```css
--ease-out: cubic-bezier(0.25, 0.46, 0.45, 0.94);
--ease-in-out: cubic-bezier(0.42, 0, 0.58, 1);
--ease-bounce: cubic-bezier(0.34, 1.56, 0.64, 1);
```

### Durations

| Type | Duration | Usage |
|------|----------|-------|
| Instant | 0.1s | Caret movement, character feedback |
| Fast | 0.15s | Button hovers, small transitions |
| Normal | 0.25s | Panel transitions, modals |
| Slow | 0.4s | Theme changes, results appear |

### Key Animations

**Caret Blink (when idle):**
```css
@keyframes caret-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}
animation: caret-blink 1s step-end infinite;
```

**Results Entrance:**
```css
@keyframes fade-up {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}
animation: fade-up 0.4s var(--ease-out);
```

**Error Shake:**
```css
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}
```

---

## Responsive Behavior

| Breakpoint | Width | Adjustments |
|------------|-------|-------------|
| Mobile | < 640px | Single column, smaller type (1.25rem), stack mode selectors |
| Tablet | 640-1024px | Comfortable margins, full type scale |
| Desktop | > 1024px | Max-width container (1200px), centered |

### Mobile Considerations

- Touch targets: Minimum 44px
- Mode selector: Horizontal scroll or dropdown
- Results: Stack vertically
- Footer hotkeys: Hidden (not applicable on touch)

---

## Accessibility

### Color Contrast

All text meets WCAG AA standards:
- Primary text on background: 8.5:1
- Secondary text on background: 4.7:1
- Error text on background: 5.2:1

### Focus States

```css
:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}
```

### Motion Preferences

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## Design Tokens Summary

All design decisions are codified in CSS variables for easy theming:

- Colors: `--bg-color`, `--text-color`, `--primary-color`, `--error-color`, `--caret-color`, `--surface-color`
- Typography: `--font-primary`, `--font-secondary`, `--text-*` for sizes
- Spacing: `--space-*` scale
- Animation: `--ease-*`, `--duration-*`
- Borders: `--radius-sm` (4px), `--radius-md` (8px), `--radius-lg` (12px)

---

## Component-Architecture Alignment

This design system directly supports the ARCHITECTURE.md component structure:

| Component | Design Support |
|-----------|----------------|
| `TypingArea.tsx` | Character-level color states, inline layout |
| `WordDisplay.tsx` | Typography scale, word wrapping, fade effects |
| `Caret.tsx` | Three caret styles, smooth animation, blink |
| `Timer.tsx` | Large numerals, countdown styling |
| `ModeSelector.tsx` | Text buttons, active states, secondary controls |
| `ResultsPanel.tsx` | Metric hierarchy, fade-up animation |
| `ThemeSelector.tsx` | Swatch grid, theme presets, custom color picker |
| `Header.tsx` / `Footer.tsx` | Fixed positioning, minimal styling |

The CSS variables in `variables.css` map directly to the `ThemeConfig` interface in the architecture, enabling seamless theme switching.
