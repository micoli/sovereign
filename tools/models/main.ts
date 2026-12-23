import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { Document, NodeIO } from '@gltf-transform/core'
import { Color } from 'three'
import { MATERIALS, type MaterialName, MODELS, type Part } from './models.ts'

const TRIANGLE_BUDGET = 700
const OUT = resolve(import.meta.dirname, '../../public/models')

const write = async (name: string, parts: readonly Part[]) => {
  const document = new Document()
  const buffer = document.createBuffer()
  const mesh = document.createMesh(name)
  const materials = new Map<MaterialName, ReturnType<Document['createMaterial']>>()
  const materialOf = (key: MaterialName) => {
    const known = materials.get(key)
    if (known) return known
    const { color, metallic, roughness } = MATERIALS[key]
    const [r, g, b] = new Color(color).toArray()
    const created = document.createMaterial(key).setBaseColorFactor([r, g, b, 1]).setMetallicFactor(metallic).setRoughnessFactor(roughness)
    materials.set(key, created)
    return created
  }
  let triangles = 0
  for (const { geometry, material } of parts) {
    const attribute = (key: 'position' | 'normal' | 'uv') => {
      const { array, itemSize } = geometry.getAttribute(key)
      return document
        .createAccessor()
        .setType(itemSize === 2 ? 'VEC2' : 'VEC3')
        .setArray(new Float32Array(array))
        .setBuffer(buffer)
    }
    const primitive = document
      .createPrimitive()
      .setAttribute('POSITION', attribute('position'))
      .setAttribute('NORMAL', attribute('normal'))
      .setAttribute('TEXCOORD_0', attribute('uv'))
      .setMaterial(materialOf(material))
    if (geometry.index) {
      primitive.setIndices(document.createAccessor().setType('SCALAR').setArray(new Uint16Array(geometry.index.array)).setBuffer(buffer))
    }
    triangles += (geometry.index?.count ?? geometry.getAttribute('position').count) / 3
    mesh.addPrimitive(primitive)
  }
  document.createScene().addChild(document.createNode(name).setMesh(mesh))
  await new NodeIO().write(resolve(OUT, `${name}.glb`), document)
  console.log(`${name}: ${triangles} triangles${triangles > TRIANGLE_BUDGET ? ', OVER BUDGET' : ''}`)
}

mkdirSync(OUT, { recursive: true })
for (const [name, build] of Object.entries(MODELS)) await write(name, build())
