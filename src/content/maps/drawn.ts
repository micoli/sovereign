import { centroid, type Point, subdivide } from '../geometry.ts'
import { crossing, roundTrip } from './routes.ts'
import type { GameMap, Region, Territory } from './types.ts'

// A corner shared by several territories is given by its name.
export type Corner<Joint extends string> = Joint | Point

export interface DrawnTerritory<Joint extends string> {
  name: string
  english?: string
  border: readonly Corner<Joint>[]
  // Where the pawn stands, when the middle of the shape does not suit.
  at?: Point
}

export interface DrawnRegion<Joint extends string> {
  name: string
  english?: string
  bonus: number
  label: Point
  territories: readonly DrawnTerritory<Joint>[]
}

interface DrawnPlan<Joint extends string> extends Pick<GameMap, 'id' | 'bounds' | 'decor' | 'pieces'> {
  joints: Record<Joint, Point>
  project: (point: Point) => Point
  regions: readonly DrawnRegion<Joint>[]
  // Names of the territories linked by sea.
  links: readonly (readonly [string, string])[]
  // Westernmost and easternmost territories linked around the world.
  around?: readonly (readonly [string, string])[]
}

const OUTLINE_STEP = 0.14
// Regions are shrunk, so that a channel shows where one ends.
const SHRINK = 0.95

const wiggle = ([x, y]: Point): Point => [
  x + 0.05 * Math.sin(y * 4.3 + x) + 0.025 * Math.sin(y * 11 + x * 3),
  y + 0.05 * Math.sin(x * 4.1 + y) + 0.025 * Math.sin(x * 12 + y * 5),
]

const keyOf = (point: Point) => point.join()
const edgesOf = (ring: readonly Point[]) => ring.map((p, i) => [p, ring[(i + 1) % ring.length]] as const)
const edgeKey = (p: Point, q: Point) => [keyOf(p), keyOf(q)].sort().join('|')

const area = (ring: readonly Point[]) => edgesOf(ring).reduce((sum, [p, q]) => sum + p[0] * q[1] - q[0] * p[1], 0) / 2
const clockwise = (ring: Point[]) => (area(ring) < 0 ? [...ring].reverse() : ring)

// Outer borders of territories that touch each other: the edges that belong to a single one, put end to end.
const merge = (rings: readonly Point[][]): Point[][] => {
  const count = new Map<string, number>()
  const edges = rings.flatMap(edgesOf)
  for (const [p, q] of edges) count.set(edgeKey(p, q), (count.get(edgeKey(p, q)) ?? 0) + 1)
  const following = new Map(edges.filter(([p, q]) => count.get(edgeKey(p, q)) === 1).map(([p, q]) => [keyOf(p), q]))
  const merged: Point[][] = []
  while (following.size > 0) {
    const ring: Point[] = []
    let key = [...following.keys()][0]
    for (let point = following.get(key); point; point = following.get(key)) {
      following.delete(key)
      ring.push(point)
      key = keyOf(point)
    }
    merged.push(ring)
  }
  return merged
}

// Every border is drawn by hand: territories that share two corners in a row are neighbours.
export const buildDrawn = <Joint extends string>({
  joints,
  project,
  regions: drawn,
  links,
  around = [],
  ...plan
}: DrawnPlan<Joint>): GameMap => {
  const place = (corner: Corner<Joint>) => project(typeof corner === 'string' ? joints[corner] : corner)
  const owners = new Map<string, number[]>()
  const territories: Territory[] = []
  const regions = drawn.map(({ name, english, bonus, label, territories: members }, id): Region => {
    const rings = members.map(({ border }) => clockwise(border.map(place)))
    const lands = merge(rings)
    const [x, y] = centroid(lands.reduce((widest, ring) => (area(ring) > area(widest) ? ring : widest)))
    const shrink = (point: Point): Point => [x + (point[0] - x) * SHRINK, y + (point[1] - y) * SHRINK]
    const smooth = (ring: readonly Point[]) => subdivide(ring, OUTLINE_STEP).map((point) => shrink(wiggle(point)))
    const first = territories.length
    members.forEach((member, i) => {
      const outline = smooth(rings[i])
      const center = member.at ? shrink(place(member.at)) : centroid(outline)
      for (const [p, q] of edgesOf(rings[i])) owners.set(edgeKey(p, q), [...(owners.get(edgeKey(p, q)) ?? []), first + i])
      territories.push({ id: first + i, name: member.name, english: member.english, region: id, center, outline, neighbors: [] })
    })
    return { id, name, english, bonus, label, outlines: lands.map(smooth), territories: members.map((_, i) => first + i) }
  })
  for (const [a, b] of owners.values()) {
    if (b === undefined || territories[a].neighbors.includes(b)) continue
    territories[a].neighbors.push(b)
    territories[b].neighbors.push(a)
  }
  const named = (name: string) => territories.find((territory) => territory.name === name)!
  const routes = links.map(([a, b]) => crossing(named(a), named(b), regions))
  const trips = around.flatMap(([west, east]) => roundTrip(named(west), named(east), regions, plan.bounds))
  return { ...plan, territories, regions, routes: [...routes, ...trips] }
}
