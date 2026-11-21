// Redesign v4, direction 02 amendment 01 §A5: the weather of the ink look. One clock (CLEAR, FOG, RAIN COMING,
// RAIN, CLEARING), one control to hold it. Spike round 4c (owner direction 04, follow-up after round 4b; amendment 02
// §B3, §B4): the awning is one layer and a real part of the scene (roof.ts gives its faces; the kit builds them here,
// so it prints with the desk's tones, outlines and rim lines); the rain falls across the whole frame, as streams of
// mono glyph cells (1 GLYPH) or of flat wedges (2 DIAN); the fog is jade islands with contours (2 CONTOURS) or
// stacked bars (1 BANDS), laid out here and drawn by the print pass (shaders.ts) from `fogFor`.
// Rain marks and the arrival's lines are one buffer of flat quads in the world (one draw call in the aux pass,
// depth-tested: the desk hides them). Solid token colour, no alpha.
import * as THREE from 'three'

import { FLOOR_Y } from './desk'
import { RIM, rgb } from './inks'
import type { Palette, Rgb } from './inks'
import type { Kit, V3 } from './kit'
import { MARK_ID, STEP_MS, seeded } from './marks'
import type { P2 } from './marks'
import { ROOF, ROOF_SEQ, buildRoof, roofFit, roofPlan, roofPose } from './roof'
import type { RoofPen, Tint } from './roof'
import { PANEL, WALL } from './screen'

export type Phase = 'CLEAR' | 'FOG' | 'RAIN COMING' | 'RAIN' | 'CLEARING'
export type Hold = 'clear' | 'fog' | 'rain'
/** Block points: x0, y0, x1, y1. */
export type Box = [number, number, number, number]

/** §A5 cycle: how long each state lasts, ms; the first CLEAR is 20 s. Amendment 02 §B2: RAIN COMING and CLEARING 6 s, for the awning. */
export const LASTS: Record<Phase, number> = { CLEAR: 40000, FOG: 25000, 'RAIN COMING': 6000, RAIN: 30000, CLEARING: 6000 }
const FIRST_CLEAR = 20000
const DWELL: Record<Hold, Phase> = { clear: 'CLEAR', fog: 'FOG', rain: 'RAIN' }
/**
 * Amendment 02 §B4 fog: in and out over 4 s, 12 steps a second. `isle` (2 CONTOURS): 14u a second, re-formed every 12
 * steps, 25% of the frame at most (24 aimed at), each island's centre (share of the frame's width, u from its top),
 * half-axes (u) and three phases. The first island's upper coast stands in the large name's lower third on MAIN.
 * `bars` (1 BANDS): three bands of stacked square-ended bars: a band's left end (share of the width) and top (u), and
 * per bar its height (12 to 40u), its length (400 to 1400u), its speed (16 to 28u a second) and its gap to the next.
 */
const FOG = {
  ramp: 4000,
  speed: 14,
  reform: 12,
  share: 0.24,
  isle: [
    { x: 0.15, y: 380, ax: 330, ay: 135, ph: [0.4, 2.1, 4.0] },
    { x: 0.62, y: 720, ax: 270, ay: 120, ph: [3.3, 0.9, 1.7] },
    { x: 0.88, y: 190, ax: 230, ay: 100, ph: [5.2, 4.4, 2.6] },
  ],
  bars: [
    { x: 0.02, y: 300, bars: [[24, 900, 18], [40, 1300, 24], [16, 700, 28], [28, 1000, 20]] },
    { x: 0.45, y: 610, bars: [[14, 600, 26], [36, 1400, 17], [24, 1100, 22], [12, 500, 28], [30, 800, 19]] },
    { x: 0.7, y: 120, bars: [[20, 760, 21], [34, 1200, 16], [18, 560, 25]] },
  ],
} as const
/** an island's coast at angle `a`, as a share of its half-axes: one octave (three low harmonics; 0.68 at the least) */
const coast = (a: number, ph: readonly number[]) => 1 + 0.16 * Math.sin(2 * a + ph[0]) + 0.1 * Math.sin(3 * a + ph[1]) + 0.06 * Math.sin(5 * a + ph[2])
/**
 * Amendment 02 §B3 rain, on streams that lean 16 degrees. `glyph` (1): 6 to 14 mono cells on a 16u pitch, one cell a
 * step at 12 steps a second; 18 streams at 16:9, 28 wider. `dian` (2): 3 to 5 wedges 24u long, 40u apart, 170u a
 * second; 20 and 30. `han`: one stream in twelve is led by 雨, 28u. `life`: a landing's steps (12 a second).
 */
const RAIN = {
  lean: (16 * Math.PI) / 180,
  glyph: { n: [6, 14], pitch: 16, v: 16, every: 2, cap: [18, 28] },
  dian: { n: [3, 5], pitch: 40, v: 170 / 24, every: 1, cap: [20, 30] },
  u: 2.5,
  han: 28,
  life: 5,
  drips: 4,
  clear: 60,
} as const
/** the atlas's cells: the head, the three thinner cells, the drip's tick, a landing's two brackets, and 雨 */
const GLYPHS = ['|', '¦', ':', '.', "'", '(', ')', '雨'] as const
const G = { bar: 0, broken: 1, colon: 2, dot: 3, tick: 4, open: 5, close: 6, han: 7 } as const
/**
 * Up a stream's path. The rain leans with the wind, which blows the way the fog drifts: across MAIN's line of sight
 * (the floor wash's first axis, passes.ts), so the lean reads on MAIN's frame as it is written.
 */
const WIND = [0.906, 0.423] as const
const UP: V3 = [-Math.sin(RAIN.lean) * WIND[0], Math.cos(RAIN.lean), -Math.sin(RAIN.lean) * WIND[1]]
/** Amendment 02 §B2, RAIN COMING: the awning starts 0.4 s in (4.8 s: roof.ts); three streams fall at these times, ms, once it has filled. CLEARING: it goes from 2 s, in 3.2 s. */
const COMING = { roof: 400, lines: [4400, 5000, 5600], back: 2000 }
const END = ROOF_SEQ.end
/** Amendment 02 §B3, §B7: no rain mark within 16u of a keep-out rect (`WeatherView.zones`). */
const ZPAD = 16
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
  /** the lettering: no rain mark within 16u of these, block points: the rects of `setKeepOut`; before its first call the shot's text zone */
  zones: Box[]
  /** how this shot shows the awning: the object; its plan on the floor (an overhead lens); or not at all (a track shot: it would hang behind the text column) */
  awn: 'object' | 'plan' | 'none'
  plinth: Box
  disc: Box
}

/**
 * A stream: `a` is where it lands (`floor`, `awn`: on the awning) or thins out (`air`); `h`: its head, u up its path
 * from `a` on the frame; `n` cells; `age`: steps since it landed (-1: falling); `q`: the quarter of the frame it was let fall in.
 */
type Stream = { a: V3; kind: 'floor' | 'awn' | 'air'; h: number; n: number; han: boolean; age: number; gap: number; q: number }
type Drip = { at: V3; i: number }

const inBox = (q: P2, b: Box, pad = 0) => q[0] > b[0] - pad && q[0] < b[2] + pad && q[1] > b[1] - pad && q[1] < b[3] + pad
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** A closed polygon (x, y pairs) cut to a box. */
export function clipPoly(points: number[], [x0, y0, x1, y1]: Box): number[] {
  let poly = points
  const sides: [number, number, number][] = [[1, 0, -x0], [-1, 0, x1], [0, 1, -y0], [0, -1, y1]]
  for (const [a, b, c] of sides) {
    const next: number[] = []
    for (let i = 0; i < poly.length; i += 2) {
      const [px, py, qx, qy] = [poly[i], poly[i + 1], poly[(i + 2) % poly.length], poly[(i + 3) % poly.length]]
      const [dp, dq] = [a * px + b * py + c, a * qx + b * qy + c]
      if (dp >= 0) next.push(px, py)
      if (dp >= 0 !== dq >= 0) next.push(px + ((qx - px) * dp) / (dp - dq), py + ((qy - py) * dp) / (dp - dq))
    }
    poly = next
  }
  return poly
}

export function createWeather(o: {
  scene: THREE.Scene
  pal: Palette
  reduced: boolean
  /** the desk's footprint on the floor: rectangles, mm (x0, x1, z0, z1) */
  foot: [number, number, number, number][]
  emit(state: Phase, held: boolean): void
  /** builds the awning's parts (without it, as in a unit test, the awning is its arrival's lines only) */
  kit?: Kit
  /** amendment 02 §B3, §B4: the treatments (rain 1 GLYPH, 2 DIAN; fog 1 BANDS, 2 CONTOURS) */
  rain?: 1 | 2
  fog?: 1 | 2
  /** CSS font-family lists for the glyph atlas: the page's mono face, and the face of 雨 */
  fonts?: { mono: string; han?: string }
}) {
  const TOK: Record<Tint | 'rain', Rgb> = { rain: rgb(o.pal.rain), jade: rgb(o.pal.jade), jadeDeep: rgb(o.pal.jadeDeep), sheet: rgb(o.pal.sheet) }
  const roof = buildRoof(roofPlan(o.foot, WALL.z), FLOOR_Y)
  const glyphs = (o.rain ?? 1) === 1
  const R = glyphs ? RAIN.glyph : RAIN.dian
  const fogKind = o.fog ?? 2

  // the awning as an object: the desk's tones (planes `top` and `topShade`, the edge, the underside and the posts ink),
  // the slab's jade rim line; it casts nothing (the table under it keeps its light)
  const awning = (() => {
    const kit = o.kit
    if (!kit) return null
    const { INK, TOP_FLAT, TOP_SHADE } = kit.ink
    const tone = { top: TOP_FLAT, shade: TOP_SHADE, ink: INK }
    const was = kit.rim.value
    kit.rim.value = RIM.jade
    const opts = { id: kit.newId(), cast: false }
    const sides = roof.sides.map((faces) => kit.quads(faces.map((f) => ({ p: f.p, ink: tone[f.tone] })), opts))
    const under = kit.quads([{ p: roof.under.p, ink: INK }], opts)
    const posts = roof.posts.map(([a, b]) => kit.box(ROOF.post, b[1] - a[1], ROOF.post, [a[0], (a[1] + b[1]) / 2, a[2]], INK, { cast: false }))
    kit.rim.value = was
    for (const m of [...sides, under, ...posts]) m.visible = false
    const mid = roof.sides.map((faces) => faces[0].p.reduce<V3>((c, p) => [c[0] + p[0] / 4, c[1] + p[1] / 4, c[2] + p[2] / 4], [0, 0, 0]))
    return { sides, under, posts, mid }
  })()
  /** the sides the object shows now (far, right, near, left) */
  let filled = [false, false, false, false]

  // the glyph atlas: eight cells of 64 px in a row, drawn when a browser can (and again when its fonts have loaded)
  const atlas = (() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 64 * GLYPHS.length
    canvas.height = 64
    const tex = new THREE.CanvasTexture(canvas)
    tex.generateMipmaps = false
    tex.minFilter = tex.magFilter = THREE.LinearFilter
    const paint = () => {
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.clearRect(0, 0, canvas.width, 64)
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      GLYPHS.forEach((g, i) => {
        ctx.font = i === G.han ? `56px ${o.fonts?.han ?? 'serif'}` : `600 60px ${o.fonts?.mono ?? 'monospace'}`
        // a 16u cell shows a stroke of the face at a third of a u: thickened by 1u so it prints (the old line was 2.5u)
        ctx.strokeStyle = '#fff'
        ctx.lineJoin = 'round'
        ctx.lineWidth = i === G.han ? 2 : 4
        ctx.strokeText(g, 64 * i + 32, 34)
        ctx.fillText(g, 64 * i + 32, 34)
      })
      tex.needsUpdate = true
    }
    paint()
    void document.fonts?.ready.then(paint)
    return tex
  })()

  // the marks: flat quads in the world (MARK_ID: the print pass prints them flat, no line, no glaze); aUv.z > 0: a glyph cell of the atlas
  const pos = new Float32Array(MAX_QUADS * 18)
  const col = new Float32Array(MAX_QUADS * 18)
  const uvs = new Float32Array(MAX_QUADS * 18)
  const geo = new THREE.BufferGeometry()
  const attrs = [new THREE.BufferAttribute(pos, 3), new THREE.BufferAttribute(col, 3), new THREE.BufferAttribute(uvs, 3)]
  attrs.forEach((a, i) => geo.setAttribute(['position', 'aCol', 'aUv'][i], a.setUsage(THREE.DynamicDrawUsage)))
  geo.setDrawRange(0, 0)
  const mesh = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      side: THREE.DoubleSide,
      uniforms: { tAtlas: { value: atlas } },
      vertexShader: /* glsl */ `
in vec3 aCol;
in vec3 aUv;
out vec3 vCol;
out vec3 vUv;
void main() {
  vCol = aCol;
  vUv = aUv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
      fragmentShader: /* glsl */ `
precision highp float;
layout(location = 0) out highp vec4 oND;
layout(location = 1) out highp vec4 oCol;
uniform sampler2D tAtlas;
in vec3 vCol;
in vec3 vUv;
void main() {
  if (vUv.z > 0.5 && texture(tAtlas, vUv.xy).a < 0.5) discard;
  oND = vec4(0.0, 0.0, 0.0, ${MARK_ID}.0);
  oCol = vec4(vCol, 2.0 / 255.0);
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
  /** fog: how much of its ceilings (0..1), and its steps since it came on */
  let fogK = 0
  let fogStep = 0
  let streams: Stream[] = []
  let drips: Drip[] = []
  /** RAIN COMING: streams let fall so far (three); `landed`: streams landed since the rain began; `outAt`: that count when the awning stood finished; `born`: streams begun (every twelfth is led by 雨) */
  let coming = 3
  let landed = 0
  let outAt: number | null = null
  let born = 0
  let last = -1
  /** a still to be laid out when the lens is next known (a cut to RAIN; under reduced motion, every new frame) */
  let fill = false
  let pending = true
  let rnd = seeded(20261120)
  let [nQuads, seen, marks] = [0, 0, 0]

  const send = () => {
    const key = `${phase}|${hold !== null}`
    if (key === sent) return
    sent = key
    o.emit(phase, hold !== null)
  }
  /** how much fog the state asks for: FOG its ceilings (on its way to rain, half, over its last 4 s), rain half, else none */
  const fogWant = () => {
    if (o.reduced) return phase === 'FOG' ? 1 : 0
    if (phase === 'FOG') return hold === 'fog' || t < LASTS.FOG - FOG.ramp ? 1 : 0.5
    return phase === 'RAIN COMING' || phase === 'RAIN' ? 0.5 : 0
  }
  const enter = (next: Phase) => {
    phase = next
    t = 0
    first = false
    if (next === 'RAIN COMING') [coming, landed, outAt] = [0, 0, null]
    send()
  }
  /** the state after this one: the cycle, or the shortest way to the held state */
  const after = (): Phase =>
    phase === 'CLEAR' ? (hold === 'rain' ? 'RAIN COMING' : 'FOG') : phase === 'FOG' ? (hold === 'clear' ? 'CLEAR' : 'RAIN COMING') : phase === 'RAIN COMING' ? 'RAIN' : phase === 'RAIN' ? 'CLEARING' : 'CLEAR'
  const advance = (dt: number) => {
    for (let guard = 0; guard < 6; guard++) {
      if (hold && phase === DWELL[hold]) return // held where it was asked to be: the clock stands
      // on the way to a held state the three resting states end at once; the two passages play their length
      const skip = hold !== null && (phase === 'CLEAR' || phase === 'FOG' || phase === 'RAIN')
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
    fogK = fogWant()
    tau = shown = to === 'rain' ? END : 0
    dir = 0
    back = false
    streams = []
    drips = []
    coming = 3
    landed = 0
    outAt = to === 'rain' ? 0 : null
    fill = to === 'rain'
    pending = true
  }

  // -- the rain ------------------------------------------------------------------------------------------------
  const path = (a: V3, s: number): V3 => [a[0] + UP[0] * s, a[1] + UP[1] * s, a[2] + UP[2] * s]
  const depth = (v: WeatherView, p: V3) => (p[0] - v.cam[0]) * v.fwd[0] + (p[1] - v.cam[1]) * v.fwd[1] + (p[2] - v.cam[2]) * v.fwd[2]
  const mmPerU = (v: WeatherView, p: V3) => Math.max(depth(v, p), v.near) / v.f
  const inFrame = (v: WeatherView, q: P2, pad = 0) => q[0] > v.frame.x0 - pad && q[0] < v.frame.x1 + pad && q[1] > -pad && q[1] < v.frame.h + pad
  /** the awning shelters: it stands whole and this shot shows it (as the object or as its plan) */
  const shelters = (v: WeatherView) => v.awn !== 'none' && roofPose(frozen ?? shown).fill === 4
  /** under the awning along the rain's path (an overhead lens: over it, too) */
  const dry = (v: WeatherView, p: V3) => {
    if (v.awn === 'object' && p[1] >= ROOF.eave) return false
    const q = path(p, (ROOF.eave - p[1]) / UP[1])
    return q[0] > roof.plan.x[0] && q[0] < roof.plan.x[1] && q[2] > roof.plan.z[0] && q[2] < roof.plan.z[1]
  }
  /**
   * A point of the world that may carry a rain mark whose half-size on the frame is `pad` u: before the lens, in the
   * frame, not over the table and what stands on it, 16u or more from the lettering, and not under the awning.
   */
  const free = (v: WeatherView, p: V3, pad = 0, wet = false) => {
    if (depth(v, p) <= v.near) return false
    const q = v.proj(p)
    return inFrame(v, q, pad) && !v.keep.some((b) => inBox(q, b, pad)) && !v.zones.some((b) => inBox(q, b, ZPAD + pad)) && (wet || !(shelters(v) && dry(v, p)))
  }
  const onFoot = (p: V3) => o.foot.some(([x0, x1, z0, z1]) => p[0] > x0 - RAIN.clear && p[0] < x1 + RAIN.clear && p[2] > z0 - RAIN.clear && p[2] < z1 + RAIN.clear)
  /** where a floor point's stream meets the awning's top (followed down its path, 8 mm at a time), or null */
  const caught = (f: V3): V3 | null => {
    for (let y = ROOF.eave + ROOF.band + ROOF.rise; y >= ROOF.eave; y -= 8) {
      const p = path(f, (y - f[1]) / UP[1])
      const h = roof.height(p[0], p[2])
      if (h !== null && p[1] <= h) return [p[0], h + 1, p[2]]
    }
    return null
  }
  /**
   * A stream's path on the frame: it is a straight line there, so its cells stand `pitch` u apart whatever the lens.
   * `at(t)`: the point of the path `t` u up the frame from `a` (null behind the lens or past the path's vanishing point).
   */
  const rail = (v: WeatherView, a: V3) => {
    const r: V3 = [a[0] - v.cam[0], a[1] - v.cam[1], a[2] - v.cam[2]]
    const [x0, y0, z0] = [dot(r, v.right), dot(r, v.up), dot(r, v.fwd)]
    if (z0 <= v.near) return null
    const [ux, uy, uz] = [dot(UP, v.right), dot(UP, v.up), dot(UP, v.fwd)]
    const d: P2 = [ux * z0 - x0 * uz, -(uy * z0 - y0 * uz)]
    const A = Math.hypot(d[0], d[1])
    if (A < 1e-6) return null
    return {
      d: [d[0] / A, d[1] / A] as P2,
      at(t: number): V3 | null {
        const den = v.f * A - t * z0 * uz
        if (den <= 0) return null
        const s = (t * z0 * z0) / den
        return z0 + uz * s > v.near ? path(a, s) : null
      },
    }
  }
  /** the awning's canopy (its box) stands between the lens and the point: a stream there would fall unseen */
  const hidden = (v: WeatherView, s: V3) => {
    const box = [roof.plan.x, [ROOF.eave, ROOF.eave + ROOF.band + ROOF.rise], roof.plan.z]
    let [t0, t1] = [0, 1]
    for (let i = 0; i < 3; i++) {
      const d = s[i] - v.cam[i]
      if (Math.abs(d) < 1e-6) {
        if (v.cam[i] < box[i][0] || v.cam[i] > box[i][1]) return false
        continue
      }
      const [a, b] = [(box[i][0] - v.cam[i]) / d, (box[i][1] - v.cam[i]) / d]
      ;[t0, t1] = [Math.max(t0, Math.min(a, b)), Math.min(t1, Math.max(a, b))]
    }
    return t0 < t1
  }
  /**
   * One try at a new stream: through a random point of the frame, at a random depth between the lens and what stands
   * behind it (the floor, the wall), or, half the time where the lens sees floor, landing on the floor 200u under
   * that point (its cells stand over its landing; one that lands under the frame's foot still shows above it). Even
   * across the frame: more often than not the point is taken in the quarter of the frame that holds the fewest
   * streams. The awning takes what would fall through it.
   */
  const sample = (v: WeatherView): Stream | null => {
    const held = [0, 1, 2, 3].map((i) => streams.reduce((n, s) => n + (s.q === i ? 1 : 0), 0))
    const few = [0, 1, 2, 3].filter((i) => held[i] === Math.min(...held))
    const q = rnd() < 0.6 ? few[Math.floor(rnd() * few.length) % few.length] : Math.floor(rnd() * 4) % 4
    const [fx, fy] = [v.frame.x0 + ((q % 2) + rnd()) * ((v.frame.x1 - v.frame.x0) / 2), ((q >> 1) + rnd()) * (v.frame.h / 2)]
    const toFloor = (r: V3) => (r[1] < -1e-4 ? (FLOOR_Y + 1 - v.cam[1]) / r[1] : Infinity)
    /** how far the lens sees along a ray: to the floor, the wall, or the ribbed panel that stands before the wall on the left */
    const reach = (r: V3) => {
      const [tWall, tPanel] = r[2] < -1e-4 ? [(WALL.z + 20 - v.cam[2]) / r[2], (PANEL.z + 20 - v.cam[2]) / r[2]] : [Infinity, Infinity]
      return Math.min(toFloor(r), tWall, v.cam[0] + r[0] * tPanel < PANEL.x[1] + 20 ? tPanel : Infinity, 9000)
    }
    const low = v.ray(fx, fy + 200)
    const lands = toFloor(low) <= reach(low) && rnd() < 0.55
    const d = lands ? low : v.ray(fx, fy)
    const at = lands ? toFloor(low) : lerp(Math.min(reach(d), 500), reach(d), rnd())
    const s: V3 = [v.cam[0] + d[0] * at, v.cam[1] + d[1] * at, v.cam[2] + d[2] * at]
    // not behind the ribbed panel, not over the table (60 mm about its footprint), not under the awning
    if ((s[0] < PANEL.x[1] + 20 && s[2] < PANEL.z + 20) || s[2] < WALL.z + 20) return null
    const land = path(s, -(s[1] - FLOOR_Y - 1) / UP[1])
    const hit = shelters(v) ? caught(land) : null
    if (hit && (v.awn !== 'object' || s[1] <= hit[1])) return null
    if (!hit && shelters(v) && (dry(v, s) || (v.awn === 'object' && hidden(v, s)))) return null
    // a stream in the air is seen about its point: it thins out up to 16 cells under it (on the floor, if that comes first)
    const under = hit || lands ? null : (rail(v, s)?.at(-R.pitch * Math.round(rnd() * 16)) ?? s)
    const a = hit ?? (under && under[1] > FLOOR_Y + 1 ? under : land)
    const kind = hit ? 'awn' : a === land ? 'floor' : 'air'
    // nothing lands on the table's footprint; a stream in the air over it thins out before it would (a shot without the awning: 壹)
    if ((kind === 'floor' && onFoot(a)) || depth(v, a) <= v.near || (inFrame(v, v.proj(a)) && !free(v, a, 12))) return null
    // a landing's place is its own: no other within 220 mm
    if (kind === 'floor' && streams.some((q) => q.kind === 'floor' && Math.hypot(q.a[0] - a[0], q.a[2] - a[2]) < 220)) return null
    const han = born % 12 === 11 && !streams.some((q) => q.han)
    born++
    return { a, kind, h: R.pitch * Math.round(lerp(8, 30, rnd())), n: Math.round(lerp(R.n[0], R.n[1], rnd())), han, age: -1, gap: rnd() * Math.PI * 2, q }
  }
  const cap = (v: WeatherView) => R.cap[v.frame.x1 - v.frame.x0 > 2000 ? 1 : 0]
  const spawn = (v: WeatherView, n: number, tries: number) => {
    // as many as the frame's count on the frame (`seen`: those that showed a mark last time), half as many again on their way
    for (let i = 0; i < tries && n > 0 && streams.length < Math.min(cap(v) * 1.5, cap(v) + streams.length - seen); i++) {
      const s = sample(v)
      if (!s) continue
      streams.push(s)
      n--
    }
  }
  /** The still (§A5 reduced motion; a cut to RAIN): the frame's full count of streams, each somewhere on its fall, every third floor one landed. */
  const still = (v: WeatherView) => {
    rnd = seeded(20261120)
    streams = []
    drips = []
    born = 0
    for (let i = 0; i < 4000 && streams.length < cap(v); i++) {
      const s = sample(v)
      if (!s) continue
      s.h = R.pitch * Math.floor(rnd() * 24)
      if (s.kind === 'floor' && i % 3 === 0) [s.h, s.age] = [-R.pitch * Math.floor(rnd() * s.n * 0.6), 1 + (i % 4)]
      // only what the frame shows: a stream whose every cell stands where no mark may is not one of the count
      const r = rail(v, s.a)
      if (r && Array.from({ length: s.n }, (_, j) => s.h + j * R.pitch).some((t) => t >= 0 && free(v, r.at(t) ?? v.cam, 12))) streams.push(s)
    }
    // one of the still's streams is led by 雨: the first that is still falling
    const lead = streams.find((s) => s.age < 0 && s.h > 0)
    if (lead && !streams.some((s) => s.han)) lead.han = true
    if (shelters(v) && v.awn === 'object') roof.drip.forEach((at, i) => drips.push({ at, i: 1 + 2 * i }))
  }
  /** One step of the rain, 24 a second; glyph streams move, and landings and drips age, on every second one. */
  const stepRain = (v: () => WeatherView, even: boolean) => {
    if (even || R.every === 1)
      for (const s of streams) {
        s.h -= R.v
        if (s.h > 0 || s.age >= 0 || s.kind === 'air') continue
        s.age = 0
        landed++
      }
    if (even) {
      for (const s of streams) if (s.age >= 0 && s.h <= -R.v) s.age++
      for (const d of drips) d.i++
      drips = drips.filter((d) => d.i < 9)
    }
    streams = streams.filter((s) => s.h + s.n * R.pitch > 0 || (s.kind !== 'air' && s.age < (s.kind === 'awn' ? 2 : RAIN.life)))
    const raining = phase === 'RAIN'
    if (!raining && phase !== 'RAIN COMING') return
    const view = v()
    if (raining) spawn(view, 2, 16)
    else if (coming < 3 && t >= COMING.lines[coming]) {
      // amendment 02 §B2: three streams at 4.4, 5.0 and 5.6 s, once the awning has filled
      spawn(view, 1, 40)
      coming++
    }
    if (even && shelters(view) && view.awn === 'object' && drips.length < RAIN.drips && rnd() < 0.25) drips.push({ at: roof.drip[Math.floor(rnd() * 4) % 4], i: 0 })
  }

  // -- drawing -------------------------------------------------------------------------------------------------
  const quad = (a: V3, b: V3, c: V3, d: V3, tint: Rgb, cell = -1) => {
    if (nQuads >= MAX_QUADS) return
    const at = nQuads++ * 18
    // a glyph cell's corners: a top left, b top right, c bottom right, d bottom left
    const [u0, u1] = [cell / GLYPHS.length, (cell + 1) / GLYPHS.length]
    const uv = [[u0, 1], [u1, 1], [u1, 0], [u0, 1], [u1, 0], [u0, 0]]
    ;[a, b, c, a, c, d].forEach((p, i) => {
      pos.set(p, at + i * 3)
      col.set(tint, at + i * 3)
      uvs.set(cell < 0 ? [0, 0, 0] : [uv[i][0], uv[i][1], 1], at + i * 3)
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
  /**
   * A mark at `p`, facing the lens: `w` by `h` u on the frame, its top turned to `d` (a unit vector on the frame, y
   * down; [0, -1] is upright), shifted `dx` u along its own width. `cell`: a glyph of the atlas; -1: a wedge (the
   * full width at its foot, a fifth of it at its top). Left out where no mark may stand (`wet`: the awning's shelter
   * is not asked: a drip falls from its edge). True when drawn.
   */
  const stamp = (v: WeatherView, p: V3, w: number, h: number, d: P2, cell: number, dx = 0, wet = false) => {
    const mm = mmPerU(v, p)
    // the frame's (x, y) as a move in the world
    const move = (x: number, y: number): V3 => [(v.right[0] * x - v.up[0] * y) * mm, (v.right[1] * x - v.up[1] * y) * mm, (v.right[2] * x - v.up[2] * y) * mm]
    const [e, n] = [move(d[0], d[1]), move(-d[1], d[0])]
    const c: V3 = [p[0] + n[0] * dx, p[1] + n[1] * dx, p[2] + n[2] * dx]
    if (!free(v, c, Math.hypot(w, h) / 2, wet)) return false
    const k = cell < 0 ? 0.2 : 1
    const at = (i: number, j: number): V3 => [c[0] + (n[0] * i * w + e[0] * j * h) / 2, c[1] + (n[1] * i * w + e[1] * j * h) / 2, c[2] + (n[2] * i * w + e[2] * j * h) / 2]
    quad(at(-k, 1), at(k, 1), at(1, -1), at(-1, -1), TOK.rain, cell)
    marks++
    return true
  }
  /** a ring of `r` mm about `at` on the floor */
  const ring = (at: V3, r: number, from = 0, sweep = Math.PI * 2, n = 28) => Array.from({ length: n + 1 }, (_, k): V3 => [at[0] + r * Math.cos(from + (sweep * k) / n), at[1], at[2] + r * Math.sin(from + (sweep * k) / n)])
  const UPRIGHT: P2 = [0, -1]
  const drawRain = (v: WeatherView) => {
    for (const s of streams) {
      const r = rail(v, s.a)
      if (!r) continue
      let any = false
      for (let j = 0; j < s.n; j++) {
        const t = s.h + j * R.pitch
        const p = t >= 0 ? r.at(t) : null
        if (!p) continue
        if (!j && s.han) any = stamp(v, p, RAIN.han, RAIN.han, glyphs ? UPRIGHT : r.d, G.han) || any
        else if (!glyphs) any = stamp(v, p, 7, 24, r.d, -1) || any
        else {
          // thinning by glyph up the stream; a stream that ends in the air thins out over its last two cells, too
          const k = Math.max(j / s.n < 0.4 ? G.bar : j / s.n < 0.65 ? G.broken : j / s.n < 0.85 ? G.colon : G.dot, s.kind !== 'air' ? 0 : t < R.pitch ? G.dot : t < 2 * R.pitch ? G.colon : 0)
          any = stamp(v, p, 16, 16, r.d, k) || any
        }
      }
      // the landing: on the awning a dot and no more (nothing there reads as a floor ripple)
      if (s.age >= 0 && s.age < (s.kind === 'awn' ? 2 : RAIN.life)) {
        if (glyphs) {
          // `.`, then `( )`, then `(   )`: upright, as a line of type
          if (s.age === 0 || s.kind === 'awn') any = stamp(v, s.a, 16, 16, UPRIGHT, G.dot) || any
          else for (const side of [-1, 1]) any = stamp(v, s.a, 16, 16, UPRIGHT, side < 0 ? G.open : G.close, side * (s.age < 3 ? 10 : 20)) || any
        } else if (s.kind === 'floor') {
          const k = s.age / (RAIN.life - 1)
          const guard = (p: V3) => free(v, p, 2)
          ribbon(v, ring(s.a, lerp(10, 60, k)), RAIN.u, TOK.rain, guard)
          ribbon(v, ring(s.a, lerp(20, 90, k), s.gap, (Math.PI * 4) / 3, 19), RAIN.u, TOK.rain, guard)
          any = true
          marks++
        }
      }
      if (any) seen++
    }
    // a drip leaves a corner of the awning's edge and falls faster each step: `'`, `:`, `.` (a wedge in DIAN)
    for (const d of drips) {
      const p: V3 = [d.at[0], d.at[1] - 8 - 12 * d.i * d.i, d.at[2]]
      if (p[1] < FLOOR_Y + 20 || v.awn !== 'object') continue
      if (glyphs) stamp(v, p, 16, 16, UPRIGHT, d.i < 3 ? G.tick : d.i < 6 ? G.colon : G.dot, 0, true)
      else stamp(v, p, 7, 24, UPRIGHT, -1, 0, true)
    }
  }
  /** True when the awning's parts changed (the caller bakes its shadows and glow anew). */
  const draw = (view: () => WeatherView) => {
    if (!pending) return false
    pending = false
    nQuads = seen = marks = 0
    const at = frozen ?? shown
    const live = at > 0 || streams.length + drips.length > 0 || fill
    let v: WeatherView | null = null
    if (live) {
      v = view()
      if (fill) still(v)
      fill = false
    }
    // the awning as an object: posts by pairs, the underside, then its sides far to near
    const a = roofPose(at)
    const object = !!v && v.awn === 'object' && (a.phase === 'object' || a.phase === 'done')
    const order = awning && v ? awning.mid.map((m, i) => ({ i, d: depth(v!, m) })).sort((p, q) => q.d - p.d).map((p) => p.i) : [0, 1, 2, 3]
    filled = [0, 1, 2, 3].map((s) => object && order.indexOf(s) < a.fill)
    let changed = false
    if (awning) {
      const show = (m: THREE.Object3D, on: boolean) => {
        changed ||= m.visible !== on
        m.visible = on
      }
      awning.sides.forEach((m, s) => show(m, filled[s]))
      show(awning.under, object && a.under)
      awning.posts.forEach((m, i) => show(m, object && a.solid > (i < 2 ? 0 : 1)))
    }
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
      else if (view.awn === 'object') roof.draw(pen, at, filled)
      drawRain(view)
    }
    geo.setDrawRange(0, nQuads * 6)
    for (const attr of attrs) attr.needsUpdate = true
    mesh.visible = nQuads > 0
    return changed
  }

  // -- the fog -------------------------------------------------------------------------------------------------
  /**
   * Amendment 02 §B4: the fog's shapes on a frame, in block points, as they stand at this fog step. `isles`: centre
   * and half-axes, with `phases`; `bars`: boxes. `polys`: the same as closed polygons (x, y pairs) cut to the frame,
   * a shape out of it left out; `share`: their part of the frame; `least`: the smallest shape's lesser extent, u.
   */
  const fogFor = (frame: { x0: number; x1: number; h: number }) => {
    const w = frame.x1 - frame.x0
    const step = o.reduced ? 0 : fogStep
    const box: Box = [frame.x0, 0, frame.x1, frame.h]
    const isles: number[][] = []
    const phases: number[][] = []
    const bars: Box[] = []
    const whole: number[][] = []
    if (fogKind === 2) {
      // never more than `share` of the frame: a narrow frame's islands shrink
      const k = Math.min(1, Math.sqrt((FOG.share * w * frame.h) / FOG.isle.reduce((s, i) => s + 1.03 * Math.PI * i.ax * i.ay, 0)))
      const span = w + 800
      const re = Math.floor(step / FOG.reform)
      for (const i of FOG.isle) {
        const cx = frame.x0 - 400 + ((i.x * w + 400 + (step * FOG.speed) / 12) % span)
        const ph = [i.ph[0] + 0.35 * re, i.ph[1] - 0.5 * re, i.ph[2] + 0.8 * re]
        isles.push([cx, (i.y * frame.h) / 1080, i.ax * k, i.ay * k])
        phases.push(ph)
        whole.push(Array.from({ length: 48 }, (_, n) => (n * Math.PI) / 24).flatMap((a) => [cx + i.ax * k * coast(a, ph) * Math.cos(a), (i.y * frame.h) / 1080 + i.ay * k * coast(a, ph) * Math.sin(a)]))
      }
    } else
      for (const b of FOG.bars) {
        let y = (b.y * frame.h) / 1080
        b.bars.forEach(([h, len, v], n) => {
          const x = frame.x0 - len + ((b.x * w + len + 137 * n + (step * v) / 12) % (w + len))
          bars.push([x, y, x + len, y + h])
          whole.push([x, y, x + len, y, x + len, y + h, x, y + h])
          y += h + 8
        })
      }
    const polys = whole.map((p) => clipPoly(p, box)).filter((p) => p.length >= 6)
    const area = (p: number[]) => Math.abs(p.reduce((s, _, i) => (i % 2 ? s : s + p[i] * p[(i + 3) % p.length] - p[(i + 2) % p.length] * p[i + 1]), 0)) / 2
    const extent = (p: number[]) => Math.min(Math.max(...p.filter((_, i) => i % 2 === 0)) - Math.min(...p.filter((_, i) => i % 2 === 0)), Math.max(...p.filter((_, i) => i % 2 === 1)) - Math.min(...p.filter((_, i) => i % 2 === 1)))
    return { k: fogK, kind: fogKind, isles, phases, bars, polys, share: polys.reduce((s, p) => s + area(p), 0) / (w * frame.h), least: whole.length ? Math.min(...whole.map(extent)) : 0 }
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
    /** The lens moved: the marks are laid out again before the next frame (under reduced motion the still is, too). */
    stale() {
      pending = true
      if (o.reduced && phase === 'RAIN') fill = true
    },
    /**
     * Once a frame. `clock`: ms the weather clock runs on (0 while the scene is busy), `real`: ms since the last frame.
     * True when the frame has to be printed again: a step of the rain (24 a second), of the landings and the fog (12).
     */
    tick(now: number, clock: number, real: number, view: () => WeatherView) {
      if (o.reduced) return pending
      // a clock set back (a capture script installing its own) is no time at all
      real = Math.max(0, real)
      advance(Math.max(0, clock))
      if (dir) {
        tau = Math.min(END, Math.max(0, tau + (dir > 0 ? real : (-real * END) / ROOF_SEQ.back)))
        if (tau >= END && outAt === null) outAt = landed
        if (tau <= 0 || tau >= END) dir = 0
        // round 3d: gone, the awning is no solid any more: the stage hears of it (the same state, sent again)
        if (tau <= 0) {
          sent = ''
          send()
        }
      }
      const step = Math.floor(now / STEP_MS)
      if (step === last) return pending
      last = step
      const even = step % 2 === 0
      const had = streams.length + drips.length > 0
      stepRain(view, even)
      if (had || streams.length + drips.length > 0 || shown !== tau) pending = true
      shown = tau
      if (even) {
        const want = fogWant()
        if (fogK > 0 || want > 0) {
          fogK += Math.max(-1, Math.min(1, (want - fogK) / ((2 * STEP_MS) / FOG.ramp))) * ((2 * STEP_MS) / FOG.ramp)
          if (fogK < 1e-4) fogK = 0
          fogStep++
          return true
        }
        if (fogStep) fogStep = 0 // the next fog starts from the same shapes
      }
      return pending
    },
    /** Lay the marks out for the frame about to be printed, if anything changed; true when the awning's parts changed. */
    draw,
    fogFor,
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
    /** `info().weather` (§A7). `lines`: streams with a mark on the frame; `marks`: rain marks drawn (cells, wedges, landings, drips). */
    get info() {
      return {
        state: phase,
        /** the awning's share of its arrival */
        awning: tau / END,
        /** round 4b: the lens's share of its way to the fitted pose, and whether the awning is (or was last) on its way back */
        fit: frozen === null ? roofFit(shown, back) : roofFit(frozen, frozenBack),
        back,
        held: hold !== null,
        rain: glyphs ? 1 : 2,
        lines: seen,
        marks,
        ripples: streams.filter((s) => s.kind === 'floor' && s.age >= 0).length,
        awningRipples: 0,
        drips: drips.length,
        fog: fogK,
        fogKind,
        /** the awning: ms into its arrival, its phase and parts (roof.ts `roofPose`), its plan (mm) */
        roof: { ms: tau, ...roofPose(frozen ?? tau), plan: roof.plan, eave: ROOF.eave, filled },
        /** s into the state (the clock stands while the scene is busy or the state is held) */
        t: t / 1000,
        hold,
        awningMoving: dir !== 0,
        /** streams landed since the rain began, and that count when the awning stood finished (§A8 test 18) */
        landed,
        landedWhenOut: outAt,
        quads: nQuads,
        calls: mesh.visible ? 1 : 0,
      }
    },
    dispose() {
      geo.dispose()
      atlas?.dispose()
      ;(mesh.material as THREE.Material).dispose()
    },
  }
}
export type Weather = ReturnType<typeof createWeather>
