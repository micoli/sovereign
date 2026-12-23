import { Howl, Howler } from 'howler'
import { create } from 'zustand'
import { type AudioPreferences, loadAudioPreferences, saveAudioPreferences } from './preferences.ts'
import { SOUND_IDS, SOUND_VOICES, type SoundId } from './sounds.ts'
import { wavDataUri } from './synth.ts'

const MIN_GAP_MS = 70

const howls = new Map<SoundId, Howl>()
const lastPlayed = new Map<SoundId, number>()

const howlFor = (id: SoundId) => {
  let howl = howls.get(id)
  if (!howl) {
    howl = new Howl({ src: [wavDataUri(SOUND_VOICES[id])], format: ['wav'] })
    howls.set(id, howl)
  }
  return howl
}

export const useAudioStore = create<AudioPreferences>(() => loadAudioPreferences())

const apply = ({ volume, muted }: AudioPreferences) => {
  Howler.volume(volume)
  Howler.mute(muted)
}

export const setAudioPreferences = (changes: Partial<AudioPreferences>) => {
  const next = { ...useAudioStore.getState(), ...changes }
  useAudioStore.setState(next)
  saveAudioPreferences(next)
  apply(next)
}

export const initAudio = () => {
  apply(useAudioStore.getState())
  for (const id of SOUND_IDS) howlFor(id)
}

// The same effect is not restarted within a short gap.
export const playSound = (id: SoundId, now = performance.now()) => {
  if (useAudioStore.getState().muted || now - (lastPlayed.get(id) ?? -Infinity) < MIN_GAP_MS) return
  lastPlayed.set(id, now)
  howlFor(id).play()
}
