/**
 * useTypingTest.js - Core typing test state management hook
 *
 * INTEGRATES WITH:
 * - TypingArea.tsx (main typing interface)
 * - WordDisplay.tsx (word rendering)
 * - ResultsPanel.tsx (after test completion)
 * - ModeSelector.tsx (test configuration)
 *
 * DEFENSIVE CODING NOTES:
 * - Input validation at all boundaries
 * - Character log stored in ref to prevent re-renders
 * - State transitions are explicit and validated
 * - Edge cases: empty words, rapid typing, backspace at start
 *
 * @author Sam, Backend Developer
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { createTestResult } from '../utils/calculations.js';
import { addToHistory, generateId } from '../utils/storage.js';

/**
 * Test status constants
 */
export const TEST_STATUS = {
  IDLE: 'idle',         // Waiting to start
  RUNNING: 'running',   // Test in progress
  FINISHED: 'finished', // Test completed
  PAUSED: 'paused',     // Test paused (optional feature)
};

/**
 * Test mode constants
 */
export const TEST_MODES = {
  TIME: 'time',
  WORDS: 'words',
  QUOTE: 'quote',
  CUSTOM: 'custom',
  ZEN: 'zen',
};

/**
 * Default test configuration
 */
const DEFAULT_CONFIG = {
  mode: TEST_MODES.TIME,
  duration: 30,
  wordCount: 25,
  punctuation: false,
  numbers: false,
};

/**
 * Core typing test hook
 *
 * @param {object} options - Configuration options
 * @param {string[]} options.words - Array of words for the test
 * @param {object} options.config - Test configuration
 * @param {function} options.onComplete - Callback when test completes
 * @returns {object} Test state and control functions
 */
export function useTypingTest({
  words = [],
  config = DEFAULT_CONFIG,
  onComplete = null,
} = {}) {
  // ============================================================================
  // STATE
  // ============================================================================

  const [status, setStatus] = useState(TEST_STATUS.IDLE);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [currentInput, setCurrentInput] = useState('');
  const [typedWords, setTypedWords] = useState([]); // Array of typed word strings
  const [result, setResult] = useState(null);

  // ============================================================================
  // REFS (avoid re-renders for high-frequency updates)
  // ============================================================================

  // Character log for accuracy/WPM calculation
  const charLogRef = useRef([]);

  // Timing
  const startTimeRef = useRef(null);
  const endTimeRef = useRef(null);

  // Track word-level errors (for per-word highlighting)
  const wordErrorsRef = useRef(new Map()); // wordIndex -> boolean (has error)

  // Current test ID (for result correlation)
  const testIdRef = useRef(null);

  // ============================================================================
  // DERIVED STATE
  // ============================================================================

  const currentWord = words[currentWordIndex] || '';
  const isLastWord = currentWordIndex === words.length - 1;
  const totalWords = words.length;
  const progress = totalWords > 0 ? (currentWordIndex / totalWords) * 100 : 0;

  // ============================================================================
  // HELPERS
  // ============================================================================

  /**
   * Log a character entry
   */
  const logCharacter = useCallback((expected, typed, correct) => {
    charLogRef.current.push({
      expected,
      typed,
      timestamp: performance.now(),
      correct,
    });
  }, []);

  /**
   * Get character status for display (correct, incorrect, pending)
   */
  const getCharacterStatus = useCallback((wordIndex, charIndex) => {
    if (wordIndex < currentWordIndex) {
      // Already typed word - check if it was correct
      const typedWord = typedWords[wordIndex] || '';
      const expectedWord = words[wordIndex] || '';
      const expectedChar = expectedWord[charIndex];
      const typedChar = typedWord[charIndex];

      if (typedChar === undefined) {
        return 'missed'; // Character wasn't typed
      }
      return typedChar === expectedChar ? 'correct' : 'incorrect';
    }

    if (wordIndex === currentWordIndex) {
      // Current word
      const expectedChar = currentWord[charIndex];
      const typedChar = currentInput[charIndex];

      if (typedChar === undefined) {
        return 'pending'; // Not yet typed
      }
      return typedChar === expectedChar ? 'correct' : 'incorrect';
    }

    return 'pending'; // Future word
  }, [currentWordIndex, typedWords, words, currentWord, currentInput]);

  /**
   * Check if current word has any errors
   */
  const hasCurrentWordError = useCallback(() => {
    for (let i = 0; i < currentInput.length; i++) {
      if (currentInput[i] !== currentWord[i]) {
        return true;
      }
    }
    return currentInput.length > currentWord.length;
  }, [currentInput, currentWord]);

  // ============================================================================
  // ACTIONS
  // ============================================================================

  /**
   * Start the test
   */
  const startTest = useCallback(() => {
    if (words.length === 0) {
      console.warn('[useTypingTest] Cannot start test with no words');
      return;
    }

    testIdRef.current = generateId();
    startTimeRef.current = performance.now();
    endTimeRef.current = null;
    charLogRef.current = [];
    wordErrorsRef.current = new Map();

    setStatus(TEST_STATUS.RUNNING);
    setCurrentWordIndex(0);
    setCurrentInput('');
    setTypedWords([]);
    setResult(null);
  }, [words.length]);

  /**
   * End the test and calculate results
   */
  const finishTest = useCallback(() => {
    if (status !== TEST_STATUS.RUNNING) {
      return null;
    }

    endTimeRef.current = performance.now();
    setStatus(TEST_STATUS.FINISHED);

    // Include current incomplete word in typed words
    const finalTypedWords = currentInput.length > 0
      ? [...typedWords, currentInput]
      : typedWords;

    // Create result
    const testResult = createTestResult({
      mode: config.mode,
      duration: config.duration,
      charLog: charLogRef.current,
      startTime: startTimeRef.current,
      endTime: endTimeRef.current,
    });

    setResult(testResult);

    // Persist to history
    addToHistory(testResult);

    // Callback
    if (onComplete && typeof onComplete === 'function') {
      onComplete(testResult);
    }

    return testResult;
  }, [status, typedWords, currentInput, config, onComplete]);

  /**
   * Reset the test to initial state
   */
  const resetTest = useCallback(() => {
    setStatus(TEST_STATUS.IDLE);
    setCurrentWordIndex(0);
    setCurrentInput('');
    setTypedWords([]);
    setResult(null);

    testIdRef.current = null;
    startTimeRef.current = null;
    endTimeRef.current = null;
    charLogRef.current = [];
    wordErrorsRef.current = new Map();
  }, []);

  /**
   * Handle character input
   * This is the main input handler - called on each keystroke
   */
  const handleInput = useCallback((newInput) => {
    if (status === TEST_STATUS.IDLE) {
      // Auto-start on first input
      startTest();
    }

    if (status === TEST_STATUS.FINISHED) {
      return; // Ignore input after test ends
    }

    // Validate input
    if (typeof newInput !== 'string') {
      return;
    }

    const prevInput = currentInput;

    // Log character changes
    if (newInput.length > prevInput.length) {
      // Character(s) added
      const addedChars = newInput.slice(prevInput.length);
      for (let i = 0; i < addedChars.length; i++) {
        const charIndex = prevInput.length + i;
        const typed = addedChars[i];
        const expected = currentWord[charIndex] || null;
        const correct = typed === expected;
        logCharacter(expected, typed, correct);
      }
    }
    // Note: We don't log deletions (backspace) - only forward progress counts

    setCurrentInput(newInput);

    // Track if word has any error
    let hasError = false;
    for (let i = 0; i < newInput.length; i++) {
      if (newInput[i] !== currentWord[i]) {
        hasError = true;
        break;
      }
    }
    if (newInput.length > currentWord.length) {
      hasError = true;
    }
    wordErrorsRef.current.set(currentWordIndex, hasError);
  }, [status, currentInput, currentWord, currentWordIndex, startTest, logCharacter]);

  /**
   * Move to next word (on space or word completion)
   */
  const nextWord = useCallback(() => {
    if (status !== TEST_STATUS.RUNNING) {
      return;
    }

    // Store the typed word
    setTypedWords(prev => [...prev, currentInput]);

    // Check if test should end (words mode)
    if (isLastWord) {
      finishTest();
      return;
    }

    // Move to next word
    setCurrentWordIndex(prev => prev + 1);
    setCurrentInput('');
  }, [status, currentInput, isLastWord, finishTest]);

  /**
   * Handle space key - moves to next word
   */
  const handleSpace = useCallback(() => {
    if (status !== TEST_STATUS.RUNNING && status !== TEST_STATUS.IDLE) {
      return;
    }

    // Don't allow advancing with empty input
    if (currentInput.length === 0) {
      return;
    }

    // If test hasn't started, start it first
    if (status === TEST_STATUS.IDLE) {
      startTest();
    }

    nextWord();
  }, [status, currentInput, startTest, nextWord]);

  /**
   * Handle backspace - remove last character
   */
  const handleBackspace = useCallback(() => {
    if (status !== TEST_STATUS.RUNNING) {
      return;
    }

    if (currentInput.length > 0) {
      setCurrentInput(prev => prev.slice(0, -1));
    }
    // Note: We don't allow backspacing to previous word (MonkeyType behavior)
  }, [status, currentInput]);

  /**
   * Handle Ctrl+Backspace - delete entire word
   */
  const handleDeleteWord = useCallback(() => {
    if (status !== TEST_STATUS.RUNNING) {
      return;
    }

    setCurrentInput('');
  }, [status]);

  // ============================================================================
  // RETURN
  // ============================================================================

  return {
    // State
    status,
    currentWordIndex,
    currentInput,
    currentWord,
    typedWords,
    result,
    words,

    // Derived
    isLastWord,
    totalWords,
    progress,
    hasError: hasCurrentWordError(),

    // Refs (for direct access if needed)
    charLogRef,
    startTimeRef,

    // Character status helper (for WordDisplay)
    getCharacterStatus,

    // Actions
    startTest,
    finishTest,
    resetTest,
    handleInput,
    handleSpace,
    handleBackspace,
    handleDeleteWord,
    nextWord,
  };
}

/**
 * Generate words for a test based on configuration
 *
 * @param {object} options - Generation options
 * @param {string[]} options.wordList - Source word list
 * @param {number} options.count - Number of words to generate
 * @param {boolean} options.punctuation - Include punctuation
 * @param {boolean} options.numbers - Include numbers
 * @returns {string[]} Array of words for the test
 */
export function generateTestWords({
  wordList = [],
  count = 25,
  punctuation = false,
  numbers = false,
} = {}) {
  if (!Array.isArray(wordList) || wordList.length === 0) {
    console.warn('[generateTestWords] Empty word list provided');
    return [];
  }

  // Validate count
  const safeCount = Math.min(Math.max(1, count), 500);

  const result = [];
  const punctuationMarks = ['.', ',', '!', '?', ';', ':'];

  for (let i = 0; i < safeCount; i++) {
    // Random word from list
    let word = wordList[Math.floor(Math.random() * wordList.length)];

    // Optionally add punctuation
    if (punctuation && Math.random() < 0.15) {
      const mark = punctuationMarks[Math.floor(Math.random() * punctuationMarks.length)];
      word = word + mark;
    }

    // Optionally replace with number
    if (numbers && Math.random() < 0.1) {
      word = Math.floor(Math.random() * 1000).toString();
    }

    result.push(word);
  }

  return result;
}

export default useTypingTest;
