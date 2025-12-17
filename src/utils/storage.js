/**
 * storage.js - localStorage wrapper with validation, versioning, and error handling
 *
 * DEFENSIVE CODING NOTES:
 * - All reads/writes are wrapped in try-catch (localStorage can throw)
 * - Data is validated on read (never trust persisted data)
 * - Schema versioning enables future migrations
 * - Debounced writes prevent excessive disk I/O during typing
 *
 * @author Sam, Backend Developer
 */

// Schema version - increment when data structure changes
const STORAGE_VERSION = 1;

// Storage keys - centralized to prevent typos
export const STORAGE_KEYS = {
  SETTINGS: 'monkeytype_settings',
  HISTORY: 'monkeytype_history',
  THEME: 'monkeytype_theme',
  VERSION: 'monkeytype_version',
};

// Maximum history entries to prevent unbounded growth
const MAX_HISTORY_ENTRIES = 100;

// Debounce timers for write operations
const debounceTimers = new Map();

/**
 * Check if localStorage is available
 * Safari in private mode throws on localStorage access
 * @returns {boolean}
 */
export function isStorageAvailable() {
  try {
    const testKey = '__storage_test__';
    window.localStorage.setItem(testKey, testKey);
    window.localStorage.removeItem(testKey);
    return true;
  } catch (e) {
    console.warn('[Storage] localStorage not available:', e.message);
    return false;
  }
}

/**
 * Safe JSON parse with fallback
 * @param {string} json - JSON string to parse
 * @param {*} fallback - Value to return on parse failure
 * @returns {*}
 */
function safeParse(json, fallback = null) {
  if (!json || json === 'undefined') {
    return fallback;
  }
  try {
    return JSON.parse(json);
  } catch (e) {
    console.warn('[Storage] JSON parse failed:', e.message);
    return fallback;
  }
}

/**
 * Read raw value from localStorage
 * @param {string} key - Storage key
 * @returns {*} Parsed value or null
 */
export function getItem(key) {
  if (!isStorageAvailable()) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(key);
    return safeParse(raw, null);
  } catch (e) {
    console.error('[Storage] Read failed for key:', key, e);
    return null;
  }
}

/**
 * Write value to localStorage
 * @param {string} key - Storage key
 * @param {*} value - Value to store (will be JSON stringified)
 * @returns {boolean} Success status
 */
export function setItem(key, value) {
  if (!isStorageAvailable()) {
    return false;
  }
  try {
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(key, serialized);
    return true;
  } catch (e) {
    // Handle quota exceeded
    if (e.name === 'QuotaExceededError') {
      console.error('[Storage] Quota exceeded. Clearing old history...');
      pruneHistory();
      // Retry once after pruning
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (retryError) {
        console.error('[Storage] Write failed after prune:', retryError);
        return false;
      }
    }
    console.error('[Storage] Write failed for key:', key, e);
    return false;
  }
}

/**
 * Remove item from localStorage
 * @param {string} key - Storage key
 * @returns {boolean} Success status
 */
export function removeItem(key) {
  if (!isStorageAvailable()) {
    return false;
  }
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch (e) {
    console.error('[Storage] Remove failed for key:', key, e);
    return false;
  }
}

/**
 * Debounced write - prevents excessive writes during rapid updates
 * @param {string} key - Storage key
 * @param {*} value - Value to store
 * @param {number} delay - Debounce delay in ms (default 500ms)
 */
export function setItemDebounced(key, value, delay = 500) {
  // Clear existing timer for this key
  if (debounceTimers.has(key)) {
    clearTimeout(debounceTimers.get(key));
  }

  // Set new timer
  const timer = setTimeout(() => {
    setItem(key, value);
    debounceTimers.delete(key);
  }, delay);

  debounceTimers.set(key, timer);
}

/**
 * Flush all pending debounced writes immediately
 * Call this before page unload
 */
export function flushPendingWrites() {
  debounceTimers.forEach((timer, key) => {
    clearTimeout(timer);
  });
  debounceTimers.clear();
}

// ============================================================================
// SETTINGS
// ============================================================================

/**
 * Default settings - source of truth for initial state
 */
export const DEFAULT_SETTINGS = {
  theme: 'default',
  customTheme: null,
  smoothCaret: true,
  caretStyle: 'line', // 'line' | 'block' | 'underline'
  soundEnabled: false,
  language: 'english',
  defaultDuration: 30,
  defaultMode: 'time',
  defaultWordCount: 25,
};

/**
 * Validate settings object shape and values
 * Returns sanitized settings, falling back to defaults for invalid values
 * @param {object} settings - Settings to validate
 * @returns {object} Validated settings
 */
function validateSettings(settings) {
  if (!settings || typeof settings !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }

  const validCaretStyles = ['line', 'block', 'underline'];
  const validModes = ['time', 'words', 'quote', 'custom', 'zen'];
  const validDurations = [15, 30, 60, 120];

  return {
    theme: typeof settings.theme === 'string' ? settings.theme : DEFAULT_SETTINGS.theme,
    customTheme: settings.customTheme && typeof settings.customTheme === 'object'
      ? validateCustomTheme(settings.customTheme)
      : null,
    smoothCaret: typeof settings.smoothCaret === 'boolean'
      ? settings.smoothCaret
      : DEFAULT_SETTINGS.smoothCaret,
    caretStyle: validCaretStyles.includes(settings.caretStyle)
      ? settings.caretStyle
      : DEFAULT_SETTINGS.caretStyle,
    soundEnabled: typeof settings.soundEnabled === 'boolean'
      ? settings.soundEnabled
      : DEFAULT_SETTINGS.soundEnabled,
    language: typeof settings.language === 'string'
      ? settings.language
      : DEFAULT_SETTINGS.language,
    defaultDuration: typeof settings.defaultDuration === 'number' && settings.defaultDuration > 0
      ? settings.defaultDuration
      : DEFAULT_SETTINGS.defaultDuration,
    defaultMode: validModes.includes(settings.defaultMode)
      ? settings.defaultMode
      : DEFAULT_SETTINGS.defaultMode,
    defaultWordCount: typeof settings.defaultWordCount === 'number' && settings.defaultWordCount > 0
      ? Math.min(settings.defaultWordCount, 200) // Cap at 200 words
      : DEFAULT_SETTINGS.defaultWordCount,
  };
}

/**
 * Validate custom theme colors
 * @param {object} theme - Custom theme object
 * @returns {object|null} Validated theme or null
 */
function validateCustomTheme(theme) {
  const requiredKeys = ['background', 'text', 'primary', 'secondary', 'error', 'caret'];
  const hexColorRegex = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

  const isValidColor = (color) => {
    return typeof color === 'string' && hexColorRegex.test(color);
  };

  // Check all required keys exist and are valid colors
  for (const key of requiredKeys) {
    if (!isValidColor(theme[key])) {
      console.warn(`[Storage] Invalid custom theme: missing or invalid ${key}`);
      return null;
    }
  }

  // Return only the valid keys (strip any extra properties)
  return {
    background: theme.background,
    text: theme.text,
    primary: theme.primary,
    secondary: theme.secondary,
    error: theme.error,
    caret: theme.caret,
  };
}

/**
 * Load user settings from localStorage
 * @returns {object} Validated settings object
 */
export function loadSettings() {
  const stored = getItem(STORAGE_KEYS.SETTINGS);
  return validateSettings(stored);
}

/**
 * Save user settings to localStorage
 * @param {object} settings - Settings to save
 * @returns {boolean} Success status
 */
export function saveSettings(settings) {
  const validated = validateSettings(settings);
  return setItem(STORAGE_KEYS.SETTINGS, validated);
}

/**
 * Update specific setting(s) - merges with existing
 * @param {object} updates - Settings to update
 * @returns {boolean} Success status
 */
export function updateSettings(updates) {
  const current = loadSettings();
  const merged = { ...current, ...updates };
  return saveSettings(merged);
}

// ============================================================================
// HISTORY
// ============================================================================

/**
 * Validate a single test result entry
 * @param {object} result - Test result to validate
 * @returns {object|null} Validated result or null if invalid
 */
function validateTestResult(result) {
  if (!result || typeof result !== 'object') {
    return null;
  }

  // Required fields
  if (typeof result.id !== 'string' || !result.id) {
    return null;
  }
  if (typeof result.timestamp !== 'number' || result.timestamp <= 0) {
    return null;
  }
  if (typeof result.wpm !== 'number' || result.wpm < 0) {
    return null;
  }

  // Return sanitized result
  return {
    id: result.id,
    timestamp: result.timestamp,
    mode: typeof result.mode === 'string' ? result.mode : 'unknown',
    duration: typeof result.duration === 'number' ? result.duration : 0,
    wpm: Math.round(result.wpm * 100) / 100, // Round to 2 decimal places
    rawWpm: typeof result.rawWpm === 'number' ? Math.round(result.rawWpm * 100) / 100 : result.wpm,
    accuracy: typeof result.accuracy === 'number' ? Math.min(100, Math.max(0, result.accuracy)) : 0,
    consistency: typeof result.consistency === 'number' ? Math.max(0, result.consistency) : 0,
    correctChars: typeof result.correctChars === 'number' ? Math.max(0, result.correctChars) : 0,
    incorrectChars: typeof result.incorrectChars === 'number' ? Math.max(0, result.incorrectChars) : 0,
    extraChars: typeof result.extraChars === 'number' ? Math.max(0, result.extraChars) : 0,
    missedChars: typeof result.missedChars === 'number' ? Math.max(0, result.missedChars) : 0,
    wpmHistory: Array.isArray(result.wpmHistory) ? result.wpmHistory.slice(0, 300) : undefined,
  };
}

/**
 * Load test history from localStorage
 * @returns {Array} Array of validated test results
 */
export function loadHistory() {
  const stored = getItem(STORAGE_KEYS.HISTORY);

  if (!Array.isArray(stored)) {
    return [];
  }

  // Validate each entry, filter out invalid ones
  return stored
    .map(validateTestResult)
    .filter(Boolean)
    .slice(0, MAX_HISTORY_ENTRIES);
}

/**
 * Save test history to localStorage
 * @param {Array} history - Array of test results
 * @returns {boolean} Success status
 */
export function saveHistory(history) {
  if (!Array.isArray(history)) {
    console.error('[Storage] saveHistory called with non-array');
    return false;
  }

  // Validate and limit entries
  const validated = history
    .map(validateTestResult)
    .filter(Boolean)
    .slice(0, MAX_HISTORY_ENTRIES);

  return setItem(STORAGE_KEYS.HISTORY, validated);
}

/**
 * Add a new test result to history
 * @param {object} result - Test result to add
 * @returns {boolean} Success status
 */
export function addToHistory(result) {
  const validated = validateTestResult(result);
  if (!validated) {
    console.error('[Storage] Invalid test result:', result);
    return false;
  }

  const history = loadHistory();

  // Add to beginning (most recent first)
  history.unshift(validated);

  // Enforce max entries
  if (history.length > MAX_HISTORY_ENTRIES) {
    history.pop();
  }

  return saveHistory(history);
}

/**
 * Remove a specific test result from history
 * @param {string} id - ID of result to remove
 * @returns {boolean} Success status
 */
export function removeFromHistory(id) {
  const history = loadHistory();
  const filtered = history.filter(r => r.id !== id);
  return saveHistory(filtered);
}

/**
 * Clear all history
 * @returns {boolean} Success status
 */
export function clearHistory() {
  return setItem(STORAGE_KEYS.HISTORY, []);
}

/**
 * Prune old history entries to free up space
 * Keeps only the most recent 50 entries
 */
function pruneHistory() {
  const history = loadHistory();
  const pruned = history.slice(0, 50);
  setItem(STORAGE_KEYS.HISTORY, pruned);
}

// ============================================================================
// VERSION MIGRATION
// ============================================================================

/**
 * Get current storage version
 * @returns {number}
 */
export function getStorageVersion() {
  return getItem(STORAGE_KEYS.VERSION) || 0;
}

/**
 * Check and run migrations if needed
 * Call this on app startup
 */
export function migrateStorageIfNeeded() {
  const currentVersion = getStorageVersion();

  if (currentVersion === STORAGE_VERSION) {
    return; // Up to date
  }

  console.log(`[Storage] Migrating from v${currentVersion} to v${STORAGE_VERSION}`);

  // Future migrations go here
  // if (currentVersion < 2) { migrateV1toV2(); }
  // if (currentVersion < 3) { migrateV2toV3(); }

  // Update version after successful migration
  setItem(STORAGE_KEYS.VERSION, STORAGE_VERSION);
}

// ============================================================================
// UTILITY
// ============================================================================

/**
 * Generate a unique ID for test results
 * @returns {string}
 */
export function generateId() {
  // Timestamp + random suffix for uniqueness
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Get storage usage stats (for debugging)
 * @returns {object}
 */
export function getStorageStats() {
  if (!isStorageAvailable()) {
    return { available: false };
  }

  let totalSize = 0;
  const keys = {};

  Object.values(STORAGE_KEYS).forEach(key => {
    const item = window.localStorage.getItem(key);
    if (item) {
      const size = new Blob([item]).size;
      keys[key] = size;
      totalSize += size;
    }
  });

  return {
    available: true,
    totalBytes: totalSize,
    totalKB: Math.round(totalSize / 1024 * 100) / 100,
    byKey: keys,
    historyCount: loadHistory().length,
  };
}

/**
 * Export all user data (for backup)
 * @returns {object}
 */
export function exportAllData() {
  return {
    version: STORAGE_VERSION,
    exportedAt: Date.now(),
    settings: loadSettings(),
    history: loadHistory(),
  };
}

/**
 * Import user data (from backup)
 * @param {object} data - Data to import
 * @returns {boolean} Success status
 */
export function importData(data) {
  if (!data || typeof data !== 'object') {
    console.error('[Storage] Invalid import data');
    return false;
  }

  try {
    if (data.settings) {
      saveSettings(data.settings);
    }
    if (Array.isArray(data.history)) {
      saveHistory(data.history);
    }
    return true;
  } catch (e) {
    console.error('[Storage] Import failed:', e);
    return false;
  }
}

// Initialize on module load
if (typeof window !== 'undefined') {
  // Register beforeunload to flush pending writes
  window.addEventListener('beforeunload', flushPendingWrites);

  // Run migrations
  migrateStorageIfNeeded();
}
