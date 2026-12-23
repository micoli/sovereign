import { type BufferGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Shape, SphereGeometry, Vector2 } from 'three'
import { MAPLE, WALNUT } from '../../src/content/colors.ts'
import { PAWNS, type Profile } from '../../src/content/pawns.ts'

export interface Part {
  geometry: BufferGeometry
  material: MaterialName
}

export const MATERIALS = {
  maple: { color: MAPLE, metallic: 0, roughness: 0.4 },
  walnut: { color: WALNUT, metallic: 0, roughness: 0.6 },
  brass: { color: '#f4c24a', metallic: 0.9, roughness: 0.25 },
  white: { color: '#fdfdfb', metallic: 0, roughness: 0.35 },
  red: { color: '#d4261b', metallic: 0, roughness: 0.35 },
  blue: { color: '#1c4fb0', metallic: 0, roughness: 0.35 },
} as const
export type MaterialName = keyof typeof MATERIALS

const faceted = (geometry: BufferGeometry) => {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  flat.computeVertexNormals()
  return flat
}

const turned = (profile: Profile, sides: number) => {
  const lathe = new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    sides,
  )
  return sides > 8 ? lathe : faceted(lathe)
}

const part = (material: MaterialName, geometry: BufferGeometry, x = 0, y = 0, z = 0): Part => ({
  material,
  geometry: geometry.translate(x, y, z),
})

// An octagonal pedestal with a stud at each corner, like a crown laid flat.
const capital = (): Part[] => [
  part(
    'brass',
    turned(
      [
        [0.46, 0],
        [0.46, 0.05],
        [0.41, 0.09],
        [0.41, 0.16],
        [0, 0.16],
      ],
      8,
    ),
  ),
  ...Array.from({ length: 8 }, (_, i) => {
    const angle = (i * Math.PI) / 4
    return part('brass', new SphereGeometry(0.055, 8, 5), 0.42 * Math.sin(angle), 0.17, 0.42 * Math.cos(angle))
  }),
]

const sail = (width: number, height: number) => {
  const shape = new Shape([new Vector2(0, 0), new Vector2(width, 0), new Vector2(0, height)])
  return new ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false })
}

const boat = (): Part[] => {
  const hull = faceted(new CylinderGeometry(0.3, 0.2, 0.18, 8)).scale(1.5, 1, 0.62)
  return [
    part('blue', hull, 0, 0.09),
    part('maple', new CylinderGeometry(0.42, 0.42, 0.03, 8).scale(1, 1, 0.42), 0, 0.19),
    part('walnut', new CylinderGeometry(0.022, 0.028, 0.95, 6), 0, 0.66),
    part('white', sail(0.42, 0.78), 0.04, 0.28, -0.015),
    part('red', sail(0.26, 0.58).rotateY(Math.PI), -0.04, 0.28, 0.015),
  ]
}

const lighthouse = (): Part[] => [
  part('walnut', faceted(new CylinderGeometry(0.62, 0.8, 0.22, 9)), 0, 0.11),
  part('white', new CylinderGeometry(0.3, 0.36, 0.45, 14), 0, 0.44),
  part('red', new CylinderGeometry(0.25, 0.3, 0.4, 14), 0, 0.86),
  part('white', new CylinderGeometry(0.21, 0.25, 0.35, 14), 0, 1.23),
  part('walnut', new CylinderGeometry(0.3, 0.3, 0.05, 14), 0, 1.43),
  part('brass', new CylinderGeometry(0.14, 0.14, 0.2, 10), 0, 1.55),
  part('red', new ConeGeometry(0.24, 0.2, 14), 0, 1.75),
]

const buoy = (): Part[] => [
  part(
    'red',
    turned(
      [
        [0.12, 0],
        [0.24, 0.1],
        [0.24, 0.2],
        [0.08, 0.5],
        [0, 0.5],
      ],
      12,
    ),
  ),
  part('white', new CylinderGeometry(0.245, 0.245, 0.05, 12), 0, 0.15),
  part('brass', new SphereGeometry(0.075, 8, 6), 0, 0.55),
]

export const MODELS: Record<string, () => Part[]> = {
  ...Object.fromEntries(PAWNS.map(({ profile, sides }, i) => [`pawn-${i}`, () => [part('maple', turned(profile, sides))]])),
  capital,
  boat,
  lighthouse,
  buoy,
}
