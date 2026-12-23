export type Profile = readonly (readonly [number, number])[]

const BALL: Profile = Array.from({ length: 9 }, (_, i) => {
  const angle = -1.2 + (i / 8) * 2.77
  return [Math.max(0, 0.24 * Math.cos(angle)), 0.76 + 0.24 * Math.sin(angle)] as const
})

// Turned wood: radius and height of each step, for the pawns as for the emblems.
// biome-ignore format: one pawn per line
export const PAWNS: readonly { profile: Profile; sides: number }[] = [
  { sides: 16, profile: [[0.36, 0], [0.36, 0.1], [0.24, 0.17], [0.12, 0.42], ...BALL] },
  { sides: 8, profile: [[0.36, 0], [0.36, 0.12], [0.24, 0.2], [0.22, 0.64], [0.34, 0.74], [0.34, 1], [0, 1]] },
  { sides: 16, profile: [[0.4, 0], [0.4, 0.1], [0.32, 0.14], [0.04, 1], [0, 1.02]] },
  { sides: 16, profile: [[0.4, 0], [0.4, 0.1], [0.33, 0.2], [0.29, 0.52], [0.16, 0.72], [0.06, 0.78], [0.11, 0.88], [0.07, 0.98], [0, 1]] },
  { sides: 16, profile: [[0.36, 0], [0.36, 0.12], [0.09, 0.5], [0.36, 0.88], [0.36, 1], [0, 1]] },
  { sides: 6, profile: [[0.24, 0], [0.24, 0.1], [0.09, 0.18], [0.4, 0.56], [0.06, 1], [0, 1]] },
]
