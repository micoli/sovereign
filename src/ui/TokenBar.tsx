import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import { currentPlayer } from '../rules/engine.ts'
import { standingOf } from '../rules/standing.ts'
import type { GameView } from '../rules/types.ts'
import { useGame } from '../store/gameStore.ts'
import { Emblem } from './Emblem.tsx'
import { EmoteBubble } from './EmoteBubble.tsx'
import { enamel } from './enamel.ts'
import { usePlayers } from './usePlayers.ts'

export const TokenBar = ({ view }: { view: GameView }) => {
  const { t } = useI18n()
  const players = usePlayers()
  const thinking = useGame((state) => state.view?.phase !== 'ended')
  const inOrder = view.order.length > 0 ? view.order.map((index) => players[index]) : players
  const acting = view.phase === 'capitals' ? null : currentPlayer(view)
  return (
    <ol className="tokens" style={{ '--n': players.length } as React.CSSProperties}>
      {inOrder.map((player) => {
        const { score, territories, armies } = standingOf(view, player.index)
        const alive = view.alive[player.index]
        const note = alive ? (player.absent && !player.bot ? t.game.absent : null) : t.game.out
        const active = thinking && player.index === acting
        return (
          <li key={player.id} className={`${active ? 'active' : ''} ${alive ? '' : 'out'}`} style={enamel(player.color)}>
            <span className="disc">
              <Emblem shape={player.color} />
            </span>
            <span className="who">{player.index === view.self ? t.game.you : player.name}</span>
            <b title={t.game.score}>{score}</b>
            <small>{note ?? `${fill(t.game.territories, { count: territories })} · ${fill(t.game.armies, { count: armies })}`}</small>
            <EmoteBubble seat={player.id} />
          </li>
        )
      })}
    </ol>
  )
}
