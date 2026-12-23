import { PAWNS } from '../content/pawns.ts'

const pathOf = (shape: number) => {
  const { profile } = PAWNS[shape]
  const at = (r: number, y: number) => `${(50 + r * 88).toFixed(1)} ${(94 - y * 86).toFixed(1)}`
  const right = profile.map(([r, y]) => at(r, y))
  const left = profile.map(([r, y]) => at(-r, y)).reverse()
  return `M${[...right, ...left].join('L')}Z`
}

const PATHS = PAWNS.map((_, shape) => pathOf(shape))

export const Emblem = ({ shape }: { shape: number }) => (
  <svg className="emblem" viewBox="0 0 100 100" aria-hidden="true">
    <path d={PATHS[shape]} />
  </svg>
)
