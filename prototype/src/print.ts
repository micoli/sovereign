import '@fontsource-variable/archivo/wdth.css'
import './print.css'
import {
  CanvasTexture, Color, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, NearestFilter, PlaneGeometry, ShaderMaterial, Shape, ShapeGeometry,
  SRGBColorSpace,
} from 'three'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { PLAYERS, ROUND_MAX, game, statsOf, targetsOf, winChance } from './game'
import type { Variant } from './main'
import { type Point, regions, seaRoutes, territories } from './map'
import { emblem, emblemOutline } from './pawns'
import { Stage } from './stage'

const PAPER = '#dfe9e6'
const KEY = '#1b1a4b'
const RED = '#ff4b33'
// Fill ink, dot ink (same as the fill when solid), text ink.
const INKS: [string, string, string][] = [
  [RED, RED, PAPER], ['#2a56d6', '#2a56d6', PAPER], ['#ffcb05', '#ffcb05', KEY],
  ['#129c63', '#ffcb05', PAPER], [KEY, '#2a56d6', PAPER], [PAPER, RED, KEY],
]
const HEIGHT = 0.42
const dpr = Math.min(devicePixelRatio, 2)

const shapeOf = (outline: Point[]) => new Shape(outline.map(([x, y]) => ({ x, y: -y })) as never)

const ink = (mode: 'plate' | 'pawn' | 'hatch') => new ShaderMaterial({
  transparent: mode === 'hatch',
  depthWrite: mode !== 'hatch',
  uniforms: {
    uInk: { value: new Color(PAPER) }, uDot: { value: new Color(PAPER) }, uKey: { value: new Color(KEY) },
    uPaper: { value: new Color(PAPER) }, uFade: { value: 0 }, uScale: { value: dpr },
  },
  vertexShader: `varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `
    varying vec3 vN; uniform vec3 uInk, uDot, uKey, uPaper; uniform float uFade, uScale;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
    float dots(float amount, float cell){
      vec2 p = mat2(.707, .707, -.707, .707) * gl_FragCoord.xy / (cell * uScale);
      return step(length(fract(p) - .5), sqrt(amount) * .62);
    }
    void main(){
      vec3 n = normalize(vN);
      vec3 col;
      ${mode === 'hatch' ? `
        float s = fract((gl_FragCoord.x + gl_FragCoord.y) / (5. * uScale));
        if (s > .42) discard;
        col = uInk;` : ''}
      ${mode === 'plate' ? `
        if (n.y > .7) { col = mix(uInk, uDot, dots(.13, 5.)); col = mix(col, uPaper, uFade * step(.5, fract(gl_FragCoord.y / (3. * uScale)))); }
        else col = mix(uKey, uInk, step(.62, fract(gl_FragCoord.y / (3. * uScale))));` : ''}
      ${mode === 'pawn' ? `
        float l = dot(n, normalize(vec3(-.7, .65, .35)));
        col = l < -.25 ? uKey : mix(uPaper, uKey, dots(clamp(.62 - l, 0., .8), 3.2));` : ''}
      if (hash(floor(gl_FragCoord.xy / (1.3 * uScale))) > .996) col = uPaper;
      gl_FragColor = vec4(col, 1.);
      #include <colorspace_fragment>
    }`,
})

function keyline(outline: Point[], y: number, color: string, width: number) {
  const geometry = new LineSegmentsGeometry()
  geometry.setPositions(outline.flatMap(([x, z], i) => {
    const [nx, nz] = outline[(i + 1) % outline.length]
    return [x, y, z, nx, y, nz]
  }))
  return new LineSegments2(geometry, new LineMaterial({ color, linewidth: width }))
}

const starPoints = () => Array.from({ length: 24 }, (_, i): Point => {
  const radius = i % 2 ? 0.42 : 0.58
  return [radius * Math.cos((i / 24) * Math.PI * 2), radius * Math.sin((i / 24) * Math.PI * 2)]
})

function starGeometry() {
  const geometry = new ShapeGeometry(shapeOf(starPoints()))
  geometry.rotateX(-Math.PI / 2)
  return geometry
}

const silhouettes = PLAYERS.map((_, p) =>
  new ShapeGeometry(new Shape(emblemOutline(p).map(([x, y]) => ({ x: x * 0.95, y: y * 0.95 })) as never)))

// A cut-out of the emblem facing the camera, with its key ink shadow out of register.
function standee() {
  const group = new Group()
  const front = new Mesh(silhouettes[0], new MeshBasicMaterial({ color: PAPER }))
  const back = new Mesh(silhouettes[0], new MeshBasicMaterial({ color: KEY }))
  back.position.set(0.09, -0.02, -0.03)
  group.add(front, back)
  group.rotation.x = -0.75
  const dress = (player: number) => {
    front.geometry = back.geometry = silhouettes[player]
    const dark = INKS[player][0] === KEY
    front.material.color.set(INKS[player][2] === KEY ? KEY : PAPER)
    back.material.color.set(dark ? RED : INKS[player][2] === KEY ? RED : KEY)
  }
  return { group, dress }
}

function numeral() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.magFilter = NearestFilter
  const geometry = new PlaneGeometry(0.95, 1.2)
  geometry.rotateX(-Math.PI / 2)
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }))
  const write = (value: number, color: string) => {
    const pen = canvas.getContext('2d')!
    pen.clearRect(0, 0, 128, 128)
    pen.font = '900 104px "Archivo Variable"'
    pen.fontStretch = 'extra-condensed'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillStyle = color
    pen.fillText(String(value), 64, 70)
    texture.needsUpdate = true
  }
  return { mesh, write }
}

function buildBoard(stage: Stage) {
  const { scene } = stage
  regions.forEach((region) => {
    const geometry = new ShapeGeometry(shapeOf(region.outline))
    geometry.rotateX(-Math.PI / 2)
    const shadow = new Mesh(geometry, ink('hatch'))
    ;(shadow.material as ShaderMaterial).uniforms.uInk.value.set('#2a56d6')
    shadow.position.set(0.24, 0, 0.42)
    scene.add(shadow)
  })
  seaRoutes.forEach((route) => {
    if (route.length < 2) return
    scene.add(keyline([route[0], route[route.length - 1]], 0.02, RED, 3))
  })
  return territories.map((territory) => {
    const group = new Group()
    const geometry = new ExtrudeGeometry(shapeOf(territory.outline), { depth: HEIGHT, bevelEnabled: false })
    geometry.rotateX(-Math.PI / 2)
    const plate = new Mesh(geometry, ink('plate'))
    plate.userData.id = territory.id
    stage.pickable.push(plate)

    // The key ink is deliberately printed slightly out of register.
    const line = keyline(territory.outline, HEIGHT + 0.01, KEY, 1.8)
    line.position.set(0.045, 0, -0.03)
    const halo = keyline(territory.outline, HEIGHT + 0.03, PAPER, 5)
    const [x, z] = territory.center
    const pawn = standee()
    pawn.group.position.set(x - 0.34, HEIGHT, z + 0.36)
    const capital = new Mesh(starGeometry(), new MeshBasicMaterial({ color: '#ffcb05' }))
    capital.position.set(x - 0.34, HEIGHT + 0.015, z + 0.1)
    capital.visible = game.capitals.includes(territory.id)
    const capitalLine = keyline(starPoints(), 0.005, KEY, 1.6)
    capital.add(capitalLine)
    const label = numeral()
    label.mesh.position.set(x + 0.37, HEIGHT + 0.02, z + 0.08)
    group.add(plate, line, halo, pawn.group, capital, label.mesh)
    scene.add(group)
    return { territory, group, plate, halo, pawn, label, lift: 0 }
  })
}

const percent = (chance: number) => `${Math.round(chance * 100)}`

function panel() {
  const { selected, target, armies, owner, roll, message, round } = game
  const rolled = roll ? `<p class="roll">${roll.attack.map((v) => `<i>${v}</i>`).join('')}<s></s>${roll.defense.map((v) => `<i class="d">${v}</i>`).join('')}</p>` : ''
  if (selected !== null && target !== null) {
    const chance = winChance(armies[selected], armies[target])
    const [bg, , text] = INKS[owner[target]]
    return `<div class="split" style="--w:${Math.min(74, Math.max(30, chance * 100))}%;--d:${bg};--dt:${text}">
        <div class="att"><strong>${percent(chance)}<sup>%</sup></strong><span>${territories[selected].name}<b>${armies[selected]}</b></span></div>
        <div class="def">${rolled}<span>${territories[target].name}<b>${armies[target]}</b></span></div></div>
      <div class="slabs"><button data-act="assault">Assaut</button><button class="hot" data-act="total">Assaut total</button></div>`
  }
  const title = message ?? (selected === null ? 'À toi' : territories[selected].name)
  const hint = selected === null ? 'Touche un territoire rouge.' : 'Touche une cible voisine.'
  return `<div class="call"><strong>${round}<sup>/${ROUND_MAX}</sup></strong><div>${rolled}<h1 class="${title.length > 14 ? 'long' : ''}">${title}</h1><p>${hint}</p></div></div>
    <div class="slabs"><button data-act="decrees">Décrets ×3</button><button data-act="${selected === null ? 'end' : 'cancel'}">${selected === null ? 'Fin du tour' : 'Annuler'}</button></div>`
}

const decrees = [0, 1, 5].map((p, i) => `<div class="decree">${emblem(p)}<b>${['Port', 'Forge', 'Phare'][i]}</b></div>`).join('')

const swatch = ([fill, dot]: [string, string, string]) =>
  fill === dot ? fill : `radial-gradient(circle, ${dot} 18%, transparent 21%) 0 100% / 6px 6px, ${fill}`

export async function mount(app: HTMLElement): Promise<Variant> {
  await document.fonts.load('900 40px "Archivo Variable"', '0123456789')
  app.innerHTML = `<ol class="bars"></ol><div class="board"></div><div class="decrees"></div><section class="block"></section>`
  const find = (selector: string) => app.querySelector<HTMLElement>(selector)!
  const board = new Stage(find('.board'), { perspective: false, tilt: 0.62 })
  const pieces = buildBoard(board)
  board.onFrame = (time) => pieces.forEach((piece) => {
    piece.group.position.y += (piece.lift - piece.group.position.y) * 0.3
    piece.halo.material.color.set(Math.floor(time * 3) % 2 && game.target === null ? PAPER : KEY)
  })

  return {
    board,
    update() {
      const { selected, target, owner, armies } = game
      const targets = selected === null ? [] : targetsOf(selected)
      pieces.forEach((piece) => {
        const { id } = piece.territory
        const [fill, dot, text] = INKS[owner[id]]
        const live = id === selected || (target === null ? targets.includes(id) : id === target)
        const { uniforms } = piece.plate.material as ShaderMaterial
        uniforms.uInk.value.set(fill)
        uniforms.uDot.value.set(dot)
        uniforms.uFade.value = selected !== null && !live ? 1 : 0
        piece.halo.visible = live && id !== selected
        piece.lift = id === selected ? 0.5 : 0
        piece.pawn.dress(owner[id])
        piece.pawn.group.scale.setScalar(armies[id] >= 10 ? 1 : armies[id] >= 5 ? 0.84 : 0.68)
        piece.label.write(armies[id], selected !== null && !live ? KEY : text)
      })
      board.frame(selected === null ? null : target === null ? [selected, ...targets] : [selected, target])
      find('.bars').innerHTML = PLAYERS.map((name, p) => {
        const { score, territories: held, armies: total } = statsOf(p)
        return `<li style="flex-grow:${held};--ink:${INKS[p][2]};--fill:${INKS[p][0]};background:${swatch(INKS[p])}" class="${p === 0 ? 'active' : ''}">
          ${emblem(p)}<b>${score}</b><span>${name}</span><small>${held} territoires, ${total} armées</small></li>`
      }).join('')
      find('.decrees').innerHTML = decrees
      find('.decrees').classList.toggle('open', game.decreesOpen)
      find('.block').innerHTML = panel()
    },
  }
}
