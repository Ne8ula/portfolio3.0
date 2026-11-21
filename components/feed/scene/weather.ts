// Redesign v4, direction 02 amendment 01 §A5: the weather of the ink look. One clock (CLEAR, FOG, RAIN COMING,
// RAIN, CLEARING), one control to hold it. Rain lines, floor and awning ripples, drips and the awning's own lines are
// one buffer of flat ribbons in the world (one draw call in the aux pass, depth-tested: the desk hides them, a ripple
// lies on the floor in perspective). Each ribbon faces the lens and is as wide in u as it is asked to be. Solid token
// colour, no alpha. The fog is not drawn here: the print pass draws it from `fog` (shaders.ts, passes.ts).
import * as THREE from 'three'

import { FLOOR_Y } from './desk'
import { rgb, wallTone } from './inks'
import type { Palette, Rgb } from './inks'
import type { V3 } from './kit'
import { MARK_ID, STEP_MS, seeded } from './marks'
import type { P2 } from './marks'
import { easeOut } from './motion'
import { PANEL, RAIL, WALL } from './screen'

export type Phase = 'CLEAR' | 'FOG' | 'RAIN COMING' | 'RAIN' | 'CLEARING'
export type Hold = 'clear' | 'fog' | 'rain'
/** Block points: x0, y0, x1, y1. */
export type Box = [number, number, number, number]

/** §A5 cycle: how long each state lasts, ms; the first CLEAR is 20 s. */
export const LASTS: Record<Phase, number> = { CLEAR: 40000, FOG: 25000, 'RAIN COMING': 3000, RAIN: 30000, CLEARING: 4000 }
const FIRST_CLEAR = 20000
const DWELL: Record<Hold, Phase> = { clear: 'CLEAR', fog: 'FOG', rain: 'RAIN' }
/** §A5 fog: in and out over 4 s; 12 steps a second; 20u a second; the outline re-forms every 6 steps. */
const FOG = { ramp: 4000, speed: 20, reform: 6 }
/**
 * §A5 rain. Lines 2.5u wide (round 3d; §A5 had 1.5), 160-520u long, leaning 16 degrees, 24 steps a second (170u a step); 14 on screen at
 * 16:9 and 22 on a wider frame at most. Ripples at 12 steps a second, five steps each: on the floor two rings
 * (20 to 90 mm, a 240 degree arc; 10 to 60 mm), on the awning one (12 to 40 mm). `clear`: a landing point is this far
 * outside the desk's footprint, mm.
 */
const RAIN = { lean: (16 * Math.PI) / 180, u: 2.5, len: [160, 520], speed: 170, cap: [14, 22], floor: 10, awning: 4, drips: 3, drip: 40, clear: 60, life: 5 } as const
/**
 * Up a line's path. The rain leans with the wind, which blows the way the fog drifts: across MAIN's line of sight
 * (the floor wash's first axis, passes.ts), so the lean reads on MAIN's frame as it is written.
 */
const WIND = [0.906, 0.423] as const
const UP: V3 = [-Math.sin(RAIN.lean) * WIND[0], Math.cos(RAIN.lean), -Math.sin(RAIN.lean) * WIND[1]]
/**
 * §A5 awning, round 3d: a glass canopy from the wall's rail (screen.ts RAIL): four flat panes that stay filled, in the
 * wall's hue at `pane` x jade's luminance (wallTone: between the flank's 0.085 and the core's 0.65), ribs at `dark`,
 * a jade front edge, and at each rib's root a knuckle with a jade pin (the joint from rail to rib). Its plane runs
 * from the rail (y 1100 at z -450) to the front edge (y 1040 at z 360); the ribs start at the rib ends' tips (z -400).
 * An overhead lens draws none of it (it would lie across the text zone and the plinth).
 */
const AWNING = { x: [RAIL.x[0], RAIL.x[1]], z: [WALL.z, 360], y: [1100, 1040], from: WALL.z + RAIL.deep + RAIL.rib, ribs: 5, rib: 5, edge: 4, rail: 2, pane: 0.22, dark: 0.13, knuckle: [60, 11], pin: 44 } as const
/**
 * The sequence, ms from its start (24 steps a second): the rail's jade line, 1 step; five ribs, the middle one first
 * and each pair two steps later, 0.5 s; four panes left to right, four steps apart, each flashing wash2 for one step
 * and then filled, 0.67 s (round 3d; §A5 had three steps apart, 0.5 s); the jade front edge in three steps, 0.3 s:
 * 1.51 s in all. Folding back is the same sequence run backward in 0.8 s.
 */
const PANE_STEPS = 4
const SEQ = { ribs: STEP_MS, panes: STEP_MS + 500, edge: STEP_MS + 500 + 4 * PANE_STEPS * STEP_MS, end: STEP_MS + 800 + 4 * PANE_STEPS * STEP_MS, fold: 800 }
/** RAIN COMING: the awning starts 0.4 s in; the second and third lines fall at these times, ms. CLEARING: it folds from 2 s. */
const COMING = { awning: 400, lines: [2150, 2600], fold: 2000 }
const MAX_QUADS = 2048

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
  /** round 3d: where no rain mark may stand or pass: the shot's text zone(s) and the foot strip's two ends, block points */
  zones: Box[]
  /** an overhead shot: no rain lines, no canopy and no ripples on it, floor ripples only outside the plinth box */
  over: boolean
  plinth: Box
  disc: Box
}

type Line = { land: V3; awn: boolean; top: number; len: number; s: number; v: number; done: boolean; gap: number; dry?: boolean }
type Ripple = { at: V3; awn: boolean; i: number; gap: number }
type Drip = { x: number; i: number }

const yAt = (z: number) => AWNING.y[0] + ((AWNING.y[1] - AWNING.y[0]) * (z - AWNING.z[0])) / (AWNING.z[1] - AWNING.z[0])
const ribX = (i: number) => AWNING.x[0] + RAIL.deep / 2 + (i * (AWNING.x[1] - AWNING.x[0] - RAIL.deep)) / (AWNING.ribs - 1)
const inBox = (q: P2, b: Box, pad = 0) => q[0] > b[0] - pad && q[0] < b[2] + pad && q[1] > b[1] - pad && q[1] < b[3] + pad
const lerp = (a: number, b: number, k: number) => a + (b - a) * k

/** The awning as it stands `tau` ms into its sequence: each rib's reach (0..1), the panes set (0..4), the pane flashing (-1: none), the edge's share. */
export function awningPose(tau: number) {
  const mid = (AWNING.ribs - 1) / 2
  const run = 500 - 2 * mid * STEP_MS
  const reach = Array.from({ length: AWNING.ribs }, (_, i) => {
    const k = (tau - SEQ.ribs - 2 * Math.abs(i - mid) * STEP_MS) / run
    return k <= 0 ? 0 : k >= 1 ? 1 : easeOut(k)
  })
  const pane = (tau - SEQ.panes) / (PANE_STEPS * STEP_MS)
  const flash = tau >= SEQ.panes && tau < SEQ.edge && pane - Math.floor(pane) < 1 / PANE_STEPS ? Math.floor(pane) : -1
  const edge = tau < SEQ.edge ? 0 : Math.min(1, (Math.floor((tau - SEQ.edge) / STEP_MS) + 1) / 3)
  const panes = tau < SEQ.panes ? 0 : Math.min(AWNING.ribs - 1, Math.floor(pane) + 1)
  return { rail: tau > 0, reach, panes, flash, edge }
}

export function createWeather(o: {
  scene: THREE.Scene
  pal: Palette
  reduced: boolean
  /** the desk's footprint on the floor: rectangles, mm (x0, x1, z0, z1) */
  foot: [number, number, number, number][]
  emit(state: Phase, held: boolean): void
}) {
  const TOK = { rain: rgb(o.pal.rain), jade: rgb(o.pal.jade), wash2: rgb(o.pal.top), pane: wallTone(o.pal, AWNING.pane), rib: wallTone(o.pal, AWNING.dark) }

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
  /** the awning: ms into its sequence, which way it is going (1 out, -1 back, 0 at rest), and the pose last drawn */
  let tau = 0
  let dir = 0
  let shown = 0
  /** fog: how much of its ceilings (0..1), and its steps since it came on */
  let fogK = 0
  let fogStep = 0
  let lines: Line[] = []
  let ripples: Ripple[] = []
  let drips: Drip[] = []
  /** RAIN COMING: lines let fall so far (three); `landed`: lines landed since the rain began; `outAt`: that count when the awning stood out */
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
    if (phase === 'RAIN COMING' && t >= COMING.awning && tau < SEQ.end && dir <= 0) dir = 1
    if (phase === 'CLEARING' && t >= COMING.fold && tau > 0 && dir >= 0) dir = -1
  }
  /** Cut to a state as it stands at rest. */
  const cut = (to: Hold) => {
    phase = DWELL[to]
    t = 0
    first = false
    fogK = fogWant()
    tau = shown = to === 'rain' ? SEQ.end : 0
    dir = 0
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
  const free = (v: WeatherView, p: V3) => depth(v, p) > v.near && !kept(v, v.proj(p)) && !v.zones.some((b) => inBox(v.proj(p), b, 4))
  /** round 3d: a floor ripple's place is its own: no other live one, and no line on its way, within two outer rings of it (on the awning, two of its rings) */
  const crowded = (at: V3, awn: boolean, but?: Line) => {
    const room = awn ? 90 : 200
    const close = (p: V3) => Math.hypot(p[0] - at[0], p[2] - at[2]) < room
    return ripples.some((r) => r.awn === awn && close(r.at)) || lines.some((l) => l !== but && !l.dry && !l.done && l.awn === awn && close(l.land))
  }
  const onFoot = (p: V3) => o.foot.some(([x0, x1, z0, z1]) => p[0] > x0 - RAIN.clear && p[0] < x1 + RAIN.clear && p[2] > z0 - RAIN.clear && p[2] < z1 + RAIN.clear)
  /** a ring of `r` mm about `at`, on the floor or on the awning's plane */
  const slope = Math.hypot(AWNING.z[1] - AWNING.z[0], AWNING.y[1] - AWNING.y[0])
  const ring = (at: V3, r: number, awn: boolean, from = 0, sweep = Math.PI * 2, n = 28) =>
    Array.from({ length: n + 1 }, (_, k): V3 => {
      const a = from + (sweep * k) / n
      const [x, z] = [r * Math.cos(a), r * Math.sin(a)]
      return awn ? [at[0] + x, at[1] + (z * (AWNING.y[1] - AWNING.y[0])) / slope, at[2] + (z * (AWNING.z[1] - AWNING.z[0])) / slope] : [at[0] + x, at[1], at[2] + z]
    })
  const ringFree = (v: WeatherView, at: V3, awn: boolean) => ring(at, awn ? 40 : 90, awn, 0, Math.PI * 2, 8).every((p) => free(v, p))
  /** a point on the awning's glass, 1 mm over it */
  const onAwning = (x: number, z: number): V3 => [x, yAt(z) + 1, z]
  /** where a floor point's line meets the awning, or null: the canopy takes every line that would pass through it */
  const caught = (f: V3): V3 | null => {
    const m = (AWNING.y[1] - AWNING.y[0]) / (AWNING.z[1] - AWNING.z[0])
    const [x, , z] = path(f, (yAt(f[2]) - f[1]) / (UP[1] - m * UP[2]))
    return x > AWNING.x[0] && x < AWNING.x[1] && z > AWNING.z[0] && z < AWNING.z[1] ? onAwning(x, z) : null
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
      if (v.zones.some((b) => inBox(v.proj(path(land, top)), b, 4))) return null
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
   * under the canopy. So that the shot shows the rain at all, lines fall between the wall and the desk's back, down
   * past the frame's foot: no landing, no ripple. shortcut: not physical (the canopy stands over that ground); give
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
      if (v.zones.some((b) => inBox(q, b, 4))) return null
      if (inFrame(v, q) && free(v, p)) seen = true
      else if (seen || q[1] < -30) break
    }
    return seen ? { land, awn: false, top, len: lerp(RAIN.len[0], RAIN.len[1], rnd()) * mm, s: top, v: RAIN.speed * mm, done: false, gap: 0, dry: true } : null
  }
  /** One try at a new line: on the awning (`awn`) or on the floor, where the canopy takes it if it stands in the way. */
  const tryLine = (v: WeatherView, awn: boolean): Line | null => {
    // no floor before the wall under the frame's foot: the lens sees none
    const foot = v.floor((v.frame.x0 + v.frame.x1) / 2, v.frame.h)
    if (!foot || foot[2] < WALL.z) return backLine(v)
    if (awn) return lineTo(v, onAwning(lerp(AWNING.x[0] + 20, AWNING.x[1] - 20, rnd()), lerp(AWNING.from, AWNING.z[1] - 20, rnd())), true)
    const f = floorPoint(v)
    if (!f) return null
    const on = caught(f)
    return lineTo(v, on ?? f, !!on)
  }
  const count = (awn: boolean) => ripples.reduce((n, r) => n + (r.awn === awn ? 1 : 0), 0)
  const ripple = (at: V3, awn: boolean, gap: number, i = 0, but?: Line) => {
    if (count(awn) < (awn ? RAIN.awning : RAIN.floor) && !crowded(at, awn, but)) ripples.push({ at, awn, i, gap })
  }
  /** Overhead shots (§A5): no lines; ripples come by themselves, on the floor outside the plinth box. Round 3d: none on the canopy, which an overhead lens does not draw. */
  const overhead = (v: WeatherView) => {
    if (rnd() >= 0.5) return
    const f = floorPoint(v)
    if (f && !caught(f) && ringFree(v, f, false) && ring(f, 90, false, 0, Math.PI * 2, 8).every((p) => !inBox(v.proj(p), v.plinth))) ripple(f, false, rnd() * Math.PI * 2)
  }
  /** The still (§A5 reduced motion; a cut to RAIN): 10 fixed lines mid-fall and 6 fixed ripples (4 on the floor, 2 on the awning). */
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
      const at = awn ? onAwning(lerp(AWNING.x[0] + 20, AWNING.x[1] - 20, rnd()), lerp(AWNING.from, AWNING.z[1] - 20, rnd())) : floorPoint(v)
      if (!at || (!awn && caught(at)) || depth(v, at) <= v.near || !inFrame(v, v.proj(at))) continue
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
      if (even && (raining || tau >= SEQ.end)) overhead(view)
    } else if (raining) {
      const cap = RAIN.cap[view.frame.x1 - view.frame.x0 > 2000 ? 1 : 0]
      // more than the cap may be on their way (a line shows for a part of its fall only): `draw` shows no more than the cap at a time
      for (let n = 0, tries = 0; n < 3 && tries < 18 && lines.length < cap * 2; tries++) {
        const l = tryLine(view, rnd() < 0.35)
        if (!l) continue
        lines.push(l)
        n++
      }
    } else if (coming === 0) {
      // the first line lands on the canopy's front as the jade edge closes (§A5 awning, step 4)
      const l = lineTo(view, onAwning(ribX(2) + 150, AWNING.z[1] - 70), true, true)!
      if (tau >= SEQ.end || (dir > 0 && SEQ.end - tau <= Math.ceil(l.s / l.v) * STEP_MS)) {
        lines.push(l)
        coming = 1
      }
    } else if (coming < 3 && t >= COMING.lines[coming - 1]) {
      const l = tryLine(view, coming === 2)
      if (l) {
        lines.push(l)
        coming++
      }
    }
    if (tau >= SEQ.end && !view.over && drips.length < RAIN.drips && rnd() < 0.2) drips.push({ x: lerp(ribX(0), ribX(AWNING.ribs - 1), rnd()), i: 0 })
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
    const live = shown > 0 || lines.length + ripples.length + drips.length > 0 || fill
    if (live) {
      const v = view()
      if (fill) still(v)
      fill = false
      // the canopy (not under an overhead lens): the rail's jade line, a knuckle and its jade pin at each rib's root,
      // the ribs, the panes set so far (the newest flashing wash2), the jade front edge
      const a = awningPose(shown)
      const front = AWNING.z[1]
      /** a point of the canopy's plane; `lift`: mm toward the lens, so lines lie on the panes from above and from below */
      const on = (x: number, z: number, lift = 0): V3 => {
        const p: V3 = [x, yAt(z), z]
        const k = lift / (Math.hypot(v.cam[0] - p[0], v.cam[1] - p[1], v.cam[2] - p[2]) || 1)
        return [p[0] + (v.cam[0] - p[0]) * k, p[1] + (v.cam[1] - p[1]) * k, p[2] + (v.cam[2] - p[2]) * k]
      }
      if (!v.over) {
        if (a.rail) ribbon(v, [[AWNING.x[0], AWNING.y[0], WALL.z + RAIL.deep + 1], [AWNING.x[1], AWNING.y[0], WALL.z + RAIL.deep + 1]], AWNING.rail, TOK.jade, null)
        for (let i = 0; i < a.panes; i++) quad(on(ribX(i), AWNING.from), on(ribX(i + 1), AWNING.from), on(ribX(i + 1), front), on(ribX(i), front), i === a.flash ? TOK.wash2 : TOK.pane)
        a.reach.forEach((k, i) => {
          if (a.rail) {
            const [x, z] = [ribX(i), AWNING.from + AWNING.knuckle[0]]
            ribbon(v, [on(x, AWNING.from, 4), on(x, z, 4)], AWNING.knuckle[1], TOK.rib, null)
            ribbon(v, [on(x - AWNING.pin / 2, z, 6), on(x + AWNING.pin / 2, z, 6)], AWNING.rail, TOK.jade, null)
          }
          if (k > 0) ribbon(v, [on(ribX(i), AWNING.from, 4), on(ribX(i), lerp(AWNING.from, front, k), 4)], AWNING.rib, TOK.rib, null)
        })
        if (a.edge > 0) ribbon(v, [on(ribX(0), front, 6), on(lerp(ribX(0), ribX(AWNING.ribs - 1), a.edge), front, 6)], AWNING.edge, TOK.jade, null)
      }
      const guard = (p: V3) => free(v, p)
      const cap = RAIN.cap[v.frame.x1 - v.frame.x0 > 2000 ? 1 : 0]
      if (!v.over)
        for (const l of lines) {
          const [s0, s1] = stretch(l)
          if (s1 - s0 < 1 || seen >= cap || !shows(v, l)) continue
          const n = Math.max(1, Math.ceil((s1 - s0) / (40 * mmPerU(v, l.land))))
          if (ribbon(v, Array.from({ length: n + 1 }, (_, k) => path(l.land, lerp(s0, s1, k / n))), RAIN.u, TOK.rain, guard)) seen++
        }
      for (const r of ripples) {
        const k = r.i / (RAIN.life - 1)
        // overhead: no ripple on the canopy (it is not drawn), and a floor ripple never in the plinth box
        const ok = v.over ? (p: V3) => !inBox(v.proj(p), v.plinth) && guard(p) : guard
        if (r.awn) {
          if (!v.over) ribbon(v, ring(r.at, lerp(12, 40, k), true).map((p) => on(p[0], p[2], 8)), RAIN.u, TOK.rain, ok)
        } else {
          ribbon(v, ring(r.at, lerp(10, 60, k), false), RAIN.u, TOK.rain, ok)
          ribbon(v, ring(r.at, lerp(20, 90, k), false, r.gap, (Math.PI * 4) / 3, 19), RAIN.u, TOK.rain, ok)
        }
      }
      // a drip leaves the front edge and falls faster each step; it narrows to nothing over its last two
      for (const d of drips) {
        const y = yAt(front) - 12 * d.i * d.i
        const len = RAIN.drip * (d.i >= 8 ? 1 / 3 : d.i >= 7 ? 2 / 3 : 1)
        if (y - len > FLOOR_Y && !v.over) ribbon(v, [[d.x, y, front + 1], [d.x, y - len, front + 1]], RAIN.u, TOK.rain, guard)
      }
    }
    geo.setDrawRange(0, nQuads * 6)
    for (const a of attrs) a.needsUpdate = true
    mesh.visible = nQuads > 0
  }

  return {
    /** §A5: `auto` runs the cycle; a named state holds (the way there plays, or `instant` cuts). Under reduced motion there is no cycle: every call is a cut, and `auto` is CLEAR. */
    set(state: 'auto' | Hold, instant: boolean) {
      if (o.reduced) {
        hold = state === 'auto' ? null : state
        const to = hold ?? 'clear'
        if (phase !== DWELL[to] || tau !== (to === 'rain' ? SEQ.end : 0)) cut(to)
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
    /** §A5: a change that starts while the awning moves cuts it to its end pose. */
    cutAwning() {
      if (!dir) return
      if (dir > 0) outAt ??= landed
      tau = shown = dir > 0 ? SEQ.end : 0
      dir = 0
      pending = true
      if (tau <= 0) {
        sent = ''
        send()
      }
    },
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
        tau = Math.min(SEQ.end, Math.max(0, tau + (dir > 0 ? real : (-real * SEQ.end) / SEQ.fold)))
        if (tau >= SEQ.end && outAt === null) outAt = landed
        if (tau <= 0 || tau >= SEQ.end) dir = 0
        // round 3d: folded away, the canopy is no solid any more: the stage hears of it (the same state, sent again)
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
     * Round 3d (`Anchors.solids`): the canopy's four corners, mm, from the moment rain is coming until it has folded
     * away; null otherwise. Its full reach, whatever step of its sequence it stands at: lettering is to leave its place.
     */
    get canopy(): V3[] | null {
      if (tau <= 0 && phase !== 'RAIN COMING' && phase !== 'RAIN') return null
      const [x0, x1] = [AWNING.x[0] - 10, AWNING.x[1] + 10] // the end ribs' pins stand 7 mm past the rail's ends
      return [[x0, AWNING.y[0], AWNING.z[0]], [x1, AWNING.y[0], AWNING.z[0]], [x1, AWNING.y[1], AWNING.z[1]], [x0, AWNING.y[1], AWNING.z[1]]]
    },
    /** `info().weather` (§A7). `lines`: rain lines on the frame; `ripples`: live on the floor. */
    get info() {
      return {
        state: phase,
        awning: tau / SEQ.end,
        held: hold !== null,
        lines: seen,
        ripples: count(false),
        awningRipples: count(true),
        drips: drips.length,
        fog: fogK,
        /** the fog's shapes (five on a round of drift; three fixed ones in the reduced-motion still) and the pane flashing now (-1: none) */
        fogShapes: o.reduced ? 3 : 5,
        flash: awningPose(shown).flash,
        panes: awningPose(shown).panes,
        /** round 3d: the least distance between two live floor ripples' centres, mm (null: fewer than two); under 180 their outer rings would cross */
        rippleGap: ripples.reduce<number | null>((least, r, i) => ripples.slice(i + 1).reduce<number | null>((m, q) => (r.awn || q.awn ? m : Math.min(m ?? Infinity, Math.hypot(r.at[0] - q.at[0], r.at[2] - q.at[2]))), least), null),
        /** s into the state (the clock stands while the scene is busy or the state is held) */
        t: t / 1000,
        hold,
        awningMoving: dir !== 0,
        /** lines landed since the rain began, and that count when the awning stood out (§A8 test 18) */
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
