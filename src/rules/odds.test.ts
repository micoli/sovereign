import { describe, expect, it } from 'vitest'
import { attackerLosses, conquestChance } from './odds.ts'

describe('odds', () => {
  it('gives ties to the defender', () => {
    expect(attackerLosses([6, 3, 1], [6, 2])).toBe(1)
    expect(attackerLosses([5], [5, 1])).toBe(1)
    expect(attackerLosses([6, 6, 6], [5, 5])).toBe(0)
  })

  it('matches the known probabilities of a single roll', () => {
    expect(conquestChance(2, 1)).toBeCloseTo(15 / 36, 10)
    expect(conquestChance(4, 1)).toBeGreaterThan(855 / 1296)
  })

  it('has certain edges and grows with the attackers', () => {
    expect(conquestChance(1, 1)).toBe(0)
    expect(conquestChance(5, 0)).toBe(1)
    expect(conquestChance(9, 4)).toBeLessThan(conquestChance(10, 4))
    expect(conquestChance(9, 5)).toBeLessThan(conquestChance(9, 4))
  })

  it('copes with huge armies', () => {
    expect(conquestChance(400, 200)).toBeGreaterThan(0.99)
  })
})
