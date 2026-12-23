import type { BufferGeometry, Group, Mesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { PAWNS } from '../content/pawns.ts'

export interface Models {
  pawns: BufferGeometry[]
  capital: Group
  boat: Group
  lighthouse: Group
  buoy: Group
}

const load = async (name: string) => (await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb`)).scene

const loadAll = async (): Promise<Models> => {
  const [capital, boat, lighthouse, buoy, ...pawns] = await Promise.all(
    ['capital', 'boat', 'lighthouse', 'buoy', ...PAWNS.map((_, i) => `pawn-${i}`)].map(load),
  )
  return { capital, boat, lighthouse, buoy, pawns: pawns.map((scene) => (scene.children[0] as Mesh).geometry) }
}

let loading: Promise<Models> | undefined

// Loaded once; a failure is forgotten so that the next game tries again.
export const loadModels = () => {
  loading ??= loadAll().catch((error) => {
    loading = undefined
    throw error
  })
  return loading
}
