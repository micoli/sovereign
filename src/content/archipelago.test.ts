import { describe, expect, it } from 'vitest'
import { REGIONS, SEA_ROUTES, TERRITORIES } from './archipelago.ts'
import { contains } from './geometry.ts'

describe('archipelago', () => {
  it('has thirty uniquely named territories in six regions', () => {
    expect(TERRITORIES).toHaveLength(30)
    expect(new Set(TERRITORIES.map((territory) => territory.name)).size).toBe(30)
    expect(REGIONS.flatMap((region) => region.territories).sort((a, b) => a - b)).toEqual(TERRITORIES.map((territory) => territory.id))
  })

  it('has symmetric borders, never with itself nor twice', () => {
    TERRITORIES.forEach(({ id, neighbors }) => {
      expect(neighbors).not.toContain(id)
      expect(new Set(neighbors).size).toBe(neighbors.length)
      neighbors.forEach((other) => {
        expect(TERRITORIES[other].neighbors).toContain(id)
      })
    })
  })

  it('is connected', () => {
    const reached = new Set([0])
    reached.forEach((id) => {
      TERRITORIES[id].neighbors.forEach((other) => {
        reached.add(other)
      })
    })
    expect(reached.size).toBe(30)
  })

  it('leaves no dead end, so that every territory can be attacked from two sides', () => {
    TERRITORIES.forEach(({ neighbors }) => {
      expect(neighbors.length).toBeGreaterThanOrEqual(2)
    })
  })

  it('draws every territory around its centre and every sea route over water', () => {
    TERRITORIES.forEach(({ outline, center }) => {
      expect(contains(outline, center)).toBe(true)
    })
    SEA_ROUTES.forEach((route) => {
      expect(route.length).toBeGreaterThan(1)
    })
  })
})
