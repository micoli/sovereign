import { contains, type Point } from '../geometry.ts'
import type { GameMap, Region, Territory } from './types.ts'

const ROUTE_POINTS = 60
const EDGE = 0.4

const overWater = (from: Point, to: Point, regions: readonly Region[]): Point[] => {
  const along = (i: number, axis: 0 | 1) => from[axis] + ((to[axis] - from[axis]) * i) / (ROUTE_POINTS - 1)
  return Array.from({ length: ROUTE_POINTS }, (_, i): Point => [along(i, 0), along(i, 1)]).filter(
    (point) => !regions.some((region) => region.outlines.some((outline) => contains(outline, point))),
  )
}

const join = (from: Territory, to: Territory) => {
  from.neighbors.push(to.id)
  to.neighbors.push(from.id)
}

// Makes two territories neighbours across the sea.
export const crossing = (from: Territory, to: Territory, regions: readonly Region[]): Point[] => {
  join(from, to)
  return overWater(from.center, to.center, regions)
}

// The same around the world: the route leaves by the left edge of the map and comes back by the right one.
export const roundTrip = (west: Territory, east: Territory, regions: readonly Region[], { minX, maxX }: GameMap['bounds']): Point[][] => {
  join(west, east)
  return [overWater(west.center, [minX - EDGE, west.center[1]], regions), overWater(east.center, [maxX + EDGE, east.center[1]], regions)]
}
