const KEY = 'sovereign.audio'

export interface AudioPreferences {
  volume: number
  muted: boolean
}

export const DEFAULT_AUDIO: AudioPreferences = { volume: 0.6, muted: false }

export const loadAudioPreferences = (): AudioPreferences => {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    const volume = Number(stored?.volume)
    return {
      volume: Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : DEFAULT_AUDIO.volume,
      muted: stored?.muted === true,
    }
  } catch {
    return DEFAULT_AUDIO
  }
}

export const saveAudioPreferences = (preferences: AudioPreferences) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(preferences))
  } catch {
    // Without storage the choice only lasts for this visit.
  }
}
