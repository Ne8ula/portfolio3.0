// Redesign v4, direction 02 amendment 01 §A5: the weather of the ink look. One clock (CLEAR, RAIN COMING, RAIN,
// CLEARING), one control to hold it. Spike round 5 (owner, final direction): rain only: the fog is removed. The awning is
// one layer and a real part of the scene (roof.ts gives its faces; the kit builds them here, so it prints with the
// desk's tones, outlines and rim lines); the rain falls across the whole frame as streams of mono glyph cells, dry only
// under the awning and on the lettering itself.
// Rain marks and the arrival's lines are one buffer of flat quads in the world (one draw call in the aux pass,
// depth-tested: the desk hides them). Solid token colour, no alpha.
import * as THREE from 'three'

import { FLOOR_Y } from './desk'
import { TOP_Y } from './path'
import { RIM, rgb } from './inks'
import type { Palette, Rgb } from './inks'
import type { Kit, V3 } from './kit'
import { MARK_ID, STEP_MS } from './marks'
import type { P2 } from './marks'
import { ROOF, ROOF_SEQ, buildRoof, roofFit, roofPlan, roofPose } from './roof'
import type { RoofFace, RoofPen, Tint } from './roof'
import { WALL } from './screen'

export type Phase = 'CLEAR' | 'RAIN COMING' | 'RAIN' | 'CLEARING'
export type Hold = 'clear' | 'rain'
/** Block points: x0, y0, x1, y1. */
export type Box = [number, number, number, number]

/** The cycle: how long each state lasts, ms; the first CLEAR is 20 s. Direction 03 §5: RAIN COMING and CLEARING are 6 s each (round 5 had 3 and 4). */
export const LASTS: Record<Phase, number> = { CLEAR: 40000, 'RAIN COMING': 6000, RAIN: 30000, CLEARING: 6000 }
const FIRST_CLEAR = 20000
const DWELL: Record<Hold, Phase> = { clear: 'CLEAR', rain: 'RAIN' }
/**
 * Direction 04 amendment 01 §7: rain is streaks and rings; no glyph. One slant, 7 degrees from upright, falling toward
 * the lower right. Per layer: `n` streaks (so many that the frame holds §7's count at any moment: a streak is in the
 * frame for its fall only), each `len` u long and `wide` u wide at `speed` u a second, one fall a `period` ms; `z`: where
 * it lands, mm (far: between wall and table; mid: over and round the table; near: its depth before the lens); `on`:
 * its tone's contrast on the ground behind it. `pad`: no mid or near mark within this of a text rect (16c).
 */
type Layer = { n: number; open?: number; rings?: number; len: [number, number]; wide: number; speed: number; period: number; on: number; z: [number, number] }
/**
 * R41 item 5 (the owner: "increase the visible night rain enough that a visitor can recognize rainfall in an ordinary desktop
 * or laptop shot. Use varied depths and sparse brighter streaks where drops catch the lantern or canopy light"), by night
 * only (r41-design.md section 6): three depths told apart by width and length (1u, 1.5u, 2u), 84 streaks in frame at most
 * (far 44 to 56, mid 18 to 24, near 3 to 5); each layer's tone is measured on the lit screen and water (`NIGHT_GROUND`), not
 * on `ink` as before, where a streak stood darker than the wall it crossed. `catch`: the stretch of a streak within `lamp` mm
 * of the lit lantern goes toward `glow`, the stretch within `eave` mm before the canopy's near eave takes `rain` whole; six
 * a frame at most. The day's rain and all clear weather keep the table below.
 * `over` (briefs/r41-scene-light.md): a lens that stands over the roof (MAIN) shows no rain inside the awning's outline, so
 * no streak came within those reaches of either light and the settled rainy MAIN held no catch at all. There a catch is
 * the stretch of a streak beside the canopy's own outline on the frame, within `eave` mm of it; it goes toward `glow` where
 * the lens sees it within `glow` mm of the lit lantern (light.ts REACH.far: how far its paper's glow carries), and takes
 * `rain` elsewhere. `share` of the streaks that pass there catch; a caught stretch is `wide` u wide or more.
 * R41 revision: a catch fades. `lamp`, `eave`: each zone's reach on the frame, mm at the lantern and at the eave (200 and 110: 420 and 160 before, and for a lens over
 * the roof 700 round the lantern, which coloured streaks a third of the frame from it); inside a zone a streak goes toward the light by its distance from the
 * lantern's place or from the eave's line, continuously, along its length too; outside both it is the rain's own dim tone. `over.glow` is gone.
 */
const NIGHT: { far: Partial<Layer>; mid: Partial<Layer>; near: Partial<Layer>; ring: number; catch: { lamp: number; eave: number; most: number; on: number; over: { share: number; wide: number } } } = {
  far: { n: 236, open: 152, on: 1.3 },
  mid: { n: 172, open: 72, len: [90, 140], wide: 1.5, on: 1.55 },
  near: { n: 9, len: [140, 200], wide: 2, on: 1.35 },
  ring: 1.35,
  catch: { lamp: 200, eave: 110, most: 6, on: 2.2, over: { share: 0.5, wide: 1.5 } },
}
const RAIN_DAY = {
  slant: (7 * Math.PI) / 180,
  // (run 5, amendment 03 §5 carrying amendment 02 §2: in frame far 80 to 110, mid 28 to 40, near 2 to 4; `on`: how it stands on the ground behind it, x:1)
  // (amendment 09 §5, the owner: "the scene feels too busy especially when its raining": 60 streaks in frame at most (130 before: far 30 to 42, mid 11 to 15,
  // near 1 or 2), each 1u by 40 to 120u at 1.2:1 or less on its ground; 12 rings alive at most (14 to 22 before), 1.2:1 or less)
  far: { n: 185, open: 120, len: [60, 110], wide: 1, speed: 1500, period: 1650, on: 1.2, z: [0, 0] as [number, number] } as Layer,
  // (run 3: `n` is what falls round a standing awning, which stops four in ten of them; `open`: with no awning over the table)
  // (run 5) `rings`: its first streaks are the drops that leave a ring: each comes down on open water the lens sees, at even turns
  mid: { n: 111, open: 49, rings: 17, len: [80, 120], wide: 1, speed: 2300, period: 1400, on: 1.2, z: [0, 0] as [number, number] } as Layer & { rings: number },
  near: { n: 3, len: [100, 120], wide: 1, speed: 3800, period: 720, on: 1.2, z: [500, 900] as [number, number] } as Layer,
  // rings: 14 to 22 alive, to 45 mm, from `on`:1 to nothing, no two crossing, a second 150 ms later on every fifth
  ring: { r: 45, ms: 650, on: 1.2 },
  splash: { r: 18, ms: 220, share: 0.6 },
  /**
   * R42 (briefs/r42-rain-contact.md: "give part of the actual rainfall distribution shoreline coverage in world space"): of the ring drops that are waves, one
   * a turn at each shore comes down in the water an inscription is mirrored in (`WeatherView.shore`): the same drop, clock and ring as any other. `most`: the
   * water's pass draws a far ring fainter (`ringShare`: a sixth of it at MAIN's shore on a laptop); such a drop's ring is that much stronger, by this at most.
   */
  shore: { most: 4 },
  roof: { n: 20 },
  pad: 16,
  /** the whole rain comes on in this many ms (far, then mid at 600, near at 1,200) and stops in `stop` */
  full: 1600,
  stop: 1500,
}
/**
 * Direction 03 §5. RAIN COMING (6 s): the awning arrives from 0.4 to 5.2 s, its 4.8 s at its own speed (roof.ts:
 * blueprint, wireframe, object); the first streams fall at 4.4, 5.0 and 5.6 s. CLEARING (6 s): from 2 s it leaves in 3.2 s.
 */
/** the rain's table for a theme: its own copy (the layers' depths are set per scene) */
const rainFor = (night: boolean) => ({
  ...RAIN_DAY,
  far: { ...RAIN_DAY.far, ...(night ? NIGHT.far : {}) },
  mid: { ...RAIN_DAY.mid, ...(night ? NIGHT.mid : {}) },
  near: { ...RAIN_DAY.near, ...(night ? NIGHT.near : {}) },
  ring: { ...RAIN_DAY.ring, on: night ? NIGHT.ring : RAIN_DAY.ring.on },
})
const COMING = { roof: 400, out: ROOF_SEQ.end, back: 2000 }
const END = ROOF_SEQ.end
const MAX_QUADS = 4096

export type WeatherView = {
  /** the lens: where it stands, its axes, its focal length in u */
  cam: V3
  fwd: V3
  right: V3
  up: V3
  f: number
  near: number
  /** the frame's edges in block points */
  frame: { x0: number; x1: number; h: number }
  /** a point of the world in block points (meaningless behind the lens: ask its depth first) */
  proj(p: V3): P2
  /** the way the lens looks through a block point (a unit vector) */
  ray(x: number, y: number): V3
  /** the table and what stands on it (slab, shelf, deck, crate, tea set, lantern), as boxes in block points: no rain mark over them */
  keep: Box[]
  /** the lettering: no rain mark within 4u of these, block points: the rects of `setKeepOut`; before its first call the shot's text zone */
  zones: Box[]
  /** R41 (r41-design.md section 6), block points: `quiet`: no mid or near streak, ring or splash inside, and a far streak dimmed (the signature with its reflections, the figure's head); `clear`: no streak of any layer (ASK's reading field) */
  quiet?: Box[]
  clear?: Box[]
  /** R42: the water the shore's inscriptions are mirrored in, a group a shore (the left's, the right's): each a quad on the water, mm: its two points at the shore, then the two at its foot (the foot's last under the shore's first) */
  shore?: V3[][][]
  /** R42: device px a u (the water's pass measures a ring against a px of the frame) */
  px?: number
  /** how this shot shows the awning: the object; its plan on the floor (an overhead lens); or not at all (a track shot: it would hang behind the text column) */
  awn: 'object' | 'plan' | 'none'
  plinth: Box
  disc: Box
}

/** R42: a ring drop's landing: its place in the world (mm), its place and fall on the frame, the rain clock's ms it lands at; `two`: a second ring follows; `aimed`: a shore's drop; `k`: its ring's strength */
type Landing = { a: V3; top: boolean; q: P2; len: number; start: number; at: number; two: boolean; aimed: boolean; k: number }

const inBox = (q: P2, b: Box, pad = 0) => q[0] > b[0] - pad && q[0] < b[2] + pad && q[1] > b[1] - pad && q[1] < b[3] + pad
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/**
 * The ms the weather's clock runs on in a frame of `dt` ms: none before the first print, while a change is in flight,
 * or in any shot but MAIN (amendment 07, review 17: the cycle ran on to RAIN COMING while the road was walked, and the
 * visitor came back to another weather than he left).
 */
export const weatherClock = (shot: string, ready: boolean, busy: boolean, dt: number) => (ready && !busy && shot === 'MAIN' ? dt : 0)

/** The convex hull of points on the frame (Andrew's chain), counter-clockwise in the frame's own axes (y down). */
export function hull(points: P2[]): P2[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const turn = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list: P2[]) => {
    const out: P2[] = []
    for (const q of list) {
      while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop()
      out.push(q)
    }
    return out.slice(0, -1)
  }
  return p.length < 3 ? p : [...half(p), ...half(p.reverse())]
}
/** A point within `pad` u of a hull (inside it, or as near its outline). */
export function inHull(q: P2, h: P2[], pad = 0): boolean {
  if (h.length < 3) return false
  return h.every((a, i) => {
    const b = h[(i + 1) % h.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / len >= -pad
  })
}

export function createWeather(o: {
  scene: THREE.Scene
  pal: Palette
  reduced: boolean
  /** the desk's footprint on the floor: rectangles, mm (x0, x1, z0, z1) */
  foot: [number, number, number, number][]
  /** The canopy covers the table, not the freestanding crate beside it. */
  roofFoot?: [number, number, number, number][]
  emit(state: Phase, held: boolean): void
  /** builds the awning's parts (without it, as in a unit test, the awning is its arrival's lines only) */
  kit?: Kit
  /** where the lit lantern hangs now (null: dark or not drawn): a streak within 500 mm of it takes `glow` */
  lamp?: () => V3 | null
  /** run 20: the water's pass draws the rings (a drop's, a pole's) as waves of its own surface: no ring's line is laid here; `waves` holds them */
  waves?: boolean
}) {
  const TOK: Record<Tint | 'rain', Rgb> = { rain: rgb(o.pal.rain), jade: rgb(o.pal.jade), jadeDeep: rgb(o.pal.jadeDeep), sheet: rgb(o.pal.sheet) }
  // (R43: the theme is read as it stands; `retone` takes its tokens and its rain again)
  let night = o.kit?.look?.theme === 'dark'
  const RAIN = rainFor(night)
  const roof = buildRoof(roofPlan(o.roofFoot ?? o.foot, WALL.z), FLOOR_Y)

  // R41: the glazed lattice roof on its two pillars (roof.ts). Its members are parts of the scene in `ink`, outlined by the print pass as the desk is:
  // the perimeter one part, the lattice one part (a draw each), each pillar with its foot plate and its two head plates. The panes are no parts: a
  // geometry of quads that passes.ts blends over the printed frame (cast.ts).
  const awning = (() => {
    const kit = o.kit
    if (!kit) return null
    const { INK } = kit.ink
    const was = kit.rim.value
    kit.rim.value = RIM.wash
    /** flat-shaded faces as one mesh and one draw (kit.quads makes a group a face) */
    const solidOf = (faces: RoofFace[]) => {
      const [pos, nor]: number[][] = [[], []]
      const [a, b] = [new THREE.Vector3(), new THREE.Vector3()]
      for (const { p } of faces) {
        const n = a.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]).cross(b.set(p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2])).normalize()
        for (const q of [p[0], p[1], p[2], p[0], p[2], p[3]]) { pos.push(...q); nor.push(n.x, n.y, n.z) }
      }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
      return kit.mesh(geo, INK, [0, 0, 0], { cast: false })
    }
    const plate = ([side, tall]: readonly [number, number], x: number, y: number, z: number) => kit.box(side, tall, side, [x, y + tall / 2, z], INK, { cast: false })
    const parts = [
      solidOf(roof.perimeter),
      solidOf(roof.lattice),
      ...roof.posts.flatMap(([a, b]) => [
        kit.box(ROOF.post, b[1] - a[1], ROOF.post, [a[0], (a[1] + b[1]) / 2, a[2]], INK, { cast: false }),
        plate(ROOF.foot, a[0], a[1], a[2]),
        plate(ROOF.head[1], a[0], b[1], a[2]),
        plate(ROOF.head[0], a[0], b[1] + ROOF.head[1][1], a[2]),
      ]),
    ]
    kit.rim.value = was
    for (const m of parts) m.visible = false
    const panes = new THREE.BufferGeometry()
    panes.setAttribute('position', new THREE.Float32BufferAttribute(roof.panes.flatMap(({ p }) => [p[0], p[1], p[2], p[0], p[2], p[3]].flat()), 3))
    panes.setAttribute('uv', new THREE.Float32BufferAttribute(roof.panes.flatMap(() => [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), 2))
    panes.setAttribute('aPane', new THREE.Float32BufferAttribute(roof.panes.flatMap((q) => Array.from({ length: 6 }, () => [q.inner ? 1 : 0, q.on]).flat()), 2))
    return { parts, panes }
  })()
  /** the panes as the frame last laid out has them: ms into the build (0: none drawn: no awning, or a lens that shows none) */
  let panesTau = 0

  /** the table's top on the plan (x0, x1, z0, z1): a mid streak that comes down on it ends there */
  const slab = (o.roofFoot ?? o.foot)[0] ?? [0, 0, 0, 0]
  RAIN.far.z = [WALL.z + 40, slab[2] - 40]
  RAIN.mid.z = [slab[2] - 40, slab[3] + 520]
  // the marks: flat quads in the world (MARK_ID: the print pass prints them flat, no line, no glaze)
  const pos = new Float32Array(MAX_QUADS * 18)
  const col = new Float32Array(MAX_QUADS * 18)
  const geo = new THREE.BufferGeometry()
  const attrs = [new THREE.BufferAttribute(pos, 3), new THREE.BufferAttribute(col, 3)]
  attrs.forEach((a, i) => geo.setAttribute(['position', 'aCol'][i], a.setUsage(THREE.DynamicDrawUsage)))
  geo.setDrawRange(0, 0)
  const mesh = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      side: THREE.DoubleSide,
      // (amendment 01 §3: a mark has no mirror image in the pool: it discards itself in the mirrored draw, as the kit's marks do)
      uniforms: { uMir: o.kit?.uMir ?? { value: 0 } },
      vertexShader: /* glsl */ `
in vec3 aCol;
out vec3 vCol;
void main() {
  vCol = aCol;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
      fragmentShader: /* glsl */ `
precision highp float;
layout(location = 0) out highp vec4 oND;
layout(location = 1) out highp vec4 oCol;
layout(location = 2) out highp vec4 oFlag; // the brush flags' buffer (amendment 07): a mark has none
uniform float uMir;
in vec3 vCol;
void main() {
  if (uMir > 0.5) discard;
  oND = vec4(0.0, 0.0, 0.0, ${MARK_ID}.0);
  oCol = vec4(vCol, 2.0 / 255.0);
  oFlag = vec4(0.0);
}`,
    }),
  )
  mesh.frustumCulled = false
  mesh.layers.set(2) // drawn in the aux pass, in no shadow pass
  mesh.userData.id = -1
  mesh.visible = false
  o.scene.add(mesh)

  let phase: Phase = 'CLEAR'
  /** ms into the state; it stands while the scene is busy and while the state is held */
  let t = 0
  let first = true
  let hold: Hold | null = null
  let sent = ''
  /** the awning: ms into its arrival, which way it is going (1 out, -1 back, 0 at rest), and the moment last drawn; `frozen`: a moment it is stood at for a capture */
  let tau = 0
  let dir = 0
  let shown = 0
  let frozen: number | null = null
  /** round 4b: the awning is on its way back, or was last (the lens's travel differs: roof.ts `roofFit`); `plain`: `?fx=0`, the awning cuts in and out */
  let back = false
  let frozenBack = false
  let plain = false
  /** the rain: how much of it falls (ms of its coming on, 0..RAIN.full), its own clock (ms; it stands under reduced motion), and whether it falls */
  let g = 0
  let rainClock = 4321
  /** ms of rain since it began, and that figure when the awning stood finished (`info().landed`, `landedWhenOut`: a drop lands about every 8 ms) */
  let landed = 0
  let outAt: number | null = null
  let last = -1
  let pending = true
  /** run 20: what the water's pass bends its surface by: the drops that fell (x, z, mm; age s; eight at most) and the poles' feet in the water (x, z) */
  const waves = { drops: [] as number[][], poles: [] as number[][] }
  /** how long a drop's wave lives, ms (light.ts `dropK` has the same 1.3 s) */
  const WAVE_MS = 1300
  /**
   * R42 (briefs/r42-ring-origin.md: "Once a drop lands, keep its world position for its lifetime"): each ring drop's landing as it was given when the drop began
   * to fall, by the drop's number (null: it found no place), and the lens, frame and roof it was given under (`heldFor`). The rain is laid out anew every frame;
   * a drop's place is not: asked again each frame it followed whatever had changed under it (the shore's water with the label under the pointer, the lettering's
   * rects), and a ring already spreading stood somewhere else in the next frame. Its streak, its ring and its wave in the water's pass are all read from here.
   */
  const held = new Map<number, Landing | null>()
  let heldFor = ''
  let nQuads = 0

  const send = () => {
    const key = `${phase}|${hold !== null}`
    if (key === sent) return
    sent = key
    o.emit(phase, hold !== null)
  }
  const enter = (next: Phase) => {
    phase = next
    t = 0
    first = false
    if (next === 'RAIN COMING') [landed, outAt] = [0, null]
    send()
  }
  /** the state after this one: the cycle, or the shortest way to the held state */
  const after = (): Phase =>
    phase === 'CLEAR' ? 'RAIN COMING' : phase === 'RAIN COMING' ? 'RAIN' : phase === 'RAIN' ? 'CLEARING' : 'CLEAR'
  const advance = (dt: number) => {
    for (let guard = 0; guard < 6; guard++) {
      if (hold && phase === DWELL[hold]) return // held where it was asked to be: the clock stands
      // on the way to a held state the two resting states end at once; the two passages play their length
      const skip = hold !== null && (phase === 'CLEAR' || phase === 'RAIN')
      const ends = phase === 'CLEAR' && first ? FIRST_CLEAR : LASTS[phase]
      if (!skip && t + dt < ends) break
      dt = skip ? 0 : t + dt - ends // what is left over runs on in the next state
      enter(after())
    }
    t += dt
    if (phase === 'RAIN COMING' && t >= COMING.roof && tau < END && dir <= 0) [dir, back] = [1, false]
    if (phase === 'CLEARING' && t >= COMING.back && tau > 0 && dir >= 0) [dir, back] = [-1, true]
    if (plain) cutRoof()
  }
  /** §A5, amendment 02 §B2: a change that starts while the awning moves cuts it to the end pose it was heading for; nothing half-built is held. */
  const cutRoof = () => {
    if (!dir) return
    if (dir > 0) outAt ??= landed
    tau = shown = dir > 0 ? END : 0
    dir = 0
    pending = true
    if (tau <= 0) {
      sent = ''
      send()
    }
  }
  /** Cut to a state as it stands at rest. */
  const cut = (to: Hold) => {
    phase = DWELL[to]
    t = 0
    first = false
    tau = shown = to === 'rain' ? END : 0
    dir = 0
    back = false
    g = to === 'rain' ? RAIN.full : 0
    landed = 0
    outAt = to === 'rain' ? 0 : null
    pending = true
  }

  // -- the rain (direction 04 amendment 01 §7): streaks and rings, no glyph ------------------------------------------
  // Nothing is kept from frame to frame: a streak is a function of the rain's clock. Streak i of a layer runs a cycle of
  // the layer's period; each cycle it falls to a new place (a seeded hash of i and the cycle), along the one slant on the
  // frame, in the plane through its landing point that faces the lens: so the scene's depth hides it where an object or
  // the awning stands nearer, and it ends on the water or the table's top where it lands.
  const depth = (v: WeatherView, p: V3) => (p[0] - v.cam[0]) * v.fwd[0] + (p[1] - v.cam[1]) * v.fwd[1] + (p[2] - v.cam[2]) * v.fwd[2]
  const mmPerU = (v: WeatherView, p: V3) => Math.max(depth(v, p), v.near) / v.f
  /** the awning shelters: it stands whole and this shot shows it (as the object or as its plan) */
  const shelters = (v: WeatherView) => v.awn !== 'none' && roofPose(frozen ?? shown).fill === 4
  const inPlan = (x: number, z: number) => x > roof.plan.x[0] && x < roof.plan.x[1] && z > roof.plan.z[0] && z < roof.plan.z[1]
  const onTop = (x: number, z: number) => x > slab[0] && x < slab[1] && z > slab[2] && z < slab[3]
  const hash = (i: number, c: number, k: number) => {
    let x = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(c + 7, 0x85ebca6b) ^ Math.imul(k + 3, 0xc2b2ae35)
    x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; x = Math.imul(x, 0x297a2d39); x ^= x >>> 15
    return (x >>> 0) / 4294967296
  }
  const blend = (a: Rgb, b: Rgb, k: number): Rgb => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
  let BED = rgb(o.pal.bed)
  let GLOW = rgb(o.pal.glow)
  /** the line's own token (light.ts `LINE`) */
  let LINE = rgb(o.kit?.look?.theme === 'light' ? o.pal.ink : o.pal.row)
  const lum = (c: Rgb) => { const l = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * l(c[0]) + 0.7152 * l(c[1]) + 0.0722 * l(c[2]) }
  /**
   * A token drawn toward `bed` (the room round the table by night, the page by day) until it stands `r`:1 on the ground behind it. By night that is measured
   * on `ink`, the darkest thing a streak crosses (a line, a shadow on the water: on `bed` itself the mid layer then stands 1.86:1), so the ratio is "or less" everywhere.
   */
  // (R41 item 5: by night the ground is the lit screen and the water under it, `glass` at 0.43 over `bed` (the tone of ASK's field and of MAIN's water under the wall): measured on
  // `ink`, a streak at 1.3:1 was darker than the wall it crossed and the rain was not seen. On the dark water at the frame's foot the same tone stands higher: about 2:1)
  let GROUND = night ? blend(rgb(o.pal.bed), rgb(o.pal.glass), 0.43) : BED
  const toward = (tok: Rgb, r: number): Rgb => {
    let [lo, hi] = [0, 1]
    for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; const [x, y] = [lum(blend(tok, BED, m)) + 0.05, lum(GROUND) + 0.05]; if (Math.max(x, y) / Math.min(x, y) > r) lo = m; else hi = m }
    return blend(tok, BED, hi)
  }
  /** each layer's tone (run 5, amendment 02 §2: far 1.3:1, mid 2:1, near 1.4:1 on what is behind; the same of `glow` beside the lantern); a far streak beside lettering: 1.25:1 or less */
  const TONE = { far: toward(TOK.rain, RAIN.far.on), mid: toward(TOK.rain, RAIN.mid.on), near: toward(TOK.rain, RAIN.near.on), text: blend(TOK.rain, BED, 0.93), ring: toward(TOK.rain, RAIN.ring.on) }
  const WARM = { far: toward(GLOW, RAIN.far.on), mid: toward(GLOW, RAIN.mid.on), near: toward(GLOW, RAIN.near.on) }
  /** R41 item 5, by night: the stretch of a streak that catches the lantern's light (`glow`, 2.2:1 on its ground) or the canopy's (`rain` whole) */
  const CATCH = { lamp: toward(GLOW, NIGHT.catch.on), eave: TOK.rain }
  /** R43: the theme changed under it: its tokens, its rain's numbers and every tone made of them, as built for that theme; the marks are laid anew with the next frame */
  const retone = () => {
    Object.assign(TOK, { rain: rgb(o.pal.rain), jade: rgb(o.pal.jade), jadeDeep: rgb(o.pal.jadeDeep), sheet: rgb(o.pal.sheet) })
    night = o.kit?.look?.theme === 'dark'
    Object.assign(RAIN, rainFor(night))
    RAIN.far.z = [WALL.z + 40, slab[2] - 40]
    RAIN.mid.z = [slab[2] - 40, slab[3] + 520]
    BED = rgb(o.pal.bed)
    GLOW = rgb(o.pal.glow)
    LINE = rgb(night ? o.pal.row : o.pal.ink)
    GROUND = night ? blend(rgb(o.pal.bed), rgb(o.pal.glass), 0.43) : BED
    Object.assign(TONE, { far: toward(TOK.rain, RAIN.far.on), mid: toward(TOK.rain, RAIN.mid.on), near: toward(TOK.rain, RAIN.near.on), text: blend(TOK.rain, BED, 0.93), ring: toward(TOK.rain, RAIN.ring.on) })
    Object.assign(WARM, { far: toward(GLOW, RAIN.far.on), mid: toward(GLOW, RAIN.mid.on), near: toward(GLOW, RAIN.near.on) })
    Object.assign(CATCH, { lamp: toward(GLOW, NIGHT.catch.on), eave: TOK.rain })
  }
  /** every point of the awning (canopy and pillars): its outline on a frame is the hull of them */
  const OUTLINE = [...roof.canopy, ...roof.posts.flat()]
  const dryHull = (v: WeatherView) => hull(OUTLINE.filter((p) => depth(v, p) > v.near).map((p) => v.proj(p)))
  /** two steps that never fall in step (the R2 sequence): streak i's column of the frame and its depth in the layer, evenly spread */
  const PHI = [0.7548776662, 0.569840291]
  /** how much of each layer falls, 0..1, from the rain's amount `g` (ms): far first, mid after 600 ms, near after 1,200 */
  const shares = () => ({ far: Math.min(1, g / 400), mid: Math.min(1, Math.max(0, (g - 600) / 400)), near: Math.min(1, Math.max(0, (g - 1200) / 400)) })
  /** `far`: the tone at its far side (c, d), where it runs from one tone to another along its length */
  const quad = (a: V3, b: V3, c: V3, d: V3, tint: Rgb, far: Rgb = tint) => {
    if (nQuads >= MAX_QUADS) return
    const at = nQuads++ * 18
    ;[a, b, c, a, c, d].forEach((p, i) => {
      pos.set(p, at + i * 3)
      col.set(i === 2 || i > 3 ? far : tint, at + i * 3)
    })
  }
  /** A polyline as a ribbon `u` wide on the frame, facing the lens. `guard`: a stretch with an end that may carry no mark is left out. */
  const ribbon = (v: WeatherView, points: V3[], u: number, tint: Rgb, guard: ((p: V3) => boolean) | null) => {
    const sides = points.map((p, k): [V3, V3] | null => {
      if (guard && !guard(p)) return null
      const [a, b] = [points[Math.max(0, k - 1)], points[Math.min(points.length - 1, k + 1)]]
      const tan: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
      const to: V3 = [p[0] - v.cam[0], p[1] - v.cam[1], p[2] - v.cam[2]]
      const n: V3 = [tan[1] * to[2] - tan[2] * to[1], tan[2] * to[0] - tan[0] * to[2], tan[0] * to[1] - tan[1] * to[0]]
      const h = ((u / 2) * mmPerU(v, p)) / (Math.hypot(...n) || 1)
      return [[p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h], [p[0] - n[0] * h, p[1] - n[1] * h, p[2] - n[2] * h]]
    })
    for (let k = 0; k + 1 < sides.length; k++) {
      const [a, b] = [sides[k], sides[k + 1]]
      if (a && b) quad(a[0], b[0], b[1], a[1], tint)
    }
  }
  /** A circle of radius `r` mm about `c` in the plane of `e1`, `e2` (unit vectors), as a 1u line. */
  const ringAt = (v: WeatherView, c: V3, e1: V3, e2: V3, r: number, tint: Rgb, n = 16) =>
    ribbon(v, Array.from({ length: n + 1 }, (_, k): V3 => { const [x, y] = [r * Math.cos((k * 2 * Math.PI) / n), r * Math.sin((k * 2 * Math.PI) / n)]; return [c[0] + e1[0] * x + e2[0] * y, c[1] + e1[1] * x + e2[1] * y, c[2] + e1[2] * x + e2[2] * y] }), 1, tint, null)
  const X: V3 = [1, 0, 0]
  const Z: V3 = [0, 0, 1]
  /** a ring on the water at `a`, `age` ms after its drop landed: out to 45 mm in 650 ms, from 1.8:1 mixing into the water as it grows */
  // (R42: `strong`: the ring's strength, the pass's `uDrop.w`: 1 but for a shore's drop)
  const poolRing = (v: WeatherView, a: V3, age: number, wave = true, strong = 1) => {
    if (o.waves && wave && age >= 0 && age < WAVE_MS && waves.drops.length < 8) waves.drops.push([a[0], a[2], age / 1000, strong])
    if (age < 0 || age >= RAIN.ring.ms) return
    const k = age / RAIN.ring.ms
    if (!o.waves) ringAt(v, [a[0], FLOOR_Y + 1.5, a[2]], X, Z, RAIN.ring.r * (1 - (1 - k) * (1 - k)), blend(TONE.ring, BED, k))
    count.rings += inFrame(v, v.proj(a)) && !v.keep.some((b) => inBox(v.proj(a), b)) ? 1 : 0
  }
  /** a splash on a face (the table's top, a panel of the awning): a 5 mm dot, and a ring to 18 mm in 220 ms */
  const splash = (v: WeatherView, c: V3, e1: V3, e2: V3, age: number) => {
    if (age < 0 || age >= RAIN.splash.ms) return
    if (age < 70) ringAt(v, c, e1, e2, 1.6, TOK.rain, 6)
    ringAt(v, c, e1, e2, RAIN.splash.r * (age / RAIN.splash.ms), blend(TOK.rain, BED, 0.15 + 0.6 * (age / RAIN.splash.ms)), 10)
    count.splashes++
  }
  const inFrame = (v: WeatherView, q: P2, pad = 0) => q[0] > v.frame.x0 + pad && q[0] < v.frame.x1 - pad && q[1] > pad && q[1] < v.frame.h - pad
  /** `info().rain`: what the frame last laid out holds */
  const count = { far: 0, mid: 0, near: 0, rings: 0, splashes: 0, drips: 0, catches: 0 }
  /** `info().rain.catchAt`: each caught stretch of the frame last laid out, its two ends in block points (x0, y0, x1, y1: the upper end first) */
  const catchAt: Box[] = []
  const drawRain = (v: WeatherView) => {
    count.far = count.mid = count.near = count.rings = count.splashes = count.drips = count.catches = 0
    catchAt.length = 0
    if (g <= 0) return
    const share = shares()
    const roofed = shelters(v)
    const lampAt = v.awn === 'plan' ? null : (o.lamp?.() ?? null)
    // the frame's own axes at the lens: a move of (x, y) u on the frame is `mm` times this in the world, at a point `mm` mm a u
    const [sx, sy] = [Math.sin(RAIN.slant), Math.cos(RAIN.slant)]
    const along: V3 = [v.up[0] * sy - v.right[0] * sx, v.up[1] * sy - v.right[1] * sx, v.up[2] * sy - v.right[2] * sx] // up the streak
    const across: V3 = [v.right[0] * sy + v.up[0] * sx, v.right[1] * sy + v.up[1] * sx, v.right[2] * sy + v.up[2] * sx]
    const c0 = v.proj([v.cam[0] + v.fwd[0] * 1000, v.cam[1] + v.fwd[1] * 1000, v.cam[2] + v.fwd[2] * 1000]) // the frame's principal point
    // (R41: the scene's own quiet boxes are kept as the lettering is; `clear` takes every layer out)
    const clear = v.clear ?? []
    const zones = [...v.zones.map((b): Box => [b[0] - RAIN.pad, b[1] - RAIN.pad, b[2] + RAIN.pad, b[3] + RAIN.pad]), ...(v.quiet ?? []), ...clear]
    /** the stretch [s0, s1] (u up the slant from `q`) cut into what stands outside every grown text rect (or outside `boxes`) */
    const outside = (q: P2, s0: number, s1: number, boxes: Box[] = zones): [number, number][] => {
      let parts: [number, number][] = [[s0, s1]]
      for (const b of boxes) {
        // the point at s: (q.x - sx s, q.y - sy s): inside the rect for s in [a, e]
        const [xa, xb] = [(q[0] - b[2]) / sx, (q[0] - b[0]) / sx]
        const [ya, yb] = [(q[1] - b[3]) / sy, (q[1] - b[1]) / sy]
        const [a, e] = [Math.max(xa, ya), Math.min(xb, yb)]
        if (e <= a) continue
        parts = parts.flatMap(([p0, p1]): [number, number][] => (e <= p0 || a >= p1 ? [[p0, p1]] : [[p0, Math.min(p1, a)], [Math.max(p0, e), p1]])).filter(([p0, p1]) => p1 - p0 > 1)
      }
      return parts
    }
    const now = rainClock
    // run 5: with the awning up nothing of the rain shows inside its outline on the frame (canopy and poles), nor under it
    // (R41: only for a lens that stands over the roof (MAIN, CRATE). From under it (ASK) the outline covers the frame, and the rain that falls behind the table and before
    // it is seen through the open sides and the glass: what lands under the roof, or falls through it, is stopped in the world (`stopped`), not on the frame)
    const dry = roofed && v.awn === 'object' && v.cam[1] > ROOF.high ? dryHull(v) : []
    /** the stretch of a fall through `q` (u up the slant from it) that lies inside the awning's outline let out by `pad` u; null: none */
    // (R41: `of`: the same of another outline: the canopy's own, for the catches)
    const inDry = (q: P2, pad: number, of: P2[] = dry): [number, number] | null => {
      if (of.length < 3) return null
      let [s0, s1] = [-1e9, 1e9]
      for (let k = 0; k < of.length; k++) {
        const [a, b] = [of[k], of[(k + 1) % of.length]]
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
        // inside this edge where f + s d >= 0 (weather.ts `inHull`, along the point q - s (sx, sy))
        const f = ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / len + pad
        const d = ((b[1] - a[1]) * sx - (b[0] - a[0]) * sy) / len
        if (d > 1e-9) s0 = Math.max(s0, -f / d)
        else if (d < -1e-9) s1 = Math.min(s1, -f / d)
        else if (f < 0) return null
      }
      return s1 > s0 ? [s0, s1] : null
    }
    // R41 revision (the reader: "several conspicuous bright/orange streaks occur well above or away from the lantern and canopy edge"): a catch is no longer a whole
    // stretch in one bright tone. Two small zones on the frame, each from what the lens actually sees: the lit lantern's own place with its glow's reach (`lamp` mm
    // there, in u), and the eave's line: for a lens over the roof the canopy's outline, for a lens under it the near eave's edge; `eave` mm there, in u. A streak
    // takes light by how near each point of it stands to a zone, along its length as across it, and is the rain's own dim tone everywhere else
    const overRoof = night && dry.length > 2
    const eaves = overRoof ? hull(roof.canopy.filter((p) => depth(v, p) > v.near).map((p) => v.proj(p))) : []
    const eaveDepth = Math.min(...roof.canopy.map((p) => Math.max(depth(v, p), v.near)))
    /** the eave's line on the frame as segments, each with the zone's reach there, u */
    const eaveSegs: { a: P2; b: P2; r: number }[] = []
    if (overRoof) eaves.forEach((a, k) => eaveSegs.push({ a, b: eaves[(k + 1) % eaves.length], r: NIGHT.catch.eave / (eaveDepth / v.f) }))
    else if (night && roofed && v.awn === 'object') {
      const pts = Array.from({ length: 9 }, (_, k): V3 => [lerp(roof.plan.x[0], roof.plan.x[1], k / 8), ROOF.low, roof.plan.z[1]])
      pts.slice(1).forEach((b, k) => { if (depth(v, pts[k]) > v.near && depth(v, b) > v.near) eaveSegs.push({ a: v.proj(pts[k]), b: v.proj(b), r: Math.min(70, NIGHT.catch.eave / mmPerU(v, b)) }) }) // (70u at most: the eave is near this lens, and a zone as large as it is there lit a streak for a tenth of the frame's height)
    }
    const lampQ = night && lampAt && depth(v, lampAt) > v.near ? { at: v.proj(lampAt), r: NIGHT.catch.lamp / mmPerU(v, lampAt), depth: depth(v, lampAt) } : null
    const ramp = (lo: number, hi: number, x: number) => { const k = Math.min(1, Math.max(0, (x - lo) / (hi - lo))); return k * k * (3 - 2 * k) }
    /** how far a point of the frame stands from the eave's line, in reaches (1: at the zone's edge) */
    const fromEave = (p: P2) => eaveSegs.reduce((best, { a, b, r }) => {
      const [ex, ey] = [b[0] - a[0], b[1] - a[1]]
      const k = Math.min(1, Math.max(0, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey || 1)))
      return Math.min(best, Math.hypot(p[0] - a[0] - ex * k, p[1] - a[1] - ey * k) / r)
    }, 9)
    /** the columns a near streak may come down in (where it lands, 40u under the frame): all whose whole fall is in the frame (it leans 137u to the left over the frame's height), less the awning's outline carried down the slant */
    const shade = dry.map((p) => p[0] + ((v.frame.h + 40 - p[1]) * sx) / sy)
    const open = (shade.length ? [[v.frame.x0 + 150, Math.min(...shade) - RAIN.near.wide - 2], [Math.max(...shade) + RAIN.near.wide + 2, v.frame.x1 - 20]] : [[v.frame.x0 + 150, v.frame.x1 - 20]]).filter(([x0, x1]) => x1 > x0)
    const nOf = (name: 'far' | 'mid' | 'near') => (name !== 'near' && dry.length < 3 ? (RAIN[name].open ?? RAIN[name].n) : RAIN[name].n)
    /** every streak of a layer takes its turn in the layer's cycle, the turns evenly apart (the mid layer's ring drops among themselves): with the columns and depths below, the frame's counts hold steady */
    const turn = (name: 'far' | 'mid' | 'near', i: number) => (name === 'mid' ? (i < RAIN.mid.rings ? i / RAIN.mid.rings : (i - RAIN.mid.rings) / (nOf('mid') - RAIN.mid.rings)) : i / nOf(name))
    /** streak i's cycle now, and the ms into it (one period a layer, every streak at its own place in it) */
    const when = (name: 'far' | 'mid' | 'near', i: number) => {
      const u = now / RAIN[name].period + turn(name, i)
      return { cyc: Math.floor(u), tau: (u - Math.floor(u)) * RAIN[name].period }
    }
    /** where the lens sees height `y` in column `xs` of the frame at depth `z` of the world (null: behind it) */
    const seen = (xs: number, z: number, y: number): V3 | null => {
      const [dy, dz, k] = [y - v.cam[1], z - v.cam[2], (xs - c0[0]) / v.f]
      const dx = (k * (v.fwd[1] * dy + v.fwd[2] * dz) - (v.right[1] * dy + v.right[2] * dz)) / (v.right[0] - k * v.fwd[0])
      const p: V3 = [v.cam[0] + dx, y, z]
      return depth(v, p) > v.near ? p : null
    }
    // under the awning's footprint: no streak, splash or ring (while it stands whole)
    // run 3: nor a streak whose fall passes through the canopy's volume (it lands beside the footprint, but the lens saw it
    // hang under the roof, warm beside the lantern): the roof stops that drop
    const stopped = (p: V3) => roofed && (inPlan(p[0], p[2]) || Array.from({ length: 10 }, (_, k) => ((k + 1) * (ROOF.high + ROOF.beam[1] - p[1])) / 10).some((dy) => { const h = roof.height(p[0] + (along[0] * dy) / along[1], p[2] + (along[2] * dy) / along[1]); return h !== null && p[1] + dy < h }))
    /** a fall that comes down at `a` in column `xs`: its place on the frame, its length, and how far up the slant its head starts (so that its tail is over the frame's top) */
    const land = (name: 'far' | 'mid' | 'near', xs: number, a: V3, top: boolean, i: number, cyc: number) => {
      const q: P2 = [xs, c0[1] - (v.f * ((a[0] - v.cam[0]) * v.up[0] + (a[1] - v.cam[1]) * v.up[1] + (a[2] - v.cam[2]) * v.up[2])) / Math.max(depth(v, a), v.near)]
      const len = lerp(RAIN[name].len[0], RAIN[name].len[1], hash(i, cyc, 5))
      return { a, top, q, len, start: (Math.max(0, q[1]) + len + 30) / sy }
    }
    const life = (r: { two: boolean }) => RAIN.ring.ms + (r.two ? 150 : 0)
    // (run 5) a drip only from a side the lens stands outside of (far, right, near, left): one seen through the room under the roof is a mark under the awning;
    // and of that drip, and of its ring, only what stands outside the awning's outline on the frame (`bare`): in MAIN that is none of them, the near valance's
    // drips fall before the lit room (round 11's still: three bright marks under the canopy). Amendment 01 §7's drips stand where a lens sees them off the outline.
    const bare = (p: V3, pad: number) => depth(v, p) > v.near && !inHull(v.proj(p), dry, pad)
    // (R41: the glass roof runs off at its low edge, the near eave: a drip under the middle of each bay, when the lens stands before that eave)
    const tips = roofed && v.awn === 'object' && v.cam[2] > roof.plan.z[1]
      ? Array.from({ length: ROOF.bays }, (_, b) => ({ tip: [lerp(roof.plan.x[0], roof.plan.x[1], (b + 0.5) / ROOF.bays), ROOF.low, roof.plan.z[1]] as V3, id: 200 + b }))
      : []
    // The ring drops (run 5, amendment 02 §2: 14 to 22 rings alive, no two crossing: "a new ring waits or lands elsewhere"). Each comes down on open water
    // the lens sees (in the frame, off the table, the awning's outline and the lettering), at the first of sixteen places where its ring meets no ring that
    // is alive with it. They are placed in the order they start to fall, from two whole turns back, so a frame's answer does not hang on where the count began.
    const drops = new Map<number, Landing>()
    /** how much of a drop's ring the water's pass draws at `p` (light.ts water2Surface: `rd * smoothstep(2.0, 5.0, 24.0 / mm)`, `mm` the water under one device px down the frame): all of it near the lens, less far off */
    const ringShare = (p: V3) => ramp(2, 5, (24 * (v.px ?? 1) * Math.max((v.cam[1] - p[1]) / Math.hypot(p[0] - v.cam[0], p[1] - v.cam[1], p[2] - v.cam[2]), 0.08)) / mmPerU(v, p))
    {
      const [R, P] = [RAIN.mid.rings, RAIN.mid.period]
      const last = Math.floor((now / P) * R)
      const from = (Math.floor(last / R) - 2) * R
      // R42 (`held`): the places given stand while the lens, the frame and the roof do (under another lens a place of the frame is another place of the world: all
      // are asked again, as every frame asked before); a drop that has left the count is forgotten
      const lens = [v.cam, v.fwd, v.f, v.px, v.frame.x0, v.frame.x1, v.frame.h, v.awn, roofed].join()
      if (lens !== heldFor) held.clear()
      heldFor = lens
      for (const d of held.keys()) if (d < from) held.delete(d)
      for (let d = from; d <= last; d++) {
        // drop d starts at d P / R: streak i's cycle `cyc` (`when`: its turn is i / R)
        const i = (((-d) % R) + R) % R
        const cyc = (d + i) / R
        if (hash(i, 0, 9) >= share.mid) continue
        const kept = held.get(d)
        if (kept !== undefined) {
          if (kept) drops.set(d, kept)
          continue
        }
        held.set(d, null)
        // R42: the shores' drops: the first two streaks are the first shore's, the next two the second's; each is a wave every other turn (below), and that
        // turn it comes down in its shore's water: so each shore has one a turn, in its inscriptions by turns
        const aim = o.waves && d % 2 === 0 ? v.shore?.[i >> 1] : undefined
        for (let k = 0; k < 16; k++) {
          let xs = lerp(v.frame.x0 + 20, v.frame.x1 - 20, hash(i, cyc, 40 + k))
          let p = aim?.length ? null : seen(xs, lerp(RAIN.far.z[0], RAIN.mid.z[1], hash(i, cyc, 60 + k)), FLOOR_Y)
          if (aim?.length) {
            // (a place of the quad, in the world; eight tries in one inscription's water, then the shore's other)
            const [a, b, c, e] = aim[(Math.floor(cyc / 2) + i + (k >> 3)) % aim.length]
            const [s, t] = [hash(i, cyc, 40 + k), hash(i, cyc, 60 + k)]
            const at: V3 = [lerp(lerp(a[0], b[0], s), lerp(e[0], c[0], s), t), FLOOR_Y, lerp(lerp(a[2], b[2], s), lerp(e[2], c[2], s), t)]
            if (depth(v, at) > v.near) [xs, p] = [v.proj(at)[0], at]
          }
          if (!p || onTop(p[0], p[2]) || stopped(p) || tips.some((t) => Math.hypot(t.tip[0] - p[0], t.tip[2] - p[2]) < 2 * RAIN.ring.r)) continue
          const f = land('mid', xs, p, false, i, cyc)
          const pad = RAIN.ring.r / mmPerU(v, p) + 2
          // R42: where a ring is a wave of the water's own surface the landing is asked only what is there in the world: open water the lens sees, off the
          // table, the roof, the desk's boxes and the awning's outline. The lettering's rects let out, and the quiet boxes, are rules for marks on the frame:
          // they cut the streak that falls to this place (`outside`, below) and they kept every ring out of the water under the signature, 170c deep.
          // Only a place inside lettering itself is refused. A ring drawn as a line (no `waves`) keeps the rule it had
          const lettered = o.waves ? [...v.zones, ...clear].some((b) => inBox(f.q, b)) : zones.some((b) => inBox(f.q, b, 40))
          if (!inFrame(v, f.q, pad) || (dry.length > 2 && inHull(f.q, dry, pad)) || v.keep.some((b) => inBox(f.q, b, pad)) || lettered) continue
          const drop = { ...f, at: (d * P) / R + (f.start * 1000) / RAIN.mid.speed, two: i % 5 === 0, aimed: !!aim?.length, k: aim?.length ? Math.min(RAIN.shore.most, 1 / Math.max(ringShare(p), 1e-3)) : 1 }
          let free = true
          // (R42: against every place that stands, `held`: a drop whose streak joins the rain late is placed among drops that began after it)
          for (const e of held.values()) if (e && drop.at < e.at + life(e) && e.at < drop.at + life(drop) && Math.hypot(e.a[0] - p[0], e.a[2] - p[2]) < 2 * RAIN.ring.r) { free = false; break }
          if (!free) continue
          held.set(d, drop)
          drops.set(d, drop)
          break
        }
      }
    }
    /** where streak i of a layer comes down in cycle `cyc` (null: nowhere before the lens, or the awning stops it): a column of the frame, a depth of the layer */
    const fall = (name: 'far' | 'mid' | 'near', i: number, cyc: number) => {
      const lay = RAIN[name]
      if (name === 'mid' && i < RAIN.mid.rings) return drops.get(cyc * RAIN.mid.rings - i) ?? null
      // its column: its own share of the width, moved on by a golden step each fall (and a little by chance)
      const k = (i * PHI[0] + cyc * 0.381966 + 0.03 * hash(i, cyc, 3)) % 1
      const xs = lerp(v.frame.x0 - 80, v.frame.x1 + 80, k)
      if (name === 'near') {
        // (run 5) the near layer falls only in the columns where its whole fall misses the awning
        let w = k * open.reduce((sum, [x0, x1]) => sum + x1 - x0, 0)
        const col = open.find(([x0, x1]) => { if (w <= x1 - x0) return true; w -= x1 - x0; return false })
        if (!col) return null
        const d = v.ray(col[0] + w, v.frame.h + 40)
        const m = lerp(lay.z[0], lay.z[1], hash(i, cyc, 4)) / dot(d, v.fwd)
        return land(name, col[0] + w, [v.cam[0] + d[0] * m, v.cam[1] + d[1] * m, v.cam[2] + d[2] * m], false, i, cyc)
      }
      const z = lerp(lay.z[0], lay.z[1], (i * PHI[1] + cyc * 0.618034 + 0.03 * hash(i, cyc, 4)) % 1)
      const t = name === 'mid' ? seen(xs, z, TOP_Y) : null
      const top = !!t && onTop(t[0], t[2])
      const hit = top ? t : seen(xs, z, FLOOR_Y)
      return hit && !stopped(hit) ? land(name, xs, hit, top, i, cyc) : null
    }
    for (const name of ['far', 'mid', 'near'] as const) {
      const lay = RAIN[name]
      const tone = TONE[name]
      for (let i = 0, n = nOf(name); i < n; i++) {
        if (hash(i, 0, 9) >= share[name]) continue
        const { cyc, tau } = when(name, i)
        const f = fall(name, i, cyc)
        if (!f) continue
        const { a, top, q, len, start } = f
        const mm = mmPerU(v, a)
        const head = start - (tau * lay.speed) / 1000
        if (head + len > 0) {
          // (`pull`: a caught streak of a lens over the roof is carried toward the lens along its own rays, to the canopy's depth: below)
          let pull = 1
          const at = (s: number, w: number): V3 => {
            const p: V3 = [a[0] + (along[0] * s + across[0] * w) * mm, a[1] + (along[1] * s + across[1] * w) * mm, a[2] + (along[2] * s + across[2] * w) * mm]
            return pull < 1 ? [v.cam[0] + (p[0] - v.cam[0]) * pull, v.cam[1] + (p[1] - v.cam[1]) * pull, v.cam[2] + (p[2] - v.cam[2]) * pull] : p
          }
          // (run 5) a far streak ends where its fall meets the awning's outline: nothing of it inside, nothing under; a mid streak whose fall meets it
          // is not drawn (it would stand before the canopy, or show as a glimpse over the roof that the far layer gives already)
          const hit = name === 'near' ? null : inDry(q, lay.wide + 2)
          if (name === 'mid' && hit && hit[1] > 0) continue
          const lo = Math.max(0, head, hit ? hit[1] : 0)
          // a far streak beside lettering is dimmed; a mid or near one does not cross it
          const beside = name === 'far' && outside(q, lo, head + len).reduce((sum, [p0, p1]) => sum + p1 - p0, 0) < head + len - lo - 1
          let tint = beside ? TONE.text : tone
          // (by day, as built: a streak whose middle hangs within 500 mm of the lit lantern takes `glow` whole; by night only the stretch that catches the light does, below)
          if (lampAt && name !== 'near' && !beside && !night) {
            const m = at(lo + len / 2, 0)
            const d = Math.hypot(m[0] - lampAt[0], m[1] - lampAt[1], m[2] - lampAt[2])
            if (d < 500) tint = blend(tint, WARM[name], Math.min(1, (500 - d) / 350))
          }
          const w = lay.wide / 2
          const full = head + len * 0.6
          let any = false
          // the lower end full, the upper 40% thinning to nothing
          const wAt = (s: number) => (s <= full ? w : (w * (head + len - s)) / (len * 0.4))
          const piece = (s0: number, s1: number, c: Rgb) => {
            if (s1 - s0 <= 0.5) return
            const cut = Math.min(s1, Math.max(s0, full))
            if (cut > s0) quad(at(s0, -wAt(s0)), at(s0, wAt(s0)), at(cut, wAt(cut)), at(cut, -wAt(cut)), c)
            if (s1 > cut) quad(at(cut, -wAt(cut)), at(cut, wAt(cut)), at(s1, wAt(s1)), at(s1, -wAt(s1)), c)
          }
          // R41 revision, by night: how much of each light a point of this streak takes, 0..1 (the eave's, the lantern's), `s` u up the slant; null: none of it can.
          // A streak takes the eave's light only where it falls by the eave (a lens under the roof: within 400 mm before or behind the near eave's edge), and the
          // lantern's only where it falls at the lantern's own depth (within 600 mm): what passes far behind either on the frame stays the rain's tone
          let glint: ((s: number) => [number, number]) | null = null
          if (night && !beside && (eaveSegs.length || lampQ) && count.catches < NIGHT.catch.most && hash(i, cyc, 8) < (overRoof ? NIGHT.catch.over.share : 1)) {
            const gE = !eaveSegs.length ? 0 : overRoof ? 1 : a[0] > roof.plan.x[0] - 100 && a[0] < roof.plan.x[1] + 100 ? 1 - ramp(150, 400, Math.abs(a[2] - roof.plan.z[1])) : 0
            const gL = lampQ ? 1 - ramp(250, 600, Math.abs(depth(v, a) - lampQ.depth)) : 0
            if (gE > 0.02 || gL > 0.02) glint = (s) => {
              const p: P2 = [q[0] - sx * s, q[1] - sy * s]
              return [gE * (1 - ramp(0.12, 1, fromEave(p))), lampQ ? gL * (1 - ramp(0.3, 1, Math.hypot(p[0] - lampQ.at[0], p[1] - lampQ.at[1]) / lampQ.r)) : 0]
            }
          }
          const widen = Math.max(1, NIGHT.catch.over.wide / lay.wide)
          // (a far streak is cut only by `clear`, ASK's reading field; a mid or a near one by every text rect and quiet box)
          const parts = (name === 'far' ? outside(q, lo, head + len, clear) : outside(q, lo, head + len)).filter(([s0, s1]) => s1 - s0 > 1)
          // the light along each part, sampled every 6u or less; a streak that takes a quarter of a light or more anywhere is a catch
          const lights = parts.map(([s0, s1]) => { const n = glint ? Math.max(1, Math.ceil((s1 - s0) / 6)) : 0; return Array.from({ length: n + 1 }, (_, j) => (glint ? glint(s0 + ((s1 - s0) * j) / n) : [0, 0])) })
          const most = Math.max(0, ...lights.flat().map(([e, l]) => Math.max(e, l)))
          if (most >= 0.25) {
            count.catches++
            // a streak lies in the plane through its landing point that faces the lens: under MAIN's lens (31 degrees down) that plane leans back through the screen, which hid
            // every stretch at the eave's height. The caught streak is drawn on the same rays at the canopy's nearest depth: the same marks on the frame, before the screen
            if (overRoof) pull = Math.min(1, eaveDepth / Math.max(depth(v, a), v.near))
          }
          parts.forEach(([s0, s1], k) => {
            const ks = lights[k]
            const n = ks.length - 1
            if (most < 0.25 || n < 1) piece(s0, s1, tint)
            else {
              const shade = ([e, l]: number[]) => blend(blend(tint, CATCH.eave, e), CATCH.lamp, l)
              let lit: [number, number] | null = null
              for (let j = 0; j < n; j++) {
                const [u0, u1, k0, k1] = [s0 + ((s1 - s0) * j) / n, s0 + ((s1 - s0) * (j + 1)) / n, Math.max(...ks[j]), Math.max(...ks[j + 1])]
                // (the tone and the width run from one sample to the next: no step along the streak)
                if (k0 < 0.01 && k1 < 0.01) piece(u0, u1, tint)
                else quad(at(u0, -wAt(u0) * lerp(1, widen, k0)), at(u0, wAt(u0) * lerp(1, widen, k0)), at(u1, wAt(u1) * lerp(1, widen, k1)), at(u1, -wAt(u1) * lerp(1, widen, k1)), shade(ks[j]), shade(ks[j + 1]))
                if (Math.max(k0, k1) >= 0.25) lit = [lit ? lit[0] : u0, u1]
              }
              if (lit) catchAt.push([q[0] - sx * lit[1], q[1] - sy * lit[1], q[0] - sx * lit[0], q[1] - sy * lit[0]])
            }
            any = true
          })
          if (any && q[0] - sx * lo > v.frame.x0 && q[0] - sx * lo < v.frame.x1 && q[1] - sy * (head + len) < v.frame.h && q[1] - sy * lo > 0) count[name]++
        }
        // landed on the table's top (while no awning stands): a splash
        if (top && !zones.some((b) => inBox(q, b, 40)) && hash(i, cyc, 6) < RAIN.splash.share) splash(v, [a[0], TOP_Y + 1, a[2]], X, Z, tau - (start * 1000) / lay.speed)
      }
    }
    // each ring drop's ring, and a second 150 ms later on every fifth
    // (run 20: as waves, every other drop: a handful alive at a time, and none comes or goes in the middle of its life)
    // (R42: the shores' drops first: of the pass's eight rings theirs stand from the moment they land. The pass is given more than eight at times, and the
    // last to come waits for a place)
    for (const first of [true, false]) for (const [d, e] of drops) {
      if (e.aimed !== first) continue
      poolRing(v, e.a, now - e.at, d % 2 === 0, e.k)
      if (e.two) poolRing(v, e.a, now - e.at - 150, false)
    }
    if (!roofed || v.awn !== 'object') return
    // on the awning: splashes on its glass (10 to 16 alive), and under each bay a drip from its low eave that falls to the pool and leaves its ring
    const faces = roof.panes // (R41 revision: one glazing plane, two panes a bay: a drop lands on any of them)
    for (let i = 0; i < RAIN.roof.n; i++) {
      const period = RAIN.splash.ms * (1.15 + 0.5 * hash(i, 0, 11))
      const u = now / period + hash(i, 0, 12)
      const cyc = Math.floor(u)
      const f = faces[Math.floor(hash(i, cyc, 13) * faces.length)]
      const [s, t] = [0.1 + 0.8 * hash(i, cyc, 14), 0.1 + 0.6 * hash(i, cyc, 15)]
      const mid = (p: V3, r: V3, k: number): V3 => [lerp(p[0], r[0], k), lerp(p[1], r[1], k), lerp(p[2], r[2], k)]
      const c = mid(mid(f.p[0], f.p[1], s), mid(f.p[3], f.p[2], s), t)
      const unit = (p: V3, r: V3): V3 => { const d: V3 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; const l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l, d[2] / l] }
      splash(v, [c[0], c[1] + ROOF.pane + 1, c[2]], unit(f.p[0], f.p[1]), unit(f.p[1], f.p[2]), (u - cyc) * period)
    }
    // the drips: this drop, and the ones before it whose ring may still stand, or stand in a later ring's way (no ring drop lands within two radii of a point)
    const rings: { a: V3; at: number }[] = []
    for (const { tip, id } of tips) {
      const period = 600 + 1000 * hash(id, 0, 21)
      const u = now / period + hash(id, 0, 22)
      for (const back of [0, 1, 2]) {
        const tau = (u - Math.floor(u) + back) * period
        const fell = Math.sqrt((2 * (tip[1] - FLOOR_Y)) / 9800) * 1000
        if (tau < fell) {
          const y = tip[1] - 4.9e-3 * tau * tau
          // (R41: nor a drip before the lettering, the figure's head or ASK's reading field)
          if (!bare([tip[0], y + 30, tip[2]], 3) || zones.some((b) => inBox(v.proj([tip[0], y + 15, tip[2]]), b, 4))) continue
          // (R41 revision, by night: a drip is bright where it leaves the eave and goes to the rain's own tone as it falls from it: a white dash hung in mid air before the deck)
          ribbon(v, [[tip[0], y + 30, tip[2]], [tip[0], y, tip[2]]], 1.5, night ? blend(TOK.rain, TONE.mid, ramp(40, 300, tip[1] - y)) : TOK.rain, null)
          count.drips++
        } else if (bare([tip[0], FLOOR_Y, tip[2]], RAIN.ring.r / mmPerU(v, [tip[0], FLOOR_Y, tip[2]]) + 2)) rings.push({ a: [tip[0], FLOOR_Y, tip[2]], at: now - (tau - fell) })
      }
    }
    // a drip's ring that would land within two radii of an earlier one still alive is not laid (it is asked of every one that landed there, laid or not)
    for (const b of rings) if (!rings.some((e) => e.at < b.at && b.at - e.at < RAIN.ring.ms && Math.hypot(e.a[0] - b.a[0], e.a[2] - b.a[2]) < 2 * RAIN.ring.r)) poolRing(v, b.a, now - b.at)
  }
  /** True when the awning's parts changed (the caller bakes its shadows and glow anew). */
  const draw = (view: () => WeatherView) => {
    if (!pending) return false
    pending = false
    nQuads = 0
    waves.drops.length = waves.poles.length = 0
    const at = frozen ?? shown
    const v: WeatherView | null = at > 0 || g > 0 ? view() : null
    // the awning as an object: its members stand from the hand-over on (roof.ts ROOF_SEQ.own); until then they are their own centre lines
    const a = roofPose(at)
    const object = !!v && v.awn === 'object' && a.solid > 0
    let changed = false
    if (awning) for (const m of awning.parts) { changed ||= m.visible !== object; m.visible = object }
    panesTau = v && v.awn === 'object' ? at : 0
    if (v) {
      const view = v
      /** `mm` toward the lens, so a line lies on its plane from above and from below */
      const lift = (p: V3, mm: number): V3 => {
        const k = mm / (Math.hypot(view.cam[0] - p[0], view.cam[1] - p[1], view.cam[2] - p[2]) || 1)
        return [p[0] + (view.cam[0] - p[0]) * k, p[1] + (view.cam[1] - p[1]) * k, p[2] + (view.cam[2] - p[2]) * k]
      }
      // an overhead lens's plan marks stay out of the plinth box and the disc. A point behind the lens is on no frame.
      const clear = (p: V3) => {
        if (view.awn !== 'plan' || depth(view, p) <= view.near) return true
        const q = view.proj(p)
        return !inBox(q, view.plinth) && !inBox(q, view.disc)
      }
      const mid = (p: V3, q: V3, k: number): V3 => [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)]
      /** a polyline cut so fine (16u) that the guard takes out only what it must */
      const fine = (points: V3[]) =>
        points.flatMap((p, i) => {
          if (!i) return [p]
          const q = points[i - 1]
          const ahead = depth(view, q) > view.near && depth(view, p) > view.near
          const [qa, qp] = ahead ? [view.proj(q), view.proj(p)] : [[0, 0], [128, 0]]
          const n = Math.min(96, Math.max(1, Math.ceil(Math.hypot(qp[0] - qa[0], qp[1] - qa[1]) / 16)))
          return Array.from({ length: n }, (_, k) => mid(q, p, (k + 1) / n))
        })
      const pen: RoofPen = {
        line(points, u, tint, mm) {
          if (points.length > 1) ribbon(view, fine(points).map((q) => (mm ? lift(q, mm) : q)), u, TOK[tint], clear)
        },
        dash(points, tint) {
          for (let i = 0; i + 1 < points.length; i++) {
            const [p, q] = [points[i], points[i + 1]]
            const len = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
            const mm = mmPerU(view, mid(p, q, 0.5))
            // 6u on, 4u off (§B2 blueprint), 1u wide
            for (let s = 0, n = 0; s < len && n < 240; s += 10 * mm, n++) ribbon(view, [mid(p, q, s / len), mid(p, q, Math.min(len, s + 6 * mm) / len)], 1, TOK[tint], clear)
          }
        },
      }
      if (view.awn === 'plan') roof.drawPlan(pen, at)
      else if (view.awn === 'object') roof.draw(pen, at)
      // amendment 01 §3, §8: a 1u waterline in the line's token round each pole's foot, where it stands in the pool
      // (run 20: with the water's pass the foot makes rings of the water's own surface, as the sleds do)
      if (object && a.solid > 0 && !o.waves) for (const [f] of roof.posts) ringAt(view, [f[0], FLOOR_Y + 1.5, f[2]], X, Z, ROOF.post * 1.6, LINE, 10)
      if (object) for (const [f] of roof.posts) waves.poles.push([f[0], f[2]])
      drawRain(view)
    }
    geo.setDrawRange(0, nQuads * 6)
    for (const attr of attrs) attr.needsUpdate = true
    mesh.visible = nQuads > 0
    return changed
  }

  return {
    /** §A5: `auto` runs the cycle; a named state holds (the way there plays, or `instant` cuts). Under reduced motion there is no cycle: every call is a cut, and `auto` is CLEAR. */
    set(state: 'auto' | Hold, instant: boolean) {
      if (dir) cutRoof() // amendment 02 §B2: `W` while the awning moves cuts it to the pose it was heading for
      if (o.reduced) {
        hold = state === 'auto' ? null : state
        const to = hold ?? 'clear'
        if (phase !== DWELL[to] || tau !== (to === 'rain' ? END : 0)) cut(to)
        sent = ''
        return send()
      }
      hold = state === 'auto' ? null : state
      if (hold && instant && phase !== DWELL[hold]) cut(hold)
      sent = '' // every call is answered: a stage that mounts after the scene learns the state from its own first call
      send()
    },
    /** §A5: the clock starts when Arrive ends. */
    restart() {
      if (phase === 'CLEAR' && first) t = 0
    },
    cutRoof,
    /** Round 4b, `?fx=0`: the awning cuts to its end pose the moment it would start, both ways (the lens cuts with it). */
    plain(on: boolean) {
      plain = on
      if (on) cutRoof()
    },
    /** Round 4b: how far the lens stands from the shot's pose toward its fitted one (0..1), on the awning's stepped clock. */
    get fit() {
      return frozen === null ? roofFit(shown, back) : roofFit(frozen, frozenBack)
    },
    /** Round 4b: every point the awning reaches, mm: what the fitted pose holds in the frame. */
    bounds: roof.bounds,
    /** Direction 03 §5: the points of its solid parts (the edge's sides, the posts), mm: what may not stand in the top band's lettering. */
    get roofPoints() { return { eave: roof.solids.eave.flat(), post: roof.solids.post.flat() } },
    /** Round 5: the canopy's points (valance foot, edge top, ridge) and its posts' ends, mm: its outline on a frame is the hull of them. */
    get outline() { return OUTLINE },
    /** Round 5, for `info().awningShape`: the canopy's points, its planes' points, and its plan's corners on the floor and at the edge, mm. */
    shape: {
      canopy: roof.canopy,
      top: roof.top,
      /** what it keeps dry, up to height `y` (an overhead lens stands over or under its edge): its plan's corners on the floor and at `y`, and on the floor carried along the rain's lean */
      dry: (y: number): V3[] => [roof.plan.x[0], roof.plan.x[1]].flatMap((x) => [roof.plan.z[0], roof.plan.z[1]].flatMap((z): V3[] => [[x, FLOOR_Y, z], [x, Math.min(y, ROOF.eave), z]])),
    },
    /** A part of the desk moved (a sleeve rose): the marks are laid out again, so none stands over it (the still stays the still). */
    retone,
    redraw() {
      pending = true
    },
    /** The lens moved: the marks are laid out again before the next frame (under reduced motion the still is, too). */
    stale() {
      pending = true
    },
    /**
     * Once a frame. `clock`: ms the weather clock runs on (0 while the scene is busy), `real`: ms since the last frame.
     * True when the frame has to be printed again: a step of the rain (24 a second) or of the awning (12).
     */
    tick(now: number, clock: number, real: number) {
      if (o.reduced) return pending
      // a clock set back (a capture script installing its own) is no time at all
      real = Math.max(0, real)
      advance(Math.max(0, clock))
      if (dir) {
        // its arrival as written (roof.ts, 4.8 s) at its own speed; back in 3.2 s
        tau = Math.min(END, Math.max(0, tau + (dir > 0 ? (real * END) / COMING.out : (-real * END) / ROOF_SEQ.back)))
        if (tau >= END && outAt === null) outAt = landed
        if (tau <= 0 || tau >= END) dir = 0
        // round 3d: gone, the awning is no solid any more: the stage hears of it (the same state, sent again)
        if (tau <= 0) {
          sent = ''
          send()
        }
      }
      // the rain comes on from the moment the awning's build starts and stops in 1,500 ms as CLEARING begins; it is laid out anew every frame it falls
      const falls = phase === 'RAIN' || (phase === 'RAIN COMING' && t >= COMING.roof)
      const was = g
      g = falls ? Math.min(RAIN.full, g + real) : Math.max(0, g - (real * RAIN.full) / RAIN.stop)
      if (g > 0 || was > 0) {
        rainClock += real
        landed += real / 8
        pending = true
      }
      const step = Math.floor(now / STEP_MS)
      if (step !== last || shown !== tau) {
        if (shown !== tau) pending = true
        last = step
        shown = tau
      }
      return pending
    },
    /** Lay the marks out for the frame about to be printed, if anything changed; true when the awning's parts changed. */
    draw,
    /** R41: the panes for passes.ts: their quads, and the ms of the build the frame last laid out stands at (0: none drawn) */
    get panes() { return awning ? { geometry: awning.panes, tau: panesTau } : null },
    /** run 20: the rings of the frame last laid out, for the water's pass (passes.ts `setRings`) */
    waves,
    /** §A1: the leaves sway +-6 mm at 4 steps a second, +-14 mm at 6 in rain; it rises in RAIN COMING and falls in CLEARING. */
    get sway() {
      const k = phase === 'RAIN' ? 1 : phase === 'RAIN COMING' ? t / LASTS['RAIN COMING'] : phase === 'CLEARING' ? 1 - t / LASTS.CLEARING : 0
      return { mm: 6 + 8 * k, ms: 250 - (250 - 1000 / 6) * k }
    },
    /**
     * `Anchors.solids` (amendment 02 §B7): the awning's solid parts as points, mm, from the moment rain is coming until
     * it has gone; null otherwise. Its full reach, whatever step of its arrival it stands at.
     */
    get roofSolids() {
      return tau <= 0 && frozen === null && phase !== 'RAIN COMING' && phase !== 'RAIN' ? null : roof.solids
    },
    /** Capture only: stand the awning at `ms` of its arrival, whatever the weather (null: as the weather has it); `back`: the lens as on the way back. */
    roofAt(ms: number | null, back = false) {
      frozen = ms === null ? null : Math.min(END, Math.max(0, ms))
      frozenBack = back
      pending = true
    },
    /** R41 (r41-design.md decision D6): a held state is still on its way (the awning builds or goes): its passage plays in any view that shows the awning as an object */
    get passing() { return hold !== null && phase !== DWELL[hold] },
    /** `info().weather` (§A7). `lines`: streams with a mark on the frame; `marks`: rain marks drawn (cells, landings, drips). */
    get info() {
      return {
        state: phase,
        /** the awning's share of its arrival */
        awning: (frozen ?? tau) / END,
        /** round 4b: the lens's share of its way to the fitted pose, and whether the awning is (or was last) on its way back */
        fit: frozen === null ? roofFit(shown, back) : roofFit(frozen, frozenBack),
        back,
        held: hold !== null,
        /** round 5: the glyph cell and the streams' pitch, u; how many streams this frame holds at most; the eighths of the frame's width */
        /** amendment 01 §7: no glyph; the slant, degrees; the streaks the frame last laid out holds by layer; rings alive on water in view; splashes and drips; the keep-out's pad, u */
        rain: { glyphs: '', slant: (RAIN.slant * 180) / Math.PI, amount: g / RAIN.full, ...count, catchAt, pad: RAIN.pad },
        lines: count.far + count.mid + count.near,
        marks: count.far + count.mid + count.near + count.rings + count.splashes + count.drips,
        ripples: count.rings,
        awningRipples: count.splashes,
        drips: count.drips,
        /** the awning: ms into its arrival, its phase and parts (roof.ts `roofPose`), its plan (mm) */
        roof: { ms: tau, ...roofPose(frozen ?? tau), segments: roof.segments(frozen ?? tau), plan: roof.plan, eave: ROOF.eave, ...roof.counts },
        /** R41: the awning is glass and lattice: no cloth (the key stays for the scripts that read it) */
        cloth: null,
        /** s into the state (the clock stands while the scene is busy or the state is held) */
        t: t / 1000,
        hold,
        awningMoving: dir !== 0,
        /** streams landed since the rain began, and that count when the awning stood finished (§A8 test 18) */
        landed: Math.floor(landed),
        landedWhenOut: outAt,
        quads: nQuads,
        calls: mesh.visible ? 1 : 0,
      }
    },
    dispose() {
      awning?.panes.dispose()
      geo.dispose()
      ;(mesh.material as THREE.Material).dispose()
    },
  }
}
export type Weather = ReturnType<typeof createWeather>
