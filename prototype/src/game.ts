import { regions, territories } from './map'

export const PLAYERS = ['Toi', 'Odile', 'Basile', 'Ninon', 'Hector', 'Suzon']
export const ROUND_MAX = 8

export interface Game {
  owner: number[]
  armies: number[]
  capitals: number[]
  round: number
  selected: number | null
  target: number | null
  roll: { attack: number[]; defense: number[]; defender: number } | null
  message: string | null
  decreesOpen: boolean
}

let seed = 11
function random() {
  seed = (seed * 48271) % 2147483647
  return seed / 2147483647
}
const die = () => 1 + Math.floor(random() * 6)

function deal(): number[] {
  const slots = territories.map((_, i) => i % PLAYERS.length)
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[slots[i], slots[j]] = [slots[j], slots[i]]
  }
  return slots
}

const owner = deal()
const capitals = PLAYERS.map((_, p) => owner.findIndex((o, i) => o === p && Math.floor(i / 5) >= p % 6 % 5))
export const game: Game = {
  owner,
  capitals,
  armies: owner.map((p, i) => (p === 0 ? 4 : 1) + Math.floor(random() * 6) + (capitals.includes(i) ? 4 : 0)),
  round: 3,
  selected: null,
  target: null,
  roll: null,
  message: null,
  decreesOpen: false,
}

export const targetsOf = (id: number) =>
  territories[id].neighbors.filter((n) => game.owner[n] !== game.owner[id])

export const statsOf = (player: number) => {
  const held = territories.filter((t) => game.owner[t.id] === player)
  const bonus = regions.reduce((sum, r, i) =>
    sum + (territories.every((t) => t.region !== i || game.owner[t.id] === player) ? r.bonus : 0), 0)
  return {
    territories: held.length,
    armies: held.reduce((sum, t) => sum + game.armies[t.id], 0),
    score: held.length + bonus + 3 * game.capitals.filter((c) => game.owner[c] === player).length,
  }
}

const outcomes = new Map<string, [number, number][]>()
function rollOutcomes(a: number, d: number) {
  const key = `${a}${d}`
  const known = outcomes.get(key)
  if (known) return known
  const total = 6 ** (a + d)
  const byLoss = new Map<number, number>()
  for (let n = 0; n < total; n++) {
    const dice = Array.from({ length: a + d }, (_, i) => Math.floor(n / 6 ** i) % 6)
    const loss = attackLosses(dice.slice(0, a), dice.slice(a))
    byLoss.set(loss, (byLoss.get(loss) ?? 0) + 1 / total)
  }
  const result = [...byLoss]
  outcomes.set(key, result)
  return result
}

function attackLosses(attack: number[], defense: number[]) {
  const a = [...attack].sort((x, y) => y - x)
  const d = [...defense].sort((x, y) => y - x)
  return d.slice(0, a.length).filter((v, i) => a[i] <= v).length
}

const odds = new Map<string, number>()
export function winChance(attackers: number, defenders: number): number {
  if (defenders <= 0) return 1
  if (attackers <= 1) return 0
  const key = `${attackers}-${defenders}`
  const known = odds.get(key)
  if (known !== undefined) return known
  const a = Math.min(3, attackers - 1)
  const d = Math.min(2, defenders)
  const pairs = Math.min(a, d)
  const chance = rollOutcomes(a, d).reduce((sum, [loss, p]) =>
    sum + p * winChance(attackers - loss, defenders - (pairs - loss)), 0)
  odds.set(key, chance)
  return chance
}

export function tap(id: number | null) {
  game.message = null
  game.roll = null
  if (id !== null && game.selected !== null && targetsOf(game.selected).includes(id)) {
    game.target = id
    return
  }
  game.target = null
  if (id === null || id === game.selected) {
    game.selected = null
    return
  }
  if (game.owner[id] !== 0) {
    game.selected = null
    game.message = `${territories[id].name} appartient à ${PLAYERS[game.owner[id]]}.`
    return
  }
  if (game.armies[id] < 2) {
    game.selected = null
    game.message = `Il faut 2 armées pour attaquer depuis ${territories[id].name}.`
    return
  }
  game.selected = id
}

export function assault(total: boolean) {
  const { selected, target, armies } = game
  if (selected === null || target === null) return
  do {
    const attack = Array.from({ length: Math.min(3, armies[selected] - 1) }, die).sort((x, y) => y - x)
    const defense = Array.from({ length: Math.min(2, armies[target]) }, die).sort((x, y) => y - x)
    const loss = attackLosses(attack, defense)
    armies[selected] -= loss
    armies[target] -= Math.min(attack.length, defense.length) - loss
    game.roll = { attack, defense, defender: game.owner[target] }
  } while (total && armies[selected] > 1 && armies[target] > 0)

  if (armies[target] <= 0) {
    const moving = armies[selected] - 1
    game.owner[target] = 0
    armies[target] = moving
    armies[selected] = 1
    game.message = `${territories[target].name} est conquis !`
    game.target = null
    game.selected = moving > 1 ? target : null
    return
  }
  if (armies[selected] > 1) return
  game.message = `${territories[target].name} a tenu bon.`
  game.selected = null
  game.target = null
}

export function endTurn() {
  game.round = (game.round % ROUND_MAX) + 1
  game.selected = null
  game.target = null
  game.roll = null
  game.message = null
  territories.forEach((t) => {
    if (random() < 0.4) game.armies[t.id] += 1 + Math.floor(random() * 2)
  })
}
