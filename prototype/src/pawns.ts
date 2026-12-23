import { CylinderGeometry, LatheGeometry, Vector2 } from 'three'

type Profile = [number, number][]

const ball: Profile = Array.from({ length: 9 }, (_, i) => {
  const angle = -1.2 + (i / 8) * 2.77
  return [Math.max(0, 0.24 * Math.cos(angle)), 0.76 + 0.24 * Math.sin(angle)]
})

const PROFILES: { profile: Profile; sides: number }[] = [
  { sides: 20, profile: [[0.36, 0], [0.36, 0.1], [0.24, 0.17], [0.12, 0.42], ...ball] },
  { sides: 8, profile: [[0.36, 0], [0.36, 0.12], [0.24, 0.2], [0.22, 0.64], [0.34, 0.74], [0.34, 1], [0, 1]] },
  { sides: 20, profile: [[0.4, 0], [0.4, 0.1], [0.32, 0.14], [0.04, 1], [0, 1.02]] },
  { sides: 20, profile: [[0.4, 0], [0.4, 0.1], [0.33, 0.2], [0.29, 0.52], [0.16, 0.72], [0.06, 0.78], [0.11, 0.88], [0.07, 0.98], [0, 1]] },
  { sides: 20, profile: [[0.36, 0], [0.36, 0.12], [0.09, 0.5], [0.36, 0.88], [0.36, 1], [0, 1]] },
  { sides: 6, profile: [[0.24, 0], [0.24, 0.1], [0.09, 0.18], [0.4, 0.56], [0.06, 1], [0, 1]] },
]

export const pawnGeometry = (player: number) => {
  const { profile, sides } = PROFILES[player]
  const lathe = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), sides)
  if (sides > 8) return lathe
  const flat = lathe.toNonIndexed()
  flat.computeVertexNormals()
  return flat
}

export const capitalGeometry = () => new CylinderGeometry(0.4, 0.45, 0.16, 8)

export const emblemOutline = (player: number): [number, number][] => {
  const { profile } = PROFILES[player]
  return [...profile, ...[...profile].reverse().map(([r, y]): [number, number] => [-r, y])]
}

export function emblem(player: number) {
  const { profile } = PROFILES[player]
  const at = ([r, y]: [number, number], sign: number) => `${(50 + sign * r * 88).toFixed(1)} ${(94 - y * 86).toFixed(1)}`
  const right = profile.map((p) => at(p, 1))
  const left = [...profile].reverse().map((p) => at(p, -1))
  return `<svg class="emblem" viewBox="0 0 100 100" aria-hidden="true"><path d="M${[...right, ...left].join('L')}Z"/></svg>`
}
