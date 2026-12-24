import { mapOf } from '../content/maps/index.ts'
import {
  CAPITAL_POINTS,
  CAPITALS_TO_DOMINATE,
  MIN_REINFORCEMENTS,
  OWN_CAPITAL_REINFORCEMENT,
  TERRITORIES_PER_REINFORCEMENT,
} from '../content/ruleset.ts'
import type { GameState } from './types.ts'

type Board = Pick<GameState, 'map' | 'owner' | 'armies' | 'capitals'>
type Holdings = Pick<Board, 'map' | 'owner'>

export interface Standing {
  territories: number
  armies: number
  regionBonus: number
  capitals: number
  score: number
}

export const territoriesOf = ({ owner }: Pick<Board, 'owner'>, player: number) =>
  owner.flatMap((holder, id) => (holder === player ? [id] : []))

export const regionBonus = (board: Holdings, player: number) =>
  mapOf(board)
    .regions.filter((region) => region.territories.every((id) => board.owner[id] === player))
    .reduce((sum, region) => sum + region.bonus, 0)

export const capitalsHeld = ({ owner, capitals }: Pick<Board, 'owner' | 'capitals'>, player: number) =>
  capitals.filter((capital) => capital !== null && owner[capital] === player).length

export const standingOf = (board: Board, player: number): Standing => {
  const held = territoriesOf(board, player)
  const bonus = regionBonus(board, player)
  const capitals = capitalsHeld(board, player)
  return {
    territories: held.length,
    armies: held.reduce((sum, id) => sum + board.armies[id], 0),
    regionBonus: bonus,
    capitals,
    score: held.length + bonus + CAPITAL_POINTS * capitals,
  }
}

export const reinforcementsFor = (board: Board, player: number) => {
  const own = board.capitals[player]
  return (
    Math.max(MIN_REINFORCEMENTS, Math.floor(territoriesOf(board, player).length / TERRITORIES_PER_REINFORCEMENT)) +
    regionBonus(board, player) +
    (own !== null && board.owner[own] === player ? OWN_CAPITAL_REINFORCEMENT : 0)
  )
}

export const dominates = (board: Pick<Board, 'owner' | 'capitals'>, player: number) =>
  capitalsHeld(board, player) >= CAPITALS_TO_DOMINATE[board.capitals.length]

const compare = (a: Standing, b: Standing) => a.score - b.score || a.capitals - b.capitals || a.armies - b.armies

export const leaders = (board: Board, players: readonly number[]): number[] => {
  const standings = players.map((player) => ({ player, standing: standingOf(board, player) }))
  const best = standings.reduce((top, entry) => (compare(entry.standing, top.standing) > 0 ? entry : top))
  return standings.filter((entry) => compare(entry.standing, best.standing) === 0).map((entry) => entry.player)
}

// Territories linked to this one through a chain held by the same player, itself excluded.
export const reachable = (board: Holdings, from: number): number[] => {
  const { owner } = board
  const { territories } = mapOf(board)
  const reached = new Set([from])
  reached.forEach((id) => {
    territories[id].neighbors.forEach((other) => {
      if (owner[other] === owner[from]) reached.add(other)
    })
  })
  reached.delete(from)
  return [...reached]
}

export const targetsOf = (board: Holdings, from: number) =>
  mapOf(board).territories[from].neighbors.filter((other) => board.owner[other] !== board.owner[from])
