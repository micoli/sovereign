import { cellOf, centroid, contains, distance, type Point, subdivide } from './geometry.ts'

export interface Territory {
  id: number
  name: string
  region: number
  center: Point
  outline: Point[]
  neighbors: number[]
}

export interface Region {
  id: number
  name: string
  bonus: number
  outline: Point[]
  center: Point
  territories: number[]
}

interface RegionPlan {
  name: string
  bonus: number
  names: readonly string[]
  coast: Point[]
}

const PLANS: readonly RegionPlan[] = [
  {
    name: 'Haute-Brume',
    bonus: 3,
    names: ['Corvane', 'Estrel', 'Noirval', 'Pélusse', 'Tamarin'],
    coast: [
      [0.4, 1.2],
      [1.6, 0.3],
      [3.6, 0.2],
      [5.6, 0.5],
      [6.2, 1.6],
      [5.6, 3],
      [3.8, 3.4],
      [1.8, 3.3],
      [0.5, 2.6],
    ],
  },
  {
    name: 'Les Aiguilles',
    bonus: 2,
    names: ['Ouessac', 'Brisevent', 'Sarque', 'Mirande', 'Falune'],
    coast: [
      [7, 0.7],
      [8.6, 0.4],
      [9.7, 1.3],
      [9.8, 3.2],
      [9.3, 4.8],
      [7.8, 5],
      [7.1, 3.6],
      [6.9, 2],
    ],
  },
  {
    name: "Côte d'Ambre",
    bonus: 3,
    names: ['Lormel', 'Vasque', 'Ardoise', 'Quillane', 'Rocaille'],
    coast: [
      [0.3, 4.6],
      [1.4, 3.9],
      [2.8, 4.2],
      [3.2, 5.6],
      [3, 7.2],
      [1.9, 8],
      [0.6, 7.4],
      [0.2, 6],
    ],
  },
  {
    name: 'Le Nombril',
    bonus: 5,
    names: ['Orbe', 'La Vrille', 'Cadran', 'Moyeu', 'Ferrante'],
    coast: [
      [3.9, 4.3],
      [5.3, 3.7],
      [6.5, 4.1],
      [7, 5.6],
      [6.5, 7.3],
      [5.2, 7.9],
      [3.9, 7.3],
      [3.7, 5.8],
    ],
  },
  {
    name: 'Basses-Terres',
    bonus: 2,
    names: ['Galoche', 'Tourbe', 'Vermeil', 'Palud', 'Escarne'],
    coast: [
      [0.7, 8.9],
      [2.4, 8.5],
      [4.4, 8.6],
      [5.3, 9.6],
      [4.9, 11.2],
      [3.2, 11.8],
      [1.3, 11.6],
      [0.4, 10.4],
    ],
  },
  {
    name: 'Queue-de-Lion',
    bonus: 3,
    names: ['Safre', 'Monterol', 'Dorsale', 'Cabestan', 'Finistelle'],
    coast: [
      [7.6, 5.9],
      [9, 5.6],
      [9.8, 6.8],
      [9.7, 9.2],
      [9.2, 11],
      [7.6, 11.7],
      [6.1, 11],
      [5.9, 9.4],
      [7, 8],
    ],
  },
]

const SEA_LINKS: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 3],
  [1, 5],
  [2, 3],
  [2, 4],
  [3, 4],
  [3, 5],
  [4, 5],
]

const PER_REGION = 5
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

const seedsOf = (coast: readonly Point[], region: number): Point[] => {
  const [x, y] = centroid(coast)
  let seeds = Array.from({ length: PER_REGION }, (_, i): Point => {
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

export const TERRITORIES: readonly Territory[] = PLANS.flatMap(({ names, coast }, region) => {
  const seeds = seedsOf(coast, region)
  return names.map((name, i) => {
    const cell = cellOf(coast, seeds, i)
    const outline = coastline(cell)
    const neighbors = landNeighbors(cell, seeds, i).map((j) => region * PER_REGION + j)
    return { id: region * PER_REGION + i, name, region, center: centroid(outline), outline, neighbors }
  })
})

export const REGIONS: readonly Region[] = PLANS.map(({ name, bonus, coast }, id) => {
  const outline = coastline(coast)
  const territories = TERRITORIES.filter((territory) => territory.region === id).map((territory) => territory.id)
  return { id, name, bonus, outline, center: centroid(outline), territories }
})

const closestPair = (a: number, b: number) =>
  REGIONS[a].territories
    .flatMap((from) => REGIONS[b].territories.map((to) => [TERRITORIES[from], TERRITORIES[to]] as const))
    .reduce((best, pair) => (distance(pair[0].center, pair[1].center) < distance(best[0].center, best[1].center) ? pair : best))

const ROUTE_POINTS = 60

// The part of each crossing that lies over water, for drawing.
export const SEA_ROUTES: readonly Point[][] = SEA_LINKS.map(([a, b]) => {
  const [from, to] = closestPair(a, b)
  from.neighbors.push(to.id)
  to.neighbors.push(from.id)
  const along = (i: number, axis: 0 | 1) => from.center[axis] + ((to.center[axis] - from.center[axis]) * i) / (ROUTE_POINTS - 1)
  return Array.from({ length: ROUTE_POINTS }, (_, i): Point => [along(i, 0), along(i, 1)]).filter(
    (point) => !REGIONS.some((region) => contains(region.outline, point)),
  )
})

export const BOARD = { minX: 0, maxX: 10.05, minZ: 0.05, maxZ: 13.75 }
