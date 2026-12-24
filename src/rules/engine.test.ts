import { describe, expect, it } from 'vitest'
import { mapOf } from '../content/maps/index.ts'
import type { DecreeSymbol } from '../content/ruleset.ts'
import { applyAction, currentPlayer, drawCapitals, expireTurn } from './engine.ts'
import { createGame } from './setup.ts'
import { reachable, reinforcementsFor, targetsOf, territoriesOf } from './standing.ts'
import type { GameState } from './types.ts'
import { viewFor } from './view.ts'

const TERRITORIES = mapOf({}).territories

const started = (players = 3, seed = 7) => drawCapitals(createGame(seed, players))

const placeAll = (state: GameState): GameState => {
  const player = currentPlayer(state)
  return applyAction(state, player, { type: 'reinforce', placements: { [territoriesOf(state, player)[0]]: state.reserve } })!
}

// The current player holds everything; each test gives away what it needs.
const board = (): GameState => {
  const state = placeAll(started())
  const current = currentPlayer(state)
  state.owner = TERRITORIES.map(() => current)
  state.armies = TERRITORIES.map(() => 3)
  return state
}

const border = () => {
  const from = 0
  return { from, to: TERRITORIES[from].neighbors[0] }
}

describe('setup', () => {
  it.each([2, 3, 4, 5, 6])('deals the board evenly to %i players', (players) => {
    const state = createGame(3, players)
    const held = state.capitals.map((_, player) => territoriesOf(state, player).length)
    expect(Math.max(...held) - Math.min(...held)).toBeLessThanOrEqual(1)
    expect(state.armies.every((armies) => armies >= 1)).toBe(true)
  })

  it('is reproducible from its seed', () => {
    expect(createGame(42, 4)).toEqual(createGame(42, 4))
    expect(createGame(42, 4)).not.toEqual(createGame(43, 4))
  })
})

describe('capitals', () => {
  it('stay secret until every player has chosen', () => {
    const state = createGame(7, 2)
    const mine = territoriesOf(state, 0)[0]
    const chosen = applyAction(state, 0, { type: 'capital', territory: mine })!
    expect(viewFor(chosen, 0).capitals).toEqual([mine, null])
    expect(viewFor(chosen, 1)).toMatchObject({ capitals: [null, null], chosen: [true, false], order: [] })
    const revealed = applyAction(chosen, 1, { type: 'capital', territory: territoriesOf(state, 1)[0] })!
    expect(revealed.phase).toBe('reinforce')
    expect(viewFor(revealed, 1).capitals[0]).toBe(mine)
  })

  it('must be a territory of the player', () => {
    const state = createGame(7, 2)
    expect(applyAction(state, 0, { type: 'capital', territory: territoriesOf(state, 1)[0] })).toBeNull()
  })

  it('are drawn when time runs out', () => {
    const state = started(5)
    state.capitals.forEach((capital, player) => {
      expect(state.owner[capital!]).toBe(player)
    })
  })
})

describe('reinforcements', () => {
  it('count territories, regions and the own capital', () => {
    const state = board()
    const player = currentPlayer(state)
    const other = (player + 1) % 3
    state.owner[border().to] = other
    state.capitals[player] = 0
    // 29 territories, every region but the broken one, and the capital.
    expect(reinforcementsFor(state, player)).toBe(9 + 15 + 1)
    state.owner = state.owner.map((_, id) => (id < 4 ? player : other))
    expect(reinforcementsFor(state, player)).toBe(3 + 1)
  })

  it('can be placed in several times but never beyond the reserve nor elsewhere', () => {
    const state = started()
    const player = currentPlayer(state)
    const [first] = territoriesOf(state, player)
    const foreign = territoriesOf(state, (player + 1) % 3)[0]
    expect(applyAction(state, player, { type: 'reinforce', placements: { [first]: state.reserve + 1 } })).toBeNull()
    expect(applyAction(state, player, { type: 'reinforce', placements: { [foreign]: 1 } })).toBeNull()
    expect(applyAction(state, player, { type: 'reinforce', placements: { [first]: -1 } })).toBeNull()
    const partial = applyAction(state, player, { type: 'reinforce', placements: { [first]: 1 } })!
    expect(partial).toMatchObject({ phase: 'reinforce', reserve: state.reserve - 1 })
    expect(placeAll(partial).phase).toBe('assault')
  })

  it('refuses a player out of turn', () => {
    const state = started()
    const other = (currentPlayer(state) + 1) % 3
    expect(applyAction(state, other, { type: 'reinforce', placements: { [territoriesOf(state, other)[0]]: 1 } })).toBeNull()
  })
})

describe('decrees', () => {
  const withHand = (hand: DecreeSymbol[]) => {
    const state = started()
    state.decrees[currentPlayer(state)] = hand
    return state
  }

  it.each([
    [['port', 'port', 'port'], 4],
    [['forge', 'forge', 'forge'], 6],
    [['lighthouse', 'lighthouse', 'lighthouse'], 8],
    [['port', 'forge', 'lighthouse'], 10],
  ] as [DecreeSymbol[], number][])('trades %j for %i armies', (symbols, armies) => {
    const state = withHand(symbols)
    const traded = applyAction(state, currentPlayer(state), { type: 'trade', symbols })!
    expect(traded.reserve).toBe(state.reserve + armies)
    expect(traded.decrees[currentPlayer(state)]).toEqual([])
  })

  it('refuses a pair, or symbols that are not in hand', () => {
    const state = withHand(['port', 'port', 'forge'])
    const player = currentPlayer(state)
    expect(applyAction(state, player, { type: 'trade', symbols: ['port', 'port', 'forge'] })).toBeNull()
    expect(applyAction(state, player, { type: 'trade', symbols: ['port', 'port', 'port'] })).toBeNull()
  })

  it('must be traded from five in hand before placing reinforcements', () => {
    const state = withHand(['port', 'port', 'forge', 'forge', 'lighthouse'])
    const player = currentPlayer(state)
    expect(applyAction(state, player, { type: 'reinforce', placements: { [territoriesOf(state, player)[0]]: 1 } })).toBeNull()
    const traded = applyAction(state, player, { type: 'trade', symbols: ['port', 'forge', 'lighthouse'] })!
    expect(placeAll(traded).phase).toBe('assault')
  })

  it('stay hidden from the other players', () => {
    const state = withHand(['port', 'forge'])
    const player = currentPlayer(state)
    const other = viewFor(state, (player + 1) % 3)
    expect(other.hand).toEqual([])
    expect(other.handSizes[player]).toBe(2)
    expect(other).not.toHaveProperty('rng')
    expect(other).not.toHaveProperty('decrees')
  })
})

describe('assault', () => {
  it('only targets a neighbour held by someone else, with two armies at least', () => {
    const { from, to } = border()
    const state = board()
    const player = currentPlayer(state)
    state.owner[to] = (player + 1) % 3
    const far = TERRITORIES.find(({ id, neighbors }) => id !== from && !neighbors.includes(from))!.id
    expect(applyAction(state, player, { type: 'assault', from, to: far, total: false })).toBeNull()
    expect(applyAction(state, player, { type: 'assault', from: to, to: from, total: false })).toBeNull()
    state.armies[from] = 1
    expect(applyAction(state, player, { type: 'assault', from, to, total: false })).toBeNull()
  })

  it('costs as many armies as dice compared, and leaves the given state untouched', () => {
    const { from, to } = border()
    const state = board()
    state.owner[to] = (currentPlayer(state) + 1) % 3
    const before = structuredClone(state)
    const next = applyAction(state, currentPlayer(state), { type: 'assault', from, to, total: false })!
    expect(state).toEqual(before)
    const lost = state.armies[from] - next.armies[from] + state.armies[to] - next.armies[to]
    expect(lost).toBe(2)
  })

  it('goes on to conquest or exhaustion when total, then lets the winner choose how many move in', () => {
    const { from, to } = border()
    const state = board()
    const player = currentPlayer(state)
    const other = (player + 1) % 3
    state.owner[to] = other
    state.owner[29] = other
    state.armies[from] = 40
    const won = applyAction(state, player, { type: 'assault', from, to, total: true })!
    expect(won).toMatchObject({ phase: 'advance', conquered: true })
    expect(won.owner[to]).toBe(player)
    const { min, max } = won.advance!
    expect(applyAction(won, player, { type: 'advance', count: min - 1 })).toBeNull()
    expect(applyAction(won, player, { type: 'advance', count: max + 1 })).toBeNull()
    const moved = applyAction(won, player, { type: 'advance', count: max })!
    expect(moved.armies[from]).toBe(1)
    expect(moved.armies[to]).toBe(max)
    expect(moved.phase).toBe('assault')
  })

  it('takes the decrees of an eliminated player and forces their trade', () => {
    const { from, to } = border()
    const state = board()
    const player = currentPlayer(state)
    const [victim, other] = [0, 1, 2].filter((candidate) => candidate !== player)
    state.owner[to] = victim
    state.owner[29] = other
    state.armies[from] = 40
    state.decrees[player] = ['port', 'port']
    state.decrees[victim] = ['port', 'forge', 'forge']
    const won = applyAction(state, player, { type: 'assault', from, to, total: true })!
    expect(won.alive[victim]).toBe(false)
    const moved = applyAction(won, player, { type: 'advance', count: won.advance!.max })!
    expect(moved).toMatchObject({ phase: 'reinforce', interrupted: true, reserve: 0 })
    const traded = applyAction(moved, player, { type: 'trade', symbols: ['port', 'port', 'port'] })!
    expect(placeAll(traded)).toMatchObject({ phase: 'assault', interrupted: false })
  })

  it('ends the game when a single player is left', () => {
    const { from, to } = border()
    const state = board()
    const player = currentPlayer(state)
    const [victim, gone] = [0, 1, 2].filter((candidate) => candidate !== player)
    state.owner[to] = victim
    state.alive[gone] = false
    state.armies[from] = 60
    const won = applyAction(state, player, { type: 'assault', from, to, total: true })!
    expect(won).toMatchObject({ phase: 'ended', ending: 'survivor', winners: [player], advance: null })
    expect(won.armies.every((armies) => armies > 0)).toBe(true)
  })
})

describe('end of turn', () => {
  it('gives a decree only after a conquest', () => {
    const state = placeAll(started())
    const player = currentPlayer(state)
    expect(applyAction(state, player, { type: 'end' })!.decrees[player]).toEqual([])
    expect(applyAction({ ...state, conquered: true }, player, { type: 'end' })!.decrees[player]).toHaveLength(1)
  })

  it('allows one transfer, along a chain of own territories', () => {
    const state = placeAll(started())
    const player = currentPlayer(state)
    const from = territoriesOf(state, player).find((id) => reachable(state, id).length > 0)!
    const to = reachable(state, from)[0]
    state.armies[from] = 5
    expect(applyAction(state, player, { type: 'transfer', from, to, count: 5 })).toBeNull()
    expect(applyAction(state, player, { type: 'transfer', from, to: targetsOf(state, from)[0] ?? from, count: 1 })).toBeNull()
    const moved = applyAction(state, player, { type: 'transfer', from, to, count: 4 })!
    expect(moved.armies[from]).toBe(1)
    expect(currentPlayer(moved)).not.toBe(player)
  })

  it('wins by domination when the capitals are still held at the start of the next turn', () => {
    const claiming = () => {
      const state = placeAll(started())
      const player = currentPlayer(state)
      state.capitals.forEach((capital) => {
        state.owner[capital!] = player
      })
      return { player, state: applyAction(state, player, { type: 'end' })! }
    }
    const { player, state } = claiming()
    expect(state.phase).toBe('reinforce')
    expect(state.events).toContainEqual(expect.objectContaining({ type: 'claim', player }))
    expect(expireTurn(expireTurn(state))).toMatchObject({ phase: 'ended', ending: 'domination', winners: [player] })

    const { state: contested } = claiming()
    contested.owner[contested.capitals[(player + 1) % 3]!] = (player + 1) % 3
    expect(expireTurn(expireTurn(contested)).phase).toBe('reinforce')
  })

  it('never goes past the last round, and only draws the ending in the last three', () => {
    const lengths = Array.from({ length: 60 }, (_, seed) => {
      let state = started(4, seed)
      const draws: number[] = []
      while (state.phase !== 'ended') {
        state = expireTurn(state)
        const last = state.events.findLast((event) => event.type === 'draw')
        if (last?.type === 'draw' && !draws.includes(last.round)) draws.push(last.round)
      }
      expect(state.ending).toBe('score')
      expect(Math.min(...draws)).toBe(10)
      return state.round
    })
    expect(new Set(lengths)).toEqual(new Set([10, 11, 12]))
  })

  it('settles whatever is pending when time runs out', () => {
    const state = started()
    const player = currentPlayer(state)
    state.decrees[player] = ['port', 'port', 'forge', 'forge', 'lighthouse', 'forge']
    const next = expireTurn(state)
    expect(currentPlayer(next)).not.toBe(player)
    expect(next.decrees[player].length).toBeLessThan(5)
  })
})

describe('forged trades', () => {
  it.each([[['a', 'b', 'c']], [['mixed', 'mixed', 'mixed']], [['constructor', 'constructor', 'constructor']]])('refuses %j', (symbols) => {
    const state = started()
    expect(applyAction(state, currentPlayer(state), { type: 'trade', symbols: symbols as never })).toBeNull()
  })
})
