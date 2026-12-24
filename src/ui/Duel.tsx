import { useI18n } from '../i18n/language.ts'
import { conquestChance } from '../rules/odds.ts'
import type { GameView } from '../rules/types.ts'
import { Emblem } from './Emblem.tsx'
import { enamel } from './enamel.ts'
import { useMap } from './useMap.ts'
import { usePlayers } from './usePlayers.ts'

const asPercent = (chance: number) => Math.min(99, Math.max(1, Math.round(chance * 100)))

// Two enamel plates sharing their frame according to the chance of conquest.
export const Duel = ({ view, from, to }: { view: GameView; from: number; to: number }) => {
  const { t } = useI18n()
  const { territories } = useMap()
  const players = usePlayers()
  const chance = asPercent(conquestChance(view.armies[from], view.armies[to]))
  const split = Math.min(68, Math.max(36, chance))
  const side = (id: number) => {
    const { color } = players[view.owner[id]]
    return (
      <span>
        <Emblem shape={color} />
        <b>{view.armies[id]}</b>
        <em>{territories[id].name}</em>
      </span>
    )
  }
  return (
    <div className="duel" style={{ '--split': `${split}%` } as React.CSSProperties}>
      <div className="attacker" style={enamel(players[view.owner[from]].color)}>
        <strong title={t.game.assault.chance}>
          {chance}
          <sup>%</sup>
        </strong>
        {side(from)}
      </div>
      <div className="defender" style={enamel(players[view.owner[to]].color)}>
        {side(to)}
      </div>
    </div>
  )
}
