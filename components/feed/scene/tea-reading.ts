// R44 (direction 04 amendment 16, sections 2 to 4 and 6): the tea view's words as landings. A passage is a handful of landings, each the words a
// leaf's flecks wrote where the wind left it: on the cup's wall, on the slate, on the kettle's belly. A breath from the lens carries the leaves whole and
// the letters grain by grain to the next passage, and the in-draught flies the same path back. A flight is a function of how far it has gone and of
// nothing else, so a turn in mid-flight runs the same path the other way from where it is. The faces are the site's own, drawn only once the document
// has them. Every tone grades between two tokens of inks.ts.
import * as THREE from 'three'
import { PROFILE } from '@/lib/portfolio/profile'
import { INK_DARK, INK_LIGHT, rgb } from './inks'
import { TOP_Y } from './path'
import { CUP, POT, TRAY } from './tea'
import type { V3 } from './shots'

export type ReadingLayer = 0 | 1 | 2 | 3
const base = TOP_Y + TRAY.h
const RAD = Math.PI / 180
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t) }
const mix = THREE.MathUtils.lerp
/** a tone `t` of the way from one token to another (sRGB, as the tokens are written) */
const grade = (from: string, to: string, t: number) => { const [a, b] = [rgb(from), rgb(to)]; return new THREE.Color().setRGB(mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), THREE.SRGBColorSpace) }

/**
 * The vessels' walls in section, mm (radius, height over the tray). Every wall is read through `wall` and nowhere else: the lathes, the tea's disc, the
 * landings and the leaves' rests all ask it, so a vessel's form can change here and the landings follow without a second layout.
 */
const VESSEL = {
  cup: { at: CUP, section: [[27.9, 0], [29.45, 4.65], [40.3, 34.1], [46.5, 56.1875]] },
  pot: { at: POT, section: [[62, 0], [86.8, 15.5], [96.875, 46.5], [93, 77.5], [77.5, 105.4], [52.7, 124]] },
}
type Vessel = keyof typeof VESSEL
export function wall(vessel: Vessel, height: number) {
  const stations = VESSEL[vessel].section
  for (let i = 1; i < stations.length; i++) {
    const [r, h] = stations[i], [pr, ph] = stations[i - 1]
    if (height <= h) return mix(pr, r, clamp((height - ph) / (h - ph)))
  }
  return stations[stations.length - 1][0]
}

/**
 * One pose a passage (amendment 16 section 2), in the lathed vessels' own mm: where the lens looks, its pitch, and the mm the frame's 1080u hold there.
 * CUP 36 degrees with the lip 612u wide and left of centre; TRAY 68 degrees over the free slate, the cup's mouth whole at the left; POT 14 degrees, the
 * kettle whole and its body 748u wide; the drain and MAIN's leaves keep the pile's pose as built.
 */
export function readingPose(layer: ReadingLayer | 'pile'): { c: V3; t: V3; fov: number } {
  const views = [
    { at: [762, base + 30, 205], pitch: 36, span: 164 },
    { at: [786, base + 1, 191], pitch: 68, span: 165 },
    { at: [796, base + 92, 150], pitch: 14, span: 280 },
    { at: [679, base + 23, 205], pitch: 46, span: 149 },
  ]
  const { at, pitch, span } = layer === 'pile' ? { at: [657, base + 19, 200], pitch: 32, span: 157 } : views[layer]
  const p = pitch * RAD, fov = 27
  const d = span / (2 * Math.tan((fov / 2) * RAD))
  return { c: [at[0], at[1] + d * Math.sin(p), at[2] + d * Math.cos(p)], t: [at[0], at[1], at[2]], fov }
}
/** a passage's own lens on a 1920 by 1080u frame: the sizes and the stagger are solved on it, so they are the same u at every aspect */
function lensOf(layer: 0 | 1 | 2) {
  const { c, t, fov } = readingPose(layer)
  const camera = new THREE.PerspectiveCamera(fov, 16 / 9, 10, 4000)
  camera.position.set(...c); camera.lookAt(...t); camera.updateMatrixWorld()
  const v = new THREE.Vector3()
  return { layer, at: c, u: (p: V3): [number, number] => { v.set(...p).project(camera); return [960 + 960 * v.x, 540 - 540 * v.y] } }
}

// -- the faces (section 4) -------------------------------------------------------------------------------------------------------------------------

const SANS = "'autarchist-vf'"
const proofs = new Map<string, { settled: boolean; proved: boolean; wait: Promise<boolean> }>()
/**
 * The reading's faces, asked of the document: Autarchist at 400, 450 and 500 and ZCOOL XiaoWei (`han`: the document's own family list for it; its first
 * name is the face). A face is proved, not trusted: the document must say it has it for these very words, and the words set in it must not be as wide as
 * the same words in the fallback. `settled`: proved, or four seconds gone (the desk is not held longer for a face); the words are drawn when it is proved.
 */
export function readingFaces(han: string | undefined) {
  const family = (han ?? '').split(',')[0].trim()
  const made = proofs.get(family)
  if (made) return made
  const latin = [PROFILE.name, PROFILE.targetRole, ...PROFILE.capabilities, ...(PROFILE.about ?? [])].join(' ')
  const asks: [string, string][] = [[`400 64px ${SANS}`, latin], [`450 64px ${SANS}`, latin], [`500 64px ${SANS}`, latin]]
  if (family) asks.push([`400 64px ${family}`, PROFILE.chineseName])
  const pen = document.createElement('canvas').getContext('2d')!
  const wide = (font: string, text: string) => { pen.font = font; return pen.measureText(text).width }
  const proved = () => asks.every(([font, text]) => document.fonts.check(font, text) && Math.abs(wide(`${font}, monospace`, text) - wide(font.replace(/px .*/, 'px monospace'), text)) > .25)
  // (a stylesheet still on its way has no face to load yet: asked again every half second, for twenty)
  const ask = (left: number): Promise<boolean> => Promise.all(asks.map(([font, text]) => document.fonts.load(font, text))).then(() => true, () => true)
    .then(() => proved() || (left > 0 && new Promise<boolean>(done => window.setTimeout(() => done(ask(left - 1)), 500))))
  const state = { settled: false, proved: false, wait: Promise.resolve(false) }
  state.wait = ask(40).then(ok => { state.proved = ok; state.settled = true; return ok })
  window.setTimeout(() => { state.settled = true }, 4000)
  proofs.set(family, state)
  return state
}

// -- the landings (section 2) ----------------------------------------------------------------------------------------------------------------------

type Kind = 'han' | 'name' | 'call' | 'body'
/** the sizes as the frame renders them, u: how tall (the name's capitals, the others' x-height, the column's em), the most characters a line, the leading in em */
const SIZE: Record<Kind, { tall: number; chars: number; lead: number }> = {
  han: { tall: 30, chars: Infinity, lead: 1.06 },
  name: { tall: 66, chars: Infinity, lead: 1 },
  call: { tall: 21, chars: 18, lead: 1.2 },
  body: { tall: 15.5, chars: 34, lead: 1.26 },
}
/** the smallest x-height, u (14 px at 1920 by 1080 and 10 px at 1366 by 768, which is 0.711 of it); each later line starts this far downwind of the one above, u */
const FLOOR = 14.5, STAGGER = 34
/** how far the letters stand off a surface, mm */
const LIFT = .8
/**
 * A landing: its fact, its size, the surface it lies on and where: on the slate x and z of its first line's top left, mm, and its `turn` in degrees; on a
 * wall the height of that corner over the tray and its place across the wall as the lens sees it, mm from the vessel's axis (the column: degrees round the
 * wall from the lens's side). `fit`: the widest it may be, mm (the name on the cup as built). `leaf`: the leaf that heads it.
 */
type Spec = { key: string; text: string; kind: Kind; weight: number; on: Vessel | 'slate'; at: [number, number]; turn?: number; fit?: number; leaf?: number }
type Slot = Pick<Spec, 'on' | 'at' | 'turn' | 'leaf'>
const sentences = (i: number) => (PROFILE.about?.[i] ?? '').split(/(?<=[.!?])\s+/).filter(Boolean)
/** an about paragraph, a landing a sentence (45 characters or fewer: a call); more sentences than places: the last place takes the rest */
const told = (i: number, slots: Slot[]): Spec[] => {
  const all = sentences(i), texts = all.slice(0, slots.length)
  if (all.length > slots.length) texts[slots.length - 1] = all.slice(slots.length - 1).join(' ')
  return texts.map((text, n) => ({ key: `profile.about.${i}`, text, kind: text.length <= 45 ? 'call' : 'body', weight: text.length <= 45 ? 450 : 400, ...slots[n] }))
}
/** the capabilities, fanned along the kettle's foot */
const FAN: Slot[] = [{ on: 'slate', at: [749.7, 200.7], turn: -8 }, { on: 'slate', at: [813.4, 205.3], turn: -3 }, { on: 'slate', at: [854.2, 213.1], turn: 4 }, { on: 'slate', at: [863, 198.5], turn: 8 }]
const passages = (): Spec[][] => [
  [
    { key: 'profile.chineseName', text: PROFILE.chineseName, kind: 'han', weight: 400, on: 'cup', at: [-36, 50] },
    { key: 'profile.name', text: PROFILE.name, kind: 'name', weight: 500, on: 'cup', at: [-18.5, 41], fit: 49 },
    { key: 'profile.targetRole', text: PROFILE.targetRole, kind: 'call', weight: 400, on: 'slate', at: [772, 224.5], leaf: 1 },
    ...told(0, [{ on: 'slate', at: [762.5, 186], leaf: 2 }]),
  ],
  [
    ...PROFILE.capabilities.map((text, i): Spec => ({ key: `profile.capabilities.${i}`, text, kind: 'call', weight: 450, ...FAN[i % FAN.length], leaf: i })),
    ...told(1, [{ on: 'slate', at: [760.4, 227], turn: -2, leaf: 4 }, { on: 'slate', at: [820.3, 226.7], turn: 2, leaf: 5 }]),
  ],
  told(2, [{ on: 'pot', at: [-58, 104] }, { on: 'pot', at: [-10, 65] }]),
]
const LID: Rest = [POT.x - 12, 142.3, POT.z + 22, .4, 5]
/** where a leaf lies in a passage: x, height over the tray (under 0: afloat on the tea), z, yaw, and its turn in the landing order; a leaf not named is on the pile */
type Rest = [number, number, number, number, number]
const LEAVES: Record<number, Rest>[] = [
  { 0: [CUP.x + 10, -1, CUP.z - 6, .6, 0], 1: [761.5, 1.2, 230, .4, 2], 2: [752.5, 1.2, 190.5, -.3, 3] },
  { 0: [746.7, 1.2, 192, -.2, 0], 1: [808.8, 1.2, 208.7, 1, 1], 2: [850, 1.2, 216.3, .9, 2], 3: [860, 1.2, 202.1, 1.2, 3], 4: [754.6, 1.2, 230.2, 1.1, 4], 5: [815.5, 1.2, 230.4, 1, 5], 6: LID },
  { 0: [POT.x - 91, 85, POT.z + 3, 1.1, 0], 1: [764, 1.2, 207, .9, .2], 2: [792, 1.2, 228, -.4, .4], 3: [830, 1.2, 239, .2, .6], 4: [864, 1.2, 226, -.7, .8], 5: [893, 1.2, 207, .5, 1], 6: LID, 7: [776, 1.2, 240, 1.3, .5], 8: [848, 1.2, 213, -.2, .9] },
]

/** `text` in the fewest lines of `most` characters or fewer, broken at spaces only, the longest line as short as it can be (so the last is no stub) */
function breakLines(text: string, most: number): string[] {
  const words = text.split(' ')
  let best: string[] = [text], cost = Infinity
  const walk = (from: number, lines: string[]) => {
    if (cost < Infinity && lines.length > best.length) return
    if (from === words.length) {
      const c = lines.length * 1e4 + Math.max(...lines.map(l => l.length)) * 10 - lines[lines.length - 1].length * .01
      if (c < cost) { cost = c; best = lines }
      return
    }
    let line = ''
    for (let to = from; to < words.length; to++) {
      line = line ? line + ' ' + words[to] : words[to]
      if (line.length > most && to > from) break
      walk(to + 1, [...lines, line])
    }
  }
  walk(0, [])
  return best
}

/** One landing lettered: its lines, its canvas and the surface under it. Called only with the faces proved. */
function inscribe(spec: Spec, lens: ReturnType<typeof lensOf>, han: string) {
  const size = SIZE[spec.kind], column = spec.kind === 'han', family = column ? han : SANS
  const pen = document.createElement('canvas').getContext('2d')!
  pen.font = `${spec.weight} 100px ${family}`
  const m = (s: string) => pen.measureText(s)
  const lines = column ? [spec.text] : breakLines(spec.text, size.chars)
  const rows = column ? [...spec.text] : lines
  // em shares: what `tall` measures, the ascent over a line, the descent under it, each row's width
  const of = column ? 1 : m(spec.kind === 'name' ? 'H' : 'x').actualBoundingBoxAscent / 100
  const asc = Math.max(...rows.map(r => m(r).actualBoundingBoxAscent)) / 100, desc = Math.max(...rows.map(r => m(r).actualBoundingBoxDescent)) / 100
  const widths = rows.map(r => m(r).width / 100), xh = column ? 1 : m('x').actualBoundingBoxAscent / 100
  const [a0, a1] = spec.at
  let P: (x: number, y: number) => V3
  if (spec.on === 'slate') {
    const [c, s] = [Math.cos((spec.turn ?? 0) * RAD), Math.sin((spec.turn ?? 0) * RAD)]
    P = (x, y) => [a0 + x * c + y * s, base + .94, a1 - x * s + y * c]
  } else {
    const on = spec.on, axis = VESSEL[on].at
    // down the wall: a mm of the landing is a mm of its meridian. Across it the column goes round the wall; the rest are set as the lens sees them (a
    // letter keeps its width on the frame to the wall's side, where the wall turns away under it)
    const run = 1 / Math.hypot(1, wall(on, a1 + .5) - wall(on, a1 - .5))
    const toward = Math.atan2(lens.at[0] - axis.x, lens.at[2] - axis.z)
    P = (x, y) => {
      const h = a1 - y * run, r = wall(on, h) + LIFT
      const a = column ? a0 * RAD + x / r : toward + Math.asin(Math.min(.97, Math.max(-.97, (a0 + x) / r)))
      return [axis.x + r * Math.sin(a), base + h, axis.z + r * Math.cos(a)]
    }
  }
  // u a mm down the landing and along it, on the passage's own lens: the size is solved from them, so it holds as the forms change
  const far = (p: [number, number], q: [number, number]) => Math.hypot(p[0] - q[0], p[1] - q[1])
  const o = lens.u(P(0, 0)), kv = far(lens.u(P(0, 1)), o), kh = far(lens.u(P(1, 0)), o)
  const stagger = !column && rows.length > 1 ? STAGGER / kh : 0
  let em = size.tall / (of * kv)
  if (spec.fit) em = Math.min(em, (spec.fit - (rows.length - 1) * stagger) / Math.max(...widths))
  if (spec.kind === 'call' || spec.kind === 'body') em = Math.max(em, FLOOR / (of * kv))
  const left = (i: number) => (column ? 0 : i * stagger), line = (i: number) => (asc + i * size.lead) * em
  const ink = [Math.max(...rows.map((_, i) => left(i) + widths[i] * em)), line(rows.length - 1) + desc * em]
  const pad = .12 * em, box: [number, number, number, number] = [-pad, -pad, ink[0] + 2 * pad, ink[1] + 2 * pad]
  const q = Math.min(18, 2048 / box[2])
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(box[2] * q); canvas.height = Math.ceil(box[3] * q)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.font = `${spec.weight} ${em * q}px ${family}`
  ctx.fillStyle = 'white'
  rows.forEach((row, i) => ctx.fillText(row, (pad + left(i)) * q, (pad + line(i)) * q))
  const mask = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const dots: number[] = []
  for (let y = 1; y < canvas.height; y += 3)
    for (let x = 1; x < canvas.width; x += 3)
      if (mask[(y * canvas.width + x) * 4 + 3] > 144) dots.push(box[0] + x / q, box[1] + y / q)
  const geometry = new THREE.PlaneGeometry(1, 1, column ? 2 : 40, 14)
  const pos = geometry.getAttribute('position'), uv = geometry.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, ...P(box[0] + uv.getX(i) * box[2], box[1] + (1 - uv.getY(i)) * box[3]))
  geometry.computeBoundingSphere()
  // where its words begin to fill: at its leaf (on the slate, where a leaf can lie), or at its own first letter
  const leaf = spec.leaf === undefined ? undefined : LEAVES[lens.layer][spec.leaf]
  let root: [number, number] = [0, asc * em / 2]
  if (leaf && spec.on === 'slate') {
    const [c, s] = [Math.cos((spec.turn ?? 0) * RAD), Math.sin((spec.turn ?? 0) * RAD)], [dx, dz] = [leaf[0] - a0, leaf[2] - a1]
    root = [dx * c - dz * s, dx * s + dz * c]
  }
  const reach = Math.max(...[[0, 0], [ink[0], 0], [ink[0], ink[1]], [0, ink[1]]].map(([x, y]) => Math.hypot(x - root[0], y - root[1])))
  return {
    spec, lines, canvas, box, dots, geometry, P, root, reach, grain: 2.2 / kh,
    /** the ink's four corners and an x-height at the first line's start (the column: its em), mm in the room */
    corners: [P(0, 0), P(ink[0], 0), P(ink[0], ink[1]), P(0, ink[1])], tall: [P(0, asc * em), P(0, (asc - xh) * em)] as [V3, V3],
  }
}

function dryLeaf(seed: number, shades: THREE.Color[]) {
  const vertices: number[] = [], colors: number[] = []
  const point = (t: number, side: number): V3 => {
    const width = (Math.sin(Math.PI * t) ** .82) * (1 + .15 * Math.sin(t * 24 + seed))
    return [(t - .5) * 15, .38 + 1.9 * t * t + .43 * Math.sin(t * 9 + seed) + Math.abs(side) * width * (1.1 + .6 * Math.sin(t * 10 + side * seed)), 1.4 * Math.sin(t * 4 + seed) + side * width * 2.55]
  }
  function tri(a: V3, b: V3, c: V3, color: number) {
    vertices.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) colors.push(...shades[color].toArray())
  }
  for (let i = 0; i < 12; i++) {
    const a = i / 12, b = (i + 1) / 12
    for (const s of [-1, 1]) {
      const p = point(a, 0), q = point(b, 0), l = point(a, s), r = point(b, s)
      const color = s > 0 ? (i % 4 === 0 ? 3 : 1) : (i % 5 === 0 ? 2 : 0)
      tri(p, l, q, color); tri(q, l, r, color)
    }
    const p = point(a, 0), q = point(b, 0)
    tri([p[0], p[1] + .08, p[2] - .13], [p[0], p[1] + .08, p[2] + .14], [q[0], q[1] + .08, q[2]], 2)
  }
  const stem = point(0, 0)
  tri([stem[0] - 2, .26, stem[2] - .35], [stem[0] + 1, stem[1] + .1, stem[2] + .3], [stem[0] + 1, stem[1] + .1, stem[2] - .32], 4)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  return geo
}

const FLECKS = 4608
const TRAVELLERS = 9
/** the layer the landings stand on beside the scene's own: `letters` draws that layer alone */
const LETTERS = 1
/**
 * `han`: the document's family list for ZCOOL XiaoWei; `changed`: called when the reading has changed by itself (its faces proved after it was built) and
 * wants a frame.
 */
export function buildTeaReading(dark: boolean, potGroup: THREE.Group, han?: string, changed: () => void = () => {}) {
  const pal = dark ? INK_DARK : INK_LIGHT
  const scene = new THREE.Scene()
  const resources: { dispose(): void }[] = []
  let gone = false
  function keep<T extends { dispose(): void }>(resource: T): T { resources.push(resource); return resource }
  const basic = (parameters: THREE.MeshBasicMaterialParameters) => keep(new THREE.MeshBasicMaterial({ ...parameters, toneMapped: false }))
  function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = scene) {
    const item = new THREE.Mesh(keep(geometry), material)
    parent.add(item)
    return item
  }
  // This last, full-resolution world pass preserves fine type. Depth-only copies
  // of the physical carriers occlude travelling matter behind the pot and tray.
  potGroup.updateWorldMatrix(true, true)
  const depth = basic({ colorWrite: false, side: THREE.DoubleSide })
  const proxies: [THREE.Mesh, THREE.Object3D][] = []
  potGroup.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return
    const proxy = new THREE.Mesh(obj.geometry, depth)
    proxy.matrixAutoUpdate = false; proxy.matrix.copy(obj.matrixWorld)
    proxy.renderOrder = -5; scene.add(proxy); proxies.push([proxy, obj])
  })
  const tray = mesh(new THREE.BoxGeometry(275, TRAY.h, 220), depth)
  tray.position.set(787.5, base - TRAY.h / 2, 140); tray.renderOrder = -5
  const detailVertex = `varying vec3 local; void main() {
    local=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
  // A honed slate surface with its bevel, a perimeter drainage groove and
  // contact shade. All three objects share the physical top of this tray.
  // (R44: under words it is dark stone in both themes, between night's topShade and its top, by `stone`: 0 the tray as MAIN and the plates have it)
  const slate = keep(new THREE.ShaderMaterial({
    vertexShader: detailVertex,
    uniforms: {
      low: { value: dark ? grade(pal.topShade, pal.top, .6) : grade(pal.ink, pal.topShade, .45) }, high: { value: dark ? grade(pal.top, pal.row, 1) : grade(pal.ink, pal.topShade, .72) },
      deepLow: { value: grade(INK_DARK.topShade, INK_DARK.top, 0) }, deepHigh: { value: grade(INK_DARK.topShade, INK_DARK.top, .6) }, stone: { value: 0 },
    },
    fragmentShader: `varying vec3 local; uniform vec3 low,high,deepLow,deepHigh; uniform float stone;
      void main(){vec2 q=local.xz;vec2 e=vec2(137.5,110.)-abs(q);
      float edge=min(e.x,e.y);float soft=.45+.24*q.x/137.5-.16*q.y/110.;
      float grain=fract(sin(dot(floor(q*10.),vec2(12.9898,78.233)))*43758.5453);
      vec3 lit=mix(high,deepHigh,stone);
      vec3 col=mix(mix(low,deepLow,stone),lit,soft+(grain-.5)*.055);
      float cup=length((q-vec2(-87.5,62.))/vec2(36.,34.));
      float pot=length((q-vec2(34.5,-22.))/vec2(81.,74.));
      col*=.78+.22*smoothstep(.86,1.40,min(cup,pot));
      col*=.72+.28*smoothstep(.09,.56,abs(edge-2.35));
      col+=lit*.15*(1.-smoothstep(.12,.61,abs(edge-3.05)));
      col*=.75+.25*smoothstep(0.,1.15,edge);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      }`,
  }))
  const slateTop = mesh(new THREE.PlaneGeometry(275, 220).rotateX(-Math.PI / 2), slate)
  slateTop.position.set(787.5, base + .24, 140); slateTop.renderOrder = -2
  const cup = new THREE.Group()
  scene.add(cup); cup.position.set(CUP.x, base, CUP.z)
  const lathe = (points: number[][]) => new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), 96)
  function glaze(stations: number[][], inner: boolean) {
    const geo = lathe(stations), pos = geo.getAttribute('position'), colors: number[] = []
    // celadon between the tokens tea.ts names: by night out of `glass`, by day `row` over `topShade`
    const light = dark ? grade(pal.glass, pal.sheet, .8) : grade(pal.row, pal.sheet, 0)
    // (the shade side by night a third of the way to sheet: the theme's ink holds 7:1 on the whole lettered wall)
    const shade = dark ? grade(pal.glass, pal.sheet, .34) : grade(pal.topShade, pal.row, 0)
    for (let i = 0; i < pos.count; i++) {
      const angle = Math.atan2(pos.getX(i), pos.getZ(i)), h = pos.getY(i)
      const l = clamp(.44 + (inner ? -.38 : .38) * Math.cos(angle + .7) + .16 * h / 56)
      colors.push(...shade.clone().lerp(light, l).toArray())
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    return mesh(geo, basic({ vertexColors: true, side: THREE.DoubleSide }), cup)
  }
  glaze(VESSEL.cup.section, false)
  const inside = keep(new THREE.ShaderMaterial({
    side: THREE.DoubleSide, vertexShader: detailVertex,
    uniforms: { baseTone: { value: dark ? grade(pal.glass, pal.sheet, .2) : grade(pal.topShade, pal.ink, .2) }, lip: { value: dark ? grade(pal.glass, pal.sheet, .85) : grade(pal.row, pal.sheet, .3) } },
    fragmentShader: `varying vec3 local;uniform vec3 baseTone,lip;
      void main(){float r=length(local.xz),h=local.y;
      float wall=smoothstep(5.,55.,h),direction=dot(local.xz/max(1.,r),vec2(-.48,-.72));
      float light=.15+.56*wall+.20*(.5+.5*direction)*(.4+.6*wall);
      light+=.21*(1.-smoothstep(12.,23.,r));
      light-=.12*exp(-.13*pow(r-23.,2.))*(1.-smoothstep(5.,11.,h));
      light+=.13*smoothstep(54.,56.5,h);
      vec3 col=mix(baseTone,lip,clamp(light,0.,1.));
      col*=1.-.038*exp(-8.*abs(r-17.5))*(1.-smoothstep(5.,11.,h));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      }`,
  }))
  mesh(lathe([[46.5, 56.1875], [46.1, 56.75], [44.5, 56.65], [43.8, 55.4], [37.5, 34.1], [26.1, 7.5], [21.8, 5], [0, 5]]), inside, cup)
  const foot = mesh(lathe([[27.7, .15], [28.4, .7], [28.6, 2.4], [28.4, 3]]), basic({ color: dark ? grade(pal.row, pal.glass, 0) : grade(pal.topShade, pal.ink, .27), side: THREE.DoubleSide }), cup)
  foot.renderOrder = 1
  const waterMaterial = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { edge: { value: dark ? grade(pal.glass, pal.topShade, .2) : grade(pal.topShade, pal.jade, .15) }, centre: { value: dark ? grade(pal.glass, pal.sheet, .5) : grade(pal.bed, pal.jade, .2) }, breath: { value: 0 } },
    vertexShader: 'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    // (`breath`: the visitor's blow, one ripple from the near lip to the far one)
    fragmentShader: `varying vec2 st; uniform vec3 edge,centre; uniform float breath;
      void main(){vec2 p=st*2.-1.;float r=length(p);
      vec3 col=mix(centre,edge,smoothstep(.22,1.,r)*.7+.16*(p.y+.5));
      col+=vec3(.075)*smoothstep(.953,.98,r)*(1.-smoothstep(.985,1.,r));
      col+=vec3(.12)*exp(-25.*abs(p.y-.54+.12*p.x+.10*p.x*p.x))*(1.-smoothstep(.34,.88,abs(p.x)));
      col+=vec3(.10)*step(.001,breath)*step(breath,.999)*step(abs(p.y+1.-2.*breath+.18*p.x*p.x),.045)*(1.-smoothstep(.8,.96,r));
      gl_FragColor=vec4(col,.78+.16*smoothstep(.63,1.,r));
      #include <colorspace_fragment>
      }`,
  }))
  const liquid = mesh(new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2), waterMaterial, cup)
  function level(fill: number) {
    liquid.visible = fill > .002
    const h = 6 + 46 * clamp(fill), r = wall('cup', h) - 2.55
    liquid.position.y = h; liquid.scale.set(r, 1, r)
  }
  level(1)

  // -- the landings: a canvas and a patch of its surface each, laid and lifted grain by grain (a grain is there or it is not: no letter is ever faded)
  const letterVertex = `varying vec2 st; varying vec2 mm; varying float wx; uniform vec4 box;
      void main(){st=uv;mm=box.xy+vec2(uv.x,1.-uv.y)*box.zw;
      vec4 world=modelMatrix*vec4(position,1.);wx=world.x;
      gl_Position=projectionMatrix*viewMatrix*world;}`
  // gate: x 0 the wind's front across the passage, 1 outward from the landing's leaf; y how far that front has come; z +1 what it has not reached
  // stands, -1 what it has reached is laid; w the wind's front read from the downwind side. `fade` is the theme's drawing alone (`letters`).
  const letterFragment = `varying vec2 st; varying vec2 mm; varying float wx;
      uniform sampler2D map; uniform vec3 tint,root; uniform float fade,grain; uniform vec4 gate; uniform vec2 span;
      void main(){
      float f=gate.x<.5?clamp((wx-span.x)*span.y,0.,1.):clamp(length(mm-root.xy)*root.z,0.,1.);
      if(gate.w>.5)f=1.-f;
      float h=fract(sin(dot(floor(mm/grain),vec2(12.9898,78.233)))*43758.5453);
      float j=gate.x<.5?.1:.2;
      if((f*(1.-j)+j*h-gate.y)*gate.z<=0.)discard;
      float a=texture2D(map,st).a*fade;
      if(a<.004)discard;
      gl_FragColor=vec4(tint,a);
      #include <colorspace_fragment>
      }`
  /** on celadon and on the kettle by day the theme's ink; on slate and on the kettle by night its sheet */
  const inkOn = (on: Spec['on']) => on === 'cup' || (on === 'pot' && !dark)
  type Stand = ReturnType<typeof inscribe> & { body: THREE.Mesh; material: THREE.ShaderMaterial; deep: boolean; hex: THREE.Color }
  const stands: Stand[][] = [[], [], []]
  /** a passage's reach along the wind (the room's x): where its lift front starts and how far it runs */
  const reach: [number, number][] = [[0, 1], [0, 1], [0, 1]]
  let randomState = 44817
  const rnd = () => { randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0; return randomState / 4294967296 }
  // leaf tones out of jadeDeep, row and ink (no olive or brown: those are outside the palette)
  const leafShade = grade(pal.jadeDeep, pal.ink, .4)
  const leafPaint = basic({ vertexColors: true, side: THREE.DoubleSide })
  const shadowPaint = basic({ color: grade(pal.ink, pal.topShade, dark ? .1 : .5), transparent: true, opacity: .45, depthWrite: false })
  const shadowGeo = keep(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2))
  const shades = [grade(pal.jadeDeep, pal.ink, 0), leafShade, grade(pal.row, pal.jadeDeep, .1), grade(pal.jadeDeep, pal.row, .35), grade(pal.ink, pal.jadeDeep, .15)]
  const leaves = Array.from({ length: TRAVELLERS }, (_, i) => {
    const angle = rnd() * Math.PI * 2, distance = Math.sqrt(rnd()) * (i % 6 === 0 ? 21 : 14)
    const x = 628 + distance * Math.cos(angle), z = 194 + distance * .86 * Math.sin(angle)
    const original = new THREE.Vector3(Math.min(x, 642), TOP_Y + .6 + Math.max(0, 1 - distance / 12) * 2.8, z)
    const leaf = mesh(dryLeaf(i * .71, shades), leafPaint)
    const scale = .62 + .2 * rnd(), yaw = rnd() * Math.PI * 2
    leaf.scale.setScalar(scale)
    const shadow = new THREE.Mesh(shadowGeo, shadowPaint)
    shadow.scale.set(7.6 * scale, 1, 2.7 * scale)
    scene.add(shadow)
    return { leaf, shadow, original, scale, yaw }
  })
  /** leaf `j` at rest in a passage (3: on the pile): where, its yaw, the ground its shadow lies on (none: it is afloat or on the kettle), its turn in the landing order */
  const restOf = (layer: ReadingLayer, j: number) => {
    const r = layer < 3 ? LEAVES[layer][j] : undefined
    if (!r) return { p: [leaves[j].original.x, leaves[j].original.y, leaves[j].original.z] as V3, yaw: leaves[j].yaw, ground: TOP_Y + .22, slot: j * .3, home: true }
    return { p: [r[0], base + (r[1] < 0 ? liquid.position.y + .4 : r[1]), r[2]] as V3, yaw: r[3], ground: r[1] >= 0 && r[1] < 2 ? base + .5 : null, slot: r[4], home: false }
  }
  const targets = Array.from({ length: 4 }, () => new Float32Array(FLECKS * 3))
  /** per passage, each fleck's landing and how far from that landing's leaf its grain lies (0 at the leaf .. 1) */
  const homes = Array.from({ length: 3 }, () => ({ land: new Uint8Array(FLECKS), radial: new Float32Array(FLECKS) }))
  const scatter = new Float32Array(FLECKS * 3)
  for (let i = 0; i < FLECKS; i++) {
    const leaf = leaves[i % TRAVELLERS]
    const long = (rnd() - .5) * 13 * leaf.scale, wide = (rnd() - .5) * 3 * leaf.scale
    targets[3].set([leaf.original.x + long * Math.cos(leaf.yaw) + wide * Math.sin(leaf.yaw), leaf.original.y + rnd() * 2, leaf.original.z - long * Math.sin(leaf.yaw) + wide * Math.cos(leaf.yaw)], i * 3)
    scatter.set([rnd(), rnd(), rnd()], i * 3)
  }
  for (const layer of [0, 1, 2]) targets[layer].set(targets[3])
  /** Letter the three passages (the faces are proved): their canvases, their patches, and every fleck's grain in each. */
  function inscribeAll() {
    const family = (han ?? '').split(',')[0].trim()
    passages().forEach((specs, layer) => {
      for (const old of stands[layer]) { scene.remove(old.body); old.geometry.dispose(); old.material.uniforms.map.value.dispose(); old.material.dispose() }
      const lens = lensOf(layer as 0 | 1 | 2)
      stands[layer] = specs.filter(spec => spec.kind !== 'han' || family).map(spec => {
        const data = inscribe(spec, lens, family)
        const texture = new THREE.CanvasTexture(data.canvas)
        texture.anisotropy = 8
        const deep = inkOn(spec.on), hex = grade(deep ? pal.ink : pal.sheet, pal.sheet, 0)
        const material = new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: letterVertex, fragmentShader: letterFragment,
          uniforms: {
            map: { value: texture }, tint: { value: hex.clone() }, fade: { value: 1 }, grain: { value: data.grain }, box: { value: new THREE.Vector4(...data.box) },
            root: { value: new THREE.Vector3(data.root[0], data.root[1], 1 / data.reach) }, gate: { value: new THREE.Vector4(0, -1, 1, 0) }, span: { value: new THREE.Vector2(0, 1) },
          },
        })
        const body = new THREE.Mesh(data.geometry, material)
        body.renderOrder = 3; body.visible = false; body.layers.enable(LETTERS)
        scene.add(body)
        return { ...data, body, material, deep, hex }
      })
      const all = stands[layer]
      if (!all.length) { targets[layer].set(targets[3]); return }
      const xs = all.flatMap(s => s.corners.map(c => c[0]))
      reach[layer] = [Math.min(...xs), Math.max(...xs)]
      for (const s of all) s.material.uniforms.span.value.set(reach[layer][0], 1 / (reach[layer][1] - reach[layer][0]))
      // each fleck is a grain of one landing, the landings sharing them by their ink
      const total = all.reduce((n, s) => n + s.dots.length / 2, 0)
      let at = 0, upTo = 0
      all.forEach((s, n) => {
        upTo += s.dots.length / 2
        const end = n === all.length - 1 ? FLECKS : Math.round((upTo / total) * FLECKS)
        for (; at < end; at++) {
          const d = 2 * Math.floor(rnd() * (s.dots.length / 2)), [x, y] = [s.dots[d], s.dots[d + 1]]
          targets[layer].set(s.P(x, y), at * 3)
          homes[layer].land[at] = n
          homes[layer].radial[at] = clamp(Math.hypot(x - s.root[0], y - s.root[1]) / s.reach)
        }
      })
    })
  }
  const faces = readingFaces(han)
  let due = faces.proved
  faces.wait.then(ok => {
    if (!ok || gone || stands.some(s => s.length)) return
    due = true
    if (!travelling) { settle(restLayer); changed() }
  })

  // -- the flecks: slivers of leaf 2 to 6u long, each lying along its own way; a fleck is drawn only between the grain it left and the grain it joins
  const quad = keep(new THREE.InstancedBufferGeometry())
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3))
  quad.setIndex([0, 1, 2, 0, 2, 3])
  const instanced = (name: string, size: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(FLECKS * size), size).setUsage(THREE.DynamicDrawUsage); quad.setAttribute(name, a); return a }
  const [fleckAt, fleckToward, fleckTint, fleckSize] = [instanced('at', 3), instanced('toward', 3), instanced('tint', 3), instanced('size', 1)]
  quad.instanceCount = FLECKS
  const dustPaint = keep(new THREE.ShaderMaterial({
    depthWrite: false, side: THREE.DoubleSide,
    uniforms: { view: { value: new THREE.Vector2(1920, 1080) }, unit: { value: 1 } },
    vertexShader: `attribute vec3 at; attribute vec3 toward; attribute vec3 tint; attribute float size;
      uniform vec2 view; uniform float unit; varying vec3 tone;
      void main(){tone=tint;
      vec4 a=projectionMatrix*modelViewMatrix*vec4(at,1.);
      vec4 b=projectionMatrix*modelViewMatrix*vec4(toward,1.);
      vec2 d=(b.xy/b.w-a.xy/a.w)*view;float l=length(d);
      d=l>1e-5?d/l:vec2(1.,0.);
      vec2 off=d*position.x*size*unit+vec2(-d.y,d.x)*position.y*max(1.,.9*unit);
      a.xy+=off/view*2.*a.w;
      gl_Position=a;}`,
    fragmentShader: `varying vec3 tone;
      void main(){gl_FragColor=vec4(tone,1.);
      #include <colorspace_fragment>
      }`,
  }))
  const dust = new THREE.Mesh(quad, dustPaint)
  dust.frustumCulled = false; dust.visible = false; dust.renderOrder = 4; scene.add(dust)

  let restLayer: ReadingLayer = 3, travelling = false
  const stand = (s: Stand, on: boolean, mode = 0, front = -1, side = 1, back = 0) => { s.body.visible = on; s.material.uniforms.gate.value.set(mode, front, side, back) }
  const layLeaf = (j: number, p: V3, yaw: number, roll: number, rock: number, ground: number | null) => {
    const { leaf, shadow: shade } = leaves[j]
    leaf.position.set(...p); leaf.rotation.set(roll, yaw, rock)
    shade.visible = ground !== null; shade.position.set(p[0] + .85, ground ?? 0, p[2] + .8); shade.rotation.y = yaw
  }
  function settle(layer: ReadingLayer) {
    if (due) { due = false; inscribeAll() }
    restLayer = layer; travelling = false; dust.visible = false
    stands.forEach((all, i) => { for (const s of all) stand(s, i === layer) })
    for (let j = 0; j < TRAVELLERS; j++) { const r = restOf(layer, j); layLeaf(j, r.p, r.yaw, 0, 0, r.ground) }
    slate.uniforms.stone.value = layer === 3 ? 0 : 1
    waterMaterial.uniforms.breath.value = 0
  }
  /**
   * The flight from one passage to another (3: the pile), section 3. Downwind (a sip, the opening): the breath, 0 to 250; one lift front across the
   * standing passage from its upwind end, 150 to 650, the grains leaving their letters and the leaves rising behind it; one stream; from 900 a landing
   * every 90 to 140 ms in reading order, its leaf first (it slides and rocks once), its words filling outward from the leaf in 220. The in-draught
   * (PREVIOUS, the return, the drain) is the same path flown back: its lift front runs from the downwind end, and it is shorter. `ms`: how long it is;
   * `move(k)`: the reading `k` of the way through it (0: as it stood; 1: landed). It is a function of `k` alone.
   */
  function flight(from: ReadingLayer, to: ReadingLayer) {
    // (the drain to MAIN and back: the leaves lie on their pile throughout; the lens alone travels)
    if (from === to) return { ms: 1000, move(k: number) { settle(to); travelling = k > 0 && k < 1 } }
    const down = from === 3 || (to !== 3 && to > from)
    const n = to === 3 ? 0 : stands[to].length
    const gap = Math.min(140, Math.max(90, (down ? 310 : 250) / Math.max(1, n - 1)))
    const T = to === 3 ? { ms: 1000, lift: [60, 420], land: 620, gap: 30, lead: 0, fill: 1 }
      : down ? { ms: Math.max(1500, 900 + (n - 1) * gap + 390), lift: [150, 650], land: 900, gap, lead: 70, fill: 220 }
        : { ms: 560 + (n - 1) * gap + 370, lift: [80, 420], land: 560, gap, lead: 70, fill: 200 }
    const [A, B] = [targets[from], targets[to]]
    const span = from < 3 ? reach[from] : [0, 1]
    const along = (x: number) => { const f = clamp((x - span[0]) / (span[1] - span[0])); return down ? f : 1 - f }
    // the pile lies beyond the cup: what goes to it or comes from it rounds the cup's near side, higher
    const round = from === 3 || to === 3
    const dep = new Float32Array(FLECKS), arr = new Float32Array(FLECKS), tints = new Float32Array(FLECKS * 6)
    const hexOf = (layer: ReadingLayer, i: number) => (layer < 3 && stands[layer].length ? stands[layer][homes[layer].land[i]].hex : leafShade)
    for (let i = 0; i < FLECKS; i++) {
      const [s, t] = [scatter[i * 3], scatter[i * 3 + 1]]
      dep[i] = T.lift[0] + (T.lift[1] - T.lift[0]) * (from === 3 ? s : along(A[i * 3]) * .9 + .1 * t)
      arr[i] = to === 3 ? T.land + 280 * s : T.land + homes[to].land[i] * T.gap + T.lead + T.fill * (homes[to].radial[i] * .8 + .2 * t)
      dep[i] = Math.min(dep[i], arr[i] - 260)
      hexOf(from, i).toArray(tints, i * 6); hexOf(to, i).toArray(tints, i * 6 + 3)
    }
    const flown = Array.from({ length: TRAVELLERS }, (_, j) => {
      const [a, b] = [restOf(from, j), restOf(to, j)]
      const lifts = down ? along(a.p[0]) : .5 * along(a.p[0])
      const lands = to === 3 ? T.land + 30 * j : T.land + b.slot * T.gap
      const far = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2])
      return { a, b, still: far < .5 && Math.abs(b.p[1] - a.p[1]) < .5 && a.home === b.home, dep: Math.min(T.lift[0] + (T.lift[1] - T.lift[0]) * (a.home ? j / TRAVELLERS : lifts), lands - 320), arr: lands, way: far > 0 ? [(b.p[0] - a.p[0]) / far, (b.p[2] - a.p[2]) / far] : [1, 0] }
    })
    const at = (i: number, e: number, out: Float32Array, o: number) => {
      const j = i * 3, arc = Math.sin(Math.PI * e), [s, side, deep] = [scatter[j], scatter[j + 1] - .5, scatter[j + 2] - .5]
      out[o] = mix(A[j], B[j], e) + arc * ((round ? 0 : 9) + 12 * side)
      out[o + 1] = mix(A[j + 1], B[j + 1], e) + arc * (round ? 30 + 22 * s : 14 + 20 * s)
      out[o + 2] = mix(A[j + 2], B[j + 2], e) + arc * ((round ? 58 : -5) + 12 * deep)
    }
    return {
      ms: T.ms,
      move(k: number) {
        if (k <= 0) return settle(from)
        if (k >= 1) return settle(to)
        const t = k * T.ms
        travelling = true
        slate.uniforms.stone.value = from === 3 ? ease(k / .4) : to === 3 ? 1 - ease((k - .6) / .4) : 1
        waterMaterial.uniforms.breath.value = down && from !== 3 ? t / 250 : 0
        stands.forEach((all, layer) => all.forEach((s, order) => {
          if (layer === from) { const front = (t - T.lift[0]) / (T.lift[1] - T.lift[0]); stand(s, front < 1, 0, front, 1, down ? 0 : 1) }
          else if (layer === to) { const front = (t - T.land - order * T.gap - T.lead) / T.fill; if (front >= 1) stand(s, true); else stand(s, front > 0, 1, front, -1) }
          else stand(s, false)
        }))
        const [pos, toward, tint, size] = [fleckAt.array, fleckToward.array, fleckTint.array, fleckSize.array] as Float32Array[]
        for (let i = 0; i < FLECKS; i++) {
          const s = (t - dep[i]) / (arr[i] - dep[i])
          if (s <= 0 || s >= 1) { size[i] = 0; continue }
          const e = ease(s), j = i * 3
          at(i, e, pos, j); at(i, ease(Math.min(1, s + .02)), toward, j)
          const c = i * 6 + (e < .5 ? 0 : 3)
          tint[j] = tints[c]; tint[j + 1] = tints[c + 1]; tint[j + 2] = tints[c + 2]
          size[i] = 2 + 4 * scatter[j + 2]
        }
        for (const a of [fleckAt, fleckToward, fleckTint, fleckSize]) a.needsUpdate = true
        dust.visible = true
        flown.forEach(({ a, b, still, dep, arr, way }, j) => {
          const s = (t - dep) / (arr - dep)
          if (still || s <= 0) return layLeaf(j, a.p, a.yaw, 0, 0, a.ground)
          if (s >= 1) {
            // it has touched: it slides the last of its way and rocks once
            const q = clamp((t - arr) / 160), back = 1.8 * (1 - ease(q))
            return layLeaf(j, [b.p[0] - way[0] * back, b.p[1], b.p[2] - way[1] * back], b.yaw, 0, .3 * Math.sin(2 * Math.PI * q) * (1 - q), q >= 1 ? b.ground : null)
          }
          const e = s * s * (2 - s), arc = Math.sin(Math.PI * e)
          layLeaf(j, [mix(a.p[0], b.p[0] - way[0] * 1.8, e), mix(a.p[1], b.p[1], e) + arc * (round ? 38 + 3 * j : 22 + 2 * j), mix(a.p[2], b.p[2] - way[1] * 1.8, e) + arc * (round ? 58 : 0)], mix(a.yaw, b.yaw, e), 2 * Math.PI * (1 + (j % 2)) * e, 0, null)
        })
      },
    }
  }
  settle(3)
  return {
    level, settle, flight,
    /** the settled passage's landings (none in flight or on the pile): fact key, lines, the ink's four corners and an x-height, mm in the room */
    landings() { return travelling || restLayer === 3 ? [] : stands[restLayer].map(s => ({ key: s.spec.key, lines: s.lines, corners: s.corners, tall: s.tall })) },
    draw(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera) {
      for (const [proxy, source] of proxies) proxy.matrix.copy(source.matrixWorld)
      dustPaint.uniforms.view.value.set(renderer.domElement.width, renderer.domElement.height)
      dustPaint.uniforms.unit.value = renderer.domElement.height / 1080
      renderer.autoClear = false
      renderer.clearDepth()
      renderer.render(scene, camera)
      renderer.autoClear = true
    },
    /**
     * R43 (briefs/r43-tea-drawing.md): the words in a change of theme's drawing (wire.ts). Its ground has just covered `cover` (0..1) of the frame `draw`
     * left, the words with it. They are laid again over the ground: the same glyphs on the same surface through the same lens, behind whatever `draw`
     * left before them in the depth buffer, each landing as far as it stands (a passage in flight shows what is left of it and no more), in the
     * drawing's own line ink (`tone`, sRGB 0..1; `deep`: it is the ink, not the cream). Where that ink is of the letters' own kind they go over as the
     * ground comes. Where it is the other kind (the cup's ink by night, the tray's cream by day) they turn in one frame, as the ground under them has
     * passed between the two (a quarter of a pale ground drowns cream, half of a dark one ink): a letter is never mixed with its own opposite.
     */
    letters(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, tone: readonly [number, number, number], deep: boolean, cover: number) {
      const shown = stands.flat().filter(s => s.body.visible)
      const drawn = shown.filter(s => {
        const strength = s.deep === deep ? cover * (2 - cover) : cover < (deep ? .25 : .5) ? 0 : 1
        s.material.uniforms.fade.value = strength
        s.material.uniforms.tint.value.setRGB(tone[0], tone[1], tone[2], THREE.SRGBColorSpace)
        s.body.visible = strength > .002
        return s.body.visible
      })
      if (drawn.length) {
        const mask = camera.layers.mask
        camera.layers.set(LETTERS)
        renderer.autoClear = false
        renderer.render(scene, camera)
        renderer.autoClear = true
        camera.layers.mask = mask
      }
      for (const s of shown) { s.body.visible = true; s.material.uniforms.fade.value = 1; s.material.uniforms.tint.value.copy(s.hex) }
    },
    dispose() {
      gone = true
      for (const s of stands.flat()) { s.geometry.dispose(); s.material.uniforms.map.value.dispose(); s.material.dispose() }
      for (const item of resources) item.dispose()
    },
    get moving() { return travelling },
  }
}
