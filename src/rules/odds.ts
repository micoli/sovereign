import { ATTACK_DICE, DEFENSE_DICE } from '../content/ruleset.ts'

const descending = (dice: readonly number[]) => [...dice].sort((a, b) => b - a)

// A tie goes to the defender.
export const attackerLosses = (attack: readonly number[], defense: readonly number[]) => {
  const a = descending(attack)
  const d = descending(defense)
  return d.slice(0, a.length).filter((value, i) => a[i] <= value).length
}

export const diceFor = (attackers: number, defenders: number) => ({
  attack: Math.min(ATTACK_DICE, attackers - 1),
  defense: Math.min(DEFENSE_DICE, defenders),
})

const distributions = new Map<string, number[]>()

// Probability of each number of armies lost by the attacker in one roll.
const lossDistribution = (attack: number, defense: number): number[] => {
  const key = `${attack}-${defense}`
  const known = distributions.get(key)
  if (known) return known
  const rolls = 6 ** (attack + defense)
  const distribution = Array.from({ length: Math.min(attack, defense) + 1 }, () => 0)
  for (let n = 0; n < rolls; n++) {
    const dice = Array.from({ length: attack + defense }, (_, i) => Math.floor(n / 6 ** i) % 6)
    distribution[attackerLosses(dice.slice(0, attack), dice.slice(attack))] += 1 / rolls
  }
  distributions.set(key, distribution)
  return distribution
}

// Rows are filled by growing number of armies, so that large armies never recurse deeply.
const table: number[][] = [[], []]

const chanceAt = (attackers: number, defenders: number) => (defenders <= 0 ? 1 : attackers <= 1 ? 0 : table[attackers][defenders])

const fill = (attackers: number, defenders: number) => {
  for (let a = 2; a <= attackers; a++) {
    table[a] ??= [1]
    for (let d = table[a].length; d <= defenders; d++) {
      const dice = diceFor(a, d)
      const lost = Math.min(dice.attack, dice.defense)
      table[a][d] = lossDistribution(dice.attack, dice.defense).reduce(
        (sum, probability, loss) => sum + probability * chanceAt(a - loss, d - (lost - loss)),
        0,
      )
    }
  }
}

// Exact probability of conquering a territory by attacking until conquest or exhaustion.
export const conquestChance = (attackers: number, defenders: number): number => {
  if (defenders <= 0) return 1
  if (attackers <= 1) return 0
  if (table[attackers]?.[defenders] === undefined) fill(attackers, defenders)
  return table[attackers][defenders]
}
