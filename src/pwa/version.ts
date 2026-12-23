import { create } from 'zustand'

// `install` is set once a new version is ready, and reloads the page.
export const useVersion = create<{ install: (() => void) | null }>(() => ({ install: null }))
