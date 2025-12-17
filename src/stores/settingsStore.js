import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const themes = {
  'serika-dark': {
    name: 'Serika Dark',
    background: '#323437',
    surface: '#2c2e31',
    text: '#d1d0c5',
    textSecondary: '#646669',
    primary: '#e2b714',
    error: '#ca4754',
    success: '#7ec876',
    caret: '#e2b714'
  },
  'light': {
    name: 'Light',
    background: '#f5f5f0',
    surface: '#ffffff',
    text: '#323437',
    textSecondary: '#9e9e9e',
    primary: '#5b86e5',
    error: '#e74c3c',
    success: '#27ae60',
    caret: '#5b86e5'
  },
  'nord': {
    name: 'Nord',
    background: '#2e3440',
    surface: '#3b4252',
    text: '#eceff4',
    textSecondary: '#4c566a',
    primary: '#88c0d0',
    error: '#bf616a',
    success: '#a3be8c',
    caret: '#88c0d0'
  },
  'dracula': {
    name: 'Dracula',
    background: '#282a36',
    surface: '#44475a',
    text: '#f8f8f2',
    textSecondary: '#6272a4',
    primary: '#bd93f9',
    error: '#ff5555',
    success: '#50fa7b',
    caret: '#bd93f9'
  },
  'monokai': {
    name: 'Monokai',
    background: '#272822',
    surface: '#3e3d32',
    text: '#f8f8f2',
    textSecondary: '#75715e',
    primary: '#f92672',
    error: '#f92672',
    success: '#a6e22e',
    caret: '#f8f8f2'
  },
  'olive': {
    name: 'Olive',
    background: '#1a1c16',
    surface: '#252820',
    text: '#c5c2a3',
    textSecondary: '#646452',
    primary: '#92946f',
    error: '#8f4e4e',
    success: '#6f8f6f',
    caret: '#92946f'
  }
}

const useSettingsStore = create(
  persist(
    (set, get) => ({
      theme: 'serika-dark',
      customTheme: null,
      smoothCaret: true,
      caretStyle: 'line', // 'line', 'block', 'underline'
      soundEnabled: false,
      language: 'english',
      defaultDuration: 30,
      defaultMode: 'time',
      showSettings: false,

      // Actions
      setTheme: (theme) => {
        set({ theme })
        get().applyTheme()
      },

      setCustomTheme: (customTheme) => {
        set({ theme: 'custom', customTheme })
        get().applyTheme()
      },

      setSmoothCaret: (smoothCaret) => set({ smoothCaret }),

      setCaretStyle: (caretStyle) => set({ caretStyle }),

      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),

      setLanguage: (language) => set({ language }),

      setDefaultDuration: (defaultDuration) => set({ defaultDuration }),

      setDefaultMode: (defaultMode) => set({ defaultMode }),

      toggleSettings: () => set((state) => ({ showSettings: !state.showSettings })),

      closeSettings: () => set({ showSettings: false }),

      getThemeConfig: () => {
        const state = get()
        if (state.theme === 'custom' && state.customTheme) {
          return state.customTheme
        }
        return themes[state.theme] || themes['serika-dark']
      },

      getAllThemes: () => themes,

      applyTheme: () => {
        const config = get().getThemeConfig()
        const root = document.documentElement

        root.style.setProperty('--bg-color', config.background)
        root.style.setProperty('--surface-color', config.surface)
        root.style.setProperty('--text-color', config.text)
        root.style.setProperty('--text-secondary', config.textSecondary)
        root.style.setProperty('--primary-color', config.primary)
        root.style.setProperty('--error-color', config.error)
        root.style.setProperty('--success-color', config.success)
        root.style.setProperty('--caret-color', config.caret)
      }
    }),
    {
      name: 'monkeytype-settings',
      onRehydrateStorage: () => (state) => {
        // Apply theme after rehydration
        if (state) {
          setTimeout(() => state.applyTheme(), 0)
        }
      }
    }
  )
)

export default useSettingsStore
