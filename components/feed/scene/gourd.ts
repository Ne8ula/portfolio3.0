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
/** §8: the figure: its height over the mouth (2.4 gourd heights), its shards, and its beats, ms. */
export const FIGURE = { h: 2.4 * GOURD.h, count: 1800, leave: [300, 900], place: [900, 1900], ready: 1900, drain: 600, scatter: 500, cloud: 600, stopper: 250, dim: 600 }

const hash = (n: number) => {
  const v = Math.sin(n * 12.9898) * 43758.5453
  return v - Math.floor(v)
}
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** The form: its middle line's x and its half width at `t` (0 the mouth, 1 the head's top), mm. */
const lineX = (t: number) => 52 * Math.sin(3.1 * t) * (1 - 0.55 * t)
const halfWidth = (t: number) =>
  t < 0.7 ? GOURD.mouth * 0.7 + 104 * smooth(0.04, 0.7, t) ** 1.5 : t < 0.79 ? 112 - 76 * smooth(0.7, 0.79, t) : 50 * Math.sqrt(Math.max(0, 1 - ((t - 0.895) / 0.105) ** 2))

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

  // -- the figure -------------------------------------------------------------
  const N = FIGURE.count
  const mouth: V3 = [x, TOP_Y + 203 * K, z]
  /** per shard: its place in the form (from the mouth), its t, its size, three random numbers */
  const seat = new Float32Array(N * 3)
  const info = new Float32Array(N * 5)
  const tone = new Float32Array(N * 4)
  let made = 0
  for (let k = 0; made < N && k < N * 40; k++) {
    // by area: a place is kept as often as the form is wide there
    const t = hash(k * 3.1 + 0.7)
    const w = halfWidth(t)
    if (hash(k * 7.7 + 1.3) * 112 > w + 6) continue
    const [a, r] = [hash(k * 1.9 + 4.1) * Math.PI * 2, Math.sqrt(hash(k * 5.3 + 2.9))]
    seat.set([lineX(t) + w * r * Math.cos(a), FIGURE.h * t, 0.4 * w * r * Math.sin(a)], made * 3)
    info.set([t, 3 + 6 * hash(k * 2.3 + 8.8), hash(k + 0.11), hash(k + 0.37), hash(k + 0.73)], made * 5)
    // head last and brightest: `rain` more often toward the top, `jade` and `glass` below
    const c = hash(k * 4.9 + 6.1)
    tone.fill(c < 0.12 + 0.6 * t * t ? 0 : c < 0.62 + 0.2 * t ? 1 : 2, made * 4, made * 4 + 4)
    made++
  }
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
  shards.material = kit.mat(LIT, shards.userData.id as number, THREE.DoubleSide, 'col = vK < 0.5 ? uT0 : vK < 1.5 ? uT1 : uT2;', new THREE.Vector4(), 'uniform vec3 uT0; uniform vec3 uT1; uniform vec3 uT2;', {
    uT0: { value: vec(pal.rain) }, uT1: { value: vec(pal.jade) }, uT2: { value: vec(pal.glass) },
  })
  shards.layers.set(2) // drawn, but in no shadow pass (as the steam)
  shards.frustumCulled = false
  shards.visible = false
  /** the clock: `out` 0..1 how far the figure has left the gourd as time (ms into the rise; `ready` or more: formed) */
  let at = 0
  let shake: { t0: number; kind: 'scatter' | 'cloud'; pick: number } | null = null
  /**
   * Place every shard for `ms` into the rise (FIGURE.ready or more: formed) at wall-clock `now` (the drift; null: still).
   * Draining is the rise run backward over FIGURE.drain.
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
    for (let i = 0; i < N; i++) {
      const [t, size, r1, r2, r3] = [info[i * 5], info[i * 5 + 1], info[i * 5 + 2], info[i * 5 + 3], info[i * 5 + 4]]
      // it leaves between 300 and 900 ms and is in its place between 900 and 1,900, the tail first
      const leave = FIGURE.leave[0] + (FIGURE.leave[1] - FIGURE.leave[0]) * (0.8 * t + 0.2 * r1)
      const land = FIGURE.place[0] + (FIGURE.place[1] - FIGURE.place[0]) * (0.85 * t + 0.15 * r2)
      const k = Math.min(1, Math.max(0, (ms - leave) / (land - leave)))
      const e = k * k * (3 - 2 * k)
      // the column: no wider than 1.5 mouths where it leaves, rising and widening
      const col = 1.5 * GOURD.mouth * (r1 - 0.5) * (1 + 2 * k)
      let px = col * (1 - e) + seat[i * 3] * e * e
      let py = seat[i * 3 + 1] * (0.25 * k + 0.75 * e)
      let pz = 1.5 * GOURD.mouth * (r2 - 0.5) * (1 - e) + seat[i * 3 + 2] * e
      if (s !== null && k >= 1) {
        // held: each drifts 6 mm at most about its place; 4% are loose at any time and fall back within 1.2 s
        px += 5 * Math.sin(s * (0.5 + r1) + r2 * 40)
        py += 5 * Math.sin(s * (0.4 + r3) + r1 * 40)
        const turn = s / 1.2 + r3
        if (hash(i + Math.floor(turn) * 0.618) < 0.04) {
          const out = 26 * Math.sin(Math.PI * (turn - Math.floor(turn)))
          px += out * Math.cos(r2 * 6.28)
          py += out * Math.sin(r2 * 6.28)
        }
        if (shake && sk < 1 && (shake.kind === 'cloud' || (i + shake.pick) % 3 === 0)) {
          const out = (shake.kind === 'cloud' ? 120 : 80) * Math.sin(Math.PI * sk) * (0.4 + 0.6 * r3)
          px += out * Math.cos(r1 * 6.28)
          py += out * Math.sin(r1 * 6.28)
          pz += 0.4 * out * Math.cos(r2 * 6.28)
        }
      }
      // a rectangle in the panes' proportions, 3 to 9 mm wide, upright; nothing of it until it has left
      const w = (k <= 0 ? 0 : size * Math.min(1, 0.3 + k)) / 2
      const hgt = 2.1 * w
      pos.set([px - w, py - hgt, pz, px + w, py - hgt, pz, px + w, py + hgt, pz, px - w, py + hgt, pz], i * 12)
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
    figure: { min: [mouth[0] - 120, mouth[1], mouth[2] - 45] as V3, max: [mouth[0] + 125, mouth[1] + FIGURE.h, mouth[2] + 45] as V3 },
    /** where the figure's own light stands, and how much of it has formed (0..1) */
    light: (): [number, number, number, number] => [mouth[0] + 20, mouth[1] + 0.55 * FIGURE.h, mouth[2] + 60, smooth(FIGURE.place[0], FIGURE.ready, at)],
    place,
    /** a third scatter (a question chosen), or all of it breaks to a loose cloud (the unavailable row) */
    shake(kind: 'scatter' | 'cloud', now: number, pick = 0) { shake = { t0: now, kind, pick } },
    get shaking() { return shake !== null },
    get at() { return at },
    count: N,
    dispose: () => { tex?.dispose(); geo.dispose() },
  }
}
