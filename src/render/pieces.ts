import {
  CanvasTexture,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  type ExtrudeGeometryOptions,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  SRGBColorSpace,
  Vector2,
} from 'three'
import { INK, SEA } from '../content/colors.ts'
import type { Point } from '../content/geometry.ts'
import { PAWNS } from '../content/pawns.ts'

const flat = <T extends ExtrudeGeometry | PlaneGeometry>(geometry: T): T => {
  geometry.rotateX(-Math.PI / 2)
  return geometry
}

export const slab = (outline: readonly Point[], options: ExtrudeGeometryOptions) =>
  flat(new ExtrudeGeometry(new Shape(outline.map(([x, y]) => new Vector2(x, -y))), { bevelEnabled: true, ...options }))

export const lacquer = (color: string) =>
  new MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.4 })

export const sheet = (width: number, height: number) => flat(new PlaneGeometry(width, height))

export const pawnGeometry = (color: number) => {
  const { profile, sides } = PAWNS[color]
  const lathe = new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    sides,
  )
  if (sides > 8) return lathe
  const faceted = lathe.toNonIndexed()
  faceted.computeVertexNormals()
  return faceted
}

export const capitalGeometry = () => new CylinderGeometry(0.4, 0.45, 0.16, 8)

const canvasTexture = (width: number, height: number, draw: (pen: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

export const woodGrain = () => {
  const texture = canvasTexture(128, 128, (pen) => {
    pen.fillStyle = '#fff'
    pen.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 46; i++) {
      pen.fillStyle = `rgba(90,45,10,${0.05 + ((i * 7) % 10) / 60})`
      pen.fillRect((i * 37) % 128, 0, 1 + (i % 3), 128)
    }
  })
  texture.wrapS = texture.wrapT = RepeatWrapping
  return texture
}

const printed = (geometry: PlaneGeometry, map: CanvasTexture) =>
  new Mesh(geometry, new MeshBasicMaterial({ map, transparent: true, depthWrite: false }))

export interface Numeral {
  mesh: Mesh
  write: (value: number, color: string, draft: boolean) => void
}

export const numeral = (): Numeral => {
  const texture = canvasTexture(128, 128, () => {})
  const pen = (texture.image as HTMLCanvasElement).getContext('2d')!
  let written = ''
  const write = (value: number, color: string, draft: boolean) => {
    const key = `${value}${color}${draft}`
    if (key === written) return
    written = key
    pen.clearRect(0, 0, 128, 128)
    if (draft) {
      pen.fillStyle = SEA
      pen.beginPath()
      pen.arc(64, 64, 60, 0, 7)
      pen.fill()
    }
    pen.font = `${value > 99 ? 50 : value > 9 ? 74 : 92}px "Bowlby One"`
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillStyle = draft ? INK : color
    pen.fillText(String(value), 64, 70)
    texture.needsUpdate = true
  }
  return { mesh: printed(sheet(0.86, 0.86), texture), write }
}

// The name of a region and its bonus, printed on the sea.
export const regionLabel = (name: string, bonus: number) => {
  const texture = canvasTexture(512, 80, (pen) => {
    pen.textBaseline = 'middle'
    pen.font = '46px "Bowlby One"'
    const wide = pen.measureText(`+${bonus}`).width
    pen.font = '700 44px "Barlow Semi Condensed"'
    const left = (512 - wide - 14 - pen.measureText(name).width) / 2
    pen.fillStyle = '#8a4b00'
    pen.fillText(name, left + wide + 14, 42)
    pen.font = '46px "Bowlby One"'
    pen.fillText(`+${bonus}`, left, 44)
  })
  return printed(sheet(3.2, 0.5), texture)
}

export const dulled = (color: string, dull: boolean) => {
  const result = new Color(color)
  return dull ? result.lerp(new Color('#8d7440'), 0.45) : result
}
