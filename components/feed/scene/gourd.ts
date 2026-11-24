// Redesign v4, direction 04 §8: the 问 gourd, in the question single's place, and the figure that leaves it.
// The gourd: two bulbs (a lathe), an ink stand and stopper, a cord at the waist, 问 on the upper bulb. At rest it does
// not glow, pulse or move. The figure is the screen's glass broken small: flat upright shards in `rain`, `jade` and
// `glass`, placed by the clock alone (no state of their own): they leave the mouth in a column, take their places from
// the bottom up (tail, body, shoulders, head last and brightest), drift while held, and drain back. Never a likeness:
// a head and shoulders on a body that narrows to a tail, and nothing else.
import * as THREE from 'three'

import { FAM_JADE, rgb } from './inks'
import type { Ink } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { GLYPH_BODY } from './shaders'

/** Where it stands on the table (between player and tea), its height (1.25 of the kettle's), the yaw 问 faces (MAIN's lens). */
export const GOURD = { x: 465, z: 70, h: 230, mouth: 11.7, yawDeg: -14, glyph: 49 }
/**
 * §8 with amendment 01 §9: the figure: its height over the mouth (2.4 gourd heights = 4.6 head heights), its fragments
 * (10,500: the 9,000 asked held 83 to 88% of the core as the holes wandered; 7,000 to 12,000 allowed; Fallback 5,000 at 4 to 8 mm), its free motes, and its beats, ms. `ready` is 1,860, not 1,900: the event
 * is sent on the first frame after it, and under a loaded GPU that frame came 60 to 90 ms late (the stage's 2,300 is the test).
 */
// (amendment 07 §3: 16,800, 1.6 times the 10,500 before: the core's pieces are a third of the size)
export const FIGURE = { h: 2.4 * GOURD.h, count: 16800, motes: 40, size: [2.5, 6] as [number, number], leave: [300, 900], place: [900, 1710], ready: 1860, drain: 600, scatter: 500, cloud: 600, stopper: 250, dim: 600, halo: 300 }

const hash = (n: number) => {
  const v = Math.sin(n * 12.9898) * 43758.5453
  return v - Math.floor(v)
}
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/**
 * Direction 04 amendment 04 §6 (the owner: "the gourd figure should resemble a panda"): the form "sat up", in head
 * heights H, mm. From the mouth up: a tail 1.15 H in one S-curve; the seat (the belly's foot, where the tail begins); a
 * round belly 1.7 H wide, closed 1.25 H under the shoulder line; a yoke 1.5 H wide over the shoulders running on as two
 * arms 0.38 H wide down the body's sides; no neck: a head 1 H tall and 1.15 H wide sat 0.10 H into the shoulders; two
 * round ears 0.36 H across on its corners, standing 0.08 H over the crown (3.38 H: the figure's top). Two tones laid by
 * marking, as a carver cuts a panda from jade of two colours. This site's own: no eye, mouth, nose, outline, hands, legs.
 */
const H = FIGURE.h / 3.38
/** `seat`: over the mouth; `lean`: the body's middle line right of the mouth (away from the questions, clear of the lantern); over the seat: the shoulder line, the head's middle */
const FORM = { seat: 1.15 * H, lean: 0.9 * H, shoulders: 1.25 * H, head: 1.65 * H }
const capsule = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
  return Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t)
}
/** how far a point stands outside the belly and shoulders (mm from the seat; negative: inside) */
const bodySd = (x: number, y: number) => Math.min((Math.hypot(x / (0.85 * H), (y - 0.6 * H) / (0.6 * H)) - 1) * 0.6 * H, capsule(x, y, -0.5 * H, 1.01 * H, 0.5 * H, 1.01 * H) - 0.24 * H)
/** and outside an arm (`side` -1 the questions' side, 1 the far one): from the shoulder down the body's side to a rounded end 0.95 H under the shoulder line */
const armSd = (x: number, y: number, side: number) => capsule(x, y, side * 0.62 * H, 1.03 * H, side * 0.76 * H, 0.3 * H) - 0.19 * H
/** the head about its own middle: an ellipsoid 1.15 x 1 H; the ears and the patches in its own plane */
const HEAD = { r: [0.575 * H, 0.5 * H, 0.45 * H], ear: [0.46 * H, 0.4 * H, 0.18 * H], patch: [0.25 * H, -0.04 * H, 0.12 * H, 0.16 * H] }
/** inside a patch (a leaning oval, its top toward the centre line): under 1 */
const inPatch = (x: number, y: number) => {
  const [px, py] = [Math.abs(x) - HEAD.patch[0], y - HEAD.patch[1]]
  const [c, sn] = [Math.cos((25 * Math.PI) / 180), Math.sin((25 * Math.PI) / 180)]
  return Math.hypot((px * c + py * sn) / HEAD.patch[2], (-px * sn + py * c) / HEAD.patch[3])
}
/**
 * Amendment 04 §6, the hold: it moves around and sits lazily. A pose, from the form: the seat's travel (H: away from the
 * questions, up), the body's roll away and pitch back from the lens (degrees), the head sunk into the shoulders (H), its
 * tilt away, tip up and turn away (degrees), each arm's end moved (H: across, up; -1 the questions' side arm first).
 */
type Pose = { seat: [number, number]; roll: number; pitch: number; sink: number; tilt: number; tip: number; turn: number; arms: [[number, number], [number, number]] }
const POSES: Record<'form' | 'slumped' | 'arm' | 'up' | 'rolled', Pose> = {
  form: { seat: [0, 0], roll: 0, pitch: 0, sink: 0, tilt: 0, tip: 0, turn: 0, arms: [[0, 0], [0, 0]] },
  // (a) slumped: the belly forward, the shoulders round, both arms' ends lying on the belly
  slumped: { seat: [0, -0.3], roll: 0, pitch: 10, sink: 0.18, tilt: 0, tip: 0, turn: 0, arms: [[0.25, 0.04], [-0.25, 0.04]] },
  // (b) on one arm: leaning away, the far arm straight down with the weight on it, the other across the belly
  arm: { seat: [0.35, -0.15], roll: 14, pitch: 0, sink: 0, tilt: -8, tip: 0, turn: 0, arms: [[0.5, 0.1], [0.24, -0.3]] },
  // (d) looking up
  up: { seat: [0, -0.1], roll: 0, pitch: 6, sink: 0, tilt: 0, tip: 15, turn: 15, arms: [[0, 0], [0, 0]] },
  // (c) rolled toward the questions about its seat, the head lolling further
  rolled: { seat: [0.25, -0.25], roll: -20, pitch: 0, sink: 0, tilt: -10, tip: 0, turn: 0, arms: [[0.25, 0.04], [-0.25, 0.04]] },
}
export type FigurePose = keyof typeof POSES
/** the clock: the form for 2 s, then round and round, never by chance: each pose's name and its rest, s (a move's 2.4 s is its first part) */
const ROUND: [FigurePose, number][] = [['slumped', 10], ['arm', 9], ['up', 8], ['rolled', 11]]
const MOVE = { ms: 2400, long: 3000, sit: 600, stay: 4000 }

export function buildGourd(kit: Kit) {
  const pal = kit.look!.pal
  const { INK } = kit.ink
  const object = 'gourd'
  const { x, z, h } = GOURD
  /** the profile below is drawn 216 high */
  const K = h / 216
  const group = new THREE.Group()
  group.position.set(x, TOP_Y, z)
  group.scale.setScalar(K)
  kit.scene.add(group)
  const parent = group
  const ids: [number, number] = [kit.peekId(), 0]
  kit.brush.tag = { name: 'gourd', group: 2, line: false, protect: true }
  // the stand
  kit.mesh(new THREE.CylinderGeometry(36, 40, 8, 48), INK, [0, 4, 0], { parent, object })
  // the body: `top` by night, `sheet` by day
  // (direction 04 amendment 03 §4: the gourd is carved of the disc's jade: family 7, lit as stone by light.ts `stone`)
  const BODY: Ink = { fam: FAM_JADE, weight: 0, col: rgb(pal.jade) }
  const profile = [[0, 8], [30, 9], [48, 22], [56, 44], [57, 62], [52, 84], [38, 104], [24, 118], [20, 124], [27, 134], [35, 148], [36, 160], [30, 176], [17, 190], [11, 198], [11, 203]]
  // amendment 04 §2 (a): no chord off the curve at the contact pose: the profile is a spline through its sixteen points, 96 of it, turned in 128
  const curve = new THREE.SplineCurve(profile.slice(1).map(([r, y]) => new THREE.Vector2(r, y)))
  const outline = [new THREE.Vector2(0, 8), ...curve.getPoints(95)]
  /** the body's radius at a height of the profile */
  const radiusAt = (y: number) => { let best = outline[1]; for (const q of outline) if (Math.abs(q.y - y) < Math.abs(best.y - y)) best = q; return best.x }
  const body = kit.mesh(new THREE.LatheGeometry(outline, 128), BODY, [0, 0, 0], { parent, object, side: THREE.DoubleSide })
  // the cord at the waist: a line
  const cord = kit.mesh(new THREE.TorusGeometry(21.5, 1.6, 8, 48).rotateX(Math.PI / 2), INK, [0, 122, 0], { parent, object, cast: false })
  // the stopper (it lifts and hangs by its cord when the gourd opens)
  const stopper = kit.mesh(new THREE.CylinderGeometry(8, 10, 13, 24), INK, [0, 209.5, 0], { parent, object })
  // 问 on the upper bulb: `letter` by night, `ink` by day; a lit face (it is lettering: its token flat)
  let tex: THREE.CanvasTexture | null = null
  if (kit.look?.han) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024 // (amendment 04 §2 (b): half a device px a texel at the contact pose)
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = `832px ${kit.look.han}`
      ctx.fillText('问', 512, 544)
      tex = new THREE.CanvasTexture(canvas)
      tex.anisotropy = 16
      // (amendment 03 §4: 问 in `ink` on the stone, in both themes)
      const ink: Ink = { fam: 5, weight: 0, col: rgb(pal.ink) }
      const yaw = (GOURD.yawDeg * Math.PI) / 180
      const glyph = kit.mesh(new THREE.PlaneGeometry(GOURD.glyph, GOURD.glyph), ink, [37 * Math.sin(yaw), 154, 37 * Math.cos(yaw)], { parent, object, id: body.userData.id as number, cast: false })
      glyph.rotation.y = yaw
      glyph.material = kit.mat(ink, body.userData.id as number, THREE.FrontSide, GLYPH_BODY, new THREE.Vector4(), 'uniform sampler2D tMap;', { tMap: { value: tex } })
    }
  }
  // -- amendment 04 §1: the card slot: a moulded collar on the lower bulb's front, the gourd's third fitting ---------
  // W: the lower bulb at its widest; the slot's middle 12 degrees round from the meridian that faces MAIN's lens, toward the lantern, 0.46 of the lower bulb's height up
  const W = 114
  // (run 2, the amendment's Fallback, taken: under 问 the 0.50 W collar with half-round ends at 0.46 read as a mouth. It is
  // 0.40 W wide and 0.38 of the bulb's height up; and past the Fallback: its corners are a card slot's (2 mm), not lips', and
  // the card stands 0.03 W proud with a 0.05 W grip, so a pale tab is seen standing out of a rectangular frame)
  const FIT = { collar: [0.4, 0.12], slot: [0.35, 0.062], card: [0.33, 0.05], corner: 2, proud: 0.03 }
  const SLOT = { yaw: ((GOURD.yawDeg - 12) * Math.PI) / 180, y: 8 + 0.38 * 114 }
  /** a strip bent to the bulb's curve, its corners rounded by `rad` mm: `wide` and `tall` mm, standing `proud` of the stone */
  const strip = (wide: number, tall: number, proud: number, ink: Ink, id: number, rad = FIT.corner) => {
    const [n, pos, idx] = [56, [] as number[], [] as number[]]
    const r0 = radiusAt(SLOT.y)
    for (let i = 0; i <= n; i++) {
      const u = (i / n - 0.5) * wide
      // the half-rounds at the two ends
      const e = Math.max(0, Math.abs(u) - (wide / 2 - rad))
      const hh = tall / 2 - rad + Math.sqrt(Math.max(0, rad * rad - e * e))
      const a = SLOT.yaw + u / r0
      for (const y of [SLOT.y - hh, SLOT.y + hh]) { const r = radiusAt(y) + proud; pos.push(r * Math.sin(a), y, r * Math.cos(a)) }
      if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    return kit.mesh(geo, ink, [0, 0, 0], { parent, object, id, cast: false, side: THREE.DoubleSide })
  }
  const collarId = kit.newId()
  strip(FIT.collar[0] * W, FIT.collar[1] * W, 0.012 * W, INK, collarId)
  strip(FIT.slot[0] * W, FIT.slot[1] * W, 0.016 * W, { fam: 5, weight: 0, col: rgb(pal.bed) }, collarId, 1)
  // at rest the card is seated: its grip edge, one jade stripe carrying the gourd's own light (the stone's family)
  const stripe = strip(FIT.card[0] * W, FIT.card[1] * W, FIT.proud * W, BODY, collarId, 1)
  ids[1] = kit.peekId() - 1
  kit.brush.tag = null

  // -- the figure (amendment 01 §9): a closed body of small bright fragments, with a head ------------------
  const N = FIGURE.count + FIGURE.motes
  const mouth: V3 = [x, TOP_Y + 203 * K, z]
  /** per fragment: its seat (the body's from the mouth; head and jaw from the head's middle), its part (0 body, 1 head, 2 mote), size, three random numbers, how deep it lies inside the form (mm) */
  const seat = new Float32Array(N * 3)
  const info = new Float32Array(N * 6)
  const part = new Uint8Array(N)
  const tone = new Float32Array(N * 4)
    let made = 0
  const put = (p: number, sx: number, sy: number, sz: number, k: number, deep: number, lit: number) => {
    seat.set([sx, sy, sz], made * 3)
    info.set([FIGURE.size[0] + (FIGURE.size[1] - FIGURE.size[0]) * hash(k * 2.3 + 8.8), hash(k + 0.11), hash(k + 0.37), hash(k + 0.73), deep, 0], made * 6)
    part[made++] = p
    void lit
  }
  // parts: 0 belly and shoulders, 1 head (ears and patches ride it), 2 mote, 3 and 4 the arms (questions' side, far side), 5 tail.
  // tones: 0 pale, 1 `jade` (the tail's third at the mouth, motes), 2 yoke and arms, 3 patches, 4 ears (the dark tone, turned on in that order)
  const mark = (p: number, t: number) => { part[made - 1] = p; tone.fill(t, (made - 1) * 4, made * 4) }
  // the head: dense, no hole opens in it; a patch is a marking of its front, crumbled at its border over 0.04 H
  const headN = Math.round(FIGURE.count * 0.15)
  for (let k = 0; made < headN; k++) {
    const [a, c, r] = [hash(k * 1.9 + 4.1) * Math.PI * 2, 2 * hash(k * 6.1 + 1.7) - 1, hash(k * 5.3 + 2.9) ** 0.3]
    const n: V3 = [Math.sqrt(1 - c * c) * Math.cos(a), c, Math.sqrt(1 - c * c) * Math.sin(a)]
    // (widest below its middle)
    const [hx, hy, hz] = [n[0] * HEAD.r[0] * r * (1 - 0.1 * n[1]), n[1] * HEAD.r[1] * r, n[2] * HEAD.r[2] * r]
    put(1, hx, hy, hz, k + 0.5, (1 - r) * HEAD.r[0], 2)
    mark(1, hz > 0 && inPatch(hx, hy) + 0.25 * (hash(k * 2.7 + 5.5) - 0.5) < 1 ? 3 : 0)
  }
  // the patches and the ears are filled (85% cover or more), never holes: 150 more a patch on the head's front, 270 an ear
  for (let k = 0; k < 840; k++) {
    const [side, a, r] = [k % 2 ? 1 : -1, hash(k * 3.1 + 0.4) * Math.PI * 2, Math.sqrt(hash(k * 7.3 + 2.2))]
    if (k < 300) {
      const [ox, oy] = [HEAD.patch[2] * r * Math.cos(a), HEAD.patch[3] * r * Math.sin(a)]
      const [c, sn] = [Math.cos((25 * Math.PI) / 180), Math.sin((25 * Math.PI) / 180)]
      const [hx, hy] = [side * (HEAD.patch[0] + ox * c - oy * sn), HEAD.patch[1] + ox * sn + oy * c]
      put(1, hx, hy, HEAD.r[2] * Math.sqrt(Math.max(0.05, 1 - (hx / HEAD.r[0]) ** 2 - (hy / HEAD.r[1]) ** 2)) + 2, k + 0.6, 0.2 * H, 2)
      mark(1, 3)
    } else {
      put(1, side * HEAD.ear[0] + HEAD.ear[2] * r * Math.cos(a), HEAD.ear[1] + HEAD.ear[2] * r * Math.sin(a), (hash(k * 1.3) - 0.5) * 0.12 * H, k + 0.6, (1 - r) * HEAD.ear[2], 2)
      mark(1, 4)
    }
  }
  // the tail: one S-curve from the seat to the mouth (seat: across it, mm; along it, 0 at the mouth; depth); it thins to 40% at the mouth
  const tailN = made + Math.round(FIGURE.count * 0.09)
  for (let k = 0; made < tailN; k++) {
    const v = hash(k * 7.7 + 1.3)
    if (hash(k * 5.9 + 3.3) > 0.4 + 0.6 * v) continue
    const half = GOURD.mouth * 0.55 + (0.32 * H - GOURD.mouth * 0.55) * smooth(0, 1, v) ** 1.25
    put(5, (2 * hash(k * 3.1 + 0.7) - 1) * half, v, 0.2 * H * (hash(k * 1.9 + 4.1) - 0.5) * v, k, 0.3 * half, 0)
    mark(5, v < 1 / 3 ? 1 : 0)
  }
  // the body: by area inside the silhouette; light inside a tone is density (95% on the questions' side, 70% on the far one)
  for (let k = 0; made < FIGURE.count && k < FIGURE.count * 60; k++) {
    const [px, py] = [(hash(k * 3.1 + 0.7) - 0.5) * 2.3 * H, hash(k * 7.7 + 1.3) * 1.32 * H]
    const [db, dl, dr] = [bodySd(px, py), armSd(px, py, -1), armSd(px, py, 1)]
    const d = Math.min(db, dl, dr)
    const keep = (d < 0 ? 1 : Math.max(0, 1 - d / (0.05 * H)) ** 2) * (px < 0 ? 0.95 : 0.7)
    if (hash(k * 5.9 + 3.3) > keep) continue
    // (an arm's own fringe is the arm's: left to the body it stood as a dotted outline where the arm had been)
    const arm = Math.min(dl, dr) < 0.05 * H && Math.min(dl, dr) <= db + 0.3 * H
    const side = dl < dr ? -1 : 1
    put(0, px, py, arm ? 0.16 * H + 0.1 * H * (hash(k * 1.9 + 4.1) - 0.5) : 0.34 * H * (hash(k * 1.9 + 4.1) - 0.5) * Math.min(1, Math.max(0.2, -db / (0.4 * H))), k, -d, 0)
    // the yoke: a band 0.45 H deep over the shoulders; its border a crumbled zone 0.04 H wide
    const yoke = py + 0.04 * H * (hash(k * 4.9 + 6.1) - 0.5) > FORM.shoulders - 0.45 * H
    mark(arm ? (side < 0 ? 3 : 4) : 0, arm || yoke ? 2 : 0)
    // (an arm's fragment keeps how far down the arm it lies: 0 at the shoulder, 1 at the end)
    if (arm) info[(made - 1) * 6 + 5] = Math.min(1, Math.max(0, (1.03 * H - py) / (0.73 * H)))
  }
  const bodyN = made
  // Amendment 07 §3 (every piece was one size at one density in one of two flat tones): three sizes, three depths, and a fall of
  // tone from each mass's core to its rim. By how deep a piece lies in its mass: the deepest 45% are the core (1.8 to 3 mm: 3 to
  // 5u on ASK's frame), the shallowest 15% rim plates (6 to 11 mm, one in three oblong 1:2), the rest the body (3.6 to 5.5 mm).
  // A quarter (the plates and the body's largest) stand 40 to 80 mm behind at 0.45 of their tone; a fifth of the core stands
  // 30 mm forward. The fall, the back layer and the glints (7% of the core, held still: the Fallback) ride the tone's fraction.
  const asp = new Float32Array(N).fill(1)
  const classes = { core: 0, body: 0, rim: 0, back: 0, front: 0, glints: 0 }
  {
    const rel = (i: number) => info[i * 6 + 4] / (part[i] === 1 ? HEAD.r[0] : 0.6 * H) + 0.08 * (hash(i * 1.37 + 0.2) - 0.5)
    const order = Array.from({ length: bodyN }, (_, i) => i).sort((a, b) => rel(b) - rel(a))
    order.forEach((i, rank) => {
      const [q, r1, r2] = [rank / bodyN, hash(i * 3.3 + 1.1), hash(i * 5.7 + 2.3)]
      const cls = q < 0.45 ? 0 : q < 0.85 ? 1 : 2
      info[i * 6] = cls === 0 ? 1.8 + 1.2 * r1 : cls === 1 ? 3.6 + 1.9 * r1 : 6 + 5 * r1
      if (cls === 2 && r2 < 0.34) asp[i] = 0.5
      const back = cls === 2 || (cls === 1 && r1 > 0.75)
      const front = cls === 0 && r2 < 0.2
      const glint = cls === 0 && !front && r2 > 0.93
      if (back) seat[i * 3 + 2] -= 40 + 40 * r2
      if (front) seat[i * 3 + 2] += 30
      // (each piece's own facing: 12% either way, laid in the fall)
      const fall = Math.min(1, Math.max(0, 1 - (q - 0.2) / 0.75 + 0.24 * (r2 - 0.5)))
      const code = glint ? 0.45 : 0.2 * fall * 0.98 + (back ? 0.22 : 0)
      for (let v = 0; v < 4; v++) tone[i * 4 + v] += code
      classes[cls === 0 ? 'core' : cls === 1 ? 'body' : 'rim']++
      if (back) classes.back++
      if (front) classes.front++
      if (glint) classes.glints++
    })
  }
  // the free motes: within 1.2 figure heights, rising at 20 mm a second
  for (let k = 0; made < N; k++) { put(2, FORM.lean + (hash(k * 3.7 + 0.9) - 0.5) * 3.4 * H, hash(k * 9.1 + 0.4) * 1.2 * FIGURE.h, (hash(k * 2.9) - 0.5) * 60, k + 0.25, 0, 0); mark(2, hash(made) < 0.6 ? 0 : 1) }
  const pos = new Float32Array(N * 12)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 12).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(N * 8), 2))
  geo.setAttribute('aK', new THREE.BufferAttribute(tone, 1))
  geo.setIndex(Array.from({ length: N }, (_, i) => [0, 1, 2, 0, 2, 3].map((v) => i * 4 + v)).flat())
  const LIT: Ink = { fam: 5, weight: 0, col: rgb(pal.rain) }
  /** x: how far the markings have turned from pale to the dark tone (0..1: yoke and arms, then patches, then ears) */
  const marks = new THREE.Vector4(0)
  const vec = (hex: string) => new THREE.Vector3(...rgb(hex))
  const shards = kit.mesh(geo, LIT, mouth, { id: -kit.newId(), cast: false })
  // (`mirKeep`: the figure has a mirror image in the pool, unlike the other marks)
  // amendment 07 §3: the pale tone falls from its core to its rim (night: `rain` to `rain` 45% toward `jade`); the dark markings give
  // light too (`jade` 35% toward `jadeDeep`, a lit emerald, with the same fall); the back layer stands at 0.45. By day a positive
  // print: pale parts the day's `jade`, markings `ink`, rim plates `jade` 35% toward the wall, glints `sheet` flecks.
  const night = kit.look?.theme === 'dark'
  const mixHex = (a: string, b: string, k: number) => new THREE.Vector3(...rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k))
  const darkTone = night ? mixHex(pal.jade, pal.jadeDeep, 0.35) : vec(pal.ink)
  shards.material = kit.mat(LIT, shards.userData.id as number, THREE.DoubleSide, `
    float tn = floor(vK + 0.02);
    float fr = vK - tn;
    float glint = step(0.435, fr);
    float back = (1.0 - glint) * step(0.215, fr);
    float fall = clamp((fr - 0.22 * back) / 0.2, 0.0, 1.0);
    vec3 pale = mix(uT0r, uT0, fall);
    col = tn < 0.5 ? pale : tn < 1.5 ? uT1 : mix(pale, mix(uT2r, uT2, fall), clamp((uP.x - (tn - 2.0) * 0.3) / 0.4, 0.0, 1.0));
    if (glint > 0.5 && tn < 0.5) col = uTg;
    col = mix(col, uBk, 0.55 * back);
    mirKeep = true;`, marks, 'uniform vec3 uT0; uniform vec3 uT0r; uniform vec3 uT1; uniform vec3 uT2; uniform vec3 uT2r; uniform vec3 uTg; uniform vec3 uBk;', {
    uT0: { value: night ? mixHex(pal.rain, pal.jade, 0.1) : vec(pal.jade) }, uT0r: { value: night ? mixHex(pal.rain, pal.jade, 0.45) : mixHex(pal.jade, pal.glass, 0.35) }, uT1: { value: vec(pal.jade) },
    uT2: { value: darkTone }, uT2r: { value: night ? darkTone.clone().lerp(vec(pal.bed), 0.35) : mixHex(pal.ink, pal.jade, 0.2) }, uTg: { value: vec(night ? pal.rain : pal.sheet) }, uBk: { value: vec(night ? pal.bed : pal.glass) },
  })
  shards.layers.set(2) // drawn, but in no shadow pass (as the steam)
  shards.frustumCulled = false
  shards.visible = false
  /** the clock: `out` 0..1 how far the figure has left the gourd as time (ms into the rise; `ready` or more: formed) */
  let at = 0
  let shake: { t0: number; kind: 'scatter' | 'cloud'; pick: number } | null = null
  /** the head's turn toward the questions, rad (25 to 10 degrees over 6 s; 35 while a row is hovered), and the lens's right and up (the fragments face the lens) */
  let turn = (10 * Math.PI) / 180
  /** the head's tilt toward a hovered row, degrees */
  let nod = 0
  let hovered = false
  let writing = false
  let lastNow: number | null = null
  const facing = { right: [1, 0, 0] as V3, up: [0, 1, 0] as V3 }
  /** the holes: one or two, in the belly's lower half only; each wanders and closes over 3 to 5 s (from the seat: across, up, period) */
  const HOLES = [[-0.3, 0.38, 3.4], [0.34, 0.3, 4.3]] as const
  // -- the hold's clock and the pose in hand ------------------------------------------------------------------
  const mixPose = (a: Pose, b: Pose, e: number): Pose => {
    const m = (p: number, q: number) => p + (q - p) * e
    return { seat: [m(a.seat[0], b.seat[0]), m(a.seat[1], b.seat[1])], roll: m(a.roll, b.roll), pitch: m(a.pitch, b.pitch), sink: m(a.sink, b.sink), tilt: m(a.tilt, b.tilt), tip: m(a.tip, b.tip), turn: m(a.turn, b.turn), arms: [[m(a.arms[0][0], b.arms[0][0]), m(a.arms[0][1], b.arms[0][1])], [m(a.arms[1][0], b.arms[1][0]), m(a.arms[1][1], b.arms[1][1])]] }
  }
  /** the heavy part first (cubic 0.5, 0, 0.2, 1, near enough) */
  const heavy = (k: number) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 2.6
  let pose: FigurePose = 'form'
  /** the move in hand: from where the figure lay, to `pose`, since `t0` (ms), over `ms` */
  let move = { from: POSES.form, t0: -1e9, ms: 1 }
  /** the hold's own clock, s (it stands while a row is hovered and while it sits up for an answer), and until when it sits up, ms */
  let clock = 0
  let sitUntil = 0
  let held: number | null = null
  /** reduced motion: formed, it lies slumped and still (the rise's own frames are placed without a clock too: they keep the form) */
  let still = false
  /** the pose as it lies now, the fragments' lag apart (the anchors and the halo read it) */
  let lying: Pose = POSES.form
  const go = (next: FigurePose, now: number, ms: number) => {
    if (next === pose) return
    move = { from: lying, t0: now, ms }
    pose = next
  }
  /** which pose the clock asks for at `c` seconds into the hold */
  const due = (c: number): FigurePose => {
    if (c < 2) return 'form'
    let r = (c - 2) % ROUND.reduce((n, p) => n + p[1], 0)
    for (const [name, rest] of ROUND) { if (r < rest) return name; r -= rest }
    return 'slumped'
  }
  /**
   * Place every fragment for `ms` into the rise (FIGURE.ready or more: formed) at wall-clock `now` (the hold's motion; null: still).
   * Draining is the rise run backward over FIGURE.drain (the head, placed last, goes first).
   */
  const place = (ms: number, now: number | null) => {
    at = ms
    shards.visible = ms > FIGURE.leave[0]
    stopper.position.set(26 * smooth(0, FIGURE.stopper, ms), 209.5 + 26 * Math.sin(Math.PI * Math.min(1, ms / FIGURE.stopper)) - 30 * smooth(0, FIGURE.stopper, ms), 0)
    stopper.rotation.z = -1.1 * smooth(0, FIGURE.stopper, ms)
    // the markings turn from pale to the dark tone in the rise's last 300 ms (yoke and arms, then patches, then ears): the moment it becomes a panda
    marks.x = smooth(FIGURE.ready - FIGURE.halo, FIGURE.ready, ms)
    if (!shards.visible) return
    const s = now === null ? null : now / 1000
    const sk = shake && now !== null ? (now - shake.t0) / (shake.kind === 'cloud' ? FIGURE.cloud : FIGURE.scatter) : 2
    if (sk >= 1) shake = null
    const dt = now !== null && lastNow !== null ? Math.min(100, now - lastNow) : 0
    lastNow = now
    const formed = ms >= FIGURE.ready
    // the clock: reduced motion lies slumped, still; rising or draining it is the form as it stands; an answer sits it up (600 ms) while it writes and 4 s more
    if (now === null) { pose = formed && still ? 'slumped' : 'form'; move = { from: POSES[pose], t0: -1e9, ms: 1 }; clock = 0 }
    else if (!formed) { pose = 'form'; move = { from: lying, t0: now - 1e6, ms: 1 }; clock = 0 }
    else {
      if (writing) sitUntil = now + MOVE.stay
      if (now < sitUntil) { go('form', now, MOVE.sit); clock = 2 }
      else {
        if (held === null && !hovered) clock += dt / 1000
        const next = due(held ?? clock)
        go(next, now, pose === 'arm' && next === 'up' ? MOVE.long : MOVE.ms)
      }
    }
    const moved = now === null ? 1e9 : now - move.t0
    // the seat leads; the shoulders start 150 ms after it, the head 300 ms after and lolls behind; each fragment trails its place by 80 to 240 ms
    const poseAt = (late: number) => mixPose(move.from, POSES[pose], heavy((moved - late) / move.ms))
    lying = poseAt(150)
    // the head's turn toward the questions (22 degrees while a row is hovered, with a tilt of 6; else 10, drifting 3 either way over 6 s)
    const want = ((hovered ? 22 : s === null ? 10 : 10 + 3 * Math.sin((2 * Math.PI * s) / 6)) * Math.PI) / 180
    turn = s === null ? want : turn + (want - turn) * Math.min(1, dt / (hovered ? 130 : 400))
    nod = s === null ? 0 : nod + ((hovered ? 6 : 0) - nod) * Math.min(1, dt / 130)
    // a breath of 1.5% over 4.5 s, about the belly
    const breath = s === null ? 1 : 1 + 0.015 * Math.sin((2 * Math.PI * s) / 4.5)
    const holes = HOLES.map(([hx, hy, period], j) => {
      const ph = s === null ? 0.5 : (s / period + 0.31 * j) % 1
      const seed = s === null ? j : j + 7.3 * Math.floor(s / period + 0.31 * j)
      return [hx * H + 0.2 * H * (hash(seed) - 0.5), hy * H + 0.12 * H * (hash(seed + 0.5) - 0.5), (0.08 + 0.1 * hash(seed + 0.9)) * H * Math.sin(Math.PI * ph) * (s !== null ? 1 : 0)]
    })
    // while the answer writes in, a wave of light climbs from tail to head every 900 ms (it lifts the pale tone only)
    const wave = writing && s !== null ? ((s * 1000) % 900) / 900 : -1
    const [rt, up] = [facing.right, facing.up]
    const rad = Math.PI / 180
    // the three leads: seat and belly, shoulders and arms, head
    const lead = [poseAt(0), poseAt(150), poseAt(300)]
    for (let i = 0; i < N; i++) {
      const [size, r1, r2, r3, deep] = [info[i * 6], info[i * 6 + 1], info[i * 6 + 2], info[i * 6 + 3], info[i * 6 + 4]]
      let [sx, sy, sz] = [seat[i * 3], seat[i * 3 + 1], seat[i * 3 + 2]]
      let grow = 1
      const kind = part[i]
      // (a fragment's own lag: its place is the pose as it lay 80 to 240 ms ago; the three leads stand in for it by part)
      const P = kind === 1 ? lead[2] : kind === 0 && sy < 0.7 * H ? lead[0] : lead[1]
      if (kind === 2) { if (s !== null) sy = (sy + 20 * s) % (1.2 * FIGURE.h) }
      else if (kind === 5) {
        // the tail: one S-curve from the mouth to the seat as it lies
        const [tx, ty] = [FORM.lean + lead[0].seat[0] * H, FORM.seat + lead[0].seat[1] * H]
        ;[sx, sy] = [tx * smooth(0, 1, sy) + 0.175 * H * Math.sin(2 * Math.PI * sy) * (1 - 0.35 * sy) + sx, sy * ty]
      } else {
        // from the seat: the head about its own middle first (its turn, tilt and tip), then the body's pitch back and its roll
        let [bx, by, bz] = [sx, sy, sz]
        if (kind === 1) {
          const [ct, st] = [Math.cos(turn - P.turn * rad), Math.sin(turn - P.turn * rad)]
          ;[bx, bz] = [sx * ct - sz * st, sx * st + sz * ct]
          const [cp, sp] = [Math.cos(P.tip * rad), Math.sin(P.tip * rad)]
          ;[by, bz] = [by * cp + bz * sp, bz * cp - by * sp]
          const [cl, sl] = [Math.cos((P.tilt - nod) * rad), Math.sin((P.tilt - nod) * rad)]
          ;[bx, by] = [bx * cl + by * sl, by * cl - bx * sl]
          by += FORM.head - P.sink * H
        } else {
          bx *= breath
          if (kind === 0) for (const h of holes) if (h[2] > 1 && (bx - h[0]) ** 2 + (by - h[1]) ** 2 < h[2] * h[2]) grow = 0
          // an arm's end is moved by the pose (its fragments by the square of how far down the arm they lie)
          if (kind > 2) { const [e, u] = [P.arms[kind - 3], info[i * 6 + 5] ** 2]; bx += e[0] * H * u; by += e[1] * H * u; bz += 0.1 * H * u * Math.abs(e[0]) }
        }
        const [cq, sq] = [Math.cos(P.pitch * rad), Math.sin(P.pitch * rad)]
        ;[by, bz] = [by * cq + bz * sq * 0.5, bz * cq - by * sq]
        const [cr, sr] = [Math.cos(P.roll * rad), Math.sin(P.roll * rad)]
        ;[sx, sy, sz] = [FORM.lean + P.seat[0] * H + bx * cr + by * sr, FORM.seat + P.seat[1] * H + by * cr - bx * sr, bz]
      }
      const t = sy / FIGURE.h
      // it leaves between 300 and 900 ms and is in its place between 900 and 1,750, the tail first; it overshoots its place by 10 mm and settles
      const leave = FIGURE.leave[0] + (FIGURE.leave[1] - FIGURE.leave[0]) * (0.8 * t + 0.2 * r1)
      const land = FIGURE.place[0] + (FIGURE.place[1] - FIGURE.place[0]) * (0.85 * Math.min(1, t) + 0.15 * r2)
      const k = Math.min(1, Math.max(0, (ms - leave) / (land - leave)))
      const e = k * k * (3 - 2 * k)
      const over = ms > land && ms < land + 150 ? 10 * Math.sin((Math.PI * (ms - land)) / 150) : 0
      // the column: no wider than 1.5 mouths where it leaves, rising and widening
      const col = 1.5 * GOURD.mouth * (r1 - 0.5) * (1 + 2 * k)
      let px = col * (1 - e) + sx * e * e
      let py = sy * (0.25 * k + 0.75 * e) + over
      let pz = 1.5 * GOURD.mouth * (r2 - 0.5) * (1 - e) + sz * e
      if (s !== null && k >= 1 && kind !== 2) {
        // held: the rim crumbles and returns: about 5% of the fragments are loose (10% in a move), 60 mm out at most, back within 1.6 s; none from ears or patches
        const cycle = s / 1.6 + r3
        const marked = tone[i * 4] > 2.5
        if (deep < 0.12 * H && !marked && kind !== 1 && hash(i + Math.floor(cycle) * 0.618) < (moved < move.ms ? 0.16 : 0.08)) {
          const out = 60 * r1 * Math.sin(Math.PI * (cycle - Math.floor(cycle)))
          px += out * Math.cos(r2 * 6.28)
          py += out * Math.sin(r2 * 6.28)
        }
        // an answer: head, ears, patches and yoke hold; a third of the lower belly and the tail scatter 120 mm at most and re-form in 500 ms (the unavailable row: all of it, a loose cloud)
        if (shake && sk < 1 && (shake.kind === 'cloud' || ((i + shake.pick) % 3 === 0 && (kind === 5 || (kind === 0 && tone[i * 4] < 0.5 && sy < FORM.seat + 0.6 * H))))) {
          const out = 120 * Math.sin(Math.PI * sk) * (0.4 + 0.6 * r3)
          px += out * Math.cos(r1 * 6.28)
          py += out * Math.sin(r1 * 6.28)
          pz += 0.4 * out * Math.cos(r2 * 6.28)
        }
        if (wave >= 0 && tone[i * 4] < 0.5 && Math.abs(t - wave) < 0.06) grow *= 1.7
      }
      // a flat square facing the lens; nothing of it until it has left
      const w = (k <= 0 ? 0 : size * grow * Math.min(1, 0.3 + k)) / 2
      const wy = w * asp[i]
      const [ax, ay, az, bx2, by2, bz2] = [rt[0] * w, rt[1] * w, rt[2] * w, up[0] * wy, up[1] * wy, up[2] * wy]
      pos.set([px - ax - bx2, py - ay - by2, pz - az - bz2, px + ax - bx2, py + ay - by2, pz + az - bz2, px + ax + bx2, py + ay + by2, pz + az + bz2, px - ax + bx2, py - ay + by2, pz - az + bz2], i * 12)
    }
    geo.attributes.position.needsUpdate = true
  }
  /** the head's middle as the figure lies now (from the mouth, mm) */
  const headAt = (): V3 => {
    const [cr, sr] = [Math.cos((lying.roll * Math.PI) / 180), Math.sin((lying.roll * Math.PI) / 180)]
    const by = (FORM.head - lying.sink * H) * Math.cos((lying.pitch * Math.PI) / 180)
    return [FORM.lean + lying.seat[0] * H + by * sr, FORM.seat + lying.seat[1] * H + by * cr, 0]
  }
  place(0, null)
  const box = { min: [x - 58 * K, TOP_Y, z - 58 * K] as V3, max: [x + 58 * K, TOP_Y + h, z + 58 * K] as V3 }
  return {
    group,
    ids,
    box,
    mouth,
    cordId: cord.userData.id as number,
    /** amendment 04 §6 "the room": the form's box grown 0.15 H toward the questions and 0.70 H away, nothing above: the figure is inside it in every pose (world mm) */
    figure: { min: [mouth[0] + FORM.lean - 1.1 * H, mouth[1], mouth[2] - 60] as V3, max: [mouth[0] + FORM.lean + 1.65 * H, mouth[1] + FIGURE.h, mouth[2] + 60] as V3 },
    /** the head's box as the figure lies now (world mm): where its halo stands */
    get head() { const c = headAt(); return { min: [mouth[0] + c[0] - 0.6 * H, mouth[1] + c[1] - 0.5 * H, mouth[2] - 40] as V3, max: [mouth[0] + c[0] + 0.6 * H, mouth[1] + c[1] + 0.6 * H, mouth[2] + 40] as V3 } },
    /** the belly's middle as it lies (world mm): a smaller halo */
    get waist(): V3 { return [mouth[0] + FORM.lean + lying.seat[0] * H, mouth[1] + FORM.seat + lying.seat[1] * H + 0.55 * H, mouth[2]] },
    /** the pose in hand (the clock's, or the one a capture holds), and the clock itself, s */
    get pose() { return pose },
    get clock() { return held ?? clock },
    /** captures: hold the clock at `sec` into the hold (null: it runs again) */
    hold(sec: number | null) { held = sec },
    still(on: boolean) { still = on },
    /** amendment 04 §1: the slot: its middle on the stone and its outward normal (world), the lower bulb's width W (mm), the collar's corners (world), and the seated card's stripe (hidden while the card itself is out) */
    slot: (() => {
      const n: V3 = [Math.sin(SLOT.yaw), 0, Math.cos(SLOT.yaw)]
      const r = (radiusAt(SLOT.y) + 0.012 * W) * K
      const at: V3 = [x + n[0] * r, TOP_Y + SLOT.y * K, z + n[2] * r]
      const t: V3 = [n[2], 0, -n[0]]
      const [hw, hh] = [(FIT.collar[0] / 2) * W * K, (FIT.collar[1] / 2) * W * K]
      return { at, n, W: W * K, cardW: FIT.card[0] * W * K, cardT: FIT.card[1] * W * K, corners: [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([a, b]): V3 => [at[0] + t[0] * a, at[1] + b, at[2] + t[2] * a]), collarId, seated(on: boolean) { stripe.visible = on } }
    })(),
    /** amendment 04 §2 (a), (b): what was built: the lathe's segments and the glyph's cell */
    built: { radial: 128, profile: 96, glyphCell: 1024 },
    /** head heights, mm */
    H,
    /** where the figure's own light stands, and how much of it has formed (0..1) */
    light: (): [number, number, number, number] => [mouth[0] + FORM.lean - 20, mouth[1] + 0.6 * FIGURE.h, mouth[2] + 60, smooth(FIGURE.place[0], FIGURE.ready, at)],
    /** the halo's level: it opens in the rise's last 300 ms; a fifth brighter for 500 ms after an answer */
    halo: (now: number) => smooth(FIGURE.ready - FIGURE.halo, FIGURE.ready, at) * (shake && shake.kind === 'scatter' && now - shake.t0 < 500 ? 1.2 : 1),
    /** the fragments face the lens: its right and up (unit, world) */
    face(right: V3, up: V3) { facing.right = right; facing.up = up },
    /** a question row is hovered: the head turns to 35 degrees in 400 ms */
    hover(on: boolean) { hovered = on },
    /** the answer is being written in: the wave of light climbs */
    writing(on: boolean) { writing = on },
    counts: { fragments: FIGURE.count, motes: FIGURE.motes, head: headN + 840, body: bodyN, /** amendment 07 §3: the three sizes' counts, the back and front layers', the glints' */ classes },
    place,
    /** a third scatter (a question chosen), or all of it breaks to a loose cloud (the unavailable row) */
    shake(kind: 'scatter' | 'cloud', now: number, pick = 0) { shake = { t0: now, kind, pick } },
    get shaking() { return shake !== null },
    get at() { return at },
    count: N,
    dispose: () => { tex?.dispose(); geo.dispose() },
  }
}
