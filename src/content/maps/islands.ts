import { cellOf, centroid, distance, type Point, subdivide } from '../geometry.ts'
import { crossing } from './routes.ts'
import type { GameMap, Region, Territory } from './types.ts'

interface IslandPlan {
  name: string
  bonus: number
  names: readonly string[]
  coast: Point[]
  label: Point
}

interface IslandsPlan extends Pick<GameMap, 'id' | 'bounds' | 'decor'> {
  islands: readonly IslandPlan[]
  // Pairs of islands, with the number of routes between them.
  links: readonly (readonly [number, number, number?])[]
}

const RELAXATIONS = 14
const OUTLINE_STEP = 0.14
const MIN_BORDER = 0.15
// The coasts are drawn on 10 x 12, then stretched to fill a phone held upright.
const STRETCH = 1.16

// Applied to every point, so that two territories keep the same shared border.
const warp = ([x, y]: Point): Point => [
  x + 0.13 * Math.sin(y * 2.3 + x * 0.7) + 0.05 * Math.sin(y * 6.1 + 1) + 0.025 * Math.sin(y * 13 + x * 4),
  STRETCH * y + 0.13 * Math.sin(x * 2.1 + y * 0.5 + 2) + 0.05 * Math.sin(x * 5.7) + 0.025 * Math.sin(x * 12 + y * 5),
]

const coastline = (polygon: readonly Point[]) => subdivide(polygon, OUTLINE_STEP).map(warp)

const seedsOf = (coast: readonly Point[], region: number, count: number): Point[] => {
  const [x, y] = centroid(coast)
  let seeds = Array.from({ length: count }, (_, i): Point => {
    const angle = i * 1.2566 + region * 0.9
    const radius = i === 0 ? 0.3 : 0.95
    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)]
  })
  for (let n = 0; n < RELAXATIONS; n++) seeds = seeds.map((_, i) => centroid(cellOf(coast, seeds, i)))
  return seeds
}

const landNeighbors = (cell: readonly Point[], seeds: readonly Point[], i: number) => {
  const found = new Set<number>()
  cell.forEach((p, k) => {
    const q = cell[(k + 1) % cell.length]
    if (distance(p, q) < MIN_BORDER) return
    const middle: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    seeds.forEach((seed, j) => {
      if (j !== i && Math.abs(distance(middle, seed) - distance(middle, seeds[i])) < 1e-6) found.add(j)
    })
  })
  return [...found]
}

// The closest territories of two islands, then the closest among the others.
const closestPairs = (from: readonly Territory[], to: readonly Territory[], count: number) => {
  const pairs = from
    .flatMap((a) => to.map((b) => [a, b] as const))
    .sort((p, q) => distance(p[0].center, p[1].center) - distance(q[0].center, q[1].center))
  const kept: (readonly [Territory, Territory])[] = []
  for (const pair of pairs) {
    if (kept.length === count) break
    if (!kept.some(([a, b]) => a === pair[0] || b === pair[1])) kept.push(pair)
  }
  return kept
}

// Draws only the coasts: each island is cut into territories of about the same size.
export const buildIslands = ({ islands, links, ...plan }: IslandsPlan): GameMap => {
  const territories: Territory[] = []
  const regions = islands.map(({ name, bonus, names, coast, label }, id): Region => {
    const first = territories.length
    const seeds = seedsOf(coast, id, names.length)
    names.forEach((territory, i) => {
      const cell = cellOf(coast, seeds, i)
      const outline = coastline(cell)
      const neighbors = landNeighbors(cell, seeds, i).map((j) => first + j)
      territories.push({ id: first + i, name: territory, region: id, center: centroid(outline), outline, neighbors })
    })
    return { id, name, bonus, label, outlines: [coastline(coast)], territories: names.map((_, i) => first + i) }
  })
  const held = (region: number) => regions[region].territories.map((id) => territories[id])
  const routes = links.flatMap(([a, b, count = 1]) =>
    closestPairs(held(a), held(b), count).map(([from, to]) => crossing(from, to, regions)),
  )
  return { ...plan, territories, regions, routes }
}
