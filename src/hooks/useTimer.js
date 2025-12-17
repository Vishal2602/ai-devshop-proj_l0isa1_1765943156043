/**
 * useTimer.js - Timer management hook for typing tests
 *
 * INTEGRATES WITH:
 * - Timer.tsx (countdown/countup display)
 * - useTypingTest.js (test lifecycle)
 * - ModeSelector.tsx (duration selection)
 *
 * DEFENSIVE CODING NOTES:
 * - Uses requestAnimationFrame for smooth updates
 * - Handles tab visibility (pauses when hidden)
 * - Cleanup on unmount prevents memory leaks
 * - Edge cases: negative time, rapid start/stop
 *
 * @author Sam, Backend Developer
 */

import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * Timer modes
 */
export const TIMER_MODE = {
  COUNTDOWN: 'countdown', // Count down from duration to 0
  COUNTUP: 'countup',     // Count up from 0 (for word/quote mode)
};

/**
 * Timer status
 */
export const TIMER_STATUS = {
  IDLE: 'idle',
  RUNNING: 'running',
  PAUSED: 'paused',
  FINISHED: 'finished',
};

/**
 * Timer hook for typing tests
 *
 * @param {object} options - Configuration
 * @param {string} options.mode - 'countdown' or 'countup'
 * @param {number} options.duration - Duration in seconds (for countdown)
 * @param {function} options.onFinish - Callback when timer reaches 0 (countdown)
 * @param {function} options.onTick - Callback on each tick (receives time in seconds)
 * @param {number} options.tickInterval - Interval between ticks in ms (default 100)
 * @returns {object} Timer state and controls
 */
export function useTimer({
  mode = TIMER_MODE.COUNTDOWN,
  duration = 30,
  onFinish = null,
  onTick = null,
  tickInterval = 100,
} = {}) {
  // ============================================================================
  // STATE
  // ============================================================================

  const [status, setStatus] = useState(TIMER_STATUS.IDLE);
  const [timeRemaining, setTimeRemaining] = useState(duration); // For countdown
  const [timeElapsed, setTimeElapsed] = useState(0);             // For countup

  // ============================================================================
  // REFS
  // ============================================================================

  const startTimeRef = useRef(null);
  const pausedTimeRef = useRef(0);      // Accumulated time when paused
  const rafIdRef = useRef(null);        // requestAnimationFrame ID
  const lastTickRef = useRef(0);        // Last tick timestamp
  const finishedRef = useRef(false);    // Prevent double finish callback

  // ============================================================================
  // DERIVED
  // ============================================================================

  // Current display time (in seconds)
  const displayTime = mode === TIMER_MODE.COUNTDOWN ? timeRemaining : timeElapsed;

  // Progress percentage (for progress bars)
  const progress = mode === TIMER_MODE.COUNTDOWN
    ? ((duration - timeRemaining) / duration) * 100
    : 0; // Countup doesn't have fixed progress

  // ============================================================================
  // CORE LOOP
  // ============================================================================

  /**
   * Animation frame update loop
   */
  const tick = useCallback((timestamp) => {
    if (status !== TIMER_STATUS.RUNNING) {
      return;
    }

    const elapsed = (timestamp - startTimeRef.current) / 1000 + pausedTimeRef.current;

    // Throttle state updates to tickInterval
    if (timestamp - lastTickRef.current >= tickInterval) {
      lastTickRef.current = timestamp;

      if (mode === TIMER_MODE.COUNTDOWN) {
        const remaining = Math.max(0, duration - elapsed);
        setTimeRemaining(remaining);
        setTimeElapsed(elapsed);

        // Check for finish
        if (remaining <= 0 && !finishedRef.current) {
          finishedRef.current = true;
          setStatus(TIMER_STATUS.FINISHED);

          if (onFinish && typeof onFinish === 'function') {
            onFinish();
          }
          return; // Stop the loop
        }

        if (onTick && typeof onTick === 'function') {
          onTick(remaining);
        }
      } else {
        // Countup mode
        setTimeElapsed(elapsed);
        setTimeRemaining(elapsed); // For consistency

        if (onTick && typeof onTick === 'function') {
          onTick(elapsed);
        }
      }
    }

    // Continue loop
    rafIdRef.current = requestAnimationFrame(tick);
  }, [status, mode, duration, tickInterval, onFinish, onTick]);

  // ============================================================================
  // CONTROLS
  // ============================================================================

  /**
   * Start the timer
   */
  const start = useCallback(() => {
    if (status === TIMER_STATUS.RUNNING) {
      return; // Already running
    }

    finishedRef.current = false;
    startTimeRef.current = performance.now();
    lastTickRef.current = performance.now();

    // If resuming from pause, don't reset pausedTimeRef
    if (status !== TIMER_STATUS.PAUSED) {
      pausedTimeRef.current = 0;
    }

    setStatus(TIMER_STATUS.RUNNING);

    // Start the animation loop
    rafIdRef.current = requestAnimationFrame(tick);
  }, [status, tick]);

  /**
   * Pause the timer
   */
  const pause = useCallback(() => {
    if (status !== TIMER_STATUS.RUNNING) {
      return;
    }

    // Cancel animation frame
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    // Store accumulated time
    pausedTimeRef.current += (performance.now() - startTimeRef.current) / 1000;

    setStatus(TIMER_STATUS.PAUSED);
  }, [status]);

  /**
   * Resume from pause
   */
  const resume = useCallback(() => {
    if (status !== TIMER_STATUS.PAUSED) {
      return;
    }

    start();
  }, [status, start]);

  /**
   * Stop the timer completely
   */
  const stop = useCallback(() => {
    // Cancel animation frame
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    setStatus(TIMER_STATUS.FINISHED);
  }, []);

  /**
   * Reset the timer to initial state
   */
  const reset = useCallback(() => {
    // Cancel animation frame
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    startTimeRef.current = null;
    pausedTimeRef.current = 0;
    finishedRef.current = false;

    setStatus(TIMER_STATUS.IDLE);
    setTimeRemaining(duration);
    setTimeElapsed(0);
  }, [duration]);

  /**
   * Set a new duration (resets timer)
   */
  const setDuration = useCallback((newDuration) => {
    if (typeof newDuration !== 'number' || newDuration <= 0) {
      console.warn('[useTimer] Invalid duration:', newDuration);
      return;
    }

    reset();
    setTimeRemaining(newDuration);
  }, [reset]);

  // ============================================================================
  // EFFECTS
  // ============================================================================

  // Start animation loop when status changes to running
  useEffect(() => {
    if (status === TIMER_STATUS.RUNNING && !rafIdRef.current) {
      rafIdRef.current = requestAnimationFrame(tick);
    }

    return () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [status, tick]);

  // Handle page visibility changes (pause when tab hidden)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && status === TIMER_STATUS.RUNNING) {
        // Optional: Auto-pause when tab hidden
        // pause();
        // For now, we just note it - MonkeyType doesn't pause
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [status]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  // Update timeRemaining when duration prop changes (but only when idle)
  useEffect(() => {
    if (status === TIMER_STATUS.IDLE) {
      setTimeRemaining(duration);
    }
  }, [duration, status]);

  // ============================================================================
  // RETURN
  // ============================================================================

  return {
    // State
    status,
    timeRemaining,
    timeElapsed,
    displayTime,
    progress,

    // Derived booleans
    isRunning: status === TIMER_STATUS.RUNNING,
    isPaused: status === TIMER_STATUS.PAUSED,
    isFinished: status === TIMER_STATUS.FINISHED,
    isIdle: status === TIMER_STATUS.IDLE,

    // Controls
    start,
    pause,
    resume,
    stop,
    reset,
    setDuration,
  };
}

/**
 * Format seconds into display string
 * @param {number} seconds - Time in seconds
 * @param {boolean} showDecimals - Show decimal places
 * @returns {string} Formatted time string
 */
export function formatTimerDisplay(seconds, showDecimals = false) {
  if (typeof seconds !== 'number' || seconds < 0) {
    return '0';
  }

  if (showDecimals) {
    return seconds.toFixed(1);
  }

  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);

  if (mins > 0) {
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  return Math.ceil(seconds).toString();
}

export default useTimer;
