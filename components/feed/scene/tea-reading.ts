// R44 (direction 04 amendment 16, sections 2 to 4 and 6): the tea view's words as landings. A passage is a handful of landings, each the words a
// leaf's flecks wrote where the wind left it: on the cup's wall, on the slate, on the kettle's belly. A breath from the lens carries the leaves whole and
// the letters grain by grain to the next passage, and the in-draught flies the same path back. A flight is a function of how far it has gone and of
// nothing else, so a turn in mid-flight runs the same path the other way from where it is. The faces are the site's own, drawn only once the document
// has them. Every tone grades between two tokens of inks.ts.
import * as THREE from 'three'
import { PROFILE } from '@/lib/portfolio/profile'
import { INK_DARK, INK_LIGHT, rgb } from './inks'
import { TOP_Y } from './path'
import { BAIL, CUP, CUP_INSIDE, CUP_WALL, POT, POT_WALL, TRAY, sectionAt } from './tea'
import type { V3 } from './shots'
/** the cup's inside, well to crown (its stations rise): the tea's disc follows it */
const CUP_WELL = [...CUP_INSIDE].reverse()

export type ReadingLayer = 0 | 1 | 2 | 3
const base = TOP_Y + TRAY.h
const RAD = Math.PI / 180
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t) }
const mix = THREE.MathUtils.lerp
/** a tone `t` of the way from one token to another (sRGB, as the tokens are written) */
const grade = (from: string, to: string, t: number) => { const [a, b] = [rgb(from), rgb(to)]; return new THREE.Color().setRGB(mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), THREE.SRGBColorSpace) }

/**
 * The vessels' walls in section, mm (radius, height over the tray): tea.ts's own (the print pass's kettle and cup are lathed from the same stations). Every
 * wall is read through `wall` and nowhere else: the landings and the leaves' rests ask it, so a vessel's form can change there and the landings follow
 * without a second layout.
 */
const VESSEL = { cup: { at: CUP, section: CUP_WALL }, pot: { at: POT, section: POT_WALL } }
type Vessel = keyof typeof VESSEL
export function wall(vessel: Vessel, height: number) { return sectionAt(VESSEL[vessel].section, height) }

/**
 * One pose a passage (amendment 16 section 2), in the lathed vessels' own mm: where the lens looks, its pitch, and the mm the frame's 1080u hold there.
 * CUP 42 degrees with the lip 643u wide and left of centre, from the cup's near left (`CUP_YAW`: the kettle stands behind the cup and not beside it,
 * 16% of the frame; looked at square it is never under 21% at a ruled lip and pitch); TRAY 68 degrees over the free slate, the cup's mouth whole at the
 * left and the kettle's disc 22%; POT 14 degrees, the kettle whole, its body 676u wide, the tray's front and its warmer inside the frame's foot; the drain
 * and MAIN's leaves keep the pile's pose as built.
 */
const CUP_YAW = -22
export function readingPose(layer: ReadingLayer | 'pile'): { c: V3; t: V3; fov: number } {
  const views = [
    { at: [740, base + 28, 221], pitch: 42, span: 166, yaw: CUP_YAW },
    { at: [795, base + 1, 204], pitch: 68, span: 190, yaw: 0 },
    { at: [796, base + 88, 158], pitch: 14, span: 290, yaw: 0 },
    { at: [679, base + 23, 205], pitch: 46, span: 149, yaw: 0 },
  ]
  const { at, pitch, span, yaw } = layer === 'pile' ? { at: [657, base + 19, 200], pitch: 32, span: 157, yaw: 0 } : views[layer]
  const p = pitch * RAD, fov = 27
  const d = span / (2 * Math.tan((fov / 2) * RAD))
  return { c: [at[0] + d * Math.cos(p) * Math.sin(yaw * RAD), at[1] + d * Math.sin(p), at[2] + d * Math.cos(p) * Math.cos(yaw * RAD)], t: [at[0], at[1], at[2]], fov }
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
  if (family) asks.push([`400 64px ${family}`, PROFILE.chineseName + SEAL])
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

type Kind = 'han' | 'name' | 'call' | 'body' | 'seal'
/** the sizes as the frame renders them, u: how tall (the name's capitals, the others' x-height, the column's em), the most characters a line, the leading in em */
const SIZE: Record<Kind, { tall: number; chars: number; lead: number }> = {
  han: { tall: 30, chars: Infinity, lead: 1.02 },
  name: { tall: 60, chars: Infinity, lead: 1 },
  call: { tall: 21, chars: 18, lead: 1.2 },
  body: { tall: 15.5, chars: 34, lead: 1.26 },
  // (the seal: a square of 28u, its glyph's em and a margin of .12 em round it)
  seal: { tall: 22.6, chars: Infinity, lead: 1 },
}
/** the cup's fired mark (section 5): not a fact; the owner's own seal, as MAIN's signature has it */
const SEAL = '渝'
/** where it is fired: across the frame of the cup's own passage, u from the axis (under the column), and its top's height over the tray */
const SEAL_AT: [number, number] = [-203, 28]
/** the smallest x-height, u (14 px at 1920 by 1080 and 10 px at 1366 by 768, which is 0.711 of it); each later line starts this far downwind of the one above, u */
const FLOOR = 14.5, STAGGER = 34
/** how far the letters stand off a surface, mm */
const LIFT = .8
/**
 * A landing: its fact, its size, the surface it lies on and where: on the slate x and z of its first line's top left, mm, and its `turn` in degrees; on a
 * wall its place across the wall as the lens sees it, mm from the vessel's axis, and the height of that corner over the tray (the column and the seal: u
 * across the frame from the axis: they stand upright on the frame, not along a meridian). `leaf`: the leaf that heads it.
 */
type Spec = { key: string; text: string; kind: Kind; weight: number; on: Vessel | 'slate'; at: [number, number]; turn?: number; leaf?: number }
type Slot = Pick<Spec, 'on' | 'at' | 'turn' | 'leaf'>
const sentences = (i: number) => (PROFILE.about?.[i] ?? '').split(/(?<=[.!?])\s+/).filter(Boolean)
/** an about paragraph, a landing a sentence (45 characters or fewer: a call); more sentences than places: the last place takes the rest */
const told = (i: number, slots: Slot[]): Spec[] => {
  const all = sentences(i), texts = all.slice(0, slots.length)
  if (all.length > slots.length) texts[slots.length - 1] = all.slice(slots.length - 1).join(' ')
  return texts.map((text, n) => ({ key: `profile.about.${i}`, text, kind: text.length <= 45 ? 'call' : 'body', weight: text.length <= 45 ? 450 : 400, ...slots[n] }))
}
/** the capabilities: the first where the gust left it at the cup's foot, three fanned along the kettle's (the strip of slate before the kettle is 52 mm deep: six landings 40u apart do not stand in it in two rows) */
const FAN: Slot[] = [{ on: 'slate', at: [668.2, 238.5], turn: 2 }, { on: 'slate', at: [751.9, 190.5], turn: -8 }, { on: 'slate', at: [818, 199.8], turn: 1 }, { on: 'slate', at: [882.6, 187], turn: 8 }]
const passages = (): Spec[][] => [
  [
    { key: 'profile.chineseName', text: PROFILE.chineseName, kind: 'han', weight: 400, on: 'cup', at: [-204, 54.2] },
    { key: 'profile.name', text: PROFILE.name, kind: 'name', weight: 500, on: 'cup', at: [-22.5, 45] },
    // (on the slate the lines run across the frame of the passage's own lens)
    { key: 'profile.targetRole', text: PROFILE.targetRole, kind: 'call', weight: 400, on: 'slate', at: [754.9, 210.7], turn: CUP_YAW, leaf: 1 },
    ...told(0, [{ on: 'slate', at: [783.3, 178.8], turn: CUP_YAW, leaf: 2 }]),
  ],
  [
    ...PROFILE.capabilities.map((text, i): Spec => ({ key: `profile.capabilities.${i}`, text, kind: 'call', weight: 450, ...FAN[i % FAN.length], leaf: i })),
    ...told(1, [{ on: 'slate', at: [741.2, 217.5], turn: -2, leaf: 4 }, { on: 'slate', at: [828.1, 215.6], turn: -1, leaf: 5 }]),
  ],
  told(2, [{ on: 'pot', at: [-62, 103] }, { on: 'pot', at: [-28, 67] }]),
]
const LID: Rest = [POT.x - 12, 142.6, POT.z + 22, .4, 5]
/** where a leaf lies in a passage: x, height over the tray (under 0: afloat on the tea), z, yaw, and its turn in the landing order; a leaf not named is on the pile */
type Rest = [number, number, number, number, number]
const LEAVES: Record<number, Rest>[] = [
  { 0: [CUP.x + 10, -1, CUP.z - 6, .6, 0], 1: [743.3, 1.2, 216.3, .4, 2], 2: [771.6, 1.2, 180.7, -.3, 3] },
  { 0: [660.2, 1.2, 242, .3, 0], 1: [743.8, 1.2, 194, -.2, 1], 2: [810, 1.2, 204, .9, 2], 3: [874.2, 1.2, 192.1, 1.2, 3], 4: [735.1, 1.2, 227.7, 1.1, 4], 5: [820.1, 1.2, 220.4, 1, 5], 6: LID },
  { 0: [POT.x - 102, 68, POT.z + 2, 1.1, 0], 1: [764, 1.2, 207, .9, .2], 2: [792, 1.2, 228, -.4, .4], 3: [830, 1.2, 239, .2, .6], 4: [864, 1.2, 226, -.7, .8], 5: [893, 1.2, 207, .5, 1], 6: LID, 7: [776, 1.2, 240, 1.3, .5], 8: [848, 1.2, 213, -.2, .9] },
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
  const size = SIZE[spec.kind], column = spec.kind === 'han' || spec.kind === 'seal', family = column ? han : SANS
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
  // (the name goes round the wall as a mark fired on it does, its stems down the meridians: set as the lens sees it, a line that follows a latitude is
  // sheared. It is measured where the wall faces the lens: `mid`)
  const round = spec.kind === 'name' && spec.on !== 'slate', mid = round ? -a0 : 0
  let on: (x: number, y: number) => V3
  if (spec.on === 'slate') {
    const [c, s] = [Math.cos((spec.turn ?? 0) * RAD), Math.sin((spec.turn ?? 0) * RAD)]
    on = (x, y) => [a0 + x * c + y * s, base + .94, a1 - x * s + y * c]
  } else {
    const vessel = spec.on, axis = VESSEL[vessel].at
    // down the wall: a mm of the landing is a mm of its meridian. Across it a landing is set as the lens sees it (a letter keeps its width on the frame
    // to the wall's side, where the wall turns away under it), the name alone a mm of the wall's round
    const run = 1 / Math.hypot(1, wall(vessel, a1 + .5) - wall(vessel, a1 - .5))
    const toward = Math.atan2(lens.at[0] - axis.x, lens.at[2] - axis.z), girth = wall(vessel, a1) + LIFT
    const point = (a: number, h: number, r: number): V3 => [axis.x + r * Math.sin(a), base + h, axis.z + r * Math.cos(a)]
    // the column and the seal stand upright on the frame, whatever the wall does under them: every point is found on the wall where the lens shows it
    // as far across the frame as its place in the row asks. `a0` is theirs in u, from the vessel's axis at its lip; a mm of their width is `per` u
    const lip = VESSEL[vessel].section[VESSEL[vessel].section.length - 1][1]
    const x0 = lens.u([axis.x, base + lip, axis.z])[0] + a0, per = lens.u(point(toward + 1 / girth, a1, girth))[0] - lens.u(point(toward, a1, girth))[0]
    on = (x, y) => {
      const h = a1 - y * run, r = wall(vessel, h) + LIFT
      if (round) return point(toward + (a0 + x) / girth, h, r)
      if (!column) return point(toward + Math.asin(Math.min(.97, Math.max(-.97, (a0 + x) / r))), h, r)
      let [lo, hi] = [toward - 1.45, toward + 1.45]
      for (let i = 0; i < 24; i++) { const a = (lo + hi) / 2; if (lens.u(point(a, h, r))[0] < x0 + x * per) lo = a; else hi = a }
      return point((lo + hi) / 2, h, r)
    }
  }
  // u a mm down the landing and along it, on the passage's own lens: the size is solved from them, so it holds as the forms change
  const far = (p: [number, number], q: [number, number]) => Math.hypot(p[0] - q[0], p[1] - q[1])
  const o = lens.u(on(mid, 0)), kv = far(lens.u(on(mid, 1)), o), kh = far(lens.u(on(mid + 1, 0)), o)
  // R44: the letters are drawn on their surface as long as the passage's lens foreshortens it, so the frame shows the face's own proportions: a cap
  // height of 62u on the cup's wall is then a name 58 mm wide, and not one wider than the cup
  const stagger = !column && rows.length > 1 ? STAGGER / kh : 0
  let em = size.tall / (of * kh)
  if (spec.kind === 'call' || spec.kind === 'body') em = Math.max(em, FLOOR / (of * kh))
  // (`seen`: the frame's u from the landing's top to each half mm down its surface. A bowl's wall turns under as it goes down and a slate comes nearer:
  // a mm of the canvas's height is laid as far down the surface as shows it `kh` u tall, line by line)
  const seen = [0]
  for (let i = 1, last = o; i <= 400 && seen[i - 1] < ((asc + (rows.length - 1) * size.lead + desc + .24) * em + 2) * kh; i++) { const q = lens.u(on(mid, i / 2)); seen.push(seen[i - 1] + far(q, last)); last = q }
  const down = (y: number) => {
    const want = y * kh
    if (want <= 0) return want / kv
    let i = 1
    while (i < seen.length - 1 && seen[i] < want) i++
    return (i - 1 + (want - seen[i - 1]) / Math.max(1e-6, seen[i] - seen[i - 1])) / 2
  }
  /** and back: the canvas's height at a distance down the surface, mm */
  const up = (d: number) => { const i = Math.min(seen.length - 2, Math.max(0, Math.floor(d * 2))); return d <= 0 ? (d * kv) / kh : (seen[i] + (seen[i + 1] - seen[i]) * (d * 2 - i)) / kh }
  const P = (x: number, y: number) => on(x, down(y))
  const left = (i: number) => (column ? 0 : i * stagger), line = (i: number) => (asc + i * size.lead) * em
  const ink = [Math.max(...rows.map((_, i) => left(i) + widths[i] * em)), line(rows.length - 1) + desc * em]
  const pad = .12 * em, box: [number, number, number, number] = [-pad, -pad, ink[0] + 2 * pad, ink[1] + 2 * pad]
  const q = Math.min(18, 2048 / box[2])
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(box[2] * q); canvas.height = Math.ceil(box[3] * q)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.font = `${spec.weight} ${em * q}px ${family}`
  ctx.fillStyle = 'white'
  // (the seal: its square, the glyph cut out of it)
  if (spec.kind === 'seal') { ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.globalCompositeOperation = 'destination-out' }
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
    root = [dx * c - dz * s, up(dx * s + dz * c)]
  }
  const reach = Math.max(...[[0, 0], [ink[0], 0], [ink[0], ink[1]], [0, ink[1]]].map(([x, y]) => Math.hypot(x - root[0], y - root[1])))
  return {
    spec, lines, canvas, box, dots, geometry, P, root, reach, grain: 2.2 / kh,
    /** the ink's four corners and an x-height at the first line's start (the column: its em), mm in the room */
    corners: [P(0, 0), P(ink[0], 0), P(ink[0], ink[1]), P(0, ink[1])], tall: [P(0, asc * em), P(0, (asc - xh) * em)] as [V3, V3],
  }
}

/** a leaf's blade in its own units (it is scaled to 10 to 14 mm): its length, its half width at the widest, and that half width `t` of the way from stem to tip: a lance, no corner but its two ends */
const LEAF = { long: 16.5, wide: 3.1, lance: (t: number) => Math.sin(Math.PI * t) ** .7 * (1.15 - .45 * t) }
/**
 * R44 (amendment 16 section 5): a rolled dry leaf. The blade is rolled about its midrib (its edges come up and in), twisted 40 to 120 degrees from stem to
 * tip and bowed; it lies on its lowest point. `shades`: its three tones, lengthwise bands of the roll (the blade, its lit edge, its shade edge), and the
 * rib's ink.
 */
function dryLeaf(seed: number, shades: THREE.Color[]) {
  const vertices: number[] = [], colors: number[] = []
  const roll = 1.5 + .45 * Math.sin(seed * 2.3), twist = (80 + 40 * Math.sin(seed * 3.7)) * RAD, bow = 1 + .5 * Math.sin(seed * 1.9)
  const point = (t: number, s: number, up = 0): V3 => {
    const rho = (LEAF.wide * LEAF.lance(t)) / roll, a = twist * (t - .5)
    const [across, lift] = [rho * Math.sin(s * roll), rho * (1 - Math.cos(s * roll)) + up]
    return [(t - .5) * LEAF.long, bow * Math.sin(Math.PI * t) + lift * Math.cos(a) - across * Math.sin(a), across * Math.cos(a) + lift * Math.sin(a)]
  }
  const quad = (a: V3, b: V3, c: V3, d: V3, color: number) => {
    vertices.push(...a, ...b, ...c, ...c, ...b, ...d)
    for (let i = 0; i < 6; i++) colors.push(...shades[color].toArray())
  }
  const [ALONG, BANDS] = [22, [2, 2, 0, 0, 0, 0, 1, 1]]
  for (let i = 0; i < ALONG; i++) {
    const [t0, t1] = [i / ALONG, (i + 1) / ALONG]
    BANDS.forEach((color, k) => { const [s0, s1] = [-1 + k / 4, -1 + (k + 1) / 4]; quad(point(t0, s0), point(t1, s0), point(t0, s1), point(t1, s1), color) })
    // the midrib: one line of ink down the blade's middle, a hair over it
    quad(point(t0, -.07, .05), point(t1, -.07, .05), point(t0, .07, .05), point(t1, .07, .05), 3)
  }
  let low = Infinity
  for (let i = 1; i < vertices.length; i += 3) low = Math.min(low, vertices[i])
  for (let i = 1; i < vertices.length; i += 3) vertices[i] -= low
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  return geo
}
/** the leaf's shadow: its own outline laid on the ground under it (the scene lays it half a mm downlight, so it shows joined to the leaf) */
function leafShadow() {
  const flat: number[] = []
  for (let i = 0; i < 22; i++) {
    const [t0, t1] = [i / 22, (i + 1) / 22], [w0, w1] = [LEAF.wide * LEAF.lance(t0), LEAF.wide * LEAF.lance(t1)], [x0, x1] = [(t0 - .5) * LEAF.long, (t1 - .5) * LEAF.long]
    flat.push(x0, 0, -w0, x0, 0, w0, x1, 0, -w1, x1, 0, -w1, x0, 0, w0, x1, 0, w1)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(flat, 3))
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
  const formVertex = `varying vec3 local; varying vec3 wn; varying vec3 wp;
      void main(){local=position;wn=normalize(mat3(modelMatrix)*normal);
      wp=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
  // R44 (amendment 16 section 5, the kettle): in the tea view the kettle is drawn again over the print pass's, as the cup and the slate are. One even tone
  // where it faces the lens (its words stand there), falling to its limbs; a pebble within 1.06:1; the lid's seam. `skin`: how much of it is drawn (0: the
  // kettle as MAIN and the plates print it). The print pass's light on it (a lit shoulder, the warmer's glow on its belly) took two landings under 7:1.
  const skinOf = (face: THREE.Color, limb: THREE.Color, seam: number) => keep(new THREE.ShaderMaterial({
    // (drawn at its part's own depth, a step toward the lens: another program's depth is not this one's to the last bit)
    transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: formVertex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    uniforms: { face: { value: face }, limb: { value: limb }, skin: { value: 0 }, seam: { value: seam } },
    fragmentShader: `varying vec3 local; varying vec3 wn; varying vec3 wp;
      uniform vec3 face,limb; uniform float skin,seam;
      void main(){float facing=abs(dot(normalize(wn),normalize(cameraPosition-wp)));
      vec3 q=local*.85;float g=fract(sin(dot(floor(q),vec3(12.9898,78.233,37.719)))*43758.5453);
      float bump=(g-.5)*(1.-smoothstep(.2,.5,length(fract(q)-.5)));
      vec3 col=mix(limb,face,smoothstep(.08,.32,facing))*(1.+.024*bump);
      col=mix(col,limb,.7*(1.-smoothstep(.2,.6,abs(local.y-seam))));
      gl_FragColor=vec4(col,skin);
      #include <colorspace_fragment>
      }`,
  }))
  // cast iron, the darkest of the tea things: by night under the slate's own tone (sheet on it holds 7:1), by day between topShade and top (ink on it does)
  const iron = skinOf(dark ? grade(pal.topShade, pal.top, .35) : grade(pal.topShade, pal.top, .5), dark ? grade(pal.ink, pal.topShade, .45) : grade(pal.topShade, pal.ink, .3), POT_WALL[POT_WALL.length - 1][1] + .15)
  const ironDark = skinOf(dark ? grade(pal.ink, pal.topShade, .7) : grade(pal.ink, pal.topShade, .25), grade(pal.ink, pal.topShade, 0), -1e3)
  potGroup.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return
    // (each part twice: its depth first, so that what flies behind the kettle is hidden whatever the skin's share; then its skin, at that depth)
    for (const material of [depth, obj.name === 'dark' ? ironDark : iron]) {
      const proxy = new THREE.Mesh(obj.geometry, material)
      proxy.matrixAutoUpdate = false; proxy.matrix.copy(obj.matrixWorld)
      proxy.renderOrder = material === depth ? -5 : -4; scene.add(proxy); proxies.push([proxy, obj])
    }
  })
  // the handle is a brush stroke in the print pass and no part: with the skin it is a rod of the kettle's ink along the same arc, lug to lug
  const rod = basic({ color: grade(pal.ink, pal.topShade, 0), transparent: true, opacity: 0 })
  const handle = new THREE.Mesh(keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => new THREE.Vector3(-BAIL.r * Math.cos((i * Math.PI) / 24), BAIL.y + BAIL.r * Math.sin((i * Math.PI) / 24), 0))), 48, 2, 10)), rod)
  handle.matrixAutoUpdate = false; handle.renderOrder = -4; scene.add(handle); proxies.push([handle, potGroup])
  /** the kettle's skin by passage: every passage of the tea view; none on the pile (MAIN) */
  const SKIN = [1, 1, 1, 0]
  const skinTo = (k: number) => { iron.uniforms.skin.value = ironDark.uniforms.skin.value = rod.opacity = k }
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
      float cup=length((q-vec2(-87.5,62.))/vec2(29.,27.));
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
  const lathe = (points: number[][]) => new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), 128)
  // R44 (amendment 16 section 5): a bowl-form tasting cup, one curve from the turned foot ring over the bead and down to the well (tea.ts CUP_WALL and
  // CUP_INSIDE), 128 round. Celadon between the tokens tea.ts names (by night out of `glass`, by day `row` over `topShade`; the lettered side is the lit
  // one, and the theme's ink holds 7:1 on it), pooled a quarter toward `jadeDeep` in a band 3 to 5 mm over the ring and in the well; the ring's lowest
  // 1.5 mm bare in `row`, the cut under the bowl in shade; on the bead's crown the glaze thins to a pale line; one hard point of `sheet` on the rim.
  const glazing = {
    deep: { value: grade(pal.jadeDeep, pal.jade, 0) }, pale: { value: grade(pal.sheet, pal.row, 0) }, point: { value: grade(pal.sheet, pal.row, 0) },
    spot: { value: new THREE.Vector4(45.4 * Math.sin(-1.9), 56.19, 45.4 * Math.cos(-1.9), 1.6) },
  }
  const celadon = keep(new THREE.ShaderMaterial({
    side: THREE.DoubleSide, vertexShader: formVertex,
    uniforms: {
      ...glazing, lit: { value: dark ? grade(pal.glass, pal.sheet, .8) : grade(pal.row, pal.sheet, 0) }, shade: { value: dark ? grade(pal.glass, pal.sheet, .34) : grade(pal.topShade, pal.row, 0) },
      bare: { value: grade(pal.row, pal.sheet, 0) }, under: { value: dark ? grade(pal.glass, pal.ink, .6) : grade(pal.topShade, pal.ink, .35) },
    },
    fragmentShader: `varying vec3 local; varying vec3 wn; varying vec3 wp;
      uniform vec3 lit,shade,deep,bare,under,pale,point; uniform vec4 spot;
      void main(){float r=length(local.xz),h=local.y;vec2 d=local.xz/max(r,1.);
      float l=clamp(.44+.38*dot(d,vec2(-.644,.765))+.16*h/56.,0.,1.);
      vec3 col=mix(shade,lit,l);
      col=mix(col,deep,.25*smoothstep(6.9,7.6,h)*(1.-smoothstep(9.4,10.4,h)));
      col=mix(col,under,.85*smoothstep(3.,4.4,h)*(1.-smoothstep(4.6,7.,h)));
      col=mix(col,bare,1.-step(1.5,h));
      col=mix(col,pale,smoothstep(56.15,56.17,h));
      col=mix(col,point,step(length((local-spot.xyz)*vec3(1.,.5,1.)),spot.w));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      }`,
  }))
  mesh(lathe(CUP_WALL), celadon, cup)
  const inside = keep(new THREE.ShaderMaterial({
    side: THREE.DoubleSide, vertexShader: formVertex,
    // (`tide`: the line a sip leaves on the wall, one a sip taken: at each level the tea has stood at and left; `surface`: where it stands now)
    uniforms: {
      ...glazing, baseTone: { value: dark ? grade(pal.glass, pal.sheet, .2) : grade(pal.topShade, pal.ink, .2) }, lip: { value: dark ? grade(pal.glass, pal.sheet, .85) : grade(pal.row, pal.sheet, .3) },
      tide: { value: dark ? grade(pal.glass, pal.jadeDeep, .5) : grade(pal.topShade, pal.jadeDeep, .45) }, surface: { value: 52 },
    },
    fragmentShader: `varying vec3 local; varying vec3 wn; varying vec3 wp;
      uniform vec3 baseTone,lip,deep,pale,tide,point; uniform vec4 spot; uniform float surface;
      float ring(float h,float at){return (1.-smoothstep(.1,.4,abs(h-at)))*step(surface+.8,at);}
      void main(){float r=length(local.xz),h=local.y;
      float wall=smoothstep(6.,55.,h),direction=dot(local.xz/max(1.,r),vec2(-.48,-.72));
      float light=.15+.56*wall+.20*(.5+.5*direction)*(.4+.6*wall);
      light+=.21*(1.-smoothstep(8.,20.,r));
      light+=.13*smoothstep(54.,56.,h);
      vec3 col=mix(baseTone,lip,clamp(light,0.,1.));
      col=mix(col,deep,.25*(1.-smoothstep(6.6,11.,h)));
      col=mix(col,tide,.6*max(ring(h,51.6),max(ring(h,36.6),ring(h,21.6))));
      col=mix(col,pale,smoothstep(56.15,56.17,h));
      col=mix(col,point,step(length((local-spot.xyz)*vec3(1.,.5,1.)),spot.w));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      }`,
  }))
  mesh(lathe(CUP_WELL), inside, cup)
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
    // (a full cup stands at 52, a sip is 15 of it: the tide lines are at those levels; the disc is the well's own radius there)
    const h = 7 + 45 * clamp(fill), r = sectionAt(CUP_WELL, h) - .15
    liquid.position.y = h; liquid.scale.set(r, 1, r)
    inside.uniforms.surface.value = liquid.visible ? h : 0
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
  // leaf tones out of jadeDeep, row and top, three, and the rib's ink (no olive or brown: those are outside the palette). The lit edge is the lightest of the
  // three in either theme: by night jadeDeep itself, by day jadeDeep carried toward row.
  const leafShade = grade(pal.jadeDeep, pal.ink, .4)
  const leafPaint = basic({ vertexColors: true, side: THREE.DoubleSide })
  const shadowPaint = basic({ color: grade(pal.ink, pal.topShade, dark ? .1 : .5), transparent: true, opacity: .45, depthWrite: false })
  const shadowGeo = keep(leafShadow())
  const shades = dark
    ? [grade(pal.jadeDeep, pal.row, .45), grade(pal.jadeDeep, pal.row, 0), grade(pal.jadeDeep, pal.top, .8), grade(pal.ink, pal.jadeDeep, .15)]
    : [grade(pal.jadeDeep, pal.top, .3), grade(pal.jadeDeep, pal.row, .55), grade(pal.jadeDeep, pal.top, 0), grade(pal.ink, pal.jadeDeep, .15)]
  const leaves = Array.from({ length: TRAVELLERS }, (_, i) => {
    const angle = rnd() * Math.PI * 2, distance = Math.sqrt(rnd()) * (i % 6 === 0 ? 21 : 14)
    const x = 628 + distance * Math.cos(angle), z = 194 + distance * .86 * Math.sin(angle)
    const original = new THREE.Vector3(Math.min(x, 642), TOP_Y + .6 + Math.max(0, 1 - distance / 12) * 2.8, z)
    const leaf = mesh(dryLeaf(i * .71, shades), leafPaint)
    const scale = .62 + .2 * rnd(), yaw = rnd() * Math.PI * 2
    leaf.scale.setScalar(scale)
    const shadow = new THREE.Mesh(shadowGeo, shadowPaint)
    shadow.scale.setScalar(scale * 1.1)
    scene.add(shadow)
    return { leaf, shadow, original, scale, yaw }
  })
  /** leaf `j` at rest in a passage (3: on the pile): where, its yaw, the ground its shadow lies on (none: it is afloat or on the kettle), its turn in the landing order */
  const restOf = (layer: ReadingLayer, j: number) => {
    const r = layer < 3 ? LEAVES[layer][j] : undefined
    if (!r) return { p: [leaves[j].original.x, leaves[j].original.y, leaves[j].original.z] as V3, yaw: leaves[j].yaw, ground: TOP_Y + .22, slot: j * .3, home: true }
    // (on the slate a leaf lies on it, its shadow under it)
    const slate = r[1] >= 0 && r[1] < 2
    return { p: [r[0], base + (r[1] < 0 ? liquid.position.y + .2 : slate ? .5 : r[1]), r[2]] as V3, yaw: r[3], ground: slate ? base + .4 : null, slot: r[4], home: false }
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
  /** the cup's fired mark: on the wall under the column, in every view (it is the cup's, not a landing's) */
  let seal: Stand | null = null
  const unlay = (old: Stand) => { scene.remove(old.body); old.geometry.dispose(); old.material.uniforms.map.value.dispose(); old.material.dispose() }
  function lay(spec: Spec, lens: ReturnType<typeof lensOf>, family: string, hex: THREE.Color): Stand {
    const data = inscribe(spec, lens, family)
    const texture = new THREE.CanvasTexture(data.canvas)
    texture.anisotropy = 8
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: letterVertex, fragmentShader: letterFragment,
      uniforms: {
        map: { value: texture }, tint: { value: hex.clone() }, fade: { value: 1 }, grain: { value: data.grain }, box: { value: new THREE.Vector4(...data.box) },
        root: { value: new THREE.Vector3(data.root[0], data.root[1], 1 / data.reach) }, gate: { value: new THREE.Vector4(0, -1, 1, 0) }, span: { value: new THREE.Vector2(0, 1) },
      },
    })
    const body = new THREE.Mesh(data.geometry, material)
    body.renderOrder = 3; body.visible = false
    scene.add(body)
    return { ...data, body, material, deep: inkOn(spec.on), hex }
  }
  function inscribeAll() {
    const family = (han ?? '').split(',')[0].trim()
    if (seal) unlay(seal)
    seal = family ? lay({ key: '', text: SEAL, kind: 'seal', weight: 400, on: 'cup', at: SEAL_AT }, lensOf(0), family, grade(pal.warm, pal.glow, 0)) : null
    if (seal) seal.body.visible = true
    passages().forEach((specs, layer) => {
      stands[layer].forEach(unlay)
      const lens = lensOf(layer as 0 | 1 | 2)
      stands[layer] = specs.filter(spec => spec.kind !== 'han' || family).map(spec => {
        const stood = lay(spec, lens, family, grade(inkOn(spec.on) ? pal.ink : pal.sheet, pal.sheet, 0))
        stood.body.layers.enable(LETTERS)
        return stood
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
    shade.visible = ground !== null; shade.position.set(p[0] + .5, ground ?? 0, p[2] + .55); shade.rotation.y = yaw
  }
  function settle(layer: ReadingLayer) {
    if (due) { due = false; inscribeAll() }
    restLayer = layer; travelling = false; dust.visible = false
    stands.forEach((all, i) => { for (const s of all) stand(s, i === layer) })
    for (let j = 0; j < TRAVELLERS; j++) { const r = restOf(layer, j); layLeaf(j, r.p, r.yaw, 0, 0, r.ground) }
    slate.uniforms.stone.value = layer === 3 ? 0 : 1
    skinTo(SKIN[layer])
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
        skinTo(mix(SKIN[from], SKIN[to], from === 3 ? ease(k / .4) : to === 3 ? ease((k - .6) / .4) : ease(k)))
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
      for (const s of [...stands.flat(), ...(seal ? [seal] : [])]) { s.geometry.dispose(); s.material.uniforms.map.value.dispose(); s.material.dispose() }
      for (const item of resources) item.dispose()
    },
    get moving() { return travelling },
  }
}
