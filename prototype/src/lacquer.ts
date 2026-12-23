import '@fontsource/bowlby-one'
import '@fontsource/barlow-semi-condensed/600.css'
import '@fontsource/barlow-semi-condensed/700.css'
import './lacquer.css'
import {
  CanvasTexture, Color, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  PlaneGeometry, PMREMGenerator, RepeatWrapping, ShadowMaterial, Shape, CylinderGeometry, SRGBColorSpace,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { PLAYERS, ROUND_MAX, game, statsOf, targetsOf, winChance } from './game'
import type { Variant } from './main'
import { type Point, regions, seaRoutes, territories } from './map'
import { capitalGeometry, emblem, pawnGeometry } from './pawns'
import { Stage } from './stage'

const ENAMEL = ['#d4261b', '#1c4fb0', '#f3f2ec', '#0b6e4c', '#262024', '#f08bb1']
const LIGHT_PLATES = [2, 5]
const MAPLE = '#e2a95f'
const WALNUT = '#5b2f1a'
const PLATE_TOP = 0.36

const shapeOf = (outline: Point[]) => new Shape(outline.map(([x, y]) => ({ x, y: -y })) as never)

function flat(geometry: ExtrudeGeometry | PlaneGeometry) {
  geometry.rotateX(-Math.PI / 2)
  return geometry
}

function grain() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const pen = canvas.getContext('2d')!
  pen.fillStyle = '#fff'
  pen.fillRect(0, 0, 128, 128)
  for (let i = 0; i < 46; i++) {
    pen.fillStyle = `rgba(90,45,10,${0.05 + ((i * 7) % 10) / 60})`
    pen.fillRect((i * 37) % 128, 0, 1 + (i % 3), 128)
  }
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.colorSpace = SRGBColorSpace
  return texture
}

function numeral() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  const mesh = new Mesh(flat(new PlaneGeometry(0.86, 0.86)), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }))
  const write = (value: number, color: string) => {
    const pen = canvas.getContext('2d')!
    pen.clearRect(0, 0, 128, 128)
    pen.font = `${value > 9 ? 74 : 92}px "Bowlby One"`
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillStyle = color
    pen.fillText(String(value), 64, 70)
    texture.needsUpdate = true
  }
  return { mesh, write }
}

const lacquer = (color: string, roughness = 0.35) =>
  new MeshPhysicalMaterial({ color, roughness, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.4 })

function buildBoard(stage: Stage) {
  const { scene, renderer } = stage
  renderer.shadowMap.enabled = true
  scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.4
  scene.add(new HemisphereLight('#ffffff', '#e8b040', 0.5))
  const sun = new DirectionalLight('#fff6e6', 1.9)
  sun.position.set(-3, 15, 2)
  sun.target.position.set(5, 0, 7)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 40 })
  sun.shadow.radius = 3
  sun.shadow.normalBias = 0.03
  scene.add(sun, sun.target)

  const sea = new Mesh(flat(new PlaneGeometry(80, 80)), new ShadowMaterial({ color: '#7a3d00', opacity: 0.45 }))
  sea.receiveShadow = true
  scene.add(sea)

  regions.forEach((region) => {
    ;[WALNUT, MAPLE, WALNUT].forEach((color, layer) => {
      const ply = new Mesh(
        flat(new ExtrudeGeometry(shapeOf(region.outline), { depth: 0.05, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.005, bevelOffset: 0.05, bevelSegments: 1 })),
        new MeshPhysicalMaterial({ color, roughness: 0.7 }))
      ply.position.y = layer * 0.055
      ply.castShadow = ply.receiveShadow = true
      scene.add(ply)
    })
  })

  const peg = new CylinderGeometry(0.06, 0.06, 0.05, 10)
  seaRoutes.forEach((route) => route.filter((_, i) => i % 5 === 0).forEach(([x, z]) => {
    const dot = new Mesh(peg, lacquer('#fffdf5'))
    dot.position.set(x, 0.03, z)
    dot.castShadow = true
    scene.add(dot)
  }))

  const wood = grain()
  const pawnShapes = PLAYERS.map((_, p) => pawnGeometry(p))
  const brass = new MeshPhysicalMaterial({ color: '#f4c24a', metalness: 0.9, roughness: 0.25 })

  return territories.map((territory) => {
    const group = new Group()
    const plate = new Mesh(
      flat(new ExtrudeGeometry(shapeOf(territory.outline), { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.045, bevelOffset: -0.075, bevelSegments: 4 })),
      lacquer('#fff'))
    plate.position.y = 0.2
    plate.castShadow = plate.receiveShadow = true
    plate.userData.id = territory.id
    stage.pickable.push(plate)

    const rim = new Mesh(
      flat(new ExtrudeGeometry(shapeOf(territory.outline), { depth: 0.1, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelOffset: 0.05, bevelSegments: 1 })),
      new MeshBasicMaterial({ color: '#fff' }))
    rim.position.y = 0.23

    const [x, z] = territory.center
    const pawn = new Mesh(pawnShapes[0], new MeshPhysicalMaterial({ map: wood, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25 }))
    pawn.castShadow = true
    pawn.position.set(x - 0.33, PLATE_TOP, z + 0.12)
    const capital = new Mesh(capitalGeometry(), brass)
    capital.castShadow = true
    capital.position.set(x - 0.33, PLATE_TOP + 0.08, z + 0.12)
    capital.visible = game.capitals.includes(territory.id)
    if (capital.visible) pawn.position.y += 0.16

    const label = numeral()
    label.mesh.position.set(x + 0.37, PLATE_TOP + 0.012, z + 0.1)
    group.add(plate, rim, pawn, capital, label.mesh)
    scene.add(group)
    return { territory, group, plate, rim, pawn, label, lift: 0 }
  })
}

const pips: Record<number, number[]> = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }
const dice = (values: number[], player: number) => values.map((v, i) =>
  `<span class="die" style="--c:${ENAMEL[player]};--p:${LIGHT_PLATES.includes(player) ? '#262024' : '#fff'};--d:${i}">${
    Array.from({ length: 9 }, (_, k) => `<i class="${pips[v].includes(k) ? 'on' : ''}"></i>`).join('')}</span>`).join('')

function duel(selected: number, target: number) {
  const { armies, owner } = game
  const chance = winChance(armies[selected], armies[target]) * 100
  const side = (id: number) => {
    const light = LIGHT_PLATES.includes(owner[id])
    return `style="--c:${ENAMEL[owner[id]]};--t:${light ? '#262024' : '#fff'};--w:${light ? WALNUT : MAPLE}"`
  }
  const name = (id: number) => `<span>${emblem(owner[id])}<b>${armies[id]}</b><em>${territories[id].name}</em></span>`
  return `<div class="duel" style="--split:${Math.min(68, Math.max(36, chance))}%">
    <div class="attacker" ${side(selected)}><strong>${Math.round(chance)}<sup>%</sup></strong>${name(selected)}</div>
    <div class="defender" ${side(target)}>${name(target)}</div></div>`
}

const token = (player: number, detail: string) =>
  `<li class="${player === 0 ? 'active' : ''}" style="--c:${ENAMEL[player]};--w:${LIGHT_PLATES.includes(player) ? WALNUT : MAPLE}">
    <span class="disc">${emblem(player)}</span><span class="who">${PLAYERS[player]}</span>${detail}</li>`

function panel() {
  const { selected, target, armies, roll, message } = game
  const rolled = roll ? `<div class="dice"><div>${dice(roll.attack, 0)}</div><div>${dice(roll.defense, roll.defender)}</div></div>` : ''
  if (selected !== null && target !== null) {
    return `${rolled}${duel(selected, target)}
      <div class="keys"><button class="key white" data-act="assault">Assaut</button><button class="key red" data-act="total">Assaut total</button></div>`
  }
  const title = message ?? (selected === null ? 'À toi de jouer' : territories[selected].name)
  const hint = selected === null
    ? 'Touche un de tes territoires rouges pour attaquer.'
    : targetsOf(selected).length ? `${armies[selected]} armées prêtes. Choisis une cible cerclée de blanc.` : 'Aucun voisin à attaquer.'
  return `${rolled}<div class="say"><h1>${title}</h1><p>${hint}</p></div>
    <div class="keys"><button class="key white" data-act="decrees">Décrets <span>3</span></button>
    <button class="key black" data-act="${selected === null ? 'end' : 'cancel'}">${selected === null ? 'Fin du tour' : 'Annuler'}</button></div>`
}

const decrees = [0, 1, 5].map((p, i) =>
  `<div class="decree" style="--c:${ENAMEL[[0, 1, 3][i]]}">${emblem(p)}<b>${['Port', 'Forge', 'Phare'][i]}</b></div>`).join('')

export async function mount(app: HTMLElement): Promise<Variant> {
  await document.fonts.load('40px "Bowlby One"', '0123456789')
  app.innerHTML = `<ol class="tokens"></ol><div class="board"><div class="round"></div></div><div class="decrees"></div><section class="panel"></section>`
  const find = (selector: string) => app.querySelector<HTMLElement>(selector)!
  const board = new Stage(find('.board'), { perspective: true, tilt: 0.62 })
  const pieces = buildBoard(board)

  board.onFrame = (time) => pieces.forEach((piece) => {
    piece.group.position.y += (piece.lift - piece.group.position.y) * 0.2
    if (piece.rim.visible && game.target === null) (piece.rim.material as MeshBasicMaterial).color.setScalar(0.8 + 0.2 * Math.sin(time * 5))
  })

  return {
    board,
    update() {
      const { selected, target, owner, armies } = game
      const targets = selected === null ? [] : targetsOf(selected)
      pieces.forEach((piece) => {
        const { id } = piece.territory
        const player = owner[id]
        const light = LIGHT_PLATES.includes(player)
        const live = id === selected || (target === null ? targets.includes(id) : id === target)
        const color = new Color(ENAMEL[player])
        if (selected !== null && !live) color.lerp(new Color('#8d7440'), 0.45)
        ;(piece.plate.material as MeshPhysicalMaterial).color.copy(color)
        ;(piece.rim.material as MeshBasicMaterial).color.set('#ffffff')
        piece.rim.visible = live && id !== selected
        piece.lift = id === selected ? 0.32 : live ? 0.16 : 0
        piece.pawn.geometry = pawnShapesFor(player)
        ;(piece.pawn.material as MeshPhysicalMaterial).color.set(light ? '#8a4a28' : '#f0b973')
        piece.pawn.scale.setScalar(armies[id] >= 10 ? 1.05 : armies[id] >= 5 ? 0.86 : 0.68)
        piece.label.write(armies[id], light ? '#262024' : '#ffffff')
      })
      board.frame(selected === null ? null : target === null ? [selected, ...targets] : [selected, target])
      find('.tokens').innerHTML = PLAYERS.map((_, p) => {
        const { score, territories: held, armies: total } = statsOf(p)
        return token(p, `<b>${score}</b><small>${held} terr. · ${total} armées</small>`)
      }).join('')
      find('.round').innerHTML = `Manche <b>${game.round}</b>/${ROUND_MAX}`
      find('.decrees').innerHTML = decrees
      find('.decrees').classList.toggle('open', game.decreesOpen)
      find('.panel').innerHTML = panel()
    },
  }
}

const shapes = new Map<number, ReturnType<typeof pawnGeometry>>()
function pawnShapesFor(player: number) {
  const shape = shapes.get(player) ?? pawnGeometry(player)
  shapes.set(player, shape)
  return shape
}
