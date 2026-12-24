import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import { currentPlayer } from '../rules/engine.ts'
import type { GameView } from '../rules/types.ts'
import { describe } from './describe.ts'
import { Say } from './Say.tsx'
import { useMap } from './useMap.ts'
import { usePlayers } from './usePlayers.ts'

export const WaitingPanel = ({ view }: { view: GameView }) => {
  const { t } = useI18n()
  const map = useMap()
  const players = usePlayers()
  const watching = view.self === null ? t.game.spectating : view.alive[view.self] ? null : t.game.eliminated
  if (view.phase === 'capitals') return <Say title={t.game.capital.waiting} hint={watching ?? undefined} />
  const last = view.events.map((event) => describe(t, map, players, event)).findLast((line) => line !== null)
  return <Say title={fill(t.game.turnOf, { name: players[currentPlayer(view)].name })} hint={last ?? watching ?? undefined} />
}
