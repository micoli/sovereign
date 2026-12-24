import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import { standingOf } from '../rules/standing.ts'
import type { GameView } from '../rules/types.ts'
import { leave, useGame } from '../store/gameStore.ts'
import { Curve } from './Curve.tsx'
import { Emblem } from './Emblem.tsx'
import { enamel } from './enamel.ts'
import { Key } from './Key.tsx'
import { usePlayers } from './usePlayers.ts'

export const EndScreen = ({ view, onHide }: { view: GameView; onHide: () => void }) => {
  const { t } = useI18n()
  const players = usePlayers()
  const controls = useGame((state) => state.connection?.session.controls)
  const winners = view.winners.map((index) => players[index])
  const names = winners.map((player) => player.name).join(', ')
  const alone = winners.length === 1
  const title = alone && winners[0].index === view.self ? t.end.won : fill(alone ? t.end.lost : t.end.shared, { names })
  const ranked = [...players].sort(
    (a, b) =>
      Number(view.winners.includes(b.index)) - Number(view.winners.includes(a.index)) ||
      standingOf(view, b.index).score - standingOf(view, a.index).score,
  )
  return (
    <section className="end" aria-label={title}>
      <div className="podium" style={enamel(winners[0]?.color ?? 0)}>
        <span className="disc big">
          <Emblem shape={winners[0]?.color ?? 0} />
        </span>
        <h1>{title}</h1>
        <p>{fill(t.end[view.ending ?? 'score'], { rounds: view.round })}</p>
      </div>
      <div className="results">
        <ol>
          {ranked.map((player) => (
            <li key={player.id} style={enamel(player.color)}>
              <span className="disc">
                <Emblem shape={player.color} />
              </span>
              <span className="who">{player.name}</span>
              <b>{standingOf(view, player.index).score}</b>
            </li>
          ))}
        </ol>
        <h2>{t.end.curve}</h2>
        <Curve rows={view.scores.map((values, at) => ({ at, values }))} players={players} label={t.end.curve} />
        {!controls && <p>{t.end.waitHost}</p>}
        <div className="keys">
          {controls ? (
            <Key tone="red" onClick={() => controls.backToLobby()}>
              {t.end.again}
            </Key>
          ) : (
            <Key tone="black" onClick={leave}>
              {t.end.leave}
            </Key>
          )}
          <Key onClick={onHide}>{t.end.board}</Key>
        </div>
      </div>
    </section>
  )
}
