// Redesign v4, direction 04 §8: the 问 gourd, in the question single's place, and the figure that leaves it.
// The gourd: two bulbs (a lathe), an ink stand and stopper, a cord at the waist, 问 on the upper bulb. At rest it does
// not glow, pulse or move. The figure is the screen's glass broken small: flat upright shards in `rain`, `jade` and
// `glass`, placed by the clock alone (no state of their own): they leave the mouth in a column, take their places from
// the bottom up (tail, body, shoulders, head last and brightest), drift while held, and drain back. Never a likeness:
// a head and shoulders on a body that narrows to a tail, and nothing else.
import * as THREE from 'three'

import { rgb } from './inks'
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
export const FIGURE = { h: 2.4 * GOURD.h, count: 10500, motes: 40, size: [2.5, 6] as [number, number], leave: [300, 900], place: [900, 1710], ready: 1860, drain: 600, scatter: 500, cloud: 600, stopper: 250, dim: 600, halo: 300 }

const hash = (n: number) => {
  const v = Math.sin(n * 12.9898) * 43758.5453
  return v - Math.floor(v)
}
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/**
 * Amendment 01 §9, the form, in head heights H (the figure is 4.6 H), mm from the mouth, x across (the questions stand
 * toward -x): a tail 1.7 H long that leaves the mouth in one S-curve of 0.35 H; a chest 1.5 H wide at its foot; upper arms
 * inside the shoulders' width, ending at 2 H; shoulders 2.2 H wide at 3.3 H, sloping 18 degrees; a neck 0.3 H long and 0.42
 * wide; a head 1 H tall and 0.78 wide with a smaller ovoid for the jaw. This site's own: no face, hands, hair, clothing, legs.
 */
const H = FIGURE.h / 4.6
// (run 3: `tips` is where the shoulder's slope runs into the round of the upper arm (it was 3.01 H: the arms' caps stood over the
// slope and the top read as a flat bar); `arms`: where the last of the arms' crumble ends (they thin from 2.45 H; half gone at 2 H);
// `arm`: an upper arm's middle line and its half width at its top and at its end: it hangs clear of the chest, which narrows under it)
const FORM = { chest: 1.7 * H, arms: 1.85 * H, tips: 2.92 * H, shoulders: 3.3 * H, neck: 3.6 * H, head: 4.1 * H, lean: 0.85 * H, arm: [0.99 * H, 0.13 * H, 0.1 * H] }
const SLOPE = Math.tan((18 * Math.PI) / 180)
/**
 * The body's middle line: the tail leaves the mouth in one S-curve and carries the body `lean` to the right of the mouth
 * (away from the questions and clear of the lantern, which hangs 140 mm to the mouth's left: at no lean the left arm stood on it).
 */
const tailX = (y: number) => (y >= FORM.chest ? FORM.lean : FORM.lean * smooth(0, 1, y / FORM.chest) + 0.175 * H * Math.sin((2 * Math.PI * y) / FORM.chest) * (1 - 0.35 * (y / FORM.chest)))
/** how far a point stands outside the body's silhouette, mm (negative: inside); head and jaw are apart (they turn) */
const bodySd = (x: number, y: number) => {
  let d = 1e9
  if (y < FORM.chest) d = Math.abs(x - tailX(y)) - (GOURD.mouth * 0.55 + (0.75 * H - GOURD.mouth * 0.55) * smooth(0, 1, y / FORM.chest) ** 1.25)
  // the chest: 1.5 H wide at its foot, a little wider at the armpit: the arms hang clear of it
  else if (y < FORM.tips) d = Math.abs(x - FORM.lean) - (0.75 * H + 0.07 * H * ((y - FORM.chest) / (FORM.tips - FORM.chest)))
  // the shoulders: falling 18 degrees from the neck's foot to the arm's round
  else if (y < FORM.shoulders) d = Math.abs(x - FORM.lean) - Math.min(0.21 * H + (FORM.shoulders - y) / SLOPE, FORM.arm[0] + 0.01 * H)
  else if (y < FORM.neck + 0.1 * H) d = Math.abs(x - FORM.lean) - 0.21 * H
  // the upper arms: a capsule each, its round under the shoulder's slope, narrowing to its end
  const ax = Math.abs(x - FORM.lean) - FORM.arm[0]
  const ay = Math.max(FORM.arms - y, y - FORM.tips, 0)
  const ar = FORM.arm[2] + (FORM.arm[1] - FORM.arm[2]) * Math.min(1, Math.max(0, (y - FORM.arms) / (FORM.tips - FORM.arms)))
  return Math.min(d, Math.hypot(ax, ay) - ar)
}
/** the head about its own middle: an ovoid 0.78 x 1 H, and a smaller one for the jaw, forward and low */
const HEAD = { r: [0.43 * H, 0.5 * H, 0.42 * H], jaw: { at: [0, -0.3 * H, 0.2 * H], r: [0.27 * H, 0.26 * H, 0.26 * H] } }

export function buildGourd(kit: Kit) {
  const dark = kit.look?.theme === 'dark'
  const pal = kit.look!.pal
  const { INK, TOP_FLAT, SHEET } = kit.ink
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
  const BODY = dark ? TOP_FLAT : SHEET
  const profile = [[0, 8], [30, 9], [48, 22], [56, 44], [57, 62], [52, 84], [38, 104], [24, 118], [20, 124], [27, 134], [35, 148], [36, 160], [30, 176], [17, 190], [11, 198], [11, 203]]
  const body = kit.mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 64), BODY, [0, 0, 0], { parent, object, side: THREE.DoubleSide })
  // the cord at the waist: a line
  const cord = kit.mesh(new THREE.TorusGeometry(21.5, 1.6, 8, 48).rotateX(Math.PI / 2), INK, [0, 122, 0], { parent, object, cast: false })
  // the stopper (it lifts and hangs by its cord when the gourd opens)
  const stopper = kit.mesh(new THREE.CylinderGeometry(8, 10, 13, 24), INK, [0, 209.5, 0], { parent, object })
  // 问 on the upper bulb: `letter` by night, `ink` by day; a lit face (it is lettering: its token flat)
  let tex: THREE.CanvasTexture | null = null
  if (kit.look?.han) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = `104px ${kit.look.han}`
      ctx.fillText('问', 64, 68)
      tex = new THREE.CanvasTexture(canvas)
      const ink: Ink = { fam: 5, weight: 0, col: rgb(dark ? pal.letter : pal.ink) }
      const yaw = (GOURD.yawDeg * Math.PI) / 180
      const glyph = kit.mesh(new THREE.PlaneGeometry(GOURD.glyph, GOURD.glyph), ink, [37 * Math.sin(yaw), 154, 37 * Math.cos(yaw)], { parent, object, id: body.userData.id as number, cast: false })
      glyph.rotation.y = yaw
      glyph.material = kit.mat(ink, body.userData.id as number, THREE.FrontSide, GLYPH_BODY, new THREE.Vector4(), 'uniform sampler2D tMap;', { tMap: { value: tex } })
    }
  }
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
  const light = new Float32Array(N)
  let made = 0
  const put = (p: number, sx: number, sy: number, sz: number, k: number, deep: number, lit: number) => {
    seat.set([sx, sy, sz], made * 3)
    info.set([FIGURE.size[0] + (FIGURE.size[1] - FIGURE.size[0]) * hash(k * 2.3 + 8.8), hash(k + 0.11), hash(k + 0.37), hash(k + 0.73), deep, 0], made * 6)
    part[made] = p
    light[made++] = lit
  }
  // the head: a seventh of the fragments, in and on its two ovoids (dense: no hole opens in it)
  const headN = Math.round(FIGURE.count * 0.15)
  for (let k = 0; made < headN; k++) {
    const jaw = hash(k * 3.3 + 0.2) < 0.3
    const [a, c, r] = [hash(k * 1.9 + 4.1) * Math.PI * 2, 2 * hash(k * 6.1 + 1.7) - 1, hash(k * 5.3 + 2.9) ** 0.3]
    const n: V3 = [Math.sqrt(1 - c * c) * Math.cos(a), c, Math.sqrt(1 - c * c) * Math.sin(a)]
    const [o, rr] = jaw ? [HEAD.jaw.at, HEAD.jaw.r] : [[0, 0, 0], HEAD.r]
    put(1, o[0] + n[0] * rr[0] * r, o[1] + n[1] * rr[1] * r, o[2] + n[2] * rr[2] * r, k + 0.5, (1 - r) * rr[0], 2)
  }
  // the body: by area inside the silhouette; outside it the fragments thin to nothing over 0.15 H; the tail thins to 40% at the mouth
  for (let k = 0; made < FIGURE.count && k < FIGURE.count * 60; k++) {
    const [px, py] = [FORM.lean * 0.5 + (hash(k * 3.1 + 0.7) - 0.5) * 3.6 * H, hash(k * 7.7 + 1.3) * (FORM.neck + 0.1 * H)]
    const d = bodySd(px, py)
    // (round the neck the falloff is 0.05 H: at 0.15 H the neck would be as wide as the head)
    // (run 3: so along the shoulders' slope, or it fills to a level bar; and between an arm and the chest, or the gap closes)
    const off = Math.abs(px - FORM.lean)
    const fall = py > FORM.shoulders ? 0.03 * H : py > FORM.tips - 0.15 * H ? 0.05 * H : py > FORM.arms && off < FORM.arm[0] ? 0.03 * H : 0.15 * H
    // the arms end in crumble: thinning from 2.45 H to nothing at their end
    const crumble = off > 0.84 * H && py < FORM.tips ? smooth(FORM.arms, 2.45 * H, py) : 1
    const keep = (d < 0 ? 1 : Math.max(0, 1 - d / fall) ** 2) * (py < FORM.chest ? 0.4 + 0.6 * (py / FORM.chest) : 1) * crumble
    if (hash(k * 5.9 + 3.3) > keep) continue
    // its side under one key from the upper left (the questions' side): a solid's turn, a little broken
    const wide = Math.max(8, -Math.min(d, 0) + Math.abs(px - (py < FORM.chest ? tailX(py) : FORM.lean)))
    const lit = -(px - (py < FORM.chest ? tailX(py) : FORM.lean)) / wide + 0.5 * (hash(k * 4.9 + 6.1) - 0.5) + (py > FORM.tips - 0.05 * H ? 2 : 0)
    put(0, px, py, 0.3 * H * (hash(k * 1.9 + 4.1) - 0.5) * Math.min(1, wide / (0.5 * H)), k, -d, lit)
  }
  const bodyN = made
  // three tokens by the form's shading, never by chance: `rain` lit (half), `jade` (15%), `glass` (35%); head and shoulder line all `rain`.
  // (The amendment names `glass` the mid and `jade` the shade; by night `jade` is the lighter of the two, so as the amendment's
  // order it lit the side turned from the key. The shares stand; `jade` is the turn and `glass` the shade: a solid lit from one side.)
  const order = Array.from({ length: bodyN }, (_, i) => i).sort((p, q) => light[q] - light[p])
  order.forEach((i, rank) => tone.fill(rank < 0.5 * bodyN ? 0 : rank < 0.65 * bodyN ? 1 : 2, i * 4, i * 4 + 4))
  // the free motes: within 1.2 figure heights, rising at 20 mm a second
  for (let k = 0; made < N; k++) put(2, FORM.lean + (hash(k * 3.7 + 0.9) - 0.5) * 3.4 * H, hash(k * 9.1 + 0.4) * 1.2 * FIGURE.h, (hash(k * 2.9) - 0.5) * 60, k + 0.25, 0, 0)
  for (let i = bodyN; i < N; i++) tone.fill(hash(i) < 0.6 ? 0 : 2, i * 4, i * 4 + 4)
  const pos = new Float32Array(N * 12)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 12).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(N * 8), 2))
  geo.setAttribute('aK', new THREE.BufferAttribute(tone, 1))
  geo.setIndex(Array.from({ length: N }, (_, i) => [0, 1, 2, 0, 2, 3].map((v) => i * 4 + v)).flat())
  const LIT: Ink = { fam: 5, weight: 0, col: rgb(pal.rain) }
  const vec = (hex: string) => new THREE.Vector3(...rgb(hex))
  const shards = kit.mesh(geo, LIT, mouth, { id: -kit.newId(), cast: false })
  // (`mirKeep`: the figure has a mirror image in the pool, unlike the other marks)
  shards.material = kit.mat(LIT, shards.userData.id as number, THREE.DoubleSide, 'col = vK < 0.5 ? uT0 : vK < 1.5 ? uT1 : uT2; mirKeep = true;', new THREE.Vector4(), 'uniform vec3 uT0; uniform vec3 uT1; uniform vec3 uT2;', {
    uT0: { value: vec(pal.rain) }, uT1: { value: vec(pal.jade) }, uT2: { value: vec(pal.glass) },
  })
  shards.layers.set(2) // drawn, but in no shadow pass (as the steam)
  shards.frustumCulled = false
  shards.visible = false
  /** the clock: `out` 0..1 how far the figure has left the gourd as time (ms into the rise; `ready` or more: formed) */
  let at = 0
  let shake: { t0: number; kind: 'scatter' | 'cloud'; pick: number } | null = null
  /** the head's turn toward the questions, rad (25 to 10 degrees over 6 s; 35 while a row is hovered), and the lens's right and up (the fragments face the lens) */
  let turn = (25 * Math.PI) / 180
  let hovered = false
  let writing = false
  let lastNow: number | null = null
  const facing = { right: [1, 0, 0] as V3, up: [0, 1, 0] as V3 }
  /** the holes: two to four, 0.2 to 0.45 H across, in chest and arms; each wanders and closes over 3 to 5 s */
  const HOLES = [[-0.35, 2.55, 3.4], [0.42, 2.2, 4.3], [-0.92, 2.6, 3.9], [0.1, 2.95, 4.8]] as const
  /**
   * Place every fragment for `ms` into the rise (FIGURE.ready or more: formed) at wall-clock `now` (the hold's motion; null: still).
   * Draining is the rise run backward over FIGURE.drain (the head, placed last, goes first).
   */
  const place = (ms: number, now: number | null) => {
    at = ms
    shards.visible = ms > FIGURE.leave[0]
    stopper.position.set(26 * smooth(0, FIGURE.stopper, ms), 209.5 + 26 * Math.sin(Math.PI * Math.min(1, ms / FIGURE.stopper)) - 30 * smooth(0, FIGURE.stopper, ms), 0)
    stopper.rotation.z = -1.1 * smooth(0, FIGURE.stopper, ms)
    if (!shards.visible) return
    const s = now === null ? null : now / 1000
    const sk = shake && now !== null ? (now - shake.t0) / (shake.kind === 'cloud' ? FIGURE.cloud : FIGURE.scatter) : 2
    if (sk >= 1) shake = null
    // the head's turn: eased toward where it is due
    const due = ((hovered ? 35 : s === null ? 25 : 17.5 + 7.5 * Math.cos((2 * Math.PI * s) / 6)) * Math.PI) / 180
    const dt = now !== null && lastNow !== null ? Math.min(100, now - lastNow) : 0
    lastNow = now
    turn = s === null ? due : turn + (due - turn) * Math.min(1, dt / (hovered ? 130 : 400))
    const [ct, st] = [Math.cos(turn), Math.sin(turn)]
    // a breath of 1.5% over 4.5 s, about the chest
    const breath = s === null ? 1 : 1 + 0.015 * Math.sin((2 * Math.PI * s) / 4.5)
    const holes = HOLES.map(([hx, hy, period], j) => {
      const ph = s === null ? 0.5 : (s / period + 0.31 * j) % 1
      const life = Math.sin(Math.PI * ph)
      const seed = s === null ? j : j + 7.3 * Math.floor(s / period + 0.31 * j)
      return [FORM.lean + hx * H + 0.25 * H * (hash(seed) - 0.5) + 0.1 * H * ph, hy * H + 0.3 * H * (hash(seed + 0.5) - 0.5), (0.1 + 0.125 * hash(seed + 0.9)) * H * life * (j < 2 || s !== null ? 1 : 0)]
    })
    // while the answer writes in, a wave of light climbs from tail to head every 900 ms
    const wave = writing && s !== null ? ((s * 1000) % 900) / 900 : -1
    const [rt, up] = [facing.right, facing.up]
    for (let i = 0; i < N; i++) {
      const [size, r1, r2, r3, deep] = [info[i * 6], info[i * 6 + 1], info[i * 6 + 2], info[i * 6 + 3], info[i * 6 + 4]]
      let [sx, sy, sz] = [seat[i * 3], seat[i * 3 + 1], seat[i * 3 + 2]]
      let grow = 1
      if (part[i] === 1) {
        // the head turns about its own plumb line, toward the questions (-x)
        ;[sx, sy, sz] = [FORM.lean + sx * ct - sz * st - 0.04 * H * st, FORM.head + sy, sx * st + sz * ct]
      } else if (part[i] === 0) {
        sx = FORM.lean + (sx - FORM.lean) * breath
        for (const h of holes) if (h[2] > 1 && (sx - h[0]) ** 2 + (sy - h[1]) ** 2 < h[2] * h[2]) grow = 0
      } else if (s !== null) sy = (sy + 20 * s) % (1.2 * FIGURE.h)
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
      if (s !== null && k >= 1 && part[i] !== 2) {
        // held: the rim crumbles and returns: 5% of the fragments are loose at any time, 60 mm out at most, back within 1.6 s
        const cycle = s / 1.6 + r3
        if (deep < 0.12 * H && (part[i] === 1 || sy < FORM.shoulders - 0.1 * H) && hash(i + Math.floor(cycle) * 0.618) < 0.05 * (part[i] === 1 ? 0.5 : 1.6)) {
          const out = 60 * r1 * Math.sin(Math.PI * (cycle - Math.floor(cycle)))
          px += out * Math.cos(r2 * 6.28)
          py += out * Math.sin(r2 * 6.28)
        }
        // an answer: head and chest hold; a third, from arms and tail, scatter 120 mm at most and re-form in 500 ms (the unavailable row: all of it, a loose cloud)
        if (shake && sk < 1 && (shake.kind === 'cloud' || (part[i] === 0 && (i + shake.pick) % 3 === 0 && (sy < FORM.chest || Math.abs(sx - FORM.lean) > 0.7 * H)))) {
          const out = 120 * Math.sin(Math.PI * sk) * (0.4 + 0.6 * r3)
          px += out * Math.cos(r1 * 6.28)
          py += out * Math.sin(r1 * 6.28)
          pz += 0.4 * out * Math.cos(r2 * 6.28)
        }
        if (wave >= 0 && Math.abs(t - wave) < 0.06) grow *= 1.7
      }
      // a flat square facing the lens; nothing of it until it has left
      const w = (k <= 0 ? 0 : size * grow * Math.min(1, 0.3 + k)) / 2
      const [ax, ay, az, bx, by, bz] = [rt[0] * w, rt[1] * w, rt[2] * w, up[0] * w, up[1] * w, up[2] * w]
      pos.set([px - ax - bx, py - ay - by, pz - az - bz, px + ax - bx, py + ay - by, pz + az - bz, px + ax + bx, py + ay + by, pz + az + bz, px - ax + bx, py - ay + by, pz - az + bz], i * 12)
    }
    geo.attributes.position.needsUpdate = true
  }
  place(0, null)
  const box = { min: [x - 58 * K, TOP_Y, z - 58 * K] as V3, max: [x + 58 * K, TOP_Y + h, z + 58 * K] as V3 }
  return {
    group,
    ids,
    box,
    mouth,
    cordId: cord.userData.id as number,
    /** the figure's box when formed (world mm) */
    figure: { min: [mouth[0] - 0.3 * H, mouth[1], mouth[2] - 45] as V3, max: [mouth[0] + FORM.lean + 1.25 * H, mouth[1] + FIGURE.h, mouth[2] + 45] as V3 },
    /** amendment 01 §9: the head's box (world mm): where its halo stands */
    head: { min: [mouth[0] + FORM.lean - 0.5 * H, mouth[1] + FORM.neck, mouth[2] - 40] as V3, max: [mouth[0] + FORM.lean + 0.45 * H, mouth[1] + FIGURE.h, mouth[2] + 40] as V3 },
    /** the waist (where the chest meets the tail), world mm: a smaller halo */
    waist: [mouth[0] + FORM.lean, mouth[1] + FORM.chest, mouth[2]] as V3,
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
    counts: { fragments: FIGURE.count, motes: FIGURE.motes, head: headN },
    place,
    /** a third scatter (a question chosen), or all of it breaks to a loose cloud (the unavailable row) */
    shake(kind: 'scatter' | 'cloud', now: number, pick = 0) { shake = { t0: now, kind, pick } },
    get shaking() { return shake !== null },
    get at() { return at },
    count: N,
    dispose: () => { tex?.dispose(); geo.dispose() },
  }
}
