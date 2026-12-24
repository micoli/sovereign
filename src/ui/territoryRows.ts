import type { GameView } from '../rules/types.ts'
import type { CurveRow } from './Curve.tsx'

// Goes back in time from the present board, one conquest after the other.
export const territoryRows = ({
  captures = [],
  owner,
  alive,
  round,
}: Pick<GameView, 'captures' | 'owner' | 'alive' | 'round'>): CurveRow[] => {
  const values = alive.map((_, player) => owner.filter((holder) => holder === player).length)
  const rows: CurveRow[] = [{ at: round, values: [...values] }]
  const seen = new Map<number, number>()
  for (const { round: during, player, defender } of [...captures].reverse()) {
    const total = captures.filter((capture) => capture.round === during).length
    const rank = total - (seen.get(during) ?? 0)
    seen.set(during, total - rank + 1)
    rows.push({ at: during - 1 + rank / (total + 1), values: [...values], dot: player })
    values[player]--
    values[defender]++
  }
  return [...rows, { at: 0, values }].reverse()
}
