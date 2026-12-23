import type { CSSProperties } from 'react'

const PIPS: Record<number, readonly number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}
const CELLS = [0, 1, 2, 3, 4, 5, 6, 7, 8]

export const Die = ({ value, style, lost }: { value: number; style: CSSProperties; lost: boolean }) => (
  <span className={`die ${lost ? 'lost' : ''}`} style={style} role="img" aria-label={String(value)}>
    {CELLS.map((cell) => (
      <i key={cell} className={PIPS[value].includes(cell) ? 'on' : ''} />
    ))}
  </span>
)
