import { describe, expect, it } from 'vitest'
import { currentPlayer, drawCapitals } from '../rules/engine.ts'
import { createGame } from '../rules/setup.ts'
import { targetsOf, territoriesOf } from '../rules/standing.ts'
import type { GameView } from '../rules/types.ts'
import { viewFor } from '../rules/view.ts'
import { canAttackFrom, EMPTY_TABLE, highlightsOf, hold, settle, tap } from './table.ts'

const mine = (changes: Partial<GameView> = {}): GameView => {
  const state = drawCapitals(createGame(5, 3))
  return { ...viewFor(state, currentPlayer(state)), ...changes }
}

describe('reinforcements', () => {
  it('are placed one by one, or all at once, but never beyond the reserve', () => {
    const view = mine()
    const [a, b] = territoriesOf(view, view.self!)
    let table = tap(view, tap(view, EMPTY_TABLE, a), b)
    expect(table.draft).toEqual([a, b])
    table = hold(view, table, b)
    expect(table.draft).toHaveLength(view.reserve)
    expect(tap(view, table, a)).toBe(table)
    expect(highlightsOf(view, table).draft).toEqual({ [a]: 1, [b]: view.reserve - 1 })
  })

  it('go only on the own territories, and wait for a forced trade', () => {
    const view = mine()
    const foreign = view.owner.findIndex((player) => player !== view.self)
    expect(tap(view, EMPTY_TABLE, foreign).draft).toEqual([])
    const full = mine({ handSizes: [5, 5, 5] })
    expect(tap(full, EMPTY_TABLE, territoriesOf(full, full.self!)[0]).draft).toEqual([])
  })
})

describe('assaults', () => {
  const armed = () => {
    const view = mine({ phase: 'assault', reserve: 0 })
    return { ...view, armies: view.armies.map(() => 4) }
  }

  it('go from an own territory to a neighbour, and are cancelled by touching the first again', () => {
    const view = armed()
    const from = territoriesOf(view, view.self!).find((id) => canAttackFrom(view, id))!
    const [to] = targetsOf(view.owner, from)
    const aimed = tap(view, tap(view, EMPTY_TABLE, from), to)
    expect(aimed).toMatchObject({ selected: from, target: to })
    expect(highlightsOf(view, aimed)).toMatchObject({ lifted: from, ringed: [to], dimmed: true })
    expect(tap(view, aimed, from)).toEqual(EMPTY_TABLE)
  })

  it('forget the target when the attacker has no army left to send', () => {
    const view = armed()
    const from = territoriesOf(view, view.self!).find((id) => canAttackFrom(view, id))!
    const table = { ...EMPTY_TABLE, selected: from, target: targetsOf(view.owner, from)[0] }
    const spent = { ...view, armies: view.armies.map((count, id) => (id === from ? 1 : count)) }
    expect(settle(view, view, table)).toBe(table)
    expect(settle(view, spent, table)).toEqual(EMPTY_TABLE)
  })

  it('are impossible out of turn', () => {
    const view = armed()
    const other = { ...view, self: (view.self! + 1) % 3 }
    expect(tap(other, EMPTY_TABLE, territoriesOf(other, other.self)[0])).toEqual(EMPTY_TABLE)
  })
})
