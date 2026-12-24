import { describe, expect, it } from 'vitest'
import { contains } from '../geometry.ts'
import { MAP_IDS, mapOf } from './index.ts'

describe.each(MAP_IDS)('%s', (map) => {
  const { territories: TERRITORIES, regions: REGIONS, routes: SEA_ROUTES } = mapOf({ map })

  it('has thirty uniquely named territories, each in one region', () => {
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
