import { describe, expect, it } from 'vitest'
import { MAP_IDS } from '../content/maps/index.ts'
import type { GameState } from '../rules/types.ts'
import { type BotProfile, DIFFICULTIES, TEMPERS } from './profile.ts'
import { simulate } from './simulate.ts'

const profile = (i: number, difficulty: BotProfile['difficulty'] = 'normal'): BotProfile => ({ difficulty, temper: TEMPERS[i % 3] })

const checkBoard = (state: GameState) => {
  expect(state.armies.every((armies, id) => armies >= 1 || state.advance?.to === id)).toBe(true)
  expect(state.owner.every((owner) => state.alive[owner])).toBe(true)
}

describe('bots', () => {
  it.each(DIFFICULTIES.flatMap((difficulty) => [2, 3, 4, 5, 6].map((players) => [difficulty, players] as const)))(
    'play whole legal games: %s, %i players',
    (difficulty, players) => {
      for (let seed = 0; seed < 5; seed++) {
        const state = simulate(
          seed,
          Array.from({ length: players }, (_, i) => profile(i, difficulty)),
          checkBoard,
        )
        expect(state.winners.length).toBeGreaterThan(0)
        expect(state.round).toBeLessThanOrEqual(state.maxRounds)
      }
    },
  )

  it.each(MAP_IDS)('play whole legal games on every map: %s', (map) => {
    for (let seed = 0; seed < 5; seed++) {
      const state = simulate(seed, [profile(0), profile(1), profile(2), profile(3)], checkBoard, map)
      expect(state.map).toBe(map)
      expect(state.winners.length).toBeGreaterThan(0)
    }
  })

  it('replay the same game from the same seed', () => {
    const profiles = [profile(0), profile(1), profile(2)]
    expect(simulate(11, profiles)).toEqual(simulate(11, profiles))
  })

  it('are stronger when more difficult', () => {
    let wins = 0
    const games = 120
    for (let seed = 0; seed < games; seed++) {
      const strong = seed % 4
      const state = simulate(
        seed,
        Array.from({ length: 4 }, (_, i) => profile(i + seed, i === strong ? 'hard' : 'easy')),
      )
      if (state.winners.includes(strong)) wins++
    }
    // One in four would be chance.
    expect(wins / games).toBeGreaterThan(0.45)
  })
})
