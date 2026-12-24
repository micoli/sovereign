import { CAPITALS_TO_DOMINATE } from '../content/ruleset.ts'
import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import { standingOf } from '../rules/standing.ts'
import type { GameView } from '../rules/types.ts'
import { Curve } from './Curve.tsx'
import { Emblem } from './Emblem.tsx'
import { enamel } from './enamel.ts'
import { territoryRows } from './territoryRows.ts'
import { useMap } from './useMap.ts'
import { type PlayerInfo, usePlayers } from './usePlayers.ts'

const leaderOf = (view: GameView, territories: readonly number[], players: readonly PlayerInfo[]) => {
  const counts = players.map((player) => ({ player, count: territories.filter((id) => view.owner[id] === player.index).length }))
  return counts.reduce((best, entry) => (entry.count > best.count ? entry : best))
}

export const Scores = ({ view }: { view: GameView }) => {
  const { t } = useI18n()
  const players = usePlayers()
  const { regions } = useMap()
  const ranked = players
    .map((player) => ({ player, standing: standingOf(view, player.index) }))
    .sort((a, b) => b.standing.score - a.standing.score)
  return (
    <div className="scores">
      <ol>
        {ranked.map(({ player, standing }) => (
          <li key={player.id} style={enamel(player.color)}>
            <span className="disc">
              <Emblem shape={player.color} />
            </span>
            <span className="who">{player.name}</span>
            <small>
              {[
                fill(t.game.territories, { count: standing.territories }),
                fill(t.game.armies, { count: standing.armies }),
                standing.capitals > 0 &&
                  fill(standing.capitals === 1 ? t.scores.capitals.one : t.scores.capitals.other, { count: standing.capitals }),
              ]
                .filter(Boolean)
                .join(' · ')}
            </small>
            <b>{standing.score}</b>
          </li>
        ))}
      </ol>
      {view.captures && view.captures.length > 0 && (
        <>
          <h3>{t.scores.curve}</h3>
          <Curve stepped rows={territoryRows(view)} players={players} label={t.scores.curve} />
          <p className="rule">{t.scores.curveHint}</p>
        </>
      )}
      <h3>{t.scores.regions}</h3>
      <ul className="regions">
        {regions.map((region) => {
          const { player, count } = leaderOf(view, region.territories, players)
          const total = region.territories.length
          return (
            <li key={region.id} style={enamel(player.color)} className={count === total ? 'whole' : ''}>
              <b>+{region.bonus}</b>
              <span>{region.name}</span>
              <em>
                <Emblem shape={player.color} />
                {fill(t.scores.held, { count, total })}
              </em>
            </li>
          )
        })}
      </ul>
      <p className="rule">
        {t.scores.rule} {fill(t.scores.domination, { count: CAPITALS_TO_DOMINATE[players.length] })}
      </p>
    </div>
  )
}
