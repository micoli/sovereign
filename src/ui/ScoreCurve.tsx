import { ENAMEL, INK, isLight } from '../content/colors.ts'
import type { PlayerInfo } from './usePlayers.ts'

const WIDTH = 320
const HEIGHT = 130
const PAD = 8
const NAMES = 74

// One line per player, named at its end; the names are pushed apart when the scores are close.
export const ScoreCurve = ({ scores, players, label }: { scores: number[][]; players: readonly PlayerInfo[]; label: string }) => {
  const top = Math.max(1, ...scores.flat())
  const x = (i: number) => PAD + (i / Math.max(1, scores.length - 1)) * (WIDTH - NAMES - PAD)
  const y = (score: number) => HEIGHT - PAD - (score / top) * (HEIGHT - 2 * PAD)
  const last = scores.at(-1) ?? []
  let floor = Number.NEGATIVE_INFINITY
  const lines = [...players]
    .sort((a, b) => last[b.index] - last[a.index])
    .map((player) => {
      floor = Math.max(floor + 14, y(last[player.index]) + 4)
      return { player, at: floor, points: scores.map((row, i) => `${x(i).toFixed(1)},${y(row[player.index]).toFixed(1)}`).join(' ') }
    })
  const height = Math.max(HEIGHT, floor + PAD)
  return (
    <svg className="curve" viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={label}>
      <line x1={PAD} x2={WIDTH - NAMES} y1={HEIGHT - PAD} y2={HEIGHT - PAD} stroke={INK} strokeOpacity="0.25" />
      {lines.map(({ player, points, at }) => (
        <g key={player.id}>
          {isLight(player.color) && <polyline points={points} stroke={INK} strokeWidth="5.5" />}
          <polyline points={points} stroke={ENAMEL[player.color]} strokeWidth="3.5" />
          <circle
            cx={WIDTH - NAMES + 9}
            cy={at - 4}
            r="4.5"
            fill={ENAMEL[player.color]}
            stroke={INK}
            strokeWidth={isLight(player.color) ? 1 : 0}
          />
          <text x={WIDTH - NAMES + 18} y={at}>
            {player.name.length > 9 ? `${player.name.slice(0, 8)}…` : player.name}
          </text>
        </g>
      ))}
    </svg>
  )
}
