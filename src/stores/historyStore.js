import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const useHistoryStore = create(
  persist(
    (set, get) => ({
      results: [],

      addResult: (result) => {
        const newResult = {
          id: Date.now().toString(),
          timestamp: Date.now(),
          ...result
        }
        set((state) => ({
          results: [newResult, ...state.results].slice(0, 100) // Keep last 100 results
        }))
        return newResult
      },

      getResults: () => get().results,

      getRecentResults: (count = 10) => get().results.slice(0, count),

      getAverageWpm: () => {
        const results = get().results
        if (results.length === 0) return 0
        return Math.round(results.reduce((sum, r) => sum + r.wpm, 0) / results.length)
      },

      getBestWpm: () => {
        const results = get().results
        if (results.length === 0) return 0
        return Math.max(...results.map(r => r.wpm))
      },

      getAverageAccuracy: () => {
        const results = get().results
        if (results.length === 0) return 0
        return Math.round(results.reduce((sum, r) => sum + r.accuracy, 0) / results.length * 10) / 10
      },

      getResultsByMode: (mode) => {
        return get().results.filter(r => r.mode === mode)
      },

      clearHistory: () => set({ results: [] }),

      deleteResult: (id) => {
        set((state) => ({
          results: state.results.filter(r => r.id !== id)
        }))
      }
    }),
    {
      name: 'monkeytype-history'
    }
  )
)

export default useHistoryStore
