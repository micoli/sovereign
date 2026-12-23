import {
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PMREMGenerator,
  RingGeometry,
  ShadowMaterial,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { REGIONS, SEA_ROUTES, TERRITORIES, type Territory } from '../content/archipelago.ts'
import { ENAMEL, inkOn, isLight, MAPLE, WALNUT } from '../content/colors.ts'
import { capitalGeometry, dulled, lacquer, type Numeral, numeral, pawnGeometry, regionLabel, sheet, slab, woodGrain } from './pieces.ts'
import { Stage } from './stage.ts'

const PLATE_TOP = 0.36
const PEDESTAL = 0.16
const PING_SECONDS = 1.8
// Free water near each region.
const LABELS = [
  [2.55, 4.3],
  [7.75, 6.15],
  [2.45, 9.5],
  [4.15, 9.35],
  [6, 13.6],
  [8.65, 13.65],
] as const

export interface BoardState {
  // Enamel of each territory.
  colors: readonly number[]
  armies: readonly number[]
  // Armies about to be placed, by territory.
  draft: Readonly<Record<number, number>>
  capitals: readonly (number | null)[]
  lifted: number | null
  ringed: readonly number[]
  dimmed: boolean
  focus: readonly number[] | null
}

interface Piece {
  territory: Territory
  group: Group
  plate: Mesh<ReturnType<typeof slab>, MeshPhysicalMaterial>
  rim: Mesh<ReturnType<typeof slab>, MeshBasicMaterial>
  pawn: Mesh<ReturnType<typeof pawnGeometry>, MeshPhysicalMaterial>
  capital: Mesh
  label: Numeral
  lift: number
  color: number
  // Goes from 1 to 0 while the pawn lands after a conquest.
  landing: number
}

interface Ping {
  mesh: Mesh<RingGeometry, MeshBasicMaterial>
  since: number | null
}

export class Board {
  readonly stage: Stage
  private readonly pieces: Piece[]
  private readonly pawns = ENAMEL.map((_, color) => pawnGeometry(color))
  private pings: Ping[] = []
  private last = 0

  constructor(host: HTMLElement) {
    this.stage = new Stage(host)
    this.light()
    this.layTable()
    const grain = woodGrain()
    const brass = new MeshPhysicalMaterial({ color: '#f4c24a', metalness: 0.9, roughness: 0.25 })
    this.pieces = TERRITORIES.map((territory) => this.layPiece(territory, grain, brass))
    this.stage.onFrame = (time) => this.animate(time)
  }

  update({ colors, armies, draft, capitals, lifted, ringed, dimmed, focus }: BoardState) {
    this.pieces.forEach((piece) => {
      const { id } = piece.territory
      const color = colors[id]
      const live = id === lifted || ringed.includes(id)
      if (piece.color !== color && piece.color >= 0) piece.landing = 1
      piece.color = color
      piece.plate.material.color.copy(dulled(ENAMEL[color], dimmed && !live))
      piece.rim.visible = ringed.includes(id)
      piece.lift = id === lifted ? 0.32 : ringed.includes(id) ? 0.16 : 0
      piece.pawn.geometry = this.pawns[color]
      piece.pawn.material.color.set(isLight(color) ? '#8a4a28' : '#f0b973')
      const total = armies[id] + (draft[id] ?? 0)
      piece.pawn.scale.setScalar(total >= 10 ? 1.05 : total >= 5 ? 0.86 : 0.68)
      piece.capital.visible = capitals.includes(id)
      piece.label.write(total, inkOn(color), id in draft)
    })
    this.stage.frame(focus)
  }

  ping(id: number, color: number) {
    const mesh = new Mesh(
      new RingGeometry(0.62, 0.8, 40).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ color: ENAMEL[color], transparent: true, side: DoubleSide, depthTest: false }),
    )
    const [x, z] = TERRITORIES[id].center
    mesh.position.set(x, PLATE_TOP + 0.4, z)
    this.stage.scene.add(mesh)
    this.pings.push({ mesh, since: null })
    this.stage.wake()
  }

  dispose() {
    this.stage.dispose()
  }

  private animate(time: number) {
    const step = Math.min(0.05, time - this.last)
    this.last = time
    let moving = this.pings.length > 0
    this.pieces.forEach((piece) => {
      const gap = piece.lift - piece.group.position.y
      piece.group.position.y += Math.abs(gap) < 0.002 ? gap : gap * 0.2
      piece.landing = Math.max(0, piece.landing - step * 2.4)
      const base = PLATE_TOP + (piece.capital.visible ? PEDESTAL : 0)
      piece.pawn.position.y = base + piece.landing * piece.landing * 2.2
      // A white ring would not show around a light plate.
      if (piece.rim.visible) piece.rim.material.color.setScalar(isLight(piece.color) ? 0.02 : 0.8 + 0.2 * Math.sin(time * 5))
      moving ||= gap !== 0 || piece.landing > 0 || piece.rim.visible
    })
    this.pings = this.pings.filter((ping) => this.spread(ping, time))
    return moving
  }

  private spread(ping: Ping, time: number) {
    ping.since ??= time
    const age = (time - ping.since) / PING_SECONDS
    if (age >= 1) {
      ping.mesh.removeFromParent()
      return false
    }
    ping.mesh.scale.setScalar(0.4 + ((age * 3) % 1) * 1.1)
    ping.mesh.material.opacity = 1 - age * 0.6
    return true
  }

  private light() {
    const { scene, renderer } = this.stage
    renderer.shadowMap.enabled = true
    scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = 0.4
    const sun = new DirectionalLight('#fff6e6', 1.9)
    sun.position.set(-3, 15, 2)
    sun.target.position.set(5, 0, 7)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 40 })
    sun.shadow.radius = 3
    sun.shadow.normalBias = 0.03
    scene.add(new HemisphereLight('#ffffff', '#e8b040', 0.5), sun, sun.target)
  }

  private layTable() {
    const { scene } = this.stage
    const sea = new Mesh(sheet(80, 80), new ShadowMaterial({ color: '#7a3d00', opacity: 0.45 }))
    sea.receiveShadow = true
    scene.add(sea)

    REGIONS.forEach((region) => {
      ;[WALNUT, MAPLE, WALNUT].forEach((color, layer) => {
        const geometry = slab(region.outline, { depth: 0.05, bevelSize: 0.01, bevelThickness: 0.005, bevelOffset: 0.05, bevelSegments: 1 })
        const ply = new Mesh(geometry, new MeshPhysicalMaterial({ color, roughness: 0.7 }))
        ply.position.y = layer * 0.055
        ply.castShadow = ply.receiveShadow = true
        scene.add(ply)
      })
      const label = regionLabel(region.name, region.bonus)
      const [x, z] = LABELS[region.id]
      label.position.set(x, 0.01, z)
      scene.add(label)
    })

    const peg = new CylinderGeometry(0.06, 0.06, 0.05, 10)
    const white = lacquer('#fffdf5')
    SEA_ROUTES.flatMap((route) => route.filter((_, i) => i % 5 === 0)).forEach(([x, z]) => {
      const dot = new Mesh(peg, white)
      dot.position.set(x, 0.03, z)
      dot.castShadow = true
      scene.add(dot)
    })
  }

  private layPiece(territory: Territory, grain: ReturnType<typeof woodGrain>, brass: MeshPhysicalMaterial): Piece {
    const { outline, center, id } = territory
    const [x, z] = center
    const plate = new Mesh(
      slab(outline, { depth: 0.12, bevelSize: 0.05, bevelThickness: 0.045, bevelOffset: -0.075, bevelSegments: 4 }),
      lacquer('#fff'),
    )
    plate.position.y = 0.2
    plate.castShadow = plate.receiveShadow = true
    plate.userData.id = id
    this.stage.pickable.push(plate)

    const rim = new Mesh(
      slab(outline, { depth: 0.1, bevelSize: 0.01, bevelThickness: 0.01, bevelOffset: 0.05, bevelSegments: 1 }),
      new MeshBasicMaterial({ color: '#fff' }),
    )
    rim.position.y = 0.23
    rim.visible = false

    const wood = new MeshPhysicalMaterial({ map: grain, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25 })
    const pawn = new Mesh(this.pawns[0], wood)
    pawn.castShadow = true
    pawn.position.set(x - 0.33, PLATE_TOP, z + 0.12)
    const capital = new Mesh(capitalGeometry(), brass)
    capital.castShadow = true
    capital.position.set(x - 0.33, PLATE_TOP + PEDESTAL / 2, z + 0.12)

    const label = numeral()
    label.mesh.position.set(x + 0.37, PLATE_TOP + 0.012, z + 0.1)
    const group = new Group()
    group.add(plate, rim, pawn, capital, label.mesh)
    this.stage.scene.add(group)
    return { territory, group, plate, rim, pawn, capital, label, lift: 0, color: -1, landing: 0 }
  }
}
