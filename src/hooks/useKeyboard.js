import { useEffect, useCallback } from 'react'
import useTestStore from '../stores/testStore'
import useSettingsStore from '../stores/settingsStore'

export default function useKeyboard(onRestart) {
  const { setDuration, setMode, isFinished } = useTestStore()
  const { toggleSettings } = useSettingsStore()

  const handleGlobalKeyDown = useCallback((e) => {
    // Tab + Enter for restart
    if (e.key === 'Enter' && e.getModifierState('Tab')) {
      e.preventDefault()
      onRestart?.()
      return
    }

    // Escape to close settings or end test
    if (e.key === 'Escape') {
      useSettingsStore.getState().closeSettings()
      return
    }

    // Number keys 1-4 for quick time selection (when not typing)
    if (isFinished || !useTestStore.getState().isActive) {
      const durations = { '1': 15, '2': 30, '3': 60, '4': 120 }
      if (durations[e.key]) {
        e.preventDefault()
        setDuration(durations[e.key])
        setMode('time')
        onRestart?.()
        return
      }
    }

    // Ctrl+Shift+S for settings
    if (e.ctrlKey && e.shiftKey && e.key === 'S') {
      e.preventDefault()
      toggleSettings()
      return
    }
  }, [isFinished, setDuration, setMode, toggleSettings, onRestart])

  useEffect(() => {
    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
  }, [handleGlobalKeyDown])

  return { handleGlobalKeyDown }
}
