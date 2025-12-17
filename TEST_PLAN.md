# Test Plan: MonkeyType Clone

**QA Tester:** Quinn
**Date:** 2025-12-17
**Based on:** Casey's REVIEW.md findings

---

## Overview

This test plan addresses the critical issues identified in Casey's code review. Tests are designed to verify that fixes are properly implemented and catch regressions. Tests are organized by priority based on Casey's severity ratings.

---

## CRITICAL ISSUE TESTS

### TEST-001: App Entry Point Existence

**Issue Reference:** Casey's Critical Issue #1 - `main.jsx` imports non-existent `App.jsx`

| Test ID | Description | Expected Result | Status |
|---------|-------------|-----------------|--------|
| TEST-001-A | Verify `src/App.jsx` file exists | File is present in filesystem | BLOCKING |
| TEST-001-B | Verify `App.jsx` exports default component | `export default App` or equivalent present | BLOCKING |
| TEST-001-C | Verify application starts without import error | `npm run dev` completes without "Cannot find module './App.jsx'" | BLOCKING |
| TEST-001-D | Verify App component renders without crash | Root element contains rendered content | BLOCKING |

**Test Procedure:**
```bash
# TEST-001-A
ls -la src/App.jsx

# TEST-001-C
npm run dev 2>&1 | grep -i "cannot find module"
# Expected: No output (no error)
```

---

### TEST-002: Core Components Existence

**Issue Reference:** Casey's finding - "Zero components have been built"

| Test ID | Description | Expected Result | Status |
|---------|-------------|-----------------|--------|
| TEST-002-A | TypingArea component exists | `src/components/TypingTest/TypingArea.jsx` present | BLOCKING |
| TEST-002-B | WordDisplay component exists | `src/components/TypingTest/WordDisplay.jsx` present | BLOCKING |
| TEST-002-C | Timer component exists | `src/components/TypingTest/Timer.jsx` present | REQUIRED |
| TEST-002-D | Results component exists | `src/components/Results/ResultsPanel.jsx` present | REQUIRED |
| TEST-002-E | ModeSelector component exists | `src/components/ModeSelector/ModeSelector.jsx` present | REQUIRED |

---

### TEST-003: Wordlist Data Existence

**Issue Reference:** Casey's finding - "Empty directories" for wordlists

| Test ID | Description | Expected Result | Status |
|---------|-------------|-----------------|--------|
| TEST-003-A | English wordlist exists | `src/data/wordlists/english.json` present and valid JSON | BLOCKING |
| TEST-003-B | Wordlist contains words | Array with 200+ common English words | BLOCKING |
| TEST-003-C | Words are lowercase strings | All entries match `/^[a-z]+$/` | REQUIRED |
| TEST-003-D | No duplicate words | `new Set(words).size === words.length` | REQUIRED |

**Test Procedure:**
```javascript
// TEST-003-B, TEST-003-C, TEST-003-D
const words = require('./src/data/wordlists/english.json');
console.assert(Array.isArray(words), 'Wordlist must be array');
console.assert(words.length >= 200, 'Need at least 200 words');
console.assert(words.every(w => /^[a-z]+$/.test(w)), 'Words must be lowercase');
console.assert(new Set(words).size === words.length, 'No duplicates');
```

---

## FUNCTIONAL TESTS

### TEST-100: Typing Test Core Functionality

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-100-A | User can see words to type | Words displayed on screen | HIGH |
| TEST-100-B | Typed characters appear in input | Keystroke reflected immediately | HIGH |
| TEST-100-C | Correct character highlighted green | Visual feedback for correct typing | HIGH |
| TEST-100-D | Incorrect character highlighted red | Visual feedback for errors | HIGH |
| TEST-100-E | Space advances to next word | Current word index increments | HIGH |
| TEST-100-F | Backspace deletes last character | Character removed from input | MEDIUM |
| TEST-100-G | Cannot backspace to previous word | Blocked at word boundary | MEDIUM |

---

### TEST-101: Time Mode Functionality

**Issue Reference:** Casey's finding - "Time mode NOT IMPLEMENTED"

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-101-A | Timer displays 30s by default | "30" shown on screen | HIGH |
| TEST-101-B | Timer counts down on first keystroke | Decrements from 30 to 29 | HIGH |
| TEST-101-C | Timer can be set to 15s | Setting changes display to 15 | MEDIUM |
| TEST-101-D | Timer can be set to 60s | Setting changes display to 60 | MEDIUM |
| TEST-101-E | Timer can be set to 120s | Setting changes display to 120 | MEDIUM |
| TEST-101-F | Test ends when timer reaches 0 | `isFinished: true` in store | HIGH |
| TEST-101-G | Results shown after timer expires | Results panel visible | HIGH |

---

### TEST-102: Words Mode Functionality

**Issue Reference:** Casey's finding - "Words mode NOT IMPLEMENTED"

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-102-A | Word count selector visible | 10/25/50/100 options displayed | HIGH |
| TEST-102-B | Displays 25 words by default | 25 words rendered | HIGH |
| TEST-102-C | Test ends after typing all words | `isFinished: true` after last word | HIGH |
| TEST-102-D | No timer in words mode | Timer not displayed | MEDIUM |

---

### TEST-103: Results Calculation Accuracy

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-103-A | WPM calculated correctly | 60 chars in 60s = 12 WPM | HIGH |
| TEST-103-B | Accuracy calculated correctly | 90 correct / 100 total = 90% | HIGH |
| TEST-103-C | Raw WPM includes errors | Higher than net WPM when errors present | MEDIUM |
| TEST-103-D | Zero time returns 0 WPM | No division by zero crash | HIGH |
| TEST-103-E | Empty test returns null | `getResults()` returns null | MEDIUM |

**Test Procedure (Unit Test):**
```javascript
import { calculateWPM, calculateAccuracy } from './src/utils/calculations.js';

// TEST-103-A: Standard WPM calculation
// 60 correct chars / 5 (chars per word) / 1 minute = 12 WPM
const wpm = calculateWPM(60, 60);
console.assert(wpm === 12, `Expected 12, got ${wpm}`);

// TEST-103-B: Accuracy
const accuracy = calculateAccuracy(90, 100);
console.assert(accuracy === 90, `Expected 90, got ${accuracy}`);

// TEST-103-D: Zero time edge case
const zeroTime = calculateWPM(100, 0);
console.assert(zeroTime === 0, `Expected 0, got ${zeroTime}`);
```

---

### TEST-104: Theme System

**Issue Reference:** Casey's finding - "Theme system PARTIAL - no UI selector"

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-104-A | Theme selector UI exists | Visible settings panel with theme options | MEDIUM |
| TEST-104-B | Serika Dark theme applies | Background becomes #323437 | HIGH |
| TEST-104-C | Light theme applies | Background becomes #f5f5f0 | MEDIUM |
| TEST-104-D | Nord theme applies | Background becomes #2e3440 | MEDIUM |
| TEST-104-E | Theme persists on reload | Same theme after F5 | HIGH |
| TEST-104-F | CSS variables update on theme change | `--bg-color` matches theme | HIGH |

---

### TEST-105: Settings Persistence

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-105-A | Settings saved to localStorage | `monkeytype-settings` key exists | HIGH |
| TEST-105-B | Settings restored on page load | Previous settings active | HIGH |
| TEST-105-C | Invalid localStorage data handled | Falls back to defaults | MEDIUM |
| TEST-105-D | Corrupted JSON doesn't crash app | Graceful error handling | MEDIUM |

---

### TEST-106: History Tracking

**Issue Reference:** Casey's finding - "History PARTIAL - no UI"

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-106-A | Test result added to history | `results` array grows by 1 | HIGH |
| TEST-106-B | History UI displays results | List of past tests visible | MEDIUM |
| TEST-106-C | History limited to 100 entries | 101st entry evicts oldest | LOW |
| TEST-106-D | Average WPM calculated | Correct mean of all results | MEDIUM |
| TEST-106-E | Best WPM tracked | Maximum from all results | MEDIUM |

---

## EDGE CASE TESTS

### TEST-200: Input Boundary Conditions

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-200-A | Empty input on space | Word skipped, tracked as "missed" | MEDIUM |
| TEST-200-B | Very long word (20+ chars) | Word displays without overflow | LOW |
| TEST-200-C | Single character word | Can be typed and advanced | LOW |
| TEST-200-D | Rapid typing (200+ WPM) | All keystrokes registered | MEDIUM |
| TEST-200-E | All words typed incorrectly | 0% accuracy, test completes | MEDIUM |
| TEST-200-F | 100% accuracy | 100% shown, not 100.001% | LOW |

---

### TEST-201: Storage Edge Cases

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-201-A | localStorage unavailable (private mode) | App functions without persistence | HIGH |
| TEST-201-B | localStorage quota exceeded | Old history pruned automatically | MEDIUM |
| TEST-201-C | Invalid JSON in storage | Reset to defaults | MEDIUM |
| TEST-201-D | Missing required fields in saved data | Fields filled with defaults | MEDIUM |

---

### TEST-202: Timer Edge Cases

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-202-A | Tab loses focus during test | Timer pauses or continues (document behavior) | LOW |
| TEST-202-B | Timer reaches exactly 0 | Shows 0, not -1 | HIGH |
| TEST-202-C | System sleep during test | Reasonable handling on wake | LOW |

---

## CODE QUALITY TESTS

### TEST-300: Deprecated API Usage

**Issue Reference:** Casey's Minor Issue #6 - `substr()` deprecation

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-300-A | No `substr()` usage | `grep -r "\.substr(" src/` returns empty | LOW |
| TEST-300-B | Use `substring()` instead | All string slicing uses `substring()` or `slice()` | LOW |

**Test Procedure:**
```bash
# TEST-300-A
grep -rn "\.substr(" src/
# Expected: No matches
```

---

### TEST-301: Console Output in Production

**Issue Reference:** Casey's Minor Issue #7 - Console warnings in production

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-301-A | No console.log in production build | Logs stripped or conditional | LOW |
| TEST-301-B | console.warn only on actual warnings | Not routine operations | LOW |

---

### TEST-302: TypeScript vs JavaScript Consistency

**Issue Reference:** Casey's Moderate Issue #2 - "TypeScript promised, JavaScript delivered"

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-302-A | All files use consistent extension | Either all `.tsx`/`.ts` or all `.jsx`/`.js` | MEDIUM |
| TEST-302-B | If TypeScript, types defined | `src/types/index.ts` populated | MEDIUM |

---

### TEST-303: CSS Variable Consolidation

**Issue Reference:** Casey's Moderate Issue #3 - "Duplicate CSS variables"

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-303-A | CSS variables defined in single file | Only `variables.css` defines theme vars | LOW |
| TEST-303-B | No duplicate :root definitions | Single source of truth | LOW |

---

### TEST-304: Storage Implementation Consistency

**Issue Reference:** Casey's Moderate Issue #4 - "Inconsistent storage implementation"

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-304-A | Stores use consistent storage approach | Either `storage.js` or `zustand/persist`, not both | MEDIUM |
| TEST-304-B | If `storage.js` used, stores import it | No direct localStorage calls | MEDIUM |
| TEST-304-C | If `zustand/persist` used, remove `storage.js` | No dead code | MEDIUM |

---

## SECURITY TESTS

### TEST-400: XSS Prevention

**Issue Reference:** Casey's Security note - "No XSS vectors detected"

| Test ID | Description | Expected Result | Priority |
|---------|-------------|-----------------|----------|
| TEST-400-A | Custom text mode sanitizes input | `<script>` tags not executed | HIGH |
| TEST-400-B | Theme colors validated | Only hex colors accepted | MEDIUM |
| TEST-400-C | No `dangerouslySetInnerHTML` usage | `grep` finds no matches | HIGH |

**Test Procedure:**
```bash
# TEST-400-C
grep -rn "dangerouslySetInnerHTML" src/
# Expected: No matches
```

---

## INTEGRATION TESTS

### TEST-500: Full Typing Test Flow

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Load application | Home page with typing area visible |
| 2 | Select "time" mode, 30 seconds | Timer shows "30" |
| 3 | Type first character | Timer starts counting down |
| 4 | Type 10 words correctly | All words shown as green/correct |
| 5 | Type 2 words incorrectly | Words shown as red/incorrect |
| 6 | Wait for timer to expire | Results panel appears |
| 7 | Verify WPM is calculated | Non-zero WPM displayed |
| 8 | Verify accuracy is calculated | Accuracy < 100% due to errors |
| 9 | Press restart | New words displayed, timer reset |
| 10 | Reload page | History shows previous result |

---

### TEST-501: Settings Persistence Flow

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Load application | Default theme (Serika Dark) |
| 2 | Open settings | Settings panel visible |
| 3 | Change theme to "Nord" | Background changes immediately |
| 4 | Close settings | Theme remains Nord |
| 5 | Reload page | Theme still Nord |
| 6 | Clear localStorage | Falls back to Serika Dark |

---

## CASEY'S ISSUES COVERAGE MATRIX

| Casey's Issue | Test Coverage | Will Catch Fix? |
|---------------|---------------|-----------------|
| **CRITICAL: Missing App.jsx** | TEST-001-A through D | YES |
| **CRITICAL: Zero components** | TEST-002-A through E | YES |
| **CRITICAL: Empty wordlists** | TEST-003-A through D | YES |
| Words Mode not implemented | TEST-102-A through D | YES |
| Time Mode not implemented | TEST-101-A through G | YES |
| Punctuation Mode not implemented | (Deferred - lower priority) | - |
| Numbers Mode not implemented | (Deferred - lower priority) | - |
| Quote Mode not implemented | (Deferred - lower priority) | - |
| Custom Mode not implemented | TEST-400-A | PARTIAL |
| Zen Mode not implemented | (Deferred - lower priority) | - |
| Results page not implemented | TEST-002-D | YES |
| Theme UI selector missing | TEST-104-A | YES |
| History UI missing | TEST-106-B | YES |
| Keyboard handlers missing | TEST-100-B through G | YES |
| TypeScript vs JavaScript | TEST-302-A, B | YES |
| Duplicate CSS variables | TEST-303-A, B | YES |
| Storage inconsistency | TEST-304-A through C | YES |
| `substr()` deprecation | TEST-300-A, B | YES |
| Console warnings | TEST-301-A, B | YES |

---

## TEST EXECUTION PRIORITY

### P0 - BLOCKING (Must Pass for Any Deployment)
- TEST-001 (App entry point)
- TEST-002-A, B (Core typing components)
- TEST-003-A, B (Wordlist data)
- TEST-100-A through E (Basic typing works)

### P1 - HIGH (Required for MVP)
- TEST-101 (Time mode)
- TEST-102 (Words mode)
- TEST-103 (Results accuracy)
- TEST-104-B, E, F (Theme functionality)
- TEST-105-A, B (Persistence)
- TEST-201-A (Private mode handling)
- TEST-400-A, C (Security)

### P2 - MEDIUM (Should Have)
- TEST-104 remaining (All themes)
- TEST-106 (History UI)
- TEST-200 (Edge cases)
- TEST-302, 304 (Code consistency)

### P3 - LOW (Nice to Have)
- TEST-300 (Deprecation cleanup)
- TEST-301 (Console cleanup)
- TEST-303 (CSS cleanup)

---

## TEST AUTOMATION RECOMMENDATIONS

### Unit Tests (Vitest - already in project)
```javascript
// tests/calculations.test.js
describe('WPM Calculations', () => {
  test('calculates standard WPM correctly', () => {
    expect(calculateWPM(60, 60)).toBe(12);
  });

  test('handles zero time gracefully', () => {
    expect(calculateWPM(100, 0)).toBe(0);
  });

  test('handles negative input gracefully', () => {
    expect(calculateWPM(-10, 30)).toBe(0);
  });
});
```

### Integration Tests (Playwright/Cypress)
```javascript
// e2e/typing-test.spec.js
test('complete typing test flow', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.typing-area')).toBeVisible();
  await page.keyboard.type('the ');
  await expect(page.locator('.timer')).not.toHaveText('30');
});
```

---

*Test Plan created by Quinn, QA Tester*
