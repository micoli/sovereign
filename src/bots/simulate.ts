import type { MapId } from '../content/maps/types.ts'
import { applyAction, currentPlayer } from '../rules/engine.ts'
import { random } from '../rules/random.ts'
import { createGame } from '../rules/setup.ts'
import type { GameState } from '../rules/types.ts'
import { viewFor } from '../rules/view.ts'
import { decide } from './bot.ts'
import type { BotProfile } from './profile.ts'

const MAX_STEPS = 20_000

// Plays a whole game between bots, as fast as possible.
export const simulate = (
  seed: number,
  profiles: readonly BotProfile[],
  watch: (state: GameState) => void = () => {},
  map?: MapId,
): GameState => {
  const dice = { rng: seed ^ 0x5eed }
  const next = () => random(dice)
  let state = createGame(seed, profiles.length, undefined, map)
  let launched = 0
  let turn = ''
  for (let step = 0; state.phase !== 'ended'; step++) {
    if (step > MAX_STEPS) throw new Error(`game ${seed} never ends`)
    const player = state.phase === 'capitals' ? state.capitals.indexOf(null) : currentPlayer(state)
    const key = `${state.round}-${state.turn}`
    if (key !== turn) launched = 0
    turn = key
    const action = decide(viewFor(state, player), profiles[player], launched, next)
    if (action.type === 'assault') launched++
    const after = applyAction(state, player, action)
    if (!after) throw new Error(`illegal ${JSON.stringify(action)} in phase ${state.phase} of game ${seed}`)
    state = after
    watch(state)
  }
  return state
}
