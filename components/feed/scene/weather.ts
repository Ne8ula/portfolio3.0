// Redesign v4, direction 02 amendment 01 §A5: the weather of the ink look. One clock (CLEAR, FOG, RAIN COMING,
// RAIN, CLEARING), one control to hold it. Rain lines, floor and roof ripples, drips and the roof itself (round 4a,
// amendment 02 §B2: roof.ts; it replaces round 3d's canopy) are
// one buffer of flat ribbons and faces in the world (one draw call in the aux pass, depth-tested: the desk hides them, a ripple
// lies on the floor in perspective). Each ribbon faces the lens and is as wide in u as it is asked to be. Solid token
// colour, no alpha. The fog is not drawn here: the print pass draws it from `fog` (shaders.ts, passes.ts).
import * as THREE from 'three'

import { FLOOR_Y } from './desk'
import { rgb } from './inks'
import type { Palette, Rgb } from './inks'
import type { V3 } from './kit'
import { MARK_ID, STEP_MS, seeded } from './marks'
import type { P2 } from './marks'
import { ROOF, ROOF_SEQ, buildRoof, roofFit, roofPlan, roofPose } from './roof'
import type { RoofPen, Tint } from './roof'
import { PANEL, WALL } from './screen'

export type Phase = 'CLEAR' | 'FOG' | 'RAIN COMING' | 'RAIN' | 'CLEARING'
export type Hold = 'clear' | 'fog' | 'rain'
/** Block points: x0, y0, x1, y1. */
export type Box = [number, number, number, number]

/** §A5 cycle: how long each state lasts, ms; the first CLEAR is 20 s. Amendment 02 §B2: RAIN COMING and CLEARING 6 s (were 3 and 4), for the roof. */
export const LASTS: Record<Phase, number> = { CLEAR: 40000, FOG: 25000, 'RAIN COMING': 6000, RAIN: 30000, CLEARING: 6000 }
const FIRST_CLEAR = 20000
const DWELL: Record<Hold, Phase> = { clear: 'CLEAR', fog: 'FOG', rain: 'RAIN' }
/** §A5 fog: in and out over 4 s; 12 steps a second; 20u a second; the outline re-forms every 6 steps. */
const FOG = { ramp: 4000, speed: 20, reform: 6 }
/**
 * §A5 rain. Lines 2.5u wide (round 3d; §A5 had 1.5), 160-520u long, leaning 16 degrees, 24 steps a second (170u a step); 14 on screen at
 * 16:9 and 22 on a wider frame at most. Ripples at 12 steps a second, five steps each: on the floor two rings
 * (20 to 90 mm, a 240 degree arc; 10 to 60 mm), on the roof one (12 to 40 mm). `clear`: a landing point is this far
 * outside the desk's footprint, mm.
 */
const RAIN = { lean: (16 * Math.PI) / 180, u: 2.5, len: [160, 520], speed: 170, cap: [14, 22], floor: 10, roof: 4, drips: 3, drip: 40, clear: 60, life: 5 } as const
/**
 * Up a line's path. The rain leans with the wind, which blows the way the fog drifts: across MAIN's line of sight
 * (the floor wash's first axis, passes.ts), so the lean reads on MAIN's frame as it is written.
 */
const WIND = [0.906, 0.423] as const
const UP: V3 = [-Math.sin(RAIN.lean) * WIND[0], Math.cos(RAIN.lean), -Math.sin(RAIN.lean) * WIND[1]]
/** Amendment 02 §B2, RAIN COMING: the roof starts 0.4 s in (4.8 s: roof.ts); three lines fall at these times, ms, once its lower planes have filled. CLEARING: it goes from 2 s, in 3.2 s. */
const COMING = { roof: 400, lines: [4400, 5000, 5600], back: 2000 }
const END = ROOF_SEQ.end
/** Amendment 02 §B3, §B7: no rain mark within 16u of a keep-out rect (`WeatherView.zones`); 18, since a drawn stretch is tested at its two ends only. Round 4b: the roof is never cut for them. */
const ZPAD = 18
const MAX_QUADS = 4096

export type WeatherView = {
  /** the lens: where it stands, the way it looks, its focal length in u */
  cam: V3
  fwd: V3
  f: number
  near: number
  /** the frame's edges in block points */
  frame: { x0: number; x1: number; h: number }
  /** a point of the world in block points (meaningless behind the lens: ask `depth` first) */
  proj(p: V3): P2
  /** the floor point under a block point, or null (the lens looks over the horizon there) */
  floor(x: number, y: number): V3 | null
  /** §A5 "never": the boxes of the slab, the shelf, the deck, the crate and the tea tray, block points */
  keep: Box[]
  /** where no rain mark and no roof line may stand or pass, block points: the rects of `setKeepOut` (round 4a); before its first call, round 3d's: the shot's text zone and the foot strip's two ends */
  zones: Box[]
  /** an overhead shot: no rain lines, of the roof only its plan, no ripples on it, floor ripples only outside the plinth box */
  over: boolean
  plinth: Box
  disc: Box
}

type Line = { land: V3; awn: boolean; top: number; len: number; s: number; v: number; done: boolean; gap: number; dry?: boolean }
type Ripple = { at: V3; awn: boolean; i: number; gap: number }
type Drip = { x: number; i: number }

const inBox = (q: P2, b: Box, pad = 0) => q[0] > b[0] - pad && q[0] < b[2] + pad && q[1] > b[1] - pad && q[1] < b[3] + pad
const lerp = (a: number, b: number, k: number) => a + (b - a) * k

export function createWeather(o: {
  scene: THREE.Scene
  pal: Palette
  reduced: boolean
  /** the desk's footprint on the floor: rectangles, mm (x0, x1, z0, z1) */
  foot: [number, number, number, number][]
  emit(state: Phase, held: boolean): void
}) {
  // amendment 02 §B2: the roof's planes `top`, in shade `topShade`; a rib is the tone midway between the two (1.2:1 on either)
  const [top, shade] = [rgb(o.pal.top), rgb(o.pal.topShade)]
  const TOK: Record<Tint | 'rain', Rgb> = { rain: rgb(o.pal.rain), jade: rgb(o.pal.jade), jadeDeep: rgb(o.pal.jadeDeep), warm: rgb(o.pal.warm), sheet: rgb(o.pal.sheet), plane: top, shade, rib: [(top[0] + shade[0]) / 2, (top[1] + shade[1]) / 2, (top[2] + shade[2]) / 2] }
  const roof = buildRoof(roofPlan(o.foot, WALL.z), FLOOR_Y)

  // the ribbons: flat quads in the world, written as marks (MARK_ID: the print pass prints them flat, no line, no glaze)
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
in vec3 vCol;
void main() {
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
  /** the roof: ms into its arrival, which way it is going (1 out, -1 back, 0 at rest), and the moment last drawn; `frozen`: a moment it is stood at for a capture */
  let tau = 0
  let dir = 0
  let shown = 0
  let frozen: number | null = null
  /** round 4b: the roof is on its way back, or was last (the lens's travel differs: roof.ts `roofFit`); `plain`: `?fx=0`, the roof cuts in and out */
  let back = false
  let frozenBack = false
  let plain = false
  /** fog: how much of its ceilings (0..1), and its steps since it came on */
  let fogK = 0
  let fogStep = 0
  let lines: Line[] = []
  let ripples: Ripple[] = []
  let drips: Drip[] = []
  /** RAIN COMING: lines let fall so far (three); `landed`: lines landed since the rain began; `outAt`: that count when the roof stood finished */
  let coming = 3
  let landed = 0
  let outAt: number | null = null
  let last = -1
  /** a still to be laid out when the lens is next known (a cut to RAIN; under reduced motion, every new frame) */
  let fill = false
  let pending = true
  let rnd = seeded(20261120)
  let [nQuads, seen] = [0, 0]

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
  /** §A5, amendment 02 §B2: a change that starts while the roof moves cuts it to the end pose it was heading for; nothing half-built is held. */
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
    lines = []
    ripples = []
    drips = []
    coming = 3
    landed = 0
    outAt = to === 'rain' ? 0 : null
    fill = to === 'rain'
    pending = true
  }

  // -- the rain ------------------------------------------------------------------------------------------------
  const path = (land: V3, s: number): V3 => [land[0] + UP[0] * s, land[1] + UP[1] * s, land[2] + UP[2] * s]
  const depth = (v: WeatherView, p: V3) => (p[0] - v.cam[0]) * v.fwd[0] + (p[1] - v.cam[1]) * v.fwd[1] + (p[2] - v.cam[2]) * v.fwd[2]
  const mmPerU = (v: WeatherView, p: V3) => Math.max(depth(v, p), v.near) / v.f
  const inFrame = (v: WeatherView, q: P2, pad = 0) => q[0] > v.frame.x0 - pad && q[0] < v.frame.x1 + pad && q[1] > -pad && q[1] < v.frame.h + pad
  const kept = (v: WeatherView, q: P2) => v.keep.some((b) => inBox(q, b))
  /** a point of the world that may carry a rain mark: before the lens and in none of the "never" boxes */
  const free = (v: WeatherView, p: V3) => depth(v, p) > v.near && !kept(v, v.proj(p)) && !v.zones.some((b) => inBox(v.proj(p), b, ZPAD))
  /** round 3d: a floor ripple's place is its own: no other live one, and no line on its way, within two outer rings of it (on the roof, two of its rings) */
  const crowded = (at: V3, awn: boolean, but?: Line) => {
    const room = awn ? 90 : 200
    const close = (p: V3) => Math.hypot(p[0] - at[0], p[2] - at[2]) < room
    return ripples.some((r) => r.awn === awn && close(r.at)) || lines.some((l) => l !== but && !l.dry && !l.done && l.awn === awn && close(l.land))
  }
  const onFoot = (p: V3) => o.foot.some(([x0, x1, z0, z1]) => p[0] > x0 - RAIN.clear && p[0] < x1 + RAIN.clear && p[2] > z0 - RAIN.clear && p[2] < z1 + RAIN.clear)
  /** a point on the lower roof's planes, 1 mm over them; null off its plan and on its flat top (under the upper roof) */
  const onRoof = (x: number, z: number): V3 | null => {
    const h = roof.height(x, z)
    return typeof h === 'number' ? [x, h + 1, z] : null
  }
  /** a ring of `r` mm about `at`, on the floor or on the roof's planes */
  const ring = (at: V3, r: number, awn: boolean, from = 0, sweep = Math.PI * 2, n = 28) =>
    Array.from({ length: n + 1 }, (_, k): V3 => {
      const a = from + (sweep * k) / n
      const [x, z] = [at[0] + r * Math.cos(a), at[2] + r * Math.sin(a)]
      return awn ? (onRoof(x, z) ?? [x, at[1], z]) : [x, at[1], z]
    })
  const ringFree = (v: WeatherView, at: V3, awn: boolean) => ring(at, awn ? 40 : 90, awn, 0, Math.PI * 2, 8).every((p) => free(v, p))
  /** a random point of the lower roof's planes */
  const roofPoint = () => onRoof(lerp(roof.plan.x[0] + 20, roof.plan.x[1] - 20, rnd()), lerp(roof.plan.z[0] + 20, roof.plan.z[1] - 20, rnd()))
  /**
   * Where a floor point's line meets the roof: the point on its planes; false where the roof takes the line and none
   * may land (its flat top, under the upper roof); null when the line misses it. Followed down its path from the
   * lower roof's top, 8 mm at a time.
   */
  const caught = (f: V3): V3 | false | null => {
    for (let y = ROOF.eave + ROOF.rise; y >= ROOF.eave; y -= 8) {
      const p = path(f, (y - f[1]) / UP[1])
      const h = roof.height(p[0], p[2])
      if (h === 'top') return false
      if (h !== null && p[1] <= h) return [p[0], h + 1, p[2]]
    }
    return null
  }
  /** a landing point on the floor under a random point of the frame, or null */
  const floorPoint = (v: WeatherView): V3 | null => {
    const f = v.floor(lerp(v.frame.x0, v.frame.x1, rnd()), lerp(0, v.frame.h, rnd()))
    // not behind the wall or the ribbed panel, and 60 mm or more outside the desk's footprint
    if (!f || f[2] < WALL.z + 20 || (f[0] < PANEL.x[1] + 20 && f[2] < PANEL.z + 20) || onFoot(f)) return null
    return [f[0], FLOOR_Y + 1, f[2]]
  }
  /**
   * A line to `land`, which this frame sees and which, with its ripple and the line's last 40u, is in none of the
   * "never" boxes. The line comes in over the frame's edge (`top`: where its path leaves the frame). Where its path
   * crosses a "never" box on the frame it is not drawn (`draw`): a line landing before the desk shows only under it.
   * `force`: the opening line, which falls whether or not this shot sees it.
   */
  const lineTo = (v: WeatherView, land: V3, awn: boolean, force = false): Line | null => {
    const mm = mmPerU(v, land)
    const ok = depth(v, land) > v.near && inFrame(v, v.proj(land)) && free(v, land) && free(v, path(land, 40 * mm)) && ringFree(v, land, awn) && !crowded(land, awn)
    if (!ok && !force) return null
    let top = ok ? 30 * mm : 600 * mm
    while (ok && top < 1300 * mm && depth(v, path(land, top)) > v.near && inFrame(v, v.proj(path(land, top)), 30)) {
      // round 3d: a line that would pass through a text zone or a foot strip end does not fall at all
      if (v.zones.some((b) => inBox(v.proj(path(land, top)), b, ZPAD))) return null
      top += 30 * mm
    }
    return { land, awn, top, len: lerp(RAIN.len[0], RAIN.len[1], rnd()) * mm, s: top, v: RAIN.speed * mm, done: false, gap: rnd() * Math.PI * 2 }
  }
  /** the stretch of a line that is on its path now, and whether any of it shows (in the frame, in no "never" box) */
  const stretch = (l: Line): [number, number] => [Math.max(0, l.s), l.s + l.len]
  const shows = (v: WeatherView, l: Line) => {
    const [s0, s1] = stretch(l)
    return s1 > s0 && [0, 0.25, 0.5, 0.75, 1].some((k) => { const p = path(l.land, lerp(s0, s1, k)); return free(v, p) && inFrame(v, v.proj(p)) })
  }
  /**
   * Round 3d (壹 GROOVE): a lens that sees no floor has nowhere for a line to land in its frame, and all it sees lies
   * under the roof. So that the shot shows the rain at all, lines fall between the wall and the desk's back, down
   * past the frame's foot: no landing, no ripple. shortcut: not physical (the roof stands over that ground); give
   * the shot rain it can truly see (a wider lens, or streaks behind the glass) if the look ships.
   */
  const backLine = (v: WeatherView): Line | null => {
    const land: V3 = [v.cam[0] + lerp(-700, 700, rnd()), FLOOR_Y + 1, WALL.z + 115]
    const mm = mmPerU(v, path(land, 500))
    let [top, seen] = [0, false]
    for (; top < 1500; top += 30) {
      const p = path(land, top)
      if (depth(v, p) <= v.near) return null
      const q = v.proj(p)
      if (v.zones.some((b) => inBox(q, b, ZPAD))) return null
      if (inFrame(v, q) && free(v, p)) seen = true
      else if (seen || q[1] < -30) break
    }
    return seen ? { land, awn: false, top, len: lerp(RAIN.len[0], RAIN.len[1], rnd()) * mm, s: top, v: RAIN.speed * mm, done: false, gap: 0, dry: true } : null
  }
  /** One try at a new line: on the roof (`awn`) or on the floor, where the roof takes it if it stands in the way. */
  const tryLine = (v: WeatherView, awn: boolean): Line | null => {
    // no floor before the wall under the frame's foot: the lens sees none
    const foot = v.floor((v.frame.x0 + v.frame.x1) / 2, v.frame.h)
    if (!foot || foot[2] < WALL.z) return backLine(v)
    if (awn) {
      const p = roofPoint()
      return p ? lineTo(v, p, true) : null
    }
    const f = floorPoint(v)
    if (!f) return null
    const on = caught(f)
    return on === false ? null : lineTo(v, on ?? f, !!on)
  }
  const count = (awn: boolean) => ripples.reduce((n, r) => n + (r.awn === awn ? 1 : 0), 0)
  const ripple = (at: V3, awn: boolean, gap: number, i = 0, but?: Line) => {
    if (count(awn) < (awn ? RAIN.roof : RAIN.floor) && !crowded(at, awn, but)) ripples.push({ at, awn, i, gap })
  }
  /** Overhead shots (§A5): no lines; ripples come by themselves, on the floor outside the plinth box. Round 3d: none on the roof, which an overhead lens does not draw. */
  const overhead = (v: WeatherView) => {
    if (rnd() >= 0.5) return
    const f = floorPoint(v)
    if (f && caught(f) === null && ringFree(v, f, false) && ring(f, 90, false, 0, Math.PI * 2, 8).every((p) => !inBox(v.proj(p), v.plinth))) ripple(f, false, rnd() * Math.PI * 2)
  }
  /** The still (§A5 reduced motion; a cut to RAIN): 10 fixed lines mid-fall and 6 fixed ripples (4 on the floor, 2 on the roof). */
  const still = (v: WeatherView) => {
    rnd = seeded(20261120)
    lines = []
    ripples = []
    drips = []
    for (let i = 0; i < 600 && lines.length < 10 && !v.over; i++) {
      const l = tryLine(v, lines.length % 3 === 2)
      if (!l) continue
      l.s = l.top * (0.15 + 0.6 * rnd()) - l.len / 2
      l.done = l.s <= 0
      if (shows(v, l)) lines.push(l)
    }
    for (let i = 0; i < 600 && ripples.length < 6; i++) {
      const awn = ripples.length >= 4
      if (awn && v.over) break
      const at = awn ? roofPoint() : floorPoint(v)
      if (!at || (!awn && caught(at) !== null) || depth(v, at) <= v.near || !inFrame(v, v.proj(at))) continue
      const clear = v.over ? ring(at, awn ? 40 : 90, awn, 0, Math.PI * 2, 8).every((p) => !inBox(v.proj(p), awn ? v.disc : v.plinth)) && (awn || ringFree(v, at, false)) : ringFree(v, at, awn)
      if (clear && !crowded(at, awn)) ripples.push({ at, awn, i: 1 + (ripples.length % 3), gap: rnd() * Math.PI * 2 })
    }
  }
  /** One step of the rain, 24 a second; ripples and drips age on every second one. */
  const stepRain = (v: () => WeatherView, even: boolean) => {
    for (const l of lines) {
      l.s -= l.v
      if (l.done || l.s > 0) continue
      l.done = true
      if (l.dry) continue
      landed++
      ripple(l.land, l.awn, l.gap, 0, l)
    }
    lines = lines.filter((l) => l.s + l.len > 0)
    if (even) {
      for (const r of ripples) r.i++
      ripples = ripples.filter((r) => r.i < RAIN.life)
    }
    for (const d of drips) d.i++
    drips = drips.filter((d) => d.i < 9)
    const raining = phase === 'RAIN'
    if (!raining && phase !== 'RAIN COMING') return
    const view = v()
    if (view.over) {
      if (even && (raining || tau >= END)) overhead(view)
    } else if (raining) {
      const cap = RAIN.cap[view.frame.x1 - view.frame.x0 > 2000 ? 1 : 0]
      // more than the cap may be on their way (a line shows for a part of its fall only): `draw` shows no more than the cap at a time
      for (let n = 0, tries = 0; n < 3 && tries < 18 && lines.length < cap * 2; tries++) {
        const l = tryLine(view, rnd() < 0.35)
        if (!l) continue
        lines.push(l)
        n++
      }
    } else if (coming < 3 && t >= COMING.lines[coming]) {
      // amendment 02 §B2: three lines at 4.4, 5.0 and 5.6 s, once the lower planes have filled; the second on the roof
      const l = tryLine(view, coming === 1)
      if (l) lines.push(l)
      coming++
    }
    if (tau >= END && !view.over && drips.length < RAIN.drips && rnd() < 0.2) drips.push({ x: lerp(roof.drip.x[0], roof.drip.x[1], rnd()), i: 0 })
  }

  // -- drawing -------------------------------------------------------------------------------------------------
  const quad = (a: V3, b: V3, c: V3, d: V3, tint: Rgb) => {
    if (nQuads >= MAX_QUADS) return
    const at = nQuads++ * 18
    ;[a, b, c, a, c, d].forEach((p, i) => {
      pos.set(p, at + i * 3)
      col.set(tint, at + i * 3)
    })
  }
  /** A polyline as a ribbon `u` wide on the frame, facing the lens. `guard`: a stretch with an end in a "never" box is left out. */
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
    let drawn = false
    for (let k = 0; k + 1 < sides.length; k++) {
      const [a, b] = [sides[k], sides[k + 1]]
      if (!a || !b) continue
      quad(a[0], b[0], b[1], a[1], tint)
      drawn = true
    }
    return drawn
  }
  const draw = (view: () => WeatherView) => {
    if (!pending) return
    pending = false
    nQuads = seen = 0
    const at = frozen ?? shown
    const live = at > 0 || lines.length + ripples.length + drips.length > 0 || fill
    if (live) {
      const v = view()
      if (fill) still(v)
      fill = false
      /** `lift` mm toward the lens, so a line lies on its plane from above and from below */
      const lift = (p: V3, mm: number): V3 => {
        const k = mm / (Math.hypot(v.cam[0] - p[0], v.cam[1] - p[1], v.cam[2] - p[2]) || 1)
        return [p[0] + (v.cam[0] - p[0]) * k, p[1] + (v.cam[1] - p[1]) * k, p[2] + (v.cam[2] - p[2]) * k]
      }
      // amendment 02 §B2: the roof. Round 4b: it always draws whole and passes behind the lettering uncut; only an
      // overhead lens's plan marks stay out of the plinth box and the disc. A point behind the lens is on no frame.
      const clear = (p: V3) => {
        if (!v.over || depth(v, p) <= v.near) return true
        const q = v.proj(p)
        return !inBox(q, v.plinth) && !inBox(q, v.disc)
      }
      const mid = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
      /** a polyline cut so fine (16u) that the guard takes out only what is near lettering */
      const fine = (points: V3[]) =>
        points.flatMap((p, i) => {
          if (!i) return [p]
          const a = points[i - 1]
          const seen = depth(v, a) > v.near && depth(v, p) > v.near
          const [qa, qp] = seen ? [v.proj(a), v.proj(p)] : [[0, 0], [128, 0]]
          const n = Math.min(96, Math.max(1, Math.ceil(Math.hypot(qp[0] - qa[0], qp[1] - qa[1]) / 16)))
          return Array.from({ length: n }, (_, k) => mid(a, p, (k + 1) / n))
        })
      const pen: RoofPen = {
        depth: (p) => depth(v, p),
        face(p, tint) {
          quad(p[0], p[1], p[2], p[3] ?? p[2], TOK[tint])
        },
        line(points, u, tint, o) {
          if (points.length < 2) return
          const wide = o?.mm ? Math.max(1.5, u / mmPerU(v, points[0])) : u
          ribbon(v, fine(points).map((q) => (o?.lift ? lift(q, o.lift) : q)), wide, TOK[tint], clear)
        },
        dash(points, tint) {
          for (let i = 0; i + 1 < points.length; i++) {
            const [a, b] = [points[i], points[i + 1]]
            const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
            const mm = mmPerU(v, mid(a, b, 0.5))
            // 6u on, 4u off (§B2 blueprint), 1u wide
            for (let s = 0, n = 0; s < len && n < 240; s += 10 * mm, n++) ribbon(v, [mid(a, b, s / len), mid(a, b, Math.min(len, s + 6 * mm) / len)], 1, TOK[tint], clear)
          }
        },
      }
      if (v.over) roof.drawPlan(pen, at)
      else roof.draw(pen, at)
      const guard = (p: V3) => free(v, p)
      const cap = RAIN.cap[v.frame.x1 - v.frame.x0 > 2000 ? 1 : 0]
      if (!v.over)
        for (const l of lines) {
          const [s0, s1] = stretch(l)
          if (s1 - s0 < 1 || seen >= cap || !shows(v, l)) continue
          const n = Math.max(1, Math.ceil((s1 - s0) / (16 * mmPerU(v, l.land)))) // 16u stretches: the guard takes out only what is near lettering
          if (ribbon(v, Array.from({ length: n + 1 }, (_, k) => path(l.land, lerp(s0, s1, k / n))), RAIN.u, TOK.rain, guard)) seen++
        }
      for (const r of ripples) {
        const k = r.i / (RAIN.life - 1)
        // overhead: no ripple on the roof (it is not drawn), and a floor ripple never in the plinth box
        const ok = v.over ? (p: V3) => !inBox(v.proj(p), v.plinth) && guard(p) : guard
        if (r.awn) {
          if (!v.over) ribbon(v, ring(r.at, lerp(12, 40, k), true).map((p) => lift(p, 8)), RAIN.u, TOK.rain, ok)
        } else {
          ribbon(v, ring(r.at, lerp(10, 60, k), false), RAIN.u, TOK.rain, ok)
          ribbon(v, ring(r.at, lerp(20, 90, k), false, r.gap, (Math.PI * 4) / 3, 19), RAIN.u, TOK.rain, ok)
        }
      }
      // a drip leaves the near eave's foot and falls faster each step; it narrows to nothing over its last two
      for (const d of drips) {
        const y = roof.drip.y - 12 * d.i * d.i
        const len = RAIN.drip * (d.i >= 8 ? 1 / 3 : d.i >= 7 ? 2 / 3 : 1)
        if (y - len > FLOOR_Y && !v.over) ribbon(v, [[d.x, y, roof.drip.z + 1], [d.x, y - len, roof.drip.z + 1]], RAIN.u, TOK.rain, guard)
      }
    }
    geo.setDrawRange(0, nQuads * 6)
    for (const a of attrs) a.needsUpdate = true
    mesh.visible = nQuads > 0
  }

  return {
    /** §A5: `auto` runs the cycle; a named state holds (the way there plays, or `instant` cuts). Under reduced motion there is no cycle: every call is a cut, and `auto` is CLEAR. */
    set(state: 'auto' | Hold, instant: boolean) {
      if (dir) cutRoof() // amendment 02 §B2: `W` while the roof moves cuts it to the pose it was heading for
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
    /** Round 4b, `?fx=0`: the roof cuts to its end pose the moment it would start, both ways (the lens cuts with it). */
    plain(on: boolean) {
      plain = on
      if (on) cutRoof()
    },
    /** Round 4b: how far the lens stands from the shot's pose toward its fitted one (0..1), on the roof's stepped clock. */
    get fit() {
      return frozen === null ? roofFit(shown, back) : roofFit(frozen, frozenBack)
    },
    /** Round 4b: every point the roof reaches, mm: what the fitted pose holds in the frame. */
    bounds: roof.bounds,
    /** The lens moved: the ribbons are laid out again before the next frame (under reduced motion the still is, too). */
    stale() {
      pending = true
      if (o.reduced && phase === 'RAIN') fill = true
    },
    /**
     * Once a frame. `clock`: ms the weather clock runs on (0 while the scene is busy), `real`: ms since the last frame.
     * True when the frame has to be printed again: a step of the rain (24 a second), of the ripples and the fog (12).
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
        // round 3d: gone, the roof is no solid any more: the stage hears of it (the same state, sent again)
        if (tau <= 0) {
          sent = ''
          send()
        }
      }
      const step = Math.floor(now / STEP_MS)
      if (step === last) return pending
      last = step
      const even = step % 2 === 0
      const had = lines.length + ripples.length + drips.length > 0
      stepRain(view, even)
      if (had || lines.length + ripples.length + drips.length > 0 || shown !== tau) pending = true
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
    /** Lay the ribbons out for the frame about to be printed, if anything changed. */
    draw,
    /** §A5 fog, for the print pass: its share of the ceilings, its drift (u), the outline's seed, how many of the five shapes. */
    get fog(): [number, number, number, number] {
      return [fogK, o.reduced ? 0 : (fogStep * FOG.speed) / 12, Math.floor(fogStep / FOG.reform), o.reduced ? 3 : 5]
    },
    /** §A1: the leaves sway +-6 mm at 4 steps a second, +-14 mm at 6 in rain; it rises in RAIN COMING and falls in CLEARING. */
    get sway() {
      const k = phase === 'RAIN' ? 1 : phase === 'RAIN COMING' ? t / LASTS['RAIN COMING'] : phase === 'CLEARING' ? 1 - t / LASTS.CLEARING : 0
      return { mm: 6 + 8 * k, ms: 250 - (250 - 1000 / 6) * k }
    },
    /**
     * `Anchors.solids` (amendment 02 §B7): the roof's solid parts as points, mm, from the moment rain is coming until
     * it has gone; null otherwise. Its full reach, whatever step of its arrival it stands at. Planes are not solids.
     */
    get roofSolids() {
      return tau <= 0 && frozen === null && phase !== 'RAIN COMING' && phase !== 'RAIN' ? null : roof.solids
    },
    /** Capture only: stand the roof at `ms` of its arrival, whatever the weather (null: as the weather has it); `back`: the lens as on the way back. */
    roofAt(ms: number | null, back = false) {
      frozen = ms === null ? null : Math.min(END, Math.max(0, ms))
      frozenBack = back
      pending = true
    },
    /** `info().weather` (§A7). `lines`: rain lines on the frame; `ripples`: live on the floor. */
    get info() {
      return {
        state: phase,
        /** the roof's share of its arrival (the canopy's old key, kept for the stage and the capture scripts) */
        awning: tau / END,
        /** round 4b: the lens's share of its way to the fitted pose, and whether the roof is (or was last) on its way back */
        fit: frozen === null ? roofFit(shown, back) : roofFit(frozen, frozenBack),
        back,
        held: hold !== null,
        lines: seen,
        ripples: count(false),
        awningRipples: count(true),
        drips: drips.length,
        fog: fogK,
        /** the fog's shapes (five on a round of drift; three fixed ones in the reduced-motion still) and the pane flashing now (-1: none) */
        fogShapes: o.reduced ? 3 : 5,
        /** amendment 02 §B2: the roof: ms into its arrival, its phase and parts (roof.ts `roofPose`), its plan (mm) */
        roof: { ms: tau, ...roofPose(frozen ?? tau), plan: roof.plan, eave: ROOF.eave },
        /** round 3d: the least distance between two live floor ripples' centres, mm (null: fewer than two); under 180 their outer rings would cross */
        rippleGap: ripples.reduce<number | null>((least, r, i) => ripples.slice(i + 1).reduce<number | null>((m, q) => (r.awn || q.awn ? m : Math.min(m ?? Infinity, Math.hypot(r.at[0] - q.at[0], r.at[2] - q.at[2]))), least), null),
        /** s into the state (the clock stands while the scene is busy or the state is held) */
        t: t / 1000,
        hold,
        awningMoving: dir !== 0,
        /** lines landed since the rain began, and that count when the roof stood finished (§A8 test 18) */
        landed,
        landedWhenOut: outAt,
        quads: nQuads,
        calls: mesh.visible ? 1 : 0,
      }
    },
    dispose() {
      geo.dispose()
      ;(mesh.material as THREE.Material).dispose()
    },
  }
}
export type Weather = ReturnType<typeof createWeather>
