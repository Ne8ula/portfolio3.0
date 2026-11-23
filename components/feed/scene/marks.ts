// Redesign v4, direction 02 amendment 01 §A3: the marks a change of shot throws. Two draw calls in the aux pass and
// no target of their own: one instanced buffer for the loose marks (motes, flecks, specks, leaves; 256 live at most)
// and one buffer of flat quads for the lines (ribbons, echoes, rings, bands). Flat token colour, no alpha. Marks live
// on the frame, in block points (x from the block's left, y from the frame's top), and step 24 times a second.
import * as THREE from 'three'

import type { Rgb } from './inks'
import type { V3 } from './kit'

export const STEP_MS = 1000 / 24
export const MAX_DOTS = 256
const MAX_QUADS = 6000
/** §A3: no loose mark under 6u. */
const MIN_U = 6
/** The part id the marks write: the ink print pass prints such a pixel flat, with no line and no glaze. */
export const MARK_ID = -4096

export type P2 = [number, number]
export type Pen = {
  /** the frame's edges in block points */
  frame: { x0: number; x1: number; h: number }
  /** a point in the world, where it stands in the frame now */
  proj(p: V3): P2
  /** one loose mark, `w` x `h` u about (x, y), turned `rot` rad; a leaf is a pointed lens along its width */
  dot(x: number, y: number, w: number, h: number, rot: number, col: Rgb, leaf?: boolean): void
  quad(a: P2, b: P2, c: P2, d: P2, col: Rgb): void
  /** a polyline `width` u wide; `keep` trims every segment about its middle (1: whole) */
  line(points: P2[], width: number, col: Rgb, opts?: { closed?: boolean; keep?: number }): void
  /** a circle on the frame: `sweep` rad of it from angle `from` */
  ring(c: P2, r: number, width: number, col: Rgb, from?: number, sweep?: number): void
  /** the band between two polylines of equal length */
  strip(inner: P2[], outer: P2[], col: Rgb): void
}
/** One device's marks: `run` draws step `i` (0 .. steps - 1) of them, counted from `at` (ms, the page's clock). */
export type Fx = { at: number; steps: number; run(i: number, pen: Pen): void }

/** §A3: a mark shrinks to nothing over its last two steps: the share of its size it keeps on step `i` of `n`. */
export const fade = (i: number, n: number) => (i >= n - 1 ? 1 / 3 : i >= n - 2 ? 2 / 3 : 1)
/** A fixed sequence per seed: the same marks on every run. */
export const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const OUT = /* glsl */ `
precision highp float;
layout(location = 0) out highp vec4 oND;
layout(location = 1) out highp vec4 oCol;
layout(location = 2) out highp vec4 oFlag; // the brush flags' buffer (amendment 07): a mark has none
in vec3 vCol;`
const PLACE = /* glsl */ `gl_Position = vec4((p.x - uFrame.x) / (uFrame.y - uFrame.x) * 2.0 - 1.0, 1.0 - 2.0 * p.y / uFrame.z, 0.0, 1.0);`
const WRITE = /* glsl */ `
  oND = vec4(0.0, 0.0, 0.0, ${MARK_ID}.0);
  oCol = vec4(vCol, 2.0 / 255.0);
  oFlag = vec4(0.0);`

export function createMarks(scene: THREE.Scene) {
  const uFrame = { value: new THREE.Vector4(0, 1776, 1080, 0) }
  const material = (vertexShader: string, fragmentShader: string) =>
    new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: { uFrame }, depthTest: false, depthWrite: false, side: THREE.DoubleSide })
  const place = (m: THREE.Mesh, order: number) => {
    m.frustumCulled = false
    m.renderOrder = order // after the scene: the marks stand on the frame
    m.layers.set(2) // drawn in the aux pass, in no shadow pass
    m.userData.id = -1
    m.visible = false
    scene.add(m)
  }

  // the loose marks: one instanced quad
  const box = new Float32Array(MAX_DOTS * 4)
  const look = new Float32Array(MAX_DOTS * 2)
  const tint = new Float32Array(MAX_DOTS * 3)
  const dotGeo = new THREE.InstancedBufferGeometry()
  dotGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3))
  const dotAttrs = [new THREE.InstancedBufferAttribute(box, 4), new THREE.InstancedBufferAttribute(look, 2), new THREE.InstancedBufferAttribute(tint, 3)]
  dotAttrs.forEach((a, i) => dotGeo.setAttribute(['aBox', 'aLook', 'aCol'][i], a.setUsage(THREE.DynamicDrawUsage)))
  dotGeo.instanceCount = 0
  const dots = new THREE.Mesh(
    dotGeo,
    material(
      /* glsl */ `
uniform vec4 uFrame;
in vec4 aBox;
in vec2 aLook;
in vec3 aCol;
out vec2 vQ;
out vec3 vCol;
out float vLeaf;
void main() {
  float c = cos(aLook.x);
  float s = sin(aLook.x);
  vec2 q = position.xy * aBox.zw;
  vec2 p = aBox.xy + vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  vQ = position.xy;
  vCol = aCol;
  vLeaf = aLook.y;
  ${PLACE}
}`,
      /* glsl */ `${OUT}
in vec2 vQ;
in float vLeaf;
void main() {
  // a leaf: a pointed lens, widest a third of the way along
  float t = vQ.x + 0.5;
  if (vLeaf > 0.5 && abs(vQ.y) > 0.5 * pow(4.0 * t * (1.0 - t), 0.8) * (1.15 - 0.5 * t)) discard;
  ${WRITE}
}`,
    ),
  )
  place(dots, 1001)

  // the lines: flat quads
  const pos = new Float32Array(MAX_QUADS * 18)
  const col = new Float32Array(MAX_QUADS * 18)
  const lineGeo = new THREE.BufferGeometry()
  const lineAttrs = [new THREE.BufferAttribute(pos, 3), new THREE.BufferAttribute(col, 3)]
  lineAttrs.forEach((a, i) => lineGeo.setAttribute(['position', 'aCol'][i], a.setUsage(THREE.DynamicDrawUsage)))
  lineGeo.setDrawRange(0, 0)
  const lines = new THREE.Mesh(
    lineGeo,
    material(
      /* glsl */ `
uniform vec4 uFrame;
in vec3 aCol;
out vec3 vCol;
void main() {
  vec2 p = position.xy;
  vCol = aCol;
  ${PLACE}
}`,
      /* glsl */ `${OUT}
void main() {
  ${WRITE}
}`,
    ),
  )
  place(lines, 1000)

  let list: (Fx & { last: number })[] = []
  let [nDots, nQuads] = [0, 0]
  /** the smallest side of any loose mark on the frame, u (§A8 test 8) */
  let least = Infinity
  let stale = false
  let shown = true
  let project: (p: V3) => P2 = () => [0, 0]

  const quad: Pen['quad'] = (a, b, c, d, rgb) => {
    if (nQuads >= MAX_QUADS) return
    const o = nQuads++ * 18
    ;[a, b, c, a, c, d].forEach((p, i) => {
      pos[o + i * 3] = p[0]
      pos[o + i * 3 + 1] = p[1]
      col.set(rgb, o + i * 3)
    })
  }
  const pen: Pen = {
    frame: { x0: 0, x1: 1776, h: 1080 },
    proj: (p) => project(p),
    dot(x, y, w, h, rot, rgb, leaf) {
      if (nDots >= MAX_DOTS || Math.min(w, h) < MIN_U) return
      least = Math.min(least, w, h)
      box.set([x, y, w, h], nDots * 4)
      look.set([rot, leaf ? 1 : 0], nDots * 2)
      tint.set(rgb, nDots * 3)
      nDots++
    },
    quad,
    line(points, width, rgb, opts) {
      const keep = opts?.keep ?? 1
      const n = points.length - (opts?.closed ? 0 : 1)
      for (let i = 0; i < n; i++) {
        let [a, b] = [points[i], points[(i + 1) % points.length]]
        const len = Math.hypot(b[0] - a[0], b[1] - a[1])
        if (len < 1e-3) continue
        const [dx, dy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]
        // trimmed about its middle, or let out half a width so the corners close
        const cut = keep < 1 ? (len * (1 - keep)) / 2 : -width / 2
        a = [a[0] + dx * cut, a[1] + dy * cut]
        b = [b[0] - dx * cut, b[1] - dy * cut]
        const [nx, ny] = [(-dy * width) / 2, (dx * width) / 2]
        quad([a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny], rgb)
      }
    },
    ring(c, r, width, rgb, from = 0, sweep = Math.PI * 2) {
      if (r <= width) return
      const n = Math.min(160, Math.max(8, Math.ceil((r * Math.abs(sweep)) / 16)))
      const at = (k: number, rr: number): P2 => [c[0] + rr * Math.cos(from + (sweep * k) / n), c[1] + rr * Math.sin(from + (sweep * k) / n)]
      for (let k = 0; k < n; k++) quad(at(k, r - width / 2), at(k + 1, r - width / 2), at(k + 1, r + width / 2), at(k, r + width / 2), rgb)
    },
    strip(inner, outer, rgb) {
      for (let k = 0; k + 1 < inner.length; k++) quad(inner[k], inner[k + 1], outer[k + 1], outer[k], rgb)
    },
  }

  const show = () => {
    dots.visible = shown && nDots > 0
    lines.visible = shown && nQuads > 0
  }
  const empty = () => {
    nDots = nQuads = 0
    dotGeo.instanceCount = 0
    lineGeo.setDrawRange(0, 0)
    show()
  }

  return {
    /** Start marks; an `at` in the future waits. */
    add(fx: Fx[]) {
      for (const f of fx) list.push({ ...f, last: -1 })
      stale = true
    },
    /** Take every mark off the frame at once (a skip, a new change). True if there were any. */
    clear() {
      const had = list.length > 0 || nDots + nQuads > 0
      list = []
      stale = false
      empty()
      return had
    },
    /**
     * Step the marks to `now`; true when the frame changed (it is then drawn again). `frame` is the frame's edges in
     * block points and `proj` the lens as it stands.
     */
    step(now: number, frame: Pen['frame'], proj: (p: V3) => P2) {
      const index = (f: Fx) => Math.floor((now - f.at) / STEP_MS)
      const before = list.length
      list = list.filter((f) => index(f) < f.steps)
      if (!stale && list.length === before && list.every((f) => Math.max(-1, index(f)) === f.last)) return false
      stale = false
      pen.frame = frame
      project = proj
      uFrame.value.set(frame.x0, frame.x1, frame.h, 0)
      nDots = nQuads = 0
      least = Infinity
      for (const f of list) {
        f.last = Math.max(-1, index(f))
        if (f.last >= 0) f.run(f.last, pen)
      }
      dotGeo.instanceCount = nDots
      lineGeo.setDrawRange(0, nQuads * 6)
      for (const a of [...dotAttrs, ...lineAttrs]) a.needsUpdate = true
      show()
      return true
    },
    /** `?fx=0` and the Reach measure: the marks are stepped but not drawn. */
    setShown(on: boolean) {
      shown = on
      show()
    },
    get shown() {
      return shown
    },
    /** loose marks on the frame now (`info().particles`) */
    get dots() {
      return shown ? nDots : 0
    },
    /** the smallest side of a loose mark on the frame, u; null when there is none */
    get least() {
      return shown && nDots ? least : null
    },
    get quads() {
      return shown ? nQuads : 0
    },
    /** marks are on the frame or waiting */
    get live() {
      return list.length > 0
    },
    /** draw calls the marks cost in the frame as it stands */
    get calls() {
      return (dots.visible ? 1 : 0) + (lines.visible ? 1 : 0)
    },
  }
}
export type Marks = ReturnType<typeof createMarks>
