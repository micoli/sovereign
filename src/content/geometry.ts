export type Point = [number, number]

export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

const next = <T>(items: readonly T[], i: number) => items[(i + 1) % items.length]

export const centroid = (polygon: readonly Point[]): Point => {
  let area = 0
  let x = 0
  let y = 0
  polygon.forEach((p, i) => {
    const q = next(polygon, i)
    const cross = p[0] * q[1] - q[0] * p[1]
    area += cross
    x += (p[0] + q[0]) * cross
    y += (p[1] + q[1]) * cross
  })
  return [x / (3 * area), y / (3 * area)]
}

export const contains = (polygon: readonly Point[], [x, y]: Point) => {
  let hit = false
  polygon.forEach((p, i) => {
    const q = next(polygon, i)
    if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) hit = !hit
  })
  return hit
}

// Keeps the part of the polygon that is closer to `near` than to `far`.
const clipCloser = (polygon: readonly Point[], near: Point, far: Point): Point[] => {
  const side = (p: Point) => distance(p, far) ** 2 - distance(p, near) ** 2
  return polygon.flatMap((p, i) => {
    const q = next(polygon, i)
    const [sp, sq] = [side(p), side(q)]
    const kept: Point[] = sp >= 0 ? [p] : []
    if (sp * sq >= 0) return kept
    const t = sp / (sp - sq)
    return [...kept, [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] as Point]
  })
}

export const cellOf = (coast: readonly Point[], seeds: readonly Point[], i: number): Point[] =>
  seeds.reduce<Point[]>((polygon, other, j) => (j === i ? polygon : clipCloser(polygon, seeds[i], other)), [...coast])

export const subdivide = (polygon: readonly Point[], step: number): Point[] =>
  polygon.flatMap((p, i) => {
    const q = next(polygon, i)
    const steps = Math.max(1, Math.round(distance(p, q) / step))
    return Array.from({ length: steps }, (_, s): Point => [p[0] + ((q[0] - p[0]) * s) / steps, p[1] + ((q[1] - p[1]) * s) / steps])
  })
