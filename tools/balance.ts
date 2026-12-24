// Plays bots against each other and prints what the numbers of `src/content/ruleset.ts` are tuned on.
import { type BotProfile, DIFFICULTIES, TEMPERS } from '../src/bots/profile.ts'
import { simulate } from '../src/bots/simulate.ts'
import { isMapId, MAP_IDS, mapOf } from '../src/content/maps/index.ts'

const GAMES = Number(process.argv[2] ?? 500)
const MAP = process.argv[3] ?? 'archipelago'
if (!isMapId(MAP)) throw new Error(`unknown map, among ${MAP_IDS.join(', ')}`)
const { regions: REGIONS } = mapOf({ map: MAP })
const percent = (part: number, whole: number) => `${((100 * part) / Math.max(1, whole)).toFixed(0)} %`.padStart(5)

for (const players of [2, 3, 4, 5, 6]) {
  const seats = Array.from({ length: players }, () => 0)
  const tempers: Record<string, [number, number]> = Object.fromEntries(TEMPERS.map((temper) => [temper, [0, 0]]))
  const endings: Record<string, number> = { survivor: 0, domination: 0, score: 0 }
  const held = REGIONS.map(() => 0)
  let turns = 0
  let rounds = 0
  for (let seed = 0; seed < GAMES; seed++) {
    const profiles = Array.from({ length: players }, (_, i): BotProfile => ({ difficulty: 'normal', temper: TEMPERS[(i + seed) % 3] }))
    let turn = -1
    const state = simulate(
      seed,
      profiles,
      ({ owner, round, turn: current, phase }) => {
        const key = round * 10 + current
        if (phase !== 'reinforce' || key === turn) return
        turn = key
        turns++
        REGIONS.forEach((region, i) => {
          if (region.territories.every((id) => owner[id] === owner[region.territories[0]])) held[i]++
        })
      },
      MAP,
    )
    const share = 1 / state.winners.length
    state.winners.forEach((winner) => {
      seats[state.order.indexOf(winner)] += share
      tempers[profiles[winner].temper][0] += share
    })
    profiles.forEach(({ temper }) => {
      tempers[temper][1]++
    })
    endings[state.ending!]++
    rounds += state.round
  }
  console.log(`\n${players} players, ${GAMES} games, fair share ${percent(1, players)}`)
  console.log('  seats   ', seats.map((wins) => percent(wins, GAMES)).join(' '))
  console.log('  tempers ', TEMPERS.map((temper) => `${temper} ${percent(...tempers[temper])}`).join('  '))
  console.log(
    '  endings ',
    Object.entries(endings)
      .map(([ending, count]) => `${ending} ${percent(count, GAMES)}`)
      .join('  '),
  )
  console.log('  rounds  ', (rounds / GAMES).toFixed(1))
  console.log('  regions held', REGIONS.map((region, i) => `${region.name} +${region.bonus} ${percent(held[i], turns)}`).join('  '))
}

const duels = DIFFICULTIES.map((strong) => {
  let wins = 0
  for (let seed = 0; seed < GAMES; seed++) {
    const seat = seed % 4
    const state = simulate(
      seed,
      Array.from({ length: 4 }, (_, i): BotProfile => ({ difficulty: i === seat ? strong : 'normal', temper: TEMPERS[(i + seed) % 3] })),
      undefined,
      MAP,
    )
    if (state.winners.includes(seat)) wins += 1 / state.winners.length
  }
  return `${strong} ${percent(wins, GAMES)}`
})
console.log(`\none bot against three normal ones: ${duels.join('  ')}`)
