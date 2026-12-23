import { REGIONS, TERRITORIES } from '../content/archipelago.ts'
import { CAPITAL_POINTS, CAPITALS_TO_DOMINATE, FORCED_TRADE_HAND } from '../content/ruleset.ts'
import { bestTrade } from '../rules/decrees.ts'
import { conquestChance } from '../rules/odds.ts'
import { capitalsHeld, dominates, reachable, targetsOf, territoriesOf } from '../rules/standing.ts'
import type { GameAction, GameView } from '../rules/types.ts'
import { type BotProfile, type Tuning, tuningOf } from './profile.ts'

// Beyond this chance, judging again after each roll changes nothing.
const SAFE_CHANCE = 0.9

interface Mind {
  view: GameView
  self: number
  tuning: Tuning
  // Between 0 and 1.
  random: () => number
}

interface Plan {
  from: number
  to: number
  worth: number
}

const threatOn = ({ view }: Mind, id: number) =>
  targetsOf(view.owner, id).reduce((sum, other) => sum + Math.max(0, view.armies[other] - 1), 0)

const anyOf = <T>({ random }: Mind, items: readonly T[]): T => items[Math.floor(random() * items.length)]

const highest = <T>(items: readonly T[], score: (item: T) => number): T | null => {
  let best: T | null = null
  let top = Number.NEGATIVE_INFINITY
  items.forEach((item) => {
    const value = score(item)
    if (value <= top) return
    top = value
    best = item
  })
  return best
}

// What a conquest is worth, in points of score.
const worthOf = (mind: Mind, to: number) => {
  const { view, self, tuning } = mind
  const holder = view.owner[to]
  const region = REGIONS[TERRITORIES[to].region]
  const others = region.territories.filter((id) => id !== to)
  const mine = others.filter((id) => view.owner[id] === self).length
  let worth = 1 + 0.35 * mine
  if (mine === others.length) worth += region.bonus * tuning.region
  if (others.every((id) => view.owner[id] === holder)) worth += region.bonus * tuning.denial
  if (view.capitals.includes(to)) {
    worth += CAPITAL_POINTS * tuning.capital
    if (dominates(view, holder)) worth += 40 * tuning.capital
    if (capitalsHeld(view, self) + 1 >= CAPITALS_TO_DOMINATE[view.capitals.length]) worth += 6 * tuning.capital
  }
  if (view.capitals[self] === to) worth += 2 * tuning.capital
  if (territoriesOf(view, holder).length <= 2) worth += (1 + view.handSizes[holder]) * tuning.capital
  if (view.aggressors[self] === holder) worth *= tuning.grudge
  return worth * (1 + (mind.random() - 0.5) * 2 * tuning.noise)
}

const planAssault = (mind: Mind, extra: number, boldness: number): Plan | null => {
  const { view, self } = mind
  const plans = territoriesOf(view, self).flatMap((from) => {
    const armies = view.armies[from] + extra
    if (armies < 2) return []
    return targetsOf(view.owner, from).flatMap((to): Plan[] => {
      const chance = conquestChance(armies, view.armies[to])
      if (chance < boldness) return []
      return [{ from, to, worth: worthOf(mind, to) * chance - mind.tuning.thrift * view.armies[to] }]
    })
  })
  return highest(plans, (plan) => plan.worth)
}

const chooseCapital = (mind: Mind): GameAction => {
  const { view, self } = mind
  const safest = highest(territoriesOf(view, self), (id) => {
    const friends = TERRITORIES[id].neighbors.filter((other) => view.owner[other] === self).length
    return friends * 2 - targetsOf(view.owner, id).length + view.armies[id] * 0.3 + mind.random() * 2 * mind.tuning.noise
  })
  return { type: 'capital', territory: safest! }
}

const placeReinforcements = (mind: Mind): GameAction => {
  const { view, self, tuning } = mind
  const placements: Record<number, number> = {}
  let left = view.reserve
  const place = (id: number, count: number) => {
    if (count <= 0) return
    placements[id] = (placements[id] ?? 0) + count
    left -= count
  }
  const own = view.capitals[self]
  if (own !== null && view.owner[own] === self && threatOn(mind, own) > view.armies[own])
    place(own, Math.min(left, Math.round(view.reserve * tuning.guard)))
  const borders = territoriesOf(view, self).filter((id) => targetsOf(view.owner, id).length > 0)
  if (tuning.careless) {
    while (left > 0) place(anyOf(mind, borders), 1)
    return { type: 'reinforce', placements }
  }
  const plan = planAssault(mind, left, 0)
  const fallback = highest(borders, (id) => threatOn(mind, id) - view.armies[id]) ?? territoriesOf(view, self)[0]
  place(plan?.from ?? fallback, left)
  return { type: 'reinforce', placements }
}

const moveIn = ({ view, self, tuning }: Mind): GameAction => {
  const { from, to, min, max } = view.advance!
  const exposed = targetsOf(view.owner, from).length > 0
  if (!exposed) return { type: 'advance', count: max }
  if (targetsOf(view.owner, to).length === 0) return { type: 'advance', count: min }
  const share = view.capitals[self] === from ? 0.5 : tuning.follow
  return { type: 'advance', count: Math.max(min, Math.round(max * share)) }
}

const finishTurn = (mind: Mind): GameAction => {
  const { view, self, tuning } = mind
  if (tuning.careless) return { type: 'end' }
  const inland = territoriesOf(view, self).filter((id) => view.armies[id] > 1 && targetsOf(view.owner, id).length === 0)
  const from = highest(inland, (id) => view.armies[id])
  if (from === null) return { type: 'end' }
  const borders = reachable(view.owner, from).filter((id) => targetsOf(view.owner, id).length > 0)
  const to = highest(borders, (id) => threatOn(mind, id) - view.armies[id] + (view.capitals[self] === id ? 3 : 0))
  if (to === null) return { type: 'end' }
  return { type: 'transfer', from, to, count: view.armies[from] - 1 }
}

// One step of a bot, from what its own player may know.
export const decide = (view: GameView, profile: BotProfile, launched: number, random: () => number): GameAction => {
  const mind: Mind = { view, self: view.self!, tuning: tuningOf(profile), random }
  if (view.phase === 'capitals') return chooseCapital(mind)
  if (view.phase === 'reinforce') {
    const symbols = bestTrade(view.hand)
    // An easy bot only trades when it has to.
    if (symbols && (profile.difficulty !== 'easy' || view.hand.length >= FORCED_TRADE_HAND)) return { type: 'trade', symbols }
    return placeReinforcements(mind)
  }
  if (view.phase === 'advance') return moveIn(mind)
  const boldness = mind.tuning.boldness + (view.conquered ? mind.tuning.restraint : 0)
  const plan = launched < mind.tuning.assaults ? planAssault(mind, 0, boldness) : null
  if (!plan) return finishTurn(mind)
  const safe = conquestChance(view.armies[plan.from], view.armies[plan.to]) > SAFE_CHANCE
  return { type: 'assault', from: plan.from, to: plan.to, total: safe || !mind.tuning.stepwise }
}
