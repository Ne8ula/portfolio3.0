// Redesign v4, direction 02 amendment 01 §A5: the weather of the ink look. One clock (CLEAR, RAIN COMING, RAIN,
// CLEARING), one control to hold it. Spike round 5 (owner, final direction): rain only: the fog is removed. The awning is
// one layer and a real part of the scene (roof.ts gives its faces; the kit builds them here, so it prints with the
// desk's tones, outlines and rim lines); the rain falls across the whole frame as streams of mono glyph cells, dry only
// under the awning and on the lettering itself.
// Rain marks and the arrival's lines are one buffer of flat quads in the world (one draw call in the aux pass,
// depth-tested: the desk hides them). Solid token colour, no alpha.
import * as THREE from 'three'

import { FLOOR_Y } from './desk'
import { FAM_DRY, RIM, rgb } from './inks'
import type { Palette, Rgb } from './inks'
import type { Kit, V3 } from './kit'
import { MARK_ID, STEP_MS, seeded } from './marks'
import type { P2 } from './marks'
import { ROOF, ROOF_SEQ, buildRoof, roofFit, roofPlan, roofPose } from './roof'
import type { RoofPen, Tint } from './roof'
import { PANEL, WALL } from './screen'

export type Phase = 'CLEAR' | 'RAIN COMING' | 'RAIN' | 'CLEARING'
export type Hold = 'clear' | 'rain'
/** Block points: x0, y0, x1, y1. */
export type Box = [number, number, number, number]

/** The cycle: how long each state lasts, ms; the first CLEAR is 20 s. Direction 03 §5: RAIN COMING and CLEARING are 6 s each (round 5 had 3 and 4). */
export const LASTS: Record<Phase, number> = { CLEAR: 40000, 'RAIN COMING': 6000, RAIN: 30000, CLEARING: 6000 }
const FIRST_CLEAR = 20000
const DWELL: Record<Hold, Phase> = { clear: 'CLEAR', rain: 'RAIN' }
/**
 * The rain, on streams that lean 16 degrees: 6 to 14 mono cells of `cell` u on a `pitch` u pitch, one cell a step at 12
 * steps a second. D03b: 24u cells, up to 84 streams at 16:9 and 128 wider, spread by eighths; the desk +60u stays dry.
 * `han`: one visible stream is led by 雨, 40u. `life`: a landing's steps (12 a second).
 */
const RAIN = {
  lean: (16 * Math.PI) / 180,
  n: [6, 14],
  cell: 24,
  pitch: 24,
  cap: [84, 128],
  cols: 8,
  han: 40,
  life: 5,
  drips: 4,
  clear: 60,
} as const
/** the atlas's cells, ASCII but for 雨: a stream thins out up its length through the first five; the drip's tick; a landing's two brackets */
const GLYPHS = ['|', '!', ':', ';', '.', "'", '(', ')', '雨'] as const
const G = { bar: 0, bang: 1, colon: 2, semi: 3, dot: 4, tick: 5, open: 6, close: 7, han: 8 } as const
/**
 * Up a stream's path. The rain leans with the wind, across MAIN's line of sight (the floor wash's first axis,
 * passes.ts), so the lean reads on MAIN's frame as it is written.
 */
const WIND = [0.906, 0.423] as const
const UP: V3 = [-Math.sin(RAIN.lean) * WIND[0], Math.cos(RAIN.lean), -Math.sin(RAIN.lean) * WIND[1]]
/**
 * Direction 03 §5. RAIN COMING (6 s): the awning arrives from 0.4 to 5.2 s, its 4.8 s at its own speed (roof.ts:
 * blueprint, wireframe, object); the first streams fall at 4.4, 5.0 and 5.6 s. CLEARING (6 s): from 2 s it leaves in 3.2 s.
 */
const COMING = { roof: 400, out: ROOF_SEQ.end, lines: [4400, 5000, 5600], back: 2000 }
const END = ROOF_SEQ.end
/** Direction 03: only the live text lines have an 8u rain keep-out. */
const ZPAD = 8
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
  /** how this shot shows the awning: the object; its plan on the floor (an overhead lens); or not at all (a track shot: it would hang behind the text column) */
  awn: 'object' | 'plan' | 'none'
  plinth: Box
  disc: Box
}

/**
 * A stream: `a` is where it lands (`floor`) or thins out (`air`); `h`: its head, u up its path from `a` on the frame;
 * `n` cells; `age`: steps since it landed (-1: falling); `q`: the eighth of the frame's width it was let fall in.
 */
type Stream = { a: V3; kind: 'floor' | 'air'; h: number; n: number; han: boolean; age: number; q: number }
type Drip = { at: V3; i: number }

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
  /** CSS font-family lists for the glyph atlas: the page's mono face, and the face of 雨 */
  fonts?: { mono: string; han?: string }
}) {
  const TOK: Record<Tint | 'rain', Rgb> = { rain: rgb(o.pal.rain), jade: rgb(o.pal.jade), jadeDeep: rgb(o.pal.jadeDeep), sheet: rgb(o.pal.sheet) }
  const roof = buildRoof(roofPlan(o.roofFoot ?? o.foot, WALL.z), FLOOR_Y)

  // D03b: one dry cloth tone; only the narrow fabric edge takes top.
  const awning = (() => {
    const kit = o.kit
    if (!kit) return null
    const { INK, TOP_FLAT, TOP_SHADE } = kit.ink
    const tone = { top: { ...TOP_SHADE, fam: FAM_DRY }, shade: { ...TOP_SHADE, fam: FAM_DRY }, ink: { ...TOP_FLAT, fam: FAM_DRY } }
    const was = kit.rim.value
    kit.rim.value = RIM.wash
    // a side is a group of parts: its panels by turns in two (the line between two parts is a rib), its valance
    const sides = roof.sides.map((side) => {
      const group = new THREE.Group()
      kit.scene.add(group)
      for (const part of side.parts) kit.quads(part.faces.map((f) => ({ p: f.p, ink: tone[f.tone] })), { cast: false, parent: group, side: part.both ? THREE.DoubleSide : THREE.FrontSide })
      return group
    })
    const under = kit.quads([{ p: roof.under.p, ink: INK }], { cast: false })
    const posts = roof.posts.map(([a, b]) => kit.box(ROOF.post, b[1] - a[1], ROOF.post, [a[0], (a[1] + b[1]) / 2, a[2]], INK, { cast: false }))
    kit.rim.value = was
    for (const m of [...sides, under, ...posts]) m.visible = false
    return { sides, under, posts, mid: roof.sides.map((side) => side.mid) }
  })()
  /** the sides the object shows now (far, right, near, left) */
  let filled = [false, false, false, false]

  // the glyph atlas: its cells, 64 px each, in a row, drawn when a browser can (and again when its fonts have loaded)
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
        // a 24u cell shows a stem of the face at about 2u: thickened by 1u so it prints (the old line was 2.5u)
        ctx.strokeStyle = '#fff'
        ctx.lineJoin = 'round'
        ctx.lineWidth = i === G.han ? 2 : 3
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
layout(location = 2) out highp vec4 oFlag; // the brush flags' buffer (amendment 07): a mark has none
uniform sampler2D tAtlas;
in vec3 vCol;
in vec3 vUv;
void main() {
  if (vUv.z > 0.5 && texture(tAtlas, vUv.xy).a < 0.5) discard;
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
  /** per eighth of the frame's width: tries at a stream that failed since the last that did not */
  const miss: number[] = Array.from({ length: RAIN.cols }, () => 0)
  let [nQuads, seen, marks] = [0, 0, 0]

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
    if (next === 'RAIN COMING') [coming, landed, outAt] = [0, 0, null]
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
  const inFrame = (v: WeatherView, q: P2, pad = 0) => q[0] > v.frame.x0 + pad + 2 && q[0] < v.frame.x1 - pad - 2 && q[1] > pad + 2 && q[1] < v.frame.h - pad - 2
  /** the awning shelters: it stands whole and this shot shows it (as the object or as its plan) */
  const shelters = (v: WeatherView) => v.awn !== 'none' && roofPose(frozen ?? shown).fill === 4
  const inPlan = (p: V3) => p[0] > roof.plan.x[0] && p[0] < roof.plan.x[1] && p[2] > roof.plan.z[0] && p[2] < roof.plan.z[1]
  /**
   * Under the awning: straight under it, or under it along the rain's path (an overhead lens: over it, too). Round 5:
   * straight under it counts (round 4c let the lean carry rain in under the windward edge, and through the wall behind
   * the table: marks inside the plan an overhead lens draws on the floor).
   */
  const dry = (v: WeatherView, p: V3) => {
    if (v.awn === 'object' && p[1] >= ROOF.eave) return false
    return inPlan(p) || inPlan(path(p, (ROOF.eave - p[1]) / UP[1]))
  }
  /**
   * Round 5 ("rain never draws in front of the awning's top plane"): the outline of the awning's planes on this frame
   * (the hull of the edge's top and the ridge), while a plane of it shows; null otherwise. Found once per view.
   */
  const tops = new WeakMap<WeatherView, P2[] | null>()
  const top = (v: WeatherView) => {
    if (!tops.has(v)) {
      const a = roofPose(frozen ?? shown)
      const shows = v.awn === 'object' && (a.phase === 'object' || a.phase === 'done') && roof.top.every((p) => depth(v, p) > v.near)
      tops.set(v, shows ? hull(roof.top.map((p) => v.proj(p))) : null)
    }
    return tops.get(v) ?? null
  }
  /**
   * A point of the world that may carry a rain mark whose half-size on the frame is `pad` u: before the lens, in the
   * frame, not over the table and what stands on it, 4u or more from the lettering, not before the awning's planes and
   * not under the awning (`wet`: the shelter is not asked: a drip falls from its edge).
   */
  const free = (v: WeatherView, p: V3, pad = 0, wet = false) => {
    if (depth(v, p) <= v.near) return false
    const q = v.proj(p)
    if (!inFrame(v, q, pad) || v.keep.some((b) => inBox(q, b, pad)) || v.zones.some((b) => inBox(q, b, ZPAD + pad))) return false
    const h = top(v)
    return !(h && inHull(q, h, pad)) && (wet || !(shelters(v) && dry(v, p)))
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
  const cap = (v: WeatherView) => RAIN.cap[v.frame.x1 - v.frame.x0 > 2000 ? 1 : 0]
  /**
   * One try at a new stream: through a random point of the frame, at a random depth between the lens and what stands
   * behind it (the floor, the wall), or, half the time where the lens sees floor, landing on the floor 200u under
   * that point (its cells stand over its landing; one that lands under the frame's foot still shows above it). Even
   * across the frame (round 5): three times in four the point is taken in the eighth of the frame's width that holds
   * the fewest streams. Nothing falls through the awning, and nothing lands on it.
   */
  const sample = (v: WeatherView): Stream | null => {
    // an eighth holds no more than one and a half times its share of the frame's count (a frame that is mostly dry is
    // not rained on four times as hard where it is wet); one where the last twelve tries all failed (it is dry) is
    // asked again only one time in four
    const cols = Array.from({ length: RAIN.cols }, (_, i) => i)
    const held = cols.map((i) => streams.reduce((n, s) => n + (s.q === i ? 1 : 0), 0))
    const open = cols.filter((i) => held[i] < Math.ceil((cap(v) * 1.5) / RAIN.cols))
    if (!open.length) return null
    const wet = open.filter((i) => miss[i] < 12)
    const few = wet.filter((i) => held[i] === Math.min(...wet.map((j) => held[j])))
    const q = few.length && rnd() < 0.75 ? few[Math.floor(rnd() * few.length) % few.length] : open[Math.floor(rnd() * open.length) % open.length]
    miss[q]++
    const s = place(v, q)
    if (s) miss[q] = 0
    return s
  }
  /** `sample`'s try in eighth `q` of the frame's width. */
  const place = (v: WeatherView, q: number): Stream | null => {
    const [fx, fy] = [v.frame.x0 + (q + rnd()) * ((v.frame.x1 - v.frame.x0) / RAIN.cols), rnd() * v.frame.h]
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
    if (shelters(v) && (caught(land) || dry(v, s) || (v.awn === 'object' && hidden(v, s)))) return null
    // a stream in the air is seen about its point: it thins out up to 10 cells under it (on the floor, if that comes first)
    const under = lands ? null : (rail(v, s)?.at(-RAIN.pitch * Math.round(rnd() * 10)) ?? s)
    const a = under && under[1] > FLOOR_Y + 1 ? under : land
    const kind = a === land ? 'floor' : 'air'
    // nothing lands on the table's footprint; a stream in the air over it thins out before it would (a shot without the awning: 壹)
    if ((kind === 'floor' && onFoot(a)) || depth(v, a) <= v.near || (inFrame(v, v.proj(a)) && !free(v, a, 12))) return null
    // a landing's place is its own: no other within 220 mm
    if (kind === 'floor' && streams.some((q) => q.kind === 'floor' && Math.hypot(q.a[0] - a[0], q.a[2] - a[2]) < 220)) return null
    const han = born % 8 === 7 && !streams.some((q) => q.han)
    born++
    return { a, kind, h: RAIN.pitch * Math.round(lerp(6, 20, rnd())), n: Math.round(lerp(RAIN.n[0], RAIN.n[1], rnd())), han, age: -1, q }
  }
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
    miss.fill(0)
    for (let i = 0; i < 4000 && streams.length < cap(v); i++) {
      const s = sample(v)
      if (!s) continue
      s.h = RAIN.pitch * Math.floor(rnd() * 16)
      if (s.kind === 'floor' && i % 3 === 0) [s.h, s.age] = [-RAIN.pitch * Math.floor(rnd() * s.n * 0.6), 1 + (i % 4)]
      // only what the frame shows: a stream whose every cell stands where no mark may is not one of the count
      const r = rail(v, s.a)
      if (r && Array.from({ length: s.n }, (_, j) => s.h + j * RAIN.pitch).some((t) => t >= 0 && free(v, r.at(t) ?? v.cam, RAIN.cell / 2))) streams.push(s)
    }
    // one of the still's streams is led by 雨: the first that is still falling
    const lead = streams.find((s) => s.age < 0 && s.h > 0)
    if (lead && !streams.some((s) => s.han)) lead.han = true
    if (shelters(v) && v.awn === 'object') roof.drip.forEach((at, i) => drips.push({ at, i: 1 + 2 * i }))
  }
  /** One step of the rain, 24 a second; the streams move a cell, and landings and drips age, on every second one. */
  const stepRain = (v: () => WeatherView, even: boolean) => {
    if (even) {
      for (const s of streams) {
        s.h -= RAIN.pitch
        if (s.age >= 0 && s.h <= -RAIN.pitch) s.age++
        if (s.h > 0 || s.age >= 0 || s.kind === 'air') continue
        s.age = 0
        landed++
      }
      for (const d of drips) d.i++
      drips = drips.filter((d) => d.i < 9)
    }
    streams = streams.filter((s) => s.h + s.n * RAIN.pitch > 0 || (s.kind !== 'air' && s.age < RAIN.life))
    const raining = phase === 'RAIN'
    if (!raining && phase !== 'RAIN COMING') return
    const view = v()
    // (no stream begins while the awning moves: none may start under a canopy that is a step from whole)
    if (raining && !dir) spawn(view, 3, 24)
    else if (!raining && coming < 3 && t >= COMING.lines[coming]) {
      // amendment 02 §B2: three streams as RAIN COMING ends, once the awning has filled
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
   * A glyph of the atlas at `p`, facing the lens: `size` u square on the frame, its top turned to `d` (a unit vector
   * on the frame, y down; [0, -1] is upright), shifted `dx` u along its own width. Left out where no mark may stand
   * (`wet`: the awning's shelter is not asked: a drip falls from its edge). True when drawn.
   */
  const stamp = (v: WeatherView, p: V3, size: number, d: P2, cell: number, dx = 0, wet = false) => {
    const mm = mmPerU(v, p)
    // the frame's (x, y) as a move in the world
    const move = (x: number, y: number): V3 => [(v.right[0] * x - v.up[0] * y) * mm, (v.right[1] * x - v.up[1] * y) * mm, (v.right[2] * x - v.up[2] * y) * mm]
    const [e, n] = [move(d[0], d[1]), move(-d[1], d[0])]
    const c: V3 = [p[0] + n[0] * dx, p[1] + n[1] * dx, p[2] + n[2] * dx]
    // a glyph stands in the middle of its cell: its ink reaches no further than half the cell from the centre
    if (!free(v, c, size / 2, wet)) return false
    const at = (i: number, j: number): V3 => [c[0] + ((n[0] * i + e[0] * j) * size) / 2, c[1] + ((n[1] * i + e[1] * j) * size) / 2, c[2] + ((n[2] * i + e[2] * j) * size) / 2]
    quad(at(-1, 1), at(1, 1), at(1, -1), at(-1, -1), TOK.rain, cell)
    marks++
    return true
  }
  const UPRIGHT: P2 = [0, -1]
  const drawRain = (v: WeatherView) => {
    for (const s of streams) {
      const r = rail(v, s.a)
      if (!r) continue
      // round 5: a cell stands upright, as type does, whichever way its stream runs on the frame (turned with the
      // stream, a row of bars read as a dashed line; under an overhead lens the streams run out sideways)
      let any = false
      for (let j = 0; j < s.n; j++) {
        const t = s.h + j * RAIN.pitch
        const p = t >= 0 ? r.at(t) : null
        if (!p) continue
        if (!j && s.han) any = stamp(v, p, RAIN.han, UPRIGHT, G.han) || any
        else {
          // thinning by glyph up the stream; a stream that ends in the air thins out over its last two cells, too
          const k = Math.max(j / s.n < 0.3 ? G.bar : j / s.n < 0.5 ? G.bang : j / s.n < 0.7 ? G.colon : j / s.n < 0.85 ? G.semi : G.dot, s.kind !== 'air' ? 0 : t < RAIN.pitch ? G.dot : t < 2 * RAIN.pitch ? G.colon : 0)
          any = stamp(v, p, RAIN.cell, UPRIGHT, k) || any
        }
      }
      // the landing, on the floor: `.`, then `( )`, then `(   )`: upright, as a line of type
      if (s.age >= 0 && s.age < RAIN.life) {
        if (s.age === 0) any = stamp(v, s.a, RAIN.cell, UPRIGHT, G.dot) || any
        else for (const side of [-1, 1]) any = stamp(v, s.a, RAIN.cell, UPRIGHT, side < 0 ? G.open : G.close, side * (s.age < 3 ? 12 : 24)) || any
      }
      if (any) seen++
    }
    // a drip leaves a corner of the valance and falls faster each step: `'`, `:`, `.`
    for (const d of drips) {
      const p: V3 = [d.at[0], d.at[1] - 8 - 12 * d.i * d.i, d.at[2]]
      if (p[1] < FLOOR_Y + 20 || v.awn !== 'object') continue
      stamp(v, p, RAIN.cell, UPRIGHT, d.i < 3 ? G.tick : d.i < 6 ? G.colon : G.dot, 0, true)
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
      if (view.awn === 'object') roof.sides.forEach((side, i) => { if (filled[i]) ribbon(view, side.piping.map(p => lift(p, 1)), 3, rgb(o.pal.warm), null) })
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
    roofPoints: { eave: roof.solids.eave.flat(), post: roof.solids.post.flat() },
    /** Round 5: the canopy's points (valance foot, edge top, ridge) and its posts' ends, mm: its outline on a frame is the hull of them. */
    outline: [...roof.canopy, ...roof.posts.flat()],
    /** Round 5, for `info().awningShape`: the canopy's points, its planes' points, and its plan's corners on the floor and at the edge, mm. */
    shape: {
      canopy: roof.canopy,
      top: roof.top,
      /** what it keeps dry, up to height `y` (an overhead lens stands over or under its edge): its plan's corners on the floor and at `y`, and on the floor carried along the rain's lean */
      dry: (y: number): V3[] =>
        [roof.plan.x[0], roof.plan.x[1]].flatMap((x) => [roof.plan.z[0], roof.plan.z[1]].flatMap((z): V3[] => [[x, FLOOR_Y, z], [x, Math.min(y, ROOF.eave), z], path([x, ROOF.eave, z], (FLOOR_Y - ROOF.eave) / UP[1])])),
    },
    /** A part of the desk moved (a sleeve rose): the marks are laid out again, so none stands over it (the still stays the still). */
    redraw() {
      pending = true
    },
    /** The lens moved: the marks are laid out again before the next frame (under reduced motion the still is, too). */
    stale() {
      pending = true
      if (o.reduced && phase === 'RAIN') fill = true
    },
    /**
     * Once a frame. `clock`: ms the weather clock runs on (0 while the scene is busy), `real`: ms since the last frame.
     * True when the frame has to be printed again: a step of the rain (24 a second) or of the awning (12).
     */
    tick(now: number, clock: number, real: number, view: () => WeatherView) {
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
      const step = Math.floor(now / STEP_MS)
      if (step === last) return pending
      last = step
      const even = step % 2 === 0
      const had = streams.length + drips.length > 0
      stepRain(view, even)
      if (had || streams.length + drips.length > 0 || shown !== tau) pending = true
      shown = tau
      return pending
    },
    /** Lay the marks out for the frame about to be printed, if anything changed; true when the awning's parts changed. */
    draw,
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
    /** `info().weather` (§A7). `lines`: streams with a mark on the frame; `marks`: rain marks drawn (cells, landings, drips). */
    get info() {
      return {
        state: phase,
        /** the awning's share of its arrival */
        awning: tau / END,
        /** round 4b: the lens's share of its way to the fitted pose, and whether the awning is (or was last) on its way back */
        fit: frozen === null ? roofFit(shown, back) : roofFit(frozen, frozenBack),
        back,
        held: hold !== null,
        /** round 5: the glyph cell and the streams' pitch, u; how many streams this frame holds at most; the eighths of the frame's width */
        rain: { cell: RAIN.cell, pitch: RAIN.pitch, han: RAIN.han, cap: RAIN.cap, cols: RAIN.cols, pad: ZPAD, glyphs: GLYPHS.join('') },
        lines: seen,
        marks,
        ripples: streams.filter((s) => s.kind === 'floor' && s.age >= 0).length,
        awningRipples: 0,
        drips: drips.length,
        /** the awning: ms into its arrival, its phase and parts (roof.ts `roofPose`), its plan (mm) */
        roof: { ms: tau, ...roofPose(frozen ?? tau), plan: roof.plan, eave: ROOF.eave, filled, ribs: roof.sides.map((side) => side.ribs), valance: { hem: ROOF.hem, swag: ROOF.swag } },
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
