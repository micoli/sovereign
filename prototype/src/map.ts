export type Point = [number, number]

export interface Territory {
  id: number
  name: string
  region: number
  center: Point
  outline: Point[]
  neighbors: number[]
}

export interface Region {
  name: string
  bonus: number
  outline: Point[]
  center: Point
}

const REGIONS: { name: string; bonus: number; names: string[]; coast: Point[] }[] = [
  { name: 'Haute-Brume', bonus: 3, names: ['Corvane', 'Estrel', 'Noirval', 'Pélusse', 'Tamarin'],
    coast: [[0.4, 1.2], [1.6, 0.3], [3.6, 0.2], [5.6, 0.5], [6.2, 1.6], [5.6, 3], [3.8, 3.4], [1.8, 3.3], [0.5, 2.6]] },
  { name: 'Les Aiguilles', bonus: 2, names: ['Ouessac', 'Brisevent', 'Sarque', 'Mirande', 'Falune'],
    coast: [[7, 0.7], [8.6, 0.4], [9.7, 1.3], [9.8, 3.2], [9.3, 4.8], [7.8, 5], [7.1, 3.6], [6.9, 2]] },
  { name: "Côte d'Ambre", bonus: 3, names: ['Lormel', 'Vasque', 'Ardoise', 'Quillane', 'Rocaille'],
    coast: [[0.3, 4.6], [1.4, 3.9], [2.8, 4.2], [3.2, 5.6], [3, 7.2], [1.9, 8], [0.6, 7.4], [0.2, 6]] },
  { name: 'Le Nombril', bonus: 5, names: ['Orbe', 'La Vrille', 'Cadran', 'Moyeu', 'Ferrante'],
    coast: [[3.9, 4.3], [5.3, 3.7], [6.5, 4.1], [7, 5.6], [6.5, 7.3], [5.2, 7.9], [3.9, 7.3], [3.7, 5.8]] },
  { name: 'Basses-Terres', bonus: 2, names: ['Galoche', 'Tourbe', 'Vermeil', 'Palud', 'Escarne'],
    coast: [[0.7, 8.9], [2.4, 8.5], [4.4, 8.6], [5.3, 9.6], [4.9, 11.2], [3.2, 11.8], [1.3, 11.6], [0.4, 10.4]] },
  { name: 'Queue-de-Lion', bonus: 3, names: ['Safre', 'Monterol', 'Dorsale', 'Cabestan', 'Finistelle'],
    coast: [[7.6, 5.9], [9, 5.6], [9.8, 6.8], [9.7, 9.2], [9.2, 11], [7.6, 11.7], [6.1, 11], [5.9, 9.4], [7, 8]] },
]

const SEA_LINKS: [number, number][] = [[0, 1], [0, 2], [0, 3], [1, 3], [1, 5], [2, 3], [2, 4], [3, 4], [3, 5], [4, 5]]

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

function centroid(poly: Point[]): Point {
  let area = 0
  let x = 0
  let y = 0
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]
    const cross = p[0] * q[1] - q[0] * p[1]
    area += cross
    x += (p[0] + q[0]) * cross
    y += (p[1] + q[1]) * cross
  })
  return [x / (3 * area), y / (3 * area)]
}

function clipCloser(poly: Point[], a: Point, b: Point): Point[] {
  const side = (p: Point) => distance(p, b) ** 2 - distance(p, a) ** 2
  return poly.flatMap((p, i) => {
    const q = poly[(i + 1) % poly.length]
    const sp = side(p)
    const sq = side(q)
    const out: Point[] = sp >= 0 ? [p] : []
    if (sp * sq < 0) {
      const t = sp / (sp - sq)
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])
    }
    return out
  })
}

const cellOf = (coast: Point[], seeds: Point[], i: number) =>
  seeds.reduce((poly, other, j) => (j === i ? poly : clipCloser(poly, seeds[i], other)), coast)

// The coasts are drawn on 10 x 12, then stretched to fill a phone held upright.
const STRETCH = 1.16

// Applied to every point, so that two territories keep the same shared border.
const warp = ([x, y]: Point): Point => [
  x + 0.13 * Math.sin(y * 2.3 + x * 0.7) + 0.05 * Math.sin(y * 6.1 + 1) + 0.025 * Math.sin(y * 13 + x * 4),
  STRETCH * y + 0.13 * Math.sin(x * 2.1 + y * 0.5 + 2) + 0.05 * Math.sin(x * 5.7) + 0.025 * Math.sin(x * 12 + y * 5),
]

const roughen = (poly: Point[]) =>
  poly.flatMap((p, i) => {
    const q = poly[(i + 1) % poly.length]
    const steps = Math.max(1, Math.round(distance(p, q) / 0.14))
    return Array.from({ length: steps }, (_, s): Point =>
      warp([p[0] + ((q[0] - p[0]) * s) / steps, p[1] + ((q[1] - p[1]) * s) / steps]))
  })

export function inside([x, y]: Point, poly: Point[]) {
  let hit = false
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]
    if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) hit = !hit
  })
  return hit
}

export const regions: Region[] = REGIONS.map(({ name, bonus, coast }) => {
  const outline = roughen(coast)
  return { name, bonus, outline, center: centroid(outline) }
})

export const territories: Territory[] = REGIONS.flatMap(({ names, coast }, region) => {
  const middle = centroid(coast)
  let seeds = names.map((_, i): Point => {
    const angle = i * 1.2566 + region * 0.9
    const radius = i === 0 ? 0.3 : 0.95
    return [middle[0] + radius * Math.cos(angle), middle[1] + radius * Math.sin(angle)]
  })
  for (let n = 0; n < 14; n++) seeds = seeds.map((_, i) => centroid(cellOf(coast, seeds, i)))
  return names.map((name, i) => {
    const cell = cellOf(coast, seeds, i)
    const neighbors = new Set<number>()
    cell.forEach((p, k) => {
      const q = cell[(k + 1) % cell.length]
      if (distance(p, q) < 0.15) return
      const mid: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
      seeds.forEach((s, j) => {
        if (j !== i && Math.abs(distance(mid, s) - distance(mid, seeds[i])) < 1e-6) neighbors.add(region * 5 + j)
      })
    })
    const outline = roughen(cell)
    return { id: region * 5 + i, name, region, center: centroid(outline), outline, neighbors: [...neighbors] }
  })
})

export const seaRoutes: Point[][] = SEA_LINKS.map(([a, b]) => {
  const pairs = territories.filter((t) => t.region === a)
    .flatMap((s) => territories.filter((t) => t.region === b).map((t) => [s, t] as const))
  const [from, to] = pairs.reduce((best, pair) =>
    distance(pair[0].center, pair[1].center) < distance(best[0].center, best[1].center) ? pair : best)
  from.neighbors.push(to.id)
  to.neighbors.push(from.id)
  return Array.from({ length: 60 }, (_, i): Point => [
    from.center[0] + ((to.center[0] - from.center[0]) * i) / 59,
    from.center[1] + ((to.center[1] - from.center[1]) * i) / 59,
  ]).filter((p) => !regions.some((r) => inside(p, r.outline)))
})
