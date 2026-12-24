import { type Mesh, PerspectiveCamera, Plane, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three'
import type { GameMap } from '../content/maps/types.ts'

interface View {
  x: number
  z: number
  size: number
}

type Box = GameMap['bounds']

const TILT = 0.62
const HOLD_MS = 420
// Pixels a finger may wander and still be a tap.
const SLOP = 8
const WIDE = 600

// The camera over the board, and the fingers on it. Nothing is drawn while nothing moves.
export class Stage {
  readonly scene = new Scene()
  readonly renderer = new WebGLRenderer({ antialias: true, alpha: true })
  readonly pickable: Mesh[] = []
  onTap: (id: number | null) => void = () => {}
  onHold: (id: number) => void = () => {}
  // Returns whether something still moves.
  onFrame: (time: number) => boolean = () => false
  private readonly camera = new PerspectiveCamera(22, 1, 1, 200)
  private readonly host: HTMLElement
  private readonly map: GameMap
  private readonly observer: ResizeObserver
  private view: View = { x: 5, z: 7, size: 12 }
  private goal: View = { ...this.view }
  private home: View = { ...this.view }
  private focus: readonly number[] | null = null
  private awake = true

  constructor(host: HTMLElement, map: GameMap) {
    this.map = map
    this.host = host
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    host.append(this.renderer.domElement)
    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(host)
    this.resize()
    this.listen()
    this.renderer.setAnimationLoop((time) => this.draw(time / 1000))
  }

  wake() {
    this.awake = true
  }

  dispose() {
    this.observer.disconnect()
    this.renderer.setAnimationLoop(null)
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }

  // Shows these territories closely on a phone, or the whole board.
  frame(ids: readonly number[] | null) {
    this.wake()
    // The same frame again must not undo what the player zoomed or moved.
    if (ids?.join() === this.focus?.join()) return
    this.focus = ids
    this.aim()
  }

  private aim() {
    const ids = this.focus
    if (!ids?.length || this.host.clientWidth > WIDE) {
      this.goal = { ...this.home }
      return
    }
    const points = ids.flatMap((id) => this.map.territories[id].outline)
    const xs = points.map((p) => p[0])
    const zs = points.map((p) => p[1])
    const fitted = this.fit({ minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) })
    this.goal = { ...fitted, size: Math.min(this.home.size, Math.max(fitted.size, this.home.size * 0.5)) }
  }

  // Where a territory is on the page, in pixels from the corner of the board.
  locate(id: number) {
    const [x, z] = this.map.territories[id].center
    const p = new Vector3(x, 0.4, z).project(this.camera)
    return { x: ((p.x + 1) / 2) * this.host.clientWidth, y: ((1 - p.y) / 2) * this.host.clientHeight }
  }

  private draw(time: number) {
    const moving = (['x', 'z', 'size'] as const).filter((key) => Math.abs(this.goal[key] - this.view[key]) > 0.002)
    for (const key of moving) this.view[key] += (this.goal[key] - this.view[key]) * 0.16
    const animated = this.onFrame(time)
    if (!this.awake && !animated && moving.length === 0) return
    this.awake = false
    this.place(this.camera, this.view)
    this.renderer.render(this.scene, this.camera)
  }

  private place(camera: PerspectiveCamera, { x, z, size }: View) {
    camera.position.set(x, Math.cos(TILT) * size, z + Math.sin(TILT) * size)
    camera.lookAt(x, 0, z)
    camera.updateMatrixWorld()
  }

  // The closest view from which the whole box is visible.
  private fit(box: Box): View {
    const probe = this.camera.clone()
    const corners = [box.minX, box.maxX].flatMap((x) => [new Vector3(x, 0, box.maxZ), new Vector3(x, 0.6, box.minZ)])
    const view = { x: (box.minX + box.maxX) / 2, z: (box.minZ + box.maxZ) / 2, size: 1 }
    for (let pass = 0; pass < 4; pass++) {
      let low = 1
      let high = 150
      for (let i = 0; i < 24; i++) {
        view.size = (low + high) / 2
        this.place(probe, view)
        const visible = corners.every((corner) => {
          const p = corner.clone().project(probe)
          return Math.abs(p.x) < 0.985 && Math.abs(p.y) < 0.985
        })
        if (visible) high = view.size
        else low = view.size
      }
      const ys = corners.map((corner) => corner.clone().project(probe).y)
      view.z -= ((Math.max(...ys) + Math.min(...ys)) / 2) * (box.maxZ - box.minZ) * 0.5
    }
    return view
  }

  private resize() {
    const { clientWidth: width, clientHeight: height } = this.host
    if (!width || !height) return
    this.renderer.setSize(width, height)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.home = this.fit(this.map.bounds)
    this.aim()
    this.wake()
    this.view = { ...this.goal }
  }

  private castFrom(at: Vector2) {
    const ray = new Raycaster()
    ray.setFromCamera(at, this.camera)
    return ray
  }

  private pick(event: PointerEvent): number | null {
    const box = this.host.getBoundingClientRect()
    const at = new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2)
    return this.castFrom(at).intersectObjects(this.pickable)[0]?.object.userData.id ?? null
  }

  private ground(x: number) {
    const ground = new Plane(new Vector3(0, 1, 0), 0)
    return this.castFrom(new Vector2(x, 0)).ray.intersectPlane(ground, new Vector3()) ?? new Vector3()
  }

  private zoom(factor: number) {
    this.goal.size = Math.min(this.home.size, Math.max(this.home.size * 0.35, this.goal.size * factor))
  }

  private pan(dx: number, dy: number) {
    const { minX, maxX, minZ, maxZ } = this.map.bounds
    const perPixel = this.ground(1).distanceTo(this.ground(-1)) / this.host.clientWidth
    this.goal.x = Math.min(maxX - 1, Math.max(minX + 1, this.goal.x - dx * perPixel))
    this.goal.z = Math.min(maxZ - 1, Math.max(minZ + 1, this.goal.z - dy * perPixel))
  }

  private listen() {
    const canvas = this.renderer.domElement
    const fingers = new Map<number, Vector2>()
    let travelled = 0
    let holding: ReturnType<typeof setTimeout> | undefined
    canvas.addEventListener('pointerdown', (event) => {
      canvas.setPointerCapture(event.pointerId)
      if (fingers.size === 0) travelled = 0
      fingers.set(event.pointerId, new Vector2(event.clientX, event.clientY))
      const id = this.pick(event)
      clearTimeout(holding)
      holding = setTimeout(() => {
        if (travelled >= SLOP || fingers.size !== 1 || id === null) return
        travelled = SLOP
        this.onHold(id)
      }, HOLD_MS)
    })
    canvas.addEventListener('pointermove', (event) => {
      const before = fingers.get(event.pointerId)
      if (!before) return
      const now = new Vector2(event.clientX, event.clientY)
      const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1]
      travelled += now.distanceTo(before)
      fingers.set(event.pointerId, now)
      if (other) {
        travelled += SLOP
        this.zoom(before.distanceTo(other) / Math.max(1, now.distanceTo(other)))
        return
      }
      if (travelled < SLOP) return
      this.pan(now.x - before.x, now.y - before.y)
    })
    canvas.addEventListener('pointerup', (event) => {
      clearTimeout(holding)
      fingers.delete(event.pointerId)
      if (travelled < SLOP) this.onTap(this.pick(event))
    })
    canvas.addEventListener('pointercancel', (event) => {
      clearTimeout(holding)
      fingers.delete(event.pointerId)
    })
    canvas.addEventListener('contextmenu', (event) => event.preventDefault())
    canvas.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault()
        this.zoom(1 + Math.sign(event.deltaY) * 0.1)
      },
      { passive: false },
    )
  }
}
