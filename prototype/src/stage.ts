import {
  type Camera, type Mesh, OrthographicCamera, PerspectiveCamera, Plane, Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { territories } from './map'

interface View { x: number; z: number; size: number }
interface Box { minX: number; maxX: number; minZ: number; maxZ: number }

const WORLD: Box = { minX: 0, maxX: 10.05, minZ: 0.05, maxZ: 13.75 }

export class Stage {
  readonly scene = new Scene()
  readonly renderer = new WebGLRenderer({ antialias: true, alpha: true })
  readonly pickable: Mesh[] = []
  onTap: (id: number | null) => void = () => {}
  onFrame: (time: number) => void = () => {}
  private readonly camera: PerspectiveCamera | OrthographicCamera
  private readonly host: HTMLElement
  private readonly tilt: number
  private view: View = { x: 5, z: 7, size: 12 }
  private goal: View = { ...this.view }
  private home: View = { ...this.view }
  private focus: number[] | null = null

  constructor(host: HTMLElement, options: { perspective: boolean; tilt: number }) {
    this.host = host
    this.tilt = options.tilt
    this.camera = options.perspective ? new PerspectiveCamera(22, 1, 1, 200) : new OrthographicCamera()
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    host.append(this.renderer.domElement)
    new ResizeObserver(() => this.resize()).observe(host)
    this.resize()
    this.listen()
    this.renderer.setAnimationLoop((time) => {
      for (const key of ['x', 'z', 'size'] as const) this.view[key] += (this.goal[key] - this.view[key]) * 0.16
      this.place(this.camera, this.view)
      this.onFrame(time / 1000)
      this.renderer.render(this.scene, this.camera)
    })
  }

  frame(ids: number[] | null) {
    this.focus = ids
    if (!ids || this.host.clientWidth > 600) {
      this.goal = { ...this.home }
      return
    }
    const points = ids.flatMap((id) => territories[id].outline)
    const xs = points.map((p) => p[0])
    const zs = points.map((p) => p[1])
    const fitted = this.fit({ minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) })
    this.goal = { ...fitted, size: Math.min(this.home.size, Math.max(fitted.size, this.home.size * 0.5)) }
  }

  private place(camera: PerspectiveCamera | OrthographicCamera, { x, z, size }: View) {
    const reach = camera instanceof PerspectiveCamera ? size : 40
    camera.position.set(x, Math.cos(this.tilt) * reach, z + Math.sin(this.tilt) * reach)
    camera.lookAt(x, 0, z)
    if (camera instanceof OrthographicCamera) {
      const aspect = this.host.clientWidth / Math.max(1, this.host.clientHeight)
      camera.top = size / 2
      camera.bottom = -size / 2
      camera.left = (-size * aspect) / 2
      camera.right = (size * aspect) / 2
      camera.near = 0.1
      camera.far = 100
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
  }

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
        const visible = corners.every((c) => {
          const p = c.clone().project(probe)
          return Math.abs(p.x) < 0.985 && Math.abs(p.y) < 0.985
        })
        if (visible) high = view.size
        else low = view.size
      }
      const ys = corners.map((c) => c.clone().project(probe).y)
      const drift = (Math.max(...ys) + Math.min(...ys)) / 2
      view.z -= drift * (box.maxZ - box.minZ) * 0.5
    }
    return view
  }

  private resize() {
    const { clientWidth: width, clientHeight: height } = this.host
    if (!width || !height) return
    this.renderer.setSize(width, height)
    if (this.camera instanceof PerspectiveCamera) {
      this.camera.aspect = width / height
      this.camera.updateProjectionMatrix()
    }
    this.home = this.fit(WORLD)
    this.frame(this.focus)
    this.view = { ...this.goal }
  }

  private pointer(event: PointerEvent | WheelEvent) {
    const box = this.host.getBoundingClientRect()
    return new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2)
  }

  private ground(at: Vector2) {
    const ray = new Raycaster()
    ray.setFromCamera(at, this.camera as Camera)
    return ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), 0), new Vector3()) ?? new Vector3()
  }

  private zoom(factor: number) {
    this.goal.size = Math.min(this.home.size, Math.max(this.home.size * 0.35, this.goal.size * factor))
  }

  private listen() {
    const canvas = this.renderer.domElement
    const fingers = new Map<number, Vector2>()
    let travelled = 0
    canvas.addEventListener('pointerdown', (event) => {
      canvas.setPointerCapture(event.pointerId)
      if (fingers.size === 0) travelled = 0
      fingers.set(event.pointerId, new Vector2(event.clientX, event.clientY))
    })
    canvas.addEventListener('pointermove', (event) => {
      const before = fingers.get(event.pointerId)
      if (!before) return
      const now = new Vector2(event.clientX, event.clientY)
      const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1]
      travelled += now.distanceTo(before)
      fingers.set(event.pointerId, now)
      if (other) {
        travelled += 10
        this.zoom(before.distanceTo(other) / Math.max(1, now.distanceTo(other)))
        return
      }
      if (travelled < 8) return
      const perPixel = this.ground(new Vector2(1, 0)).distanceTo(this.ground(new Vector2(-1, 0))) / this.host.clientWidth
      this.goal.x = Math.min(9, Math.max(1, this.goal.x - (now.x - before.x) * perPixel))
      this.goal.z = Math.min(13, Math.max(1, this.goal.z - (now.y - before.y) * perPixel))
    })
    canvas.addEventListener('pointerup', (event) => {
      fingers.delete(event.pointerId)
      if (travelled >= 8) return
      const ray = new Raycaster()
      ray.setFromCamera(this.pointer(event), this.camera as Camera)
      this.onTap(ray.intersectObjects(this.pickable)[0]?.object.userData.id ?? null)
    })
    canvas.addEventListener('pointercancel', (event) => fingers.delete(event.pointerId))
    canvas.addEventListener('wheel', (event) => {
      event.preventDefault()
      this.zoom(1 + Math.sign(event.deltaY) * 0.1)
    }, { passive: false })
  }
}
