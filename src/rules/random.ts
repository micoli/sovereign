// Mulberry32, with its state held by the caller so that a game can be saved and resumed.
export interface Randomness {
  rng: number
}

export const random = (state: Randomness): number => {
  state.rng = (state.rng + 0x6d2b79f5) >>> 0
  let t = state.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const randomBelow = (state: Randomness, limit: number) => Math.floor(random(state) * limit)

export const pick = <T>(state: Randomness, items: readonly T[]): T => items[randomBelow(state, items.length)]

export const shuffle = <T>(state: Randomness, items: readonly T[]): T[] => {
  const shuffled = [...items]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomBelow(state, i + 1)
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}
