import { useEffect } from 'react'
import useSettingsStore from '../stores/settingsStore'

export default function useTheme() {
  const { theme, customTheme, applyTheme, setTheme, getAllThemes } = useSettingsStore()

  // Apply theme on mount and changes
  useEffect(() => {
    applyTheme()
  }, [theme, customTheme, applyTheme])

  return {
    currentTheme: theme,
    customTheme,
    setTheme,
    themes: getAllThemes()
  }
}
