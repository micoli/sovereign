import { ENDING_CHANCES, FORCED_TRADE_HAND, SYMBOLS } from '../content/ruleset.ts'
import { bestTrade, holds, tradeValue, withoutDecrees } from './decrees.ts'
import { attackerLosses, diceFor } from './odds.ts'
import { pick, random, randomBelow } from './random.ts'
import { dominates, leaders, reachable, reinforcementsFor, standingOf, targetsOf, territoriesOf } from './standing.ts'
import type { Ending, GameAction, GameEvent, GameState } from './types.ts'

const EVENTS_KEPT = 24

type ActionOf<T extends GameAction['type']> = Extract<GameAction, { type: T }>

export const currentPlayer = (state: Pick<GameState, 'order' | 'turn'>) => state.order[state.turn]

const log = (state: GameState, event: GameEvent) => {
  state.eventId++
  state.events = [...state.events, { ...event, id: state.eventId }].slice(-EVENTS_KEPT)
}

const isTerritory = ({ owner }: GameState, id: unknown): id is number =>
  Number.isInteger(id) && (id as number) >= 0 && (id as number) < owner.length

const isCount = (value: unknown, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= max

const finish = (state: GameState, ending: Ending, winners: number[]) => {
  state.phase = 'ended'
  state.ending = ending
  state.winners = winners
  recordScores(state)
  log(state, { type: 'end', ending, winners })
}

const recordScores = (state: GameState) => {
  state.scores.push(state.capitals.map((_, player) => standingOf(state, player).score))
}

const beginTurn = (state: GameState) => {
  const player = currentPlayer(state)
  if (dominates(state, player)) return finish(state, 'domination', [player])
  state.phase = 'reinforce'
  state.conquered = false
  state.interrupted = false
  state.advance = null
  state.reserve = reinforcementsFor(state, player)
  log(state, { type: 'turn', player, round: state.round, reinforcements: state.reserve })
}

const reveal = (state: GameState) => {
  recordScores(state)
  log(state, { type: 'reveal', capitals: state.capitals.map((capital) => capital!), order: state.order })
  beginTurn(state)
}

// Whether the game stops at the end of this round; the draw is public and only happens in the last possible rounds.
const drawEnding = (state: GameState) => {
  const step = state.round - (state.maxRounds - ENDING_CHANCES.length + 1)
  if (step < 0) return false
  const chance = ENDING_CHANCES[Math.min(step, ENDING_CHANCES.length - 1)]
  const stopped = chance >= 1 || random(state) < chance
  log(state, { type: 'draw', round: state.round, chance, stopped })
  return stopped
}

const survivors = (state: GameState) => state.alive.flatMap((alive, player) => (alive ? [player] : []))

const endTurn = (state: GameState) => {
  const player = currentPlayer(state)
  if (state.conquered) state.decrees[player].push(pick(state, SYMBOLS))
  if (dominates(state, player)) log(state, { type: 'claim', player })
  let turn = state.turn + 1
  while (turn < state.order.length && !state.alive[state.order[turn]]) turn++
  if (turn < state.order.length) {
    state.turn = turn
    return beginTurn(state)
  }
  if (drawEnding(state)) return finish(state, 'score', leaders(state, survivors(state)))
  recordScores(state)
  state.round++
  state.turn = state.order.findIndex((candidate) => state.alive[candidate])
  beginTurn(state)
}

const chooseCapital = (state: GameState, player: number, { territory }: ActionOf<'capital'>) => {
  if (state.phase !== 'capitals' || !isTerritory(state, territory) || state.owner[territory] !== player) return false
  state.capitals[player] = territory
  return true
}

const mustTrade = (state: GameState) => state.decrees[currentPlayer(state)].length >= FORCED_TRADE_HAND

const trade = (state: GameState, player: number, { symbols }: ActionOf<'trade'>) => {
  if (state.phase !== 'reinforce' || !Array.isArray(symbols)) return false
  const armies = tradeValue(symbols)
  if (armies === null || !holds(state.decrees[player], symbols)) return false
  state.decrees[player] = withoutDecrees(state.decrees[player], symbols)
  state.reserve += armies
  log(state, { type: 'trade', player, symbols: [...symbols], armies })
  return true
}

const reinforce = (state: GameState, player: number, { placements }: ActionOf<'reinforce'>) => {
  if (state.phase !== 'reinforce' || mustTrade(state) || typeof placements !== 'object' || placements === null) return false
  const entries = Object.entries(placements).map(([id, count]) => [Number(id), count] as const)
  if (!entries.every(([id, count]) => isTerritory(state, id) && state.owner[id] === player && isCount(count, state.reserve))) return false
  const total = entries.reduce((sum, [, count]) => sum + count, 0)
  if (total < 1 || total > state.reserve) return false
  entries.forEach(([id, count]) => {
    state.armies[id] += count
  })
  state.reserve -= total
  if (state.reserve === 0) {
    state.phase = 'assault'
    state.interrupted = false
  }
  log(state, { type: 'reinforce', player, placements: Object.fromEntries(entries) })
  return true
}

const roll = (state: GameState, dice: number) => Array.from({ length: dice }, () => 1 + randomBelow(state, 6)).sort((a, b) => b - a)

const assault = (state: GameState, player: number, { from, to, total }: ActionOf<'assault'>) => {
  if (state.phase !== 'assault' || !isTerritory(state, from) || !isTerritory(state, to)) return false
  if (state.owner[from] !== player || state.armies[from] < 2 || !targetsOf(state, from).includes(to)) return false
  const defender = state.owner[to]
  const before = { from: state.armies[from], to: state.armies[to] }
  let attack: number[] = []
  let defense: number[] = []
  let rolls = 0
  do {
    const dice = diceFor(state.armies[from], state.armies[to])
    attack = roll(state, dice.attack)
    defense = roll(state, dice.defense)
    const lost = attackerLosses(attack, defense)
    state.armies[from] -= lost
    state.armies[to] -= Math.min(attack.length, defense.length) - lost
    rolls++
  } while (total === true && state.armies[from] > 1 && state.armies[to] > 0)

  const conquered = state.armies[to] === 0
  state.aggressors[defender] = player
  log(state, {
    type: 'assault',
    player,
    defender,
    from,
    to,
    attack,
    defense,
    rolls,
    attackerLosses: before.from - state.armies[from],
    defenderLosses: before.to - state.armies[to],
    conquered,
    capital: conquered && state.capitals.includes(to),
  })
  if (!conquered) return true
  state.owner[to] = player
  state.conquered = true
  state.captures = [...(state.captures ?? []), { round: state.round, player, defender }]
  state.phase = 'advance'
  const max = state.armies[from] - 1
  state.advance = { from, to, min: Math.min(attack.length, max), max }
  if (territoriesOf(state, defender).length === 0) eliminate(state, defender, player)
  if (state.phase === 'advance' && state.advance.min === max) moveIn(state, max)
  return true
}

const eliminate = (state: GameState, player: number, by: number) => {
  state.alive[player] = false
  state.decrees[by].push(...state.decrees[player])
  state.decrees[player] = []
  log(state, { type: 'eliminated', player, by })
  if (survivors(state).length > 1) return
  moveIn(state, state.advance!.max)
  finish(state, 'survivor', [by])
}

const moveIn = (state: GameState, count: number) => {
  const { from, to } = state.advance!
  state.armies[from] -= count
  state.armies[to] += count
  state.advance = null
  state.interrupted = mustTrade(state)
  state.phase = state.interrupted ? 'reinforce' : 'assault'
  log(state, { type: 'advance', player: state.owner[to], from, to, count })
}

const advance = (state: GameState, _player: number, { count }: ActionOf<'advance'>) => {
  if (state.phase !== 'advance' || !state.advance) return false
  if (!isCount(count, state.advance.max) || count < state.advance.min) return false
  moveIn(state, count)
  return true
}

const transfer = (state: GameState, player: number, { from, to, count }: ActionOf<'transfer'>) => {
  if (state.phase !== 'assault' || !isTerritory(state, from) || !isTerritory(state, to)) return false
  if (state.owner[from] !== player || !isCount(count, state.armies[from] - 1) || !reachable(state, from).includes(to)) return false
  state.armies[from] -= count
  state.armies[to] += count
  log(state, { type: 'transfer', player, from, to, count })
  endTurn(state)
  return true
}

const applyTo = (state: GameState, player: number, action: GameAction): boolean => {
  if (action.type === 'capital') return chooseCapital(state, player, action)
  if (state.phase === 'capitals' || player !== currentPlayer(state)) return false
  if (action.type === 'trade') return trade(state, player, action)
  if (action.type === 'reinforce') return reinforce(state, player, action)
  if (action.type === 'assault') return assault(state, player, action)
  if (action.type === 'advance') return advance(state, player, action)
  if (action.type === 'transfer') return transfer(state, player, action)
  if (action.type !== 'end' || state.phase !== 'assault') return false
  endTurn(state)
  return true
}

// Returns the next state, or null when the action is not allowed; the given state is left untouched.
export const applyAction = (state: GameState, player: number, action: GameAction): GameState | null => {
  if (state.phase === 'ended' || !state.alive[player]) return null
  const next = structuredClone(state)
  if (!applyTo(next, player, action)) return null
  if (next.phase === 'capitals' && next.capitals.every((capital) => capital !== null)) reveal(next)
  return next
}

// The clock ran out on the secret choice of capitals: the missing ones are drawn.
export const drawCapitals = (state: GameState): GameState => {
  if (state.phase !== 'capitals') return state
  const next = structuredClone(state)
  next.capitals = next.capitals.map((capital, player) => capital ?? pick(next, territoriesOf(next, player)))
  reveal(next)
  return next
}

const placeAtRandom = (state: GameState, player: number) => {
  const held = territoriesOf(state, player)
  const borders = held.filter((id) => targetsOf(state, id).length > 0)
  const placements: Record<number, number> = {}
  for (let i = 0; i < state.reserve; i++) {
    const id = pick(state, borders.length > 0 ? borders : held)
    placements[id] = (placements[id] ?? 0) + 1
  }
  reinforce(state, player, { type: 'reinforce', placements })
}

// The clock ran out on a turn: what is mandatory is settled, then the turn ends.
export const expireTurn = (state: GameState): GameState => {
  if (state.phase === 'capitals') return drawCapitals(state)
  if (state.phase === 'ended') return state
  const next = structuredClone(state)
  const player = currentPlayer(next)
  if (next.phase === 'advance') moveIn(next, next.advance!.min)
  while (next.phase === 'reinforce') {
    if (mustTrade(next)) trade(next, player, { type: 'trade', symbols: bestTrade(next.decrees[player])! })
    else placeAtRandom(next, player)
  }
  endTurn(next)
  return next
}
