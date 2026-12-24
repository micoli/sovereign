import { ENAMEL, INK, isLight } from '../content/colors.ts'
import type { PlayerInfo } from './usePlayers.ts'

const WIDTH = 320
const HEIGHT = 130
const PAD = 8

export interface CurveRow {
  // Position in time, in rounds.
  at: number
  // One value per player.
  values: number[]
  // Whose line gets a dot here.
  dot?: number
}

interface CurveProps {
  rows: readonly CurveRow[]
  players: readonly PlayerInfo[]
  label: string
  // Values that jump instead of sliding: steps, a line per round, and the last value next to each name.
  stepped?: boolean
}

// One line per player, named at its end; the names are pushed apart when the values are close.
export const Curve = ({ rows, players, label, stepped = false }: CurveProps) => {
  const names = stepped ? 92 : 74
  const top = Math.max(1, ...rows.flatMap((row) => row.values))
  const end = Math.max(1, rows.at(-1)?.at ?? 0)
  const x = (at: number) => PAD + (at / end) * (WIDTH - names - PAD)
  const y = (value: number) => HEIGHT - PAD - (value / top) * (HEIGHT - 2 * PAD)
  const spot = (at: number, value: number) => `${x(at).toFixed(1)},${y(value).toFixed(1)}`
  const pathOf = (index: number) =>
    rows
      .flatMap(({ at, values }, i) => {
        const here = spot(at, values[index])
        return stepped && i > 0 ? [spot(at, rows[i - 1].values[index]), here] : [here]
      })
      .join(' ')
  const last = rows.at(-1)?.values ?? []
  let floor = Number.NEGATIVE_INFINITY
  const lines = [...players]
    .sort((a, b) => last[b.index] - last[a.index])
    .map((player) => {
      floor = Math.max(floor + 14, y(last[player.index]) + 4)
      return { player, at: floor, points: pathOf(player.index) }
    })
  const height = Math.max(HEIGHT, floor + PAD)
  const rounds = stepped ? Array.from({ length: Math.floor(end) + 1 }, (_, round) => round) : []
  return (
    <svg className="curve" viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={label}>
      <line x1={PAD} x2={WIDTH - names} y1={HEIGHT - PAD} y2={HEIGHT - PAD} stroke={INK} strokeOpacity="0.25" />
      {rounds.map((round) => (
        <line key={round} x1={x(round)} x2={x(round)} y1={PAD} y2={HEIGHT - PAD} stroke={INK} strokeOpacity="0.12" />
      ))}
      {lines.map(({ player, points, at }) => (
        <g key={player.id}>
          {isLight(player.color) && <polyline points={points} stroke={INK} strokeWidth={stepped ? 4 : 5.5} />}
          <polyline points={points} stroke={ENAMEL[player.color]} strokeWidth={stepped ? 2.5 : 3.5} />
          {rows
            .filter((row) => row.dot === player.index)
            .map((row) => (
              <circle
                key={row.at}
                cx={x(row.at)}
                cy={y(row.values[player.index])}
                r="2.8"
                fill={ENAMEL[player.color]}
                stroke={INK}
                strokeWidth="0.8"
              />
            ))}
          <circle
            cx={WIDTH - names + 9}
            cy={at - 4}
            r="4.5"
            fill={ENAMEL[player.color]}
            stroke={INK}
            strokeWidth={isLight(player.color) ? 1 : 0}
          />
          <text x={WIDTH - names + 18} y={at}>
            {stepped && <tspan fontWeight="700">{last[player.index]} </tspan>}
            {player.name.length > 9 ? `${player.name.slice(0, 8)}…` : player.name}
          </text>
        </g>
      ))}
    </svg>
  )
}
