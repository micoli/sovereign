import type { GameMap } from '../content/maps/types.ts'
import { ENDING_CHANCES } from '../content/ruleset.ts'
import { fill } from '../i18n/fill.ts'
import type { Messages } from '../i18n/fr.ts'
import type { GameView, LoggedEvent } from '../rules/types.ts'
import type { PlayerInfo } from './usePlayers.ts'

// One line about what a player just did, or null when there is nothing to tell.
export const describe = (t: Messages, { territories }: GameMap, players: readonly PlayerInfo[], event: LoggedEvent): string | null => {
  const name = (player: number) => players[player]?.name ?? '?'
  if (event.type === 'trade') return fill(t.events.trade, { player: name(event.player), count: event.armies })
  if (event.type === 'reinforce') {
    const [strongest] = Object.entries(event.placements).sort(([, a], [, b]) => b - a)
    return fill(t.events.reinforce, { player: name(event.player), place: territories[Number(strongest[0])].name })
  }
  if (event.type === 'assault') {
    return fill(event.conquered ? t.events.conquest : t.events.assault, { player: name(event.player), place: territories[event.to].name })
  }
  if (event.type === 'transfer') {
    return fill(t.events.transfer, { player: name(event.player), count: event.count, place: territories[event.to].name })
  }
  return null
}

// What deserves a banner over the board.
export const announce = (
  t: Messages,
  { territories }: GameMap,
  players: readonly PlayerInfo[],
  view: GameView,
  event: LoggedEvent,
): string | null => {
  const name = (player: number) => players[player]?.name ?? '?'
  if (event.type === 'reveal') return t.events.reveal
  if (event.type === 'turn') return event.player === view.self ? t.events.yourTurn : null
  if (event.type === 'eliminated') return fill(t.events.eliminated, { player: name(event.player), by: name(event.by) })
  if (event.type === 'assault' && event.capital)
    return fill(t.events.capital, { player: name(event.player), place: territories[event.to].name })
  if (event.type === 'claim') return event.player === view.self ? t.events.claimYou : fill(t.events.claim, { player: name(event.player) })
  if (event.type !== 'draw' || event.stopped) return null
  const next = ENDING_CHANCES[ENDING_CHANCES.indexOf(event.chance) + 1] ?? 1
  return fill(t.events.lastRound, { chance: Math.round(next * 100) })
}
