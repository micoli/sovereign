import type { Voice } from './synth.ts'

export const SOUND_IDS = ['click', 'place', 'dice', 'conquest', 'lost', 'capital', 'turn', 'trade', 'message', 'victory', 'defeat'] as const
export type SoundId = (typeof SOUND_IDS)[number]

// Wood, brass and a toy xylophone, computed rather than recorded.
const note = (hz: number, seconds: number, gain: number, attack = 0.02): Voice => ({
  from: hz,
  to: hz,
  seconds,
  wave: 'sine',
  gain,
  attack,
})
const knock = (hz: number, seconds: number, gain: number): Voice => ({ from: hz, to: hz * 0.5, seconds, wave: 'sine', gain, attack: 0.01 })
const rattle = (seconds: number, gain: number, attack = 0.02): Voice => ({ from: 0, to: 0, seconds, wave: 'noise', gain, attack })

export const SOUND_VOICES: Record<SoundId, readonly Voice[]> = {
  click: [knock(900, 0.05, 0.25), rattle(0.02, 0.12)],
  place: [knock(420, 0.09, 0.5), rattle(0.03, 0.2)],
  dice: [rattle(0.34, 0.28, 0.5), knock(700, 0.12, 0.3), knock(260, 0.34, 0.25)],
  conquest: [note(523, 0.16, 0.25), note(784, 0.34, 0.3, 0.4), knock(180, 0.2, 0.4)],
  lost: [{ from: 330, to: 165, seconds: 0.4, wave: 'sine', gain: 0.4, attack: 0.05 }, knock(120, 0.25, 0.4)],
  capital: [note(392, 0.5, 0.25), note(587, 0.7, 0.25, 0.3), note(784, 0.9, 0.25, 0.5)],
  turn: [note(659, 0.22, 0.3), note(988, 0.45, 0.25, 0.45)],
  trade: [note(1175, 0.18, 0.2), note(1568, 0.3, 0.2, 0.4), rattle(0.08, 0.1)],
  message: [note(1046, 0.12, 0.2)],
  victory: [note(523, 0.5, 0.2), note(659, 0.8, 0.2, 0.3), note(784, 1.1, 0.22, 0.45), note(1046, 1.4, 0.22, 0.6)],
  defeat: [note(330, 0.5, 0.22), note(262, 0.9, 0.22, 0.45), note(196, 1.3, 0.25, 0.6)],
}
