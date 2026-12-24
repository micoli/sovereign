import { expect, it } from 'vitest'
import { territoryRows } from './territoryRows.ts'

it('tells how many territories each player held after every conquest', () => {
  const rows = territoryRows({
    owner: [0, 0, 0, 1],
    alive: [true, true],
    round: 2,
    captures: [
      { round: 1, player: 1, defender: 0 },
      { round: 1, player: 0, defender: 1 },
      { round: 2, player: 0, defender: 1 },
    ],
  })
  expect(rows.map((row) => row.values)).toEqual([
    [2, 2],
    [1, 3],
    [2, 2],
    [3, 1],
    [3, 1],
  ])
  expect(rows.map((row) => row.dot)).toEqual([undefined, 1, 0, 0, undefined])
  expect(rows.map((row) => row.at)).toEqual([0, 1 / 3, 2 / 3, 1.5, 2])
})

it('stays flat for a game saved before conquests were kept', () => {
  expect(territoryRows({ owner: [0, 1], alive: [true, true], round: 3 }).map((row) => row.values)).toEqual([
    [1, 1],
    [1, 1],
  ])
})
