import { describe, expect, it } from 'vitest'
import { currentPlayer, drawCapitals } from '../rules/engine.ts'
import { createGame } from '../rules/setup.ts'
import { targetsOf, territoriesOf } from '../rules/standing.ts'
import type { GameView } from '../rules/types.ts'
import { viewFor } from '../rules/view.ts'
import { canAttackFrom, EMPTY_TABLE, highlightsOf, hold, movingIn, settle, tap } from './table.ts'

const mine = (changes: Partial<GameView> = {}): GameView => {
  const state = drawCapitals(createGame(5, 3))
  return { ...viewFor(state, currentPlayer(state)), ...changes }
}

describe('a conquest', () => {
  const conquest = (): GameView => {
    const view = mine({ phase: 'advance', reserve: 0 })
    const from = territoriesOf(view, view.self!)[0]
    const to = targetsOf(view, from)[0]
    const owner = view.owner.map((player, id) => (id === to ? view.self! : player))
    const armies = view.armies.map((count, id) => (id === to ? 0 : id === from ? 7 : count))
    return { ...view, owner, armies, advance: { from, to, min: 3, max: 6 } }
  }

  it('shows every army moving in from the start, then the number chosen, whatever the clock updates', () => {
    const view = conquest()
    const { from, to } = view.advance!
    const table = settle({ ...view, phase: 'assault', advance: null, eventId: view.eventId - 1 }, view, EMPTY_TABLE)
    expect(highlightsOf(view, table).draft).toEqual({ [from]: -6, [to]: 6 })
    const fewer = { ...table, draft: movingIn(view.advance!, 4) }
    expect(settle(view, { ...view }, fewer)).toBe(fewer)
    expect(settle(null, view, EMPTY_TABLE).draft).toHaveLength(6)
  })

  it('never shows an empty territory to the others', () => {
    const view = conquest()
    const { from, to } = view.advance!
    expect(highlightsOf({ ...view, self: (view.self! + 1) % 3 }, EMPTY_TABLE).draft).toEqual({ [from]: -3, [to]: 3 })
  })

  it('leaves the territory selected when it is touched to attack again', () => {
    const view = { ...conquest(), phase: 'assault' as const, advance: null }
    const id = territoriesOf(view, view.self!).find((territory) => targetsOf(view, territory).length > 0)!
    const ready = { ...view, armies: view.armies.map((count, territory) => (territory === id ? 5 : count)) }
    const target = targetsOf(ready, id)[0]
    const touched = tap(ready, { ...EMPTY_TABLE, selected: id }, id)
    expect(tap(ready, touched, target)).toMatchObject({ selected: id, target })
  })
})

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

  it('go from an own territory to a neighbour, and lose their target by touching the first again', () => {
    const view = armed()
    const from = territoriesOf(view, view.self!).find((id) => canAttackFrom(view, id))!
    const [to] = targetsOf(view, from)
    const aimed = tap(view, tap(view, EMPTY_TABLE, from), to)
    expect(aimed).toMatchObject({ selected: from, target: to })
    expect(highlightsOf(view, aimed)).toMatchObject({ lifted: from, ringed: [to], dimmed: true })
    expect(tap(view, aimed, from)).toEqual({ ...EMPTY_TABLE, selected: from })
    expect(tap(view, aimed, null)).toEqual(EMPTY_TABLE)
  })

  it('forget the target when the attacker has no army left to send', () => {
    const view = armed()
    const from = territoriesOf(view, view.self!).find((id) => canAttackFrom(view, id))!
    const table = { ...EMPTY_TABLE, selected: from, target: targetsOf(view, from)[0] }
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
