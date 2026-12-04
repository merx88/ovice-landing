import { create } from 'zustand'
import { safeLoad } from './storage'

export interface SettingsState {
  /** Whether motion is kept to what tells something: the OS preference, unless a choice was stored. */
  reduceMotion: boolean
}

/** Where the office's settings dialog kept a choice made there; one made then is still honoured. */
const STORAGE_KEY = 'ovice.settings.v1'

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches === true
  } catch {
    return false
  }
}

/** The stored reduceMotion when it is present and well typed; undefined otherwise. */
function storedReduceMotion(): boolean | undefined {
  const raw = safeLoad<unknown>(STORAGE_KEY, null)
  if (typeof raw !== 'object' || raw === null) return undefined
  const { reduceMotion } = raw as Record<string, unknown>
  return typeof reduceMotion === 'boolean' ? reduceMotion : undefined
}

export function createSettingsStore() {
  return create<SettingsState>()(() => ({ reduceMotion: storedReduceMotion() ?? prefersReducedMotion() }))
}

export const useSettings = createSettingsStore()
