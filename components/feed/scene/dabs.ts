// Redesign v4, direction 04 amendment 12 section 1, item 5 (owner direction 18: "or the porcelain pattern restructures itself molecule-ly/particle-ly,
// into the information etc."), run 25: the tile's painted pattern. About 900 pointed leaf dabs, jadeDeep under the glaze, one instanced draw in the
// figure's particle program (gourd.ts: the fragment is the figure's own text; the vertex stage below is the dabs'). Each dab has three seats on the
// face: in the bamboo spray (at rest, lying flat, and at the empty cup), in a row under a coming line of words, and in the border round the face. It
// goes from one to another in the vertex stage from one clock: no buffer is written while it moves (a buffer is written when a layer's rows are laid,
// once). The canvas never draws a letter: a row is a bar of dabs as long as its line.
import * as THREE from 'three'

import type { AnchorBox } from '../contract'
import { MARK_BODY, MARK_HEAD } from './gourd'
import { FAM_LIT, rgb } from './inks'
import type { Ink } from './inks'
import type { Kit } from './kit'

/**
 * k is the face's unit (600 by 400, x right, y down from its top left). `band`: the border's tracks, k in from the face's edge (inside 26k); `rule`: the
 * one rule under the name, k long, carried by every `every`th dab while layer 1 is shown; `travel`, `blink`: a slide's and a draw-down-and-up's own
 * time, ms (the delays' spread is the leg's); `foot`: the spray keeps above it (the numerals and the last label stand at the face's foot).
 */
export const DABS = { face: [600, 400] as [number, number], band: [11, 16.5, 22], corner: 7, rule: 180, every: 22, travel: 250, blink: 160, foot: 318 }
/** where the dabs stand: 0 the spray, 1 the rows, 2 the border */
export type DabPhase = 0 | 1 | 2
type Seat = { x: number; y: number; a: number }

const RAD = Math.PI / 180
const hash = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v) }

/** linked in a new profile in both themes before this file was saved (b9-scene/tools/linkdab25.cjs, run25/dabs/link.txt) */
const DAB_VERT = /* glsl */ `
in vec4 aS; // the spray: its seat on the face (mm from the face's middle, x right, y up), the way it lies (rad), when it leaves (0 the first .. 1 the last)
in vec4 aR; // the row it goes to: its seat, the way it lies, its place in reading order (0 the first word .. 1 the last)
in vec4 aF; // the border: its seat, the way it lies
in vec4 aD; // its length (mm), its width (a share of its length), two numbers by chance
uniform vec4 uLeg; // where from and where to (0 the spray, 1 the rows, 2 the border); 0 a slide over the glaze, 1 down to nothing by scale and up again; the spread of the delays, ms
uniform float uT;  // ms into the leg
out vec3 vN;
out float vD;
out vec2 vUv;
out float vK;
out float vWy;
out float vZ;
vec4 seat(float k) { return k < 0.5 ? aS : k < 1.5 ? aR : aF; }
float turn(float a) { return mod(a + 1.5708, 3.1416) - 1.5708; }
void main() {
  vec4 a = seat(uLeg.x);
  vec4 b = seat(uLeg.y);
  float t = uT - (uLeg.z < 0.5 ? aS.w : aR.w) * uLeg.w;
  vec2 p = b.xy;
  float ang = b.z;
  float size = 1.0;
  float lift = 0.0;
  if (uLeg.z < 0.5) {
    // a slide: 250 ms over the glaze on a shallow arc, never more than 3 mm off the face, turning to its heading on the way
    float e = clamp(t / 250.0, 0.0, 1.0);
    e = e * e * (3.0 - 2.0 * e);
    vec2 d = b.xy - a.xy;
    float bow = sin(3.1416 * e);
    p = mix(a.xy, b.xy, e) + vec2(-d.y, d.x) * 0.16 * bow * (aD.z - 0.5);
    lift = 2.4 * bow * (0.35 + 0.65 * aD.w);
    ang = a.z + turn(b.z - a.z) * e;
    ang += turn(atan(d.y, d.x + 0.0001) - ang) * 0.8 * bow * step(0.5, length(d));
  } else {
    // under an arriving word: down to nothing by scale in 80 ms where it lies, and up again in 80 where it goes (never by opacity)
    float k = clamp(t / 80.0, 0.0, 2.0);
    if (k < 1.0) { p = a.xy; ang = a.z; size = 1.0 - k; } else size = k - 1.0;
  }
  vec2 ax = vec2(cos(ang), sin(ang));
  vec4 at = vec4(p + (ax * position.x + vec2(-ax.y, ax.x) * position.y * aD.y) * aD.x * size, lift, 1.0);
  vWy = (modelMatrix * at).y;
  vN = normalMatrix * vec3(0.0, 0.0, 1.0);
  vUv = position.xy + 0.5;
  vK = 1.0;
  vZ = 0.0;
  vec4 mv = modelViewMatrix * at;
  vD = -mv.z;
  gl_Position = projectionMatrix * mv;
}`

/** the spray: one bamboo across the face (a culm, four twigs, fourteen leaves), every dab's seat and length (k), in the order the brush laid them: the culm first */
const spray = () => {
  const out: (Seat & { len: number })[] = []
  let seed = 1
  const rnd = () => hash(seed++ * 1.618 + 0.37)
  const bez = (p: number[][]) => (s: number): [number, number] => [(1 - s) ** 2 * p[0][0] + 2 * s * (1 - s) * p[1][0] + s * s * p[2][0], (1 - s) ** 2 * p[0][1] + 2 * s * (1 - s) * p[1][1] + s * s * p[2][1]]
  const long = (at: (s: number) => [number, number]) => { let l = 0; for (let i = 1; i <= 24; i++) { const [p, q] = [at((i - 1) / 24), at(i / 24)]; l += Math.hypot(q[0] - p[0], q[1] - p[1]) } return l }
  /** a stroke: dabs along `at` on tracks (`off`: shares of `half`, the blade's half width at its belly); a track stands only where the blade is as wide as it; `lap`: the share of a dab's length to the next; `gap`: a node */
  const stroke = (at: (s: number) => [number, number], half: number, off: number[], lens: [number, number], lap: number, blade: (s: number) => number, gap?: (s: number) => boolean) => {
    const L = long(at)
    for (const f of off) {
      for (let s = (0.5 * lens[0] * rnd()) / L; s < 1; ) {
        const len = lens[0] + (lens[1] - lens[0]) * rnd()
        if (Math.abs(f) <= blade(s) + 1e-6 && !gap?.(s)) {
          const [p, q, m] = [at(Math.max(0, s - 0.01)), at(Math.min(1, s + 0.01)), at(s)]
          const a = Math.atan2(q[1] - p[1], q[0] - p[0])
          out.push({ x: m[0] - Math.sin(a) * f * half, y: m[1] + Math.cos(a) * f * half, a: a + 0.12 * (rnd() - 0.5), len })
        }
        s += (len * lap) / L
      }
    }
  }
  // the culm, lower left to upper right, broken at its five nodes; then four twigs off it
  stroke(bez([[40, 300], [210, 215], [430, 60]]), 0, [0], [4.4, 5], 1, () => 1, (s) => (s * 5 + 0.08) % 1 < 0.045)
  for (const t of [[[128, 253], [190, 262], [250, 285]], [[222, 197], [310, 190], [400, 215]], [[323, 133], [420, 112], [500, 118]], [[222, 197], [200, 150], [150, 110]]]) stroke(bez(t), 0, [0], [3, 4], 1, () => 1)
  // the leaves, in fans at the twigs' ends and the culm's tip: where each starts, the way it hangs (degrees, y down), its length; five tracks, pointed at both ends, a little sag
  const LEAVES = [[250, 285, -8, 52], [250, 285, 24, 46], [400, 215, -16, 58], [400, 215, 18, 54], [400, 215, 52, 44], [500, 118, 4, 50], [500, 118, 36, 54], [500, 118, 72, 44], [430, 60, -18, 54], [430, 60, 14, 58], [430, 60, 46, 48], [150, 110, 150, 52], [150, 110, 118, 50], [150, 110, 84, 44]]
  for (const [x, y, deg, l] of LEAVES) {
    const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)]
    stroke(bez([[x + 3 * c, y + 3 * s], [x + 0.5 * l * c, y + 0.5 * l * s + 0.07 * l], [x + l * c, y + l * s]]), 4.6, [0, -0.5, 0.5, -0.86, 0.86], [3, 4.6], 0.8, (u) => Math.sin(Math.PI * u ** 0.75) ** 0.8)
  }
  return out
}

/** the border: the seat at `d` k along a track `inset` k in from the face's edge, clockwise from its top left corner */
const onBand = (inset: number, d: number): Seat => {
  const [x0, y0, x1, y1, rc] = [inset, inset, DABS.face[0] - inset, DABS.face[1] - inset, DABS.corner]
  const [sw, sh, arc] = [x1 - x0 - 2 * rc, y1 - y0 - 2 * rc, (Math.PI * rc) / 2]
  const round = (cx: number, cy: number, from: number) => (t: number): Seat => { const q = from + t / rc; return { x: cx + rc * Math.cos(q), y: cy + rc * Math.sin(q), a: q + Math.PI / 2 } }
  const legs: [number, (t: number) => Seat][] = [
    [sw, (t) => ({ x: x0 + rc + t, y: y0, a: 0 })], [arc, round(x1 - rc, y0 + rc, -Math.PI / 2)],
    [sh, (t) => ({ x: x1, y: y0 + rc + t, a: Math.PI / 2 })], [arc, round(x1 - rc, y1 - rc, 0)],
    [sw, (t) => ({ x: x1 - rc - t, y: y1, a: Math.PI })], [arc, round(x0 + rc, y1 - rc, Math.PI / 2)],
    [sh, (t) => ({ x: x0, y: y1 - rc - t, a: -Math.PI / 2 })], [arc, round(x0 + rc, y0 + rc, Math.PI)],
  ]
  for (const [len, f] of legs) { if (d <= len) return f(d); d -= len }
  return legs[0][1](0)
}
const bandLong = (inset: number) => 2 * (DABS.face[0] + DABS.face[1] - 4 * inset - 4 * DABS.corner) + 2 * Math.PI * DABS.corner

/** amendment 12 section 1's Fallback, "the boxes late": rows of fixed length in the layer's own block: three, five and three (the empty cup has none) */
const FIXED: AnchorBox[][] = [[3, 196], [5, 150], [3, 150], [0, 0]].map(([n, top]) => Array.from({ length: n }, (_, i) => ({ left: 40, top: top + 34 * i, right: i === n - 1 ? 420 : 560, bottom: top + 34 * i + 24 })))

/**
 * Run 29 (PROGRESS note 10): with words shown no dab rests inside a sent line's box grown by this much, k. The stage's check grows the words' boxes by
 * 8c, which on the face as built is 8.5 to 8.7k (at V16 and at 1366 by 768, r36-stage's own measurements): 9k here. `rule`: the least clear height
 * between the name and the next line for the one rule to be drawn there (twice the margin and the rule's own 3.4k).
 */
export const DAB_CLEAR = { k: 9, rule: 21.4 }
/** a dab's width as a share of its length (the same number its instance carries) */
const dabShare = (i: number) => 0.42 + 0.1 * hash(i * 2.3)
/** does a dab `len` k long, seated at `s`, reach into any of the boxes grown by the margin (its middle and its four corners, in k) */
const reaches = (s: Seat, len: number, share: number, boxes: AnchorBox[]) => {
  const [c, n, h, w, m] = [Math.cos(s.a), Math.sin(s.a), len / 2, (len * share) / 2, DAB_CLEAR.k]
  const pts = [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([u, v]) => [s.x + u * h * c - v * w * n, s.y + u * h * n + v * w * c])
  return boxes.some((b) => {
    if (pts.some(([x, y]) => x > b.left - m && x < b.right + m && y > b.top - m && y < b.bottom + m)) return true
    // as the stage measures it (r36-stage/tile.cjs): the line's box as it stands on the frame, upright round its four corners, grown 8c
    const q = [[b.left, b.top], [b.right, b.top], [b.right, b.bottom], [b.left, b.bottom]].map(([x, y]) => onFrame(x, y))
    const [x0, x1, y0, y1] = [Math.min(...q.map((p) => p[0])) - SEEN.grow, Math.max(...q.map((p) => p[0])) + SEEN.grow, Math.min(...q.map((p) => p[1])) - SEEN.grow, Math.max(...q.map((p) => p[1])) + SEEN.grow]
    return pts.some(([x, y]) => { const p = onFrame(x, y); return p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1 })
  })
}
/**
 * The face as it stands on the frame in the tea view at rest, u (PROGRESS note 10's corners, run 24, the same at V16 and at 1366 by 768; a wider
 * frame only moves them along x): top left, top right, bottom right, bottom left. `grow`: the stage's 8c in u (c is never more than u) and half a
 * pixel. If the tile's pose or the close lens changes, these four change with it.
 */
const SEEN = { quad: [[420.2, 598.5], [985.0, 636.0], [965.6, 1014.0], [412.5, 966.2]], grow: 8.5 }
/** a place on the face, k, to the frame, u: the one projective map of the face's rectangle onto `SEEN.quad` */
const onFrame = (() => {
  const [[ax, ay], [bx, by], [cx, cy], [dx, dy]] = SEEN.quad
  const [dx1, dx2, sx, dy1, dy2, sy] = [bx - cx, dx - cx, ax - bx + cx - dx, by - cy, dy - cy, ay - by + cy - dy]
  const det = dx1 * dy2 - dx2 * dy1
  const [g, h] = [(sx * dy2 - dx2 * sy) / det, (dx1 * sy - sx * dy1) / det]
  return (x: number, y: number): [number, number] => { const [u, v] = [x / DABS.face[0], y / DABS.face[1]]; const z = g * u + h * v + 1; return [((bx - ax + g * bx) * u + (dx - ax + h * dx) * v + ax) / z, ((by - ay + g * by) * u + (dy - ay + h * dy) * v + ay) / z] }
})()

/** `parent`: the tile's own space (x right, y up its face, z out of it); `id`: the tile's part id (the dabs are its marks: no line, sharp with it); `face`: its size, mm, and how far out of the slab the dabs lie */
export function buildDabs(kit: Kit, parent: THREE.Object3D, id: number, face: { wide: number; tall: number; z: number }) {
  const mm = face.wide / DABS.face[0]
  const seats = spray()
  const N = seats.length
  /** the dabs from the face's top to its foot (then left to right): the rows are filled in that order, so a dab goes to a row near it */
  const down = seats.map((_, i) => i).sort((i, j) => seats[i].y - seats[j].y || seats[i].x - seats[j].x)
  // the border's slots: three tracks, the outer and the inner a herringbone of leaves, the middle one along the band; a dab takes the slot on its own bearing from the face's middle
  const slots: Seat[] = []
  const total = DABS.band.reduce((a, inset) => a + bandLong(inset), 0)
  DABS.band.forEach((inset, t) => {
    const n = t === DABS.band.length - 1 ? N - slots.length : Math.round((N * bandLong(inset)) / total)
    for (let j = 0; j < n; j++) { const s = onBand(inset, ((j + 0.5 * (t % 2)) * bandLong(inset)) / n); slots.push({ ...s, a: s.a + (t === 1 ? 0 : (j % 2 ? 0.6 : -0.6) * (t ? -1 : 1)) }) }
  })
  const bearing = (s: Seat) => Math.atan2(s.y - DABS.face[1] / 2, s.x - DABS.face[0] / 2)
  const [bySeat, bySlot] = [seats.map((_, i) => i).sort((i, j) => bearing(seats[i]) - bearing(seats[j])), slots.map((_, i) => i).sort((i, j) => bearing(slots[i]) - bearing(slots[j]))]
  const border: Seat[] = []
  bySeat.forEach((i, n) => { border[i] = slots[bySlot[n]] })
  /** how much of the face the spray leaves bare: the share of 12k cells with no dab within 14k (55% asked) */
  let [cells, empty] = [0, 0]
  for (let cx = 6; cx < DABS.face[0]; cx += 12) for (let cy = 6; cy < DABS.face[1]; cy += 12) { cells++; if (!seats.some((s) => Math.hypot(s.x - cx, s.y - cy) < 14)) empty++ }
  const bare = Math.round((empty / cells) * 1000) / 1000

  const geo = new THREE.InstancedBufferGeometry()
  const plane = new THREE.PlaneGeometry(1, 1)
  geo.setIndex(plane.index)
  geo.setAttribute('position', plane.attributes.position)
  const [aS, aR, aF, aD] = [0, 1, 2, 3].map(() => new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4))
  /** a seat in k into the face's own mm (from its middle, y up) */
  const put = (to: THREE.InstancedBufferAttribute, i: number, s: Seat, w: number) => to.setXYZW(i, (s.x - DABS.face[0] / 2) * mm, (DABS.face[1] / 2 - s.y) * mm, -s.a, w)
  seats.forEach((s, i) => { put(aS, i, s, i / N); put(aR, i, s, 0); put(aF, i, border[i], 0); aD.setXYZW(i, s.len * mm, 0.42 + 0.1 * hash(i * 2.3), hash(i * 4.9), hash(i * 6.7)) })
  for (const [name, a] of [['aS', aS], ['aR', aR], ['aF', aF], ['aD', aD]] as const) geo.setAttribute(name, a)
  geo.instanceCount = N
  const pal = kit.look?.pal
  const ink: Ink = { fam: FAM_LIT, weight: 0, col: pal ? rgb(pal.jadeDeep) : kit.ink.JADE_DEEP.col }
  const tone = () => ({ value: new THREE.Vector3(...ink.col) })
  const clocks = { uLeg: { value: new THREE.Vector4() }, uT: { value: 1e6 } }
  // (the figure's fragment with every tone of it the one token: a dab is flat jadeDeep, never lit, never faded)
  const material = kit.mat(ink, -id, THREE.DoubleSide, MARK_BODY, new THREE.Vector4(), MARK_HEAD, { uHair: tone(), uCore: tone(), uSpat: tone(), uNear: tone(), uFar: tone(), ...clocks })
  material.vertexShader = DAB_VERT
  const mesh = new THREE.Mesh(geo, material)
  mesh.userData.id = -id
  mesh.position.set(0, face.tall / 2, face.z)
  mesh.castShadow = mesh.receiveShadow = false
  mesh.layers.set(2) // drawn, but in no shadow pass (as the figure)
  mesh.frustumCulled = false
  parent.add(mesh)

  let kind: DabPhase = 0
  let leg: { token: object; to: DabPhase } | null = null
  let aim: { layer: number; lines: AnchorBox[] } = { layer: 0, lines: [] }
  let fixed = true
  let ruled = false
  /** run 29: how many of the border's dabs were moved off a slot that reached into a line's grown box, the last time the border was laid */
  let cleared = 0
  const sorted = (lines: AnchorBox[]) => lines.filter((b) => b.right - b.left > 4 && b.bottom - b.top > 2).sort((a, b) => a.top - b.top || a.left - b.left)
  /** the rows of the layer aimed at: a bar of dabs for each line of its words, as long as the line; the dabs shared by the lines' lengths */
  const layRows = () => {
    const own = sorted(aim.lines)
    fixed = own.length === 0
    const list = fixed ? FIXED[aim.layer] ?? [] : own
    if (!list.length) return
    const wide = list.map((b) => Math.max(8, b.right - b.left))
    const sum = wide.reduce((a, w) => a + w, 0)
    const n = wide.map((w) => Math.floor((N * w) / sum))
    for (let i = 0, left = N - n.reduce((a, v) => a + v, 0); left > 0; i = (i + 1) % n.length, left--) n[i]++
    let from = 0
    list.forEach((b, r) => {
      const chunk = down.slice(from, from + n[r]).sort((i, j) => seats[i].x - seats[j].x)
      from += n[r]
      chunk.forEach((i, j) => put(aR, i, { x: b.left + ((j + 0.5 + 0.6 * (hash(i * 3.3) - 0.5)) / n[r]) * (b.right - b.left), y: (b.top + b.bottom) / 2 + (hash(i * 7.1) - 0.5) * Math.min(0.34 * (b.bottom - b.top), 9), a: 0.5 * (hash(i * 5.7) - 0.5) }, (r + j / n[r]) / list.length))
    })
    aR.needsUpdate = true
  }
  /** the border of the layer aimed at: every dab in its slot; and under the name (layer 1 alone, where the stage's lines leave room: 18k clear between the name and the next line) the one rule */
  const layFrame = () => {
    const own = aim.layer === 0 ? sorted(aim.lines) : []
    let rule: { x: number; y: number } | null = null
    if (own.length > 1) {
      const tall = Math.max(...own.map((b) => b.bottom - b.top))
      let k = -1
      own.forEach((b, i) => { if (b.bottom - b.top >= 0.8 * tall) k = i })
      const next = own[k + 1]
      // (run 29: the rule only where it clears both lines' boxes grown by the margin: 21.4k or more between them; 18 before, and its dabs stood inside both)
      if (next && next.top - own[k].bottom >= DAB_CLEAR.rule) rule = { x: own[k].left, y: (own[k].bottom + next.top) / 2 }
    }
    const n = Math.ceil(N / DABS.every)
    // (run 29: and only where the rule's own two ends clear every line as the stage measures it, upright on the frame: else no rule, the border whole)
    const at = rule
    if (at && [0.5, n - 0.5].some((j) => reaches({ x: at.x + (j / n) * DABS.rule, y: at.y, a: 0 }, 5, 0.52, aim.lines))) rule = null
    ruled = !!rule
    // run 29: a dab whose slot reaches into a sent line's box grown by the margin rests on the nearest slot that does not (two dabs on one slot; it is
    // found once, here, when the border is laid: nothing a frame)
    const boxes = aim.lines.filter((b) => b.right > b.left && b.bottom > b.top)
    cleared = 0
    for (let i = 0; i < N; i++) {
      if (rule && i % DABS.every === 0) { put(aF, i, { x: rule.x + ((i / DABS.every + 0.5) / n) * DABS.rule, y: rule.y + 0.6 * (hash(i * 1.9) - 0.5), a: 0.16 * (hash(i * 8.3) - 0.5) }, 0); continue }
      let seat = border[i]
      if (boxes.length && reaches(seat, seats[i].len, dabShare(i), boxes)) {
        let [best, far] = [-1, Infinity]
        for (let j = 0; j < N; j++) { const d = Math.hypot(border[j].x - seat.x, border[j].y - seat.y); if (d < far && !reaches(border[j], seats[i].len, dabShare(i), boxes)) { far = d; best = j } }
        if (best >= 0) { seat = border[best]; cleared++ }
      }
      put(aF, i, seat, 0)
    }
    aF.needsUpdate = true
  }
  const settle = (to: DabPhase) => { leg = null; kind = to; clocks.uLeg.value.set(to, to, 0, 0); clocks.uT.value = 1e6 }

  return {
    /** how many dabs are drawn */
    count: N,
    /** the share of the face the spray leaves bare */
    bare,
    /** where the dabs stand now (in flight: where they are going) */
    get phase() { return (['spray', 'rows', 'frame'] as const)[leg ? leg.to : kind] },
    /** the rows last laid were the Fallback's fixed rows (no lines had come for the layer); the rule under the name stands */
    get fixed() { return fixed },
    get ruled() { return ruled },
    get cleared() { return cleared },
    /** the layer the next legs go to (0 to 3), and its lines of words in k */
    aim(layer: number, lines: AnchorBox[]) { aim = { layer, lines } },
    /**
     * Run 29 (note 10: a later `setTeaLines` for a layer replaces the first): the aimed layer's lines came again, changed. What stands or is on its way
     * from them is laid again from the latest, once: the rows (a leg to them in flight goes on to the new seats), the border and its rule. Before the
     * rows' leg has begun nothing is laid: that leg lays from these. Answers whether anything drawn changed (one frame is owed).
     */
    relay(layer: number, lines: AnchorBox[]) {
      if (layer !== aim.layer) return false
      aim = { layer, lines }
      const to = leg ? leg.to : kind
      if (to === 0) return false
      if (to === 1 || leg) layRows()
      if (to === 2) layFrame()
      return true
    },
    /** at rest in a phase, at once (a cut, reduced motion) */
    rest(to: DabPhase) { if (to === 1) layRows(); if (to === 2) layFrame(); settle(to) },
    /**
     * One leg of the way, `ms` into it: to `to` from wherever the dabs stand, a slide (each on its own delay, `spread` ms from the first to the last, then
     * DABS.travel) or, `blink`, down to nothing by scale and up again in reading order (DABS.blink). `token`: the leg's own (its first call lays what it
     * goes to); `done`: its last call.
     */
    move(token: object, to: DabPhase, blink: boolean, spread: number, ms: number, done: boolean) {
      if (leg?.token !== token) {
        if (to === 1) layRows()
        if (to === 2) layFrame()
        leg = { token, to }
        clocks.uLeg.value.set(kind, to, blink ? 1 : 0, spread)
      }
      clocks.uT.value = ms
      if (done) settle(to)
    },
    dispose: () => { geo.dispose(); material.dispose() },
  }
}
