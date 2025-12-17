/**
 * calculations.js - WPM, accuracy, and consistency calculations
 *
 * DEFENSIVE CODING NOTES:
 * - All inputs are validated before calculation
 * - Edge cases (zero time, empty input) return safe defaults
 * - Standard 5-char word convention (industry standard)
 * - Floating point precision handled explicitly
 *
 * @author Sam, Backend Developer
 */

/**
 * Standard word length for WPM calculation
 * Industry standard: 5 characters = 1 word
 */
const CHARS_PER_WORD = 5;

/**
 * Calculate Words Per Minute
 * WPM = (correct characters / 5) / minutes
 *
 * @param {number} correctChars - Number of correctly typed characters
 * @param {number} timeSeconds - Time elapsed in seconds
 * @returns {number} WPM rounded to 2 decimal places
 */
export function calculateWPM(correctChars, timeSeconds) {
  // Defensive: validate inputs
  if (typeof correctChars !== 'number' || correctChars < 0) {
    console.warn('[Calc] Invalid correctChars:', correctChars);
    return 0;
  }
  if (typeof timeSeconds !== 'number' || timeSeconds <= 0) {
    console.warn('[Calc] Invalid timeSeconds:', timeSeconds);
    return 0;
  }

  const minutes = timeSeconds / 60;
  const words = correctChars / CHARS_PER_WORD;
  const wpm = words / minutes;

  // Round to 2 decimal places, cap at reasonable max (prevent display issues)
  return Math.min(Math.round(wpm * 100) / 100, 999.99);
}

/**
 * Calculate Raw WPM (without error penalty)
 * Raw WPM = (total characters typed / 5) / minutes
 *
 * @param {number} totalChars - Total characters typed (including errors)
 * @param {number} timeSeconds - Time elapsed in seconds
 * @returns {number} Raw WPM rounded to 2 decimal places
 */
export function calculateRawWPM(totalChars, timeSeconds) {
  if (typeof totalChars !== 'number' || totalChars < 0) {
    return 0;
  }
  if (typeof timeSeconds !== 'number' || timeSeconds <= 0) {
    return 0;
  }

  const minutes = timeSeconds / 60;
  const words = totalChars / CHARS_PER_WORD;
  const rawWpm = words / minutes;

  return Math.min(Math.round(rawWpm * 100) / 100, 999.99);
}

/**
 * Calculate accuracy percentage
 * Accuracy = (correct chars / total chars) * 100
 *
 * @param {number} correctChars - Number of correctly typed characters
 * @param {number} totalChars - Total characters typed
 * @returns {number} Accuracy percentage (0-100)
 */
export function calculateAccuracy(correctChars, totalChars) {
  if (typeof correctChars !== 'number' || correctChars < 0) {
    return 0;
  }
  if (typeof totalChars !== 'number' || totalChars <= 0) {
    // No characters typed = 100% accuracy (no errors made)
    return correctChars === 0 ? 100 : 0;
  }

  const accuracy = (correctChars / totalChars) * 100;

  // Clamp to 0-100 and round to 2 decimal places
  return Math.round(Math.min(100, Math.max(0, accuracy)) * 100) / 100;
}

/**
 * Calculate consistency (standard deviation of WPM samples)
 * Lower value = more consistent typing speed
 *
 * @param {number[]} wpmSamples - Array of WPM values sampled over time
 * @returns {number} Standard deviation (consistency score)
 */
export function calculateConsistency(wpmSamples) {
  if (!Array.isArray(wpmSamples) || wpmSamples.length < 2) {
    return 0; // Need at least 2 samples for meaningful consistency
  }

  // Filter out invalid values
  const validSamples = wpmSamples.filter(
    s => typeof s === 'number' && !isNaN(s) && s >= 0
  );

  if (validSamples.length < 2) {
    return 0;
  }

  // Calculate mean
  const sum = validSamples.reduce((acc, val) => acc + val, 0);
  const mean = sum / validSamples.length;

  // Calculate variance
  const squaredDiffs = validSamples.map(val => Math.pow(val - mean, 2));
  const variance = squaredDiffs.reduce((acc, val) => acc + val, 0) / validSamples.length;

  // Standard deviation
  const stdDev = Math.sqrt(variance);

  return Math.round(stdDev * 100) / 100;
}

/**
 * Calculate coefficient of variation (normalized consistency)
 * Useful for comparing consistency across different WPM ranges
 * CV = (stdDev / mean) * 100
 *
 * @param {number[]} wpmSamples - Array of WPM values
 * @returns {number} Coefficient of variation (percentage)
 */
export function calculateConsistencyCV(wpmSamples) {
  if (!Array.isArray(wpmSamples) || wpmSamples.length < 2) {
    return 0;
  }

  const validSamples = wpmSamples.filter(
    s => typeof s === 'number' && !isNaN(s) && s > 0
  );

  if (validSamples.length < 2) {
    return 0;
  }

  const mean = validSamples.reduce((acc, val) => acc + val, 0) / validSamples.length;

  if (mean === 0) {
    return 0;
  }

  const stdDev = calculateConsistency(validSamples);
  const cv = (stdDev / mean) * 100;

  return Math.round(cv * 100) / 100;
}

/**
 * Analyze character-by-character typing data
 *
 * @param {Array} charLog - Array of CharEntry objects
 * @returns {object} Detailed character analysis
 */
export function analyzeCharacterLog(charLog) {
  if (!Array.isArray(charLog) || charLog.length === 0) {
    return {
      correctChars: 0,
      incorrectChars: 0,
      extraChars: 0,
      missedChars: 0,
      totalChars: 0,
    };
  }

  let correctChars = 0;
  let incorrectChars = 0;
  let extraChars = 0;
  let missedChars = 0;

  for (const entry of charLog) {
    if (!entry || typeof entry !== 'object') {
      continue;
    }

    if (entry.correct === true) {
      correctChars++;
    } else if (entry.expected === null || entry.expected === undefined) {
      // Typed extra character beyond expected text
      extraChars++;
    } else if (entry.typed === null || entry.typed === undefined) {
      // Missed character (not typed)
      missedChars++;
    } else {
      // Wrong character
      incorrectChars++;
    }
  }

  return {
    correctChars,
    incorrectChars,
    extraChars,
    missedChars,
    totalChars: correctChars + incorrectChars + extraChars,
  };
}

/**
 * Generate WPM samples over time for consistency calculation and charting
 * Samples WPM at regular intervals from character log timestamps
 *
 * @param {Array} charLog - Array of CharEntry objects with timestamps
 * @param {number} intervalMs - Sampling interval in milliseconds (default 1000ms)
 * @returns {number[]} Array of WPM values at each interval
 */
export function generateWPMHistory(charLog, intervalMs = 1000) {
  if (!Array.isArray(charLog) || charLog.length === 0) {
    return [];
  }

  // Filter valid entries with timestamps
  const validEntries = charLog.filter(
    e => e && typeof e.timestamp === 'number' && e.timestamp > 0
  );

  if (validEntries.length < 2) {
    return [];
  }

  // Sort by timestamp (should already be sorted, but defensive)
  const sorted = [...validEntries].sort((a, b) => a.timestamp - b.timestamp);

  const startTime = sorted[0].timestamp;
  const endTime = sorted[sorted.length - 1].timestamp;
  const totalDuration = endTime - startTime;

  if (totalDuration <= 0) {
    return [];
  }

  const wpmHistory = [];
  let currentIndex = 0;
  let correctCount = 0;

  // Sample at each interval
  for (let t = intervalMs; t <= totalDuration + intervalMs; t += intervalMs) {
    const currentTime = startTime + t;

    // Count correct characters up to this time
    while (currentIndex < sorted.length && sorted[currentIndex].timestamp <= currentTime) {
      if (sorted[currentIndex].correct === true) {
        correctCount++;
      }
      currentIndex++;
    }

    // Calculate WPM at this point
    const elapsedSeconds = t / 1000;
    const wpm = calculateWPM(correctCount, elapsedSeconds);
    wpmHistory.push(wpm);
  }

  return wpmHistory;
}

/**
 * Create a complete test result object from raw data
 *
 * @param {object} params - Test data
 * @param {string} params.mode - Test mode
 * @param {number} params.duration - Test duration in seconds
 * @param {Array} params.charLog - Character log array
 * @param {number} params.startTime - Test start timestamp
 * @param {number} params.endTime - Test end timestamp
 * @returns {object} Complete TestResult object
 */
export function createTestResult({ mode, duration, charLog, startTime, endTime }) {
  const actualDuration = (endTime - startTime) / 1000;
  const charAnalysis = analyzeCharacterLog(charLog);
  const wpmHistory = generateWPMHistory(charLog);

  const wpm = calculateWPM(charAnalysis.correctChars, actualDuration);
  const rawWpm = calculateRawWPM(charAnalysis.totalChars, actualDuration);
  const accuracy = calculateAccuracy(charAnalysis.correctChars, charAnalysis.totalChars);
  const consistency = calculateConsistency(wpmHistory);

  return {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: Date.now(),
    mode: mode || 'unknown',
    duration: Math.round(actualDuration),
    wpm,
    rawWpm,
    accuracy,
    consistency,
    correctChars: charAnalysis.correctChars,
    incorrectChars: charAnalysis.incorrectChars,
    extraChars: charAnalysis.extraChars,
    missedChars: charAnalysis.missedChars,
    wpmHistory: wpmHistory.length > 0 ? wpmHistory : undefined,
  };
}

/**
 * Format WPM for display
 * @param {number} wpm - WPM value
 * @returns {string} Formatted string
 */
export function formatWPM(wpm) {
  if (typeof wpm !== 'number' || isNaN(wpm)) {
    return '0';
  }
  // Show integer for clean display, but keep decimal if needed
  return wpm % 1 === 0 ? wpm.toString() : wpm.toFixed(1);
}

/**
 * Format accuracy for display
 * @param {number} accuracy - Accuracy percentage
 * @returns {string} Formatted string with % symbol
 */
export function formatAccuracy(accuracy) {
  if (typeof accuracy !== 'number' || isNaN(accuracy)) {
    return '0%';
  }
  return `${accuracy % 1 === 0 ? accuracy : accuracy.toFixed(1)}%`;
}

/**
 * Format time duration for display
 * @param {number} seconds - Duration in seconds
 * @returns {string} Formatted time string (MM:SS or SS)
 */
export function formatTime(seconds) {
  if (typeof seconds !== 'number' || seconds < 0) {
    return '0:00';
  }

  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);

  if (mins > 0) {
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }
  return secs.toString();
}

/**
 * Get performance rating based on WPM
 * @param {number} wpm - Words per minute
 * @returns {object} Rating with label and color key
 */
export function getPerformanceRating(wpm) {
  if (typeof wpm !== 'number' || wpm < 0) {
    return { label: 'N/A', colorKey: 'text-muted' };
  }

  if (wpm >= 120) return { label: 'Professional', colorKey: 'success' };
  if (wpm >= 80) return { label: 'Fast', colorKey: 'primary' };
  if (wpm >= 60) return { label: 'Above Average', colorKey: 'primary' };
  if (wpm >= 40) return { label: 'Average', colorKey: 'text' };
  if (wpm >= 20) return { label: 'Below Average', colorKey: 'text-secondary' };
  return { label: 'Beginner', colorKey: 'text-muted' };
}
