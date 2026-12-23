import { TERRITORIES } from '../content/archipelago.ts'
import { COMPENSATION, MAX_PLAYERS, MIN_PLAYERS, ROUNDS, STARTING_ARMIES } from '../content/ruleset.ts'
import { pick, shuffle } from './random.ts'
import { territoriesOf } from './standing.ts'
import type { GameState } from './types.ts'

export const scatter = (state: GameState, player: number, armies: number) => {
  const held = territoriesOf(state, player)
  for (let i = 0; i < armies; i++) state.armies[pick(state, held)]++
}

export const createGame = (seed: number, players: number, maxRounds = ROUNDS[players]): GameState => {
  if (players < MIN_PLAYERS || players > MAX_PLAYERS) throw new RangeError(`unsupported number of players: ${players}`)
  const state: GameState = {
    rng: seed >>> 0,
    phase: 'capitals',
    owner: [],
    armies: TERRITORIES.map(() => 1),
    capitals: Array.from({ length: players }, () => null),
    alive: Array.from({ length: players }, () => true),
    decrees: Array.from({ length: players }, () => []),
    aggressors: Array.from({ length: players }, () => null),
    order: [],
    turn: 0,
    round: 1,
    maxRounds,
    reserve: 0,
    advance: null,
    conquered: false,
    interrupted: false,
    scores: [],
    ending: null,
    winners: [],
    events: [],
    eventId: 0,
  }
  state.order = shuffle(
    state,
    Array.from({ length: players }, (_, i) => i),
  )
  // When the territories do not divide evenly, the last players to act get the extra ones.
  const lastFirst = [...state.order].reverse()
  shuffle(
    state,
    TERRITORIES.map((territory) => territory.id),
  ).forEach((id, i) => {
    state.owner[id] = lastFirst[i % players]
  })
  state.order.forEach((player, seat) => {
    const armies = STARTING_ARMIES[players] + COMPENSATION[players][seat]
    scatter(state, player, armies - territoriesOf(state, player).length)
  })
  return state
}
