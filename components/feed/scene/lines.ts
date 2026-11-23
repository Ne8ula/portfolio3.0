// Redesign v4, direction 03 amendment 07 §1(a): the brush line. Every inked part's silhouette and crease edges under
// the lens are found on its mesh (true to the geometry), chained into strokes, laid out in runs (a blunt entry, a belly
// between 55% and 75%, a taper or split hairs at the end, gaps between runs, a run past half the corners) and drawn as
// ribbons on the frame. Static: a run is its object's seed and the lens; nothing here moves in a held frame.
import * as THREE from 'three'

import type { BrushTag } from './kit'
import { STEP_MS } from './marks'
import { SS } from './shaders'

/** §4 Arrive: when a group's lines begin, ms (0: what first paint has, 1 table and player, 2 single and tea set, 3 crate). */
export const GROUP_AT = [-1e6, 300, 600, 900] as const
/** A run is drawn in this many steps of 1/24 s; its group's runs begin over three steps, nearest the lantern first. */
export const DRAW_STEPS = 4
const COS_CREASE = Math.cos((30 * Math.PI) / 180)
const COS_TURN = Math.cos((50 * Math.PI) / 180)

type Topo = { pos: Float32Array; edges: Int32Array; normals: Float32Array; dims: [number, number, number] }
const topos = new WeakMap<THREE.BufferGeometry, Topo>()

/** A mesh's welded edges: for each, its two ends and the one or two faces on it (coplanar pairs dropped). */
function topoOf(geo: THREE.BufferGeometry): Topo {
  const hit = topos.get(geo)
  if (hit) return hit
  const attr = geo.getAttribute('position')
  const index = geo.getIndex()
  const weld = new Map<string, number>()
  const pos: number[] = []
  const ids = new Int32Array(attr.count)
  for (let i = 0; i < attr.count; i++) {
    const key = `${Math.round(attr.getX(i) * 50)}|${Math.round(attr.getY(i) * 50)}|${Math.round(attr.getZ(i) * 50)}`
    let id = weld.get(key)
    if (id === undefined) {
      id = pos.length / 3
      weld.set(key, id)
      pos.push(attr.getX(i), attr.getY(i), attr.getZ(i))
    }
    ids[i] = id
  }
  const n = index ? index.count : attr.count
  const at = (k: number) => ids[index ? index.getX(k) : k]
  const V = pos.length / 3
  const normals: number[] = []
  const byEdge = new Map<number, [number, number, number, number]>()
  for (let k = 0; k + 2 < n; k += 3) {
    const [a, b, c] = [at(k), at(k + 1), at(k + 2)]
    if (a === b || b === c || a === c) continue
    const [ux, uy, uz] = [pos[b * 3] - pos[a * 3], pos[b * 3 + 1] - pos[a * 3 + 1], pos[b * 3 + 2] - pos[a * 3 + 2]]
    const [vx, vy, vz] = [pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2]]
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const len = Math.hypot(nx, ny, nz)
    if (len < 1e-9) continue
    const f = normals.length / 3
    normals.push(nx / len, ny / len, nz / len)
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const key = Math.min(p, q) * V + Math.max(p, q)
      const e = byEdge.get(key)
      if (!e) byEdge.set(key, [p, q, f, -1])
      else if (e[3] < 0) e[3] = f
    }
  }
  const edges: number[] = []
  for (const e of byEdge.values()) {
    if (e[3] >= 0 && normals[e[2] * 3] * normals[e[3] * 3] + normals[e[2] * 3 + 1] * normals[e[3] * 3 + 1] + normals[e[2] * 3 + 2] * normals[e[3] * 3 + 2] > 0.9995) continue
    edges.push(...e)
  }
  geo.computeBoundingBox()
  const s = geo.boundingBox!.getSize(new THREE.Vector3())
  const topo: Topo = { pos: Float32Array.from(pos), edges: Int32Array.from(edges), normals: Float32Array.from(normals), dims: [s.x, s.y, s.z].sort((a, b) => a - b) as [number, number, number] }
  topos.set(geo, topo)
  return topo
}

/** A stroke on the frame: its points (CSS px and view depth, m), which way its edge looks (-1 lit, 0, 1 shade), its runs. */
export type Chain = {
  name: string
  tag: BrushTag
  /** 0 a silhouette, 1 a crease */
  kind: number
  cls: number
  pts: number[]
  closed: boolean
  /** each end stands at a corner or a junction */
  corner: [boolean, boolean]
  length: number
  /** the widest a run on it may be, u */
  cap: number
  runs: Run[]
}
export type Run = { from: number; to: number; wmax: number; peak: number; hairs: number; seed: number; drawn: boolean; batch: number }

const mulberry = (seed: number) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const hashOf = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7)

export type LineView = {
  /** a world point on the frame: CSS px and view depth (m); null behind the lens */
  proj: (v: THREE.Vector3) => { x: number; y: number; d: number } | null
  cam: THREE.Vector3
  /** the light on the frame, CSS px */
  key: [number, number]
  /** CSS px per u, and the focal length in u */
  u: number
  f: number
}

/** The strokes of the tagged meshes under this lens. */
export function chainsOf(meshes: THREE.Mesh[], view: LineView): Chain[] {
  const out: Chain[] = []
  const inv = new THREE.Matrix4()
  const camL = new THREE.Vector3()
  const v = new THREE.Vector3()
  meshes.forEach((mesh, mi) => {
    const tag = mesh.userData.brush as BrushTag | undefined
    if (!tag || tag.line === false) return
    for (let o: THREE.Object3D | null = mesh; o; o = o.parent) if (!o.visible) return
    const { pos, edges, normals, dims } = topoOf(mesh.geometry)
    camL.copy(view.cam).applyMatrix4(inv.copy(mesh.matrixWorld).invert())
    const V = pos.length / 3
    const sx = new Float32Array(V).fill(NaN)
    const sy = new Float32Array(V)
    const sd = new Float32Array(V)
    const done = new Uint8Array(V)
    const project = (i: number) => {
      if (done[i]) return !Number.isNaN(sx[i])
      done[i] = 1
      const p = view.proj(v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(mesh.matrixWorld))
      if (!p) return false
      sx[i] = p.x
      sy[i] = p.y
      sd[i] = p.d
      return true
    }
    const front = (f: number, a: number) => normals[f * 3] * (camL.x - pos[a * 3]) + normals[f * 3 + 1] * (camL.y - pos[a * 3 + 1]) + normals[f * 3 + 2] * (camL.z - pos[a * 3 + 2]) > 0
    // the edges the lens sees as an outline or a crease: [a, b, kind, shade]
    const seen: number[][] = []
    const adj = new Map<number, number[]>()
    for (let i = 0; i < edges.length; i += 4) {
      const [a, b, f1, f2] = [edges[i], edges[i + 1], edges[i + 2], edges[i + 3]]
      const d1 = front(f1, a)
      const d2 = f2 < 0 ? !d1 : front(f2, a)
      const kind = d1 !== d2 ? 0 : d1 && normals[f1 * 3] * normals[f2 * 3] + normals[f1 * 3 + 1] * normals[f2 * 3 + 1] + normals[f1 * 3 + 2] * normals[f2 * 3 + 2] < COS_CREASE ? 1 : -1
      if (kind < 0 || !project(a) || !project(b)) continue
      let shade = 0
      if (kind === 0) {
        // outward on the frame: where the two faces' normals point, seen from the edge's middle
        const [mx, my, mz] = [(pos[a * 3] + pos[b * 3]) / 2, (pos[a * 3 + 1] + pos[b * 3 + 1]) / 2, (pos[a * 3 + 2] + pos[b * 3 + 2]) / 2]
        const [nx, ny, nz] = f2 < 0 ? [normals[f1 * 3], normals[f1 * 3 + 1], normals[f1 * 3 + 2]] : [normals[f1 * 3] + normals[f2 * 3], normals[f1 * 3 + 1] + normals[f2 * 3 + 1], normals[f1 * 3 + 2] + normals[f2 * 3 + 2]]
        const p0 = view.proj(v.set(mx, my, mz).applyMatrix4(mesh.matrixWorld))
        const p1 = view.proj(v.set(mx + nx * 10, my + ny * 10, mz + nz * 10).applyMatrix4(mesh.matrixWorld))
        if (p0 && p1) {
          const [ox, oy, ax, ay] = [p1.x - p0.x, p1.y - p0.y, p0.x - view.key[0], p0.y - view.key[1]]
          shade = (ox * ax + oy * ay) / (Math.hypot(ox, oy) * Math.hypot(ax, ay) || 1)
        }
      }
      const e = seen.length
      seen.push([a, b, kind, shade])
      for (const p of [a, b]) {
        const at = adj.get(p)
        if (at) at.push(e)
        else adj.set(p, [e])
      }
    }
    const lenOf = (e: number[]) => Math.hypot(sx[e[1]] - sx[e[0]], sy[e[1]] - sy[e[0]])
    const other = (e: number[], p: number) => (e[0] === p ? e[1] : e[0])
    // a stroke ends at a junction, a free end, or a turn of over 50 degrees between two edges of 2u or more
    const breaks = (p: number) => {
      const es = adj.get(p)!
      if (es.length !== 2) return true
      const [e0, e1] = [seen[es[0]], seen[es[1]]]
      const [q0, q1] = [other(e0, p), other(e1, p)]
      const [ax, ay, bx, by] = [sx[p] - sx[q0], sy[p] - sy[q0], sx[q1] - sx[p], sy[q1] - sy[p]]
      const [la, lb] = [Math.hypot(ax, ay), Math.hypot(bx, by)]
      return la > 2 * view.u && lb > 2 * view.u && (ax * bx + ay * by) / (la * lb) < COS_TURN
    }
    const used = new Uint8Array(seen.length)
    const scale = (d: number) => view.f / (d * 1000) // u per mm at that depth
    const walk = (start: number, first: number, ci: number) => {
      const verts = [start]
      let [p, e, len, shade, crease] = [start, first, 0, 0, 0]
      for (;;) {
        used[e] = 1
        const l = lenOf(seen[e])
        len += l
        shade += seen[e][3] * l
        if (seen[e][2] === 1) crease += l
        p = other(seen[e], p)
        verts.push(p)
        if (p === start || breaks(p)) break
        const next = adj.get(p)!.find((k) => !used[k])
        if (next === undefined) break
        e = next
      }
      if (len < 6 * view.u) return
      const closed = p === start && !breaks(start)
      if (closed) {
        // a loop begins at its leftmost point, whichever way the mesh is turned (the platter turns under it)
        verts.pop()
        const k = verts.reduce((best, q, i) => (sx[q] < sx[verts[best]] ? i : best), 0)
        verts.push(...verts.splice(0, k))
        verts.push(verts[0])
      } else if (sx[verts[0]] > sx[verts[verts.length - 1]]) verts.reverse()
      const mean = shade / len
      const d = sd[verts[verts.length >> 1]]
      const thick = (tag.thick ?? dims[0]) * scale(d)
      const rnd = mulberry(hashOf(tag.name) + mi * 131 + ci * 17)
      const cap = Math.min(7, Math.max(1.2, Math.min((dims[1] * scale(d)) / 8, Math.max(1.5, thick / 3))))
      const length = len / view.u
      const cls = mean > 0.2 ? 1 : mean < -0.2 ? -1 : 0
      // §1(a): an underside or a shade edge carries line all along, in runs of 80 to 420u parted by gaps of 8 to 28u; a
      // crease or an upright side one run over about three fifths of it, a lit edge one run over under a third (from
      // one of its ends: no gap of more than 28u parts two runs anywhere)
      const run = (from: number, to: number): Run => ({ from, to, wmax: Math.min(cap, 5 + 2 * rnd()), peak: 0.55 + 0.2 * rnd(), hairs: rnd() < 0.4 ? (rnd() < 0.3 ? 3 : 2) : 0, seed: rnd(), drawn: true, batch: 0 })
      const runs: Run[] = []
      if (cls > 0) {
        let at = 0
        while (at < length - 6) {
          let to = Math.min(length, at + 80 + rnd() * 340)
          if (length - to < 48) to = length
          runs.push(run(at, to))
          at = to + 8 + rnd() * 20
        }
      } else {
        const part = Math.min(420, length * (cls < 0 ? 0.24 + 0.08 * rnd() : crease > len / 2 ? 0.5 + 0.1 * rnd() : 0.55 + 0.1 * rnd()))
        if (part >= 10) runs.push(rnd() < 0.5 ? run(0, part) : run(length - part, length))
      }
      out.push({
        name: tag.name, tag, kind: crease > len / 2 ? 1 : 0, cls, closed, length, cap, runs,
        pts: verts.flatMap((q) => [sx[q], sy[q], sd[q]]),
        corner: [!closed && adj.get(verts[0])!.length > 1, !closed && adj.get(verts[verts.length - 1])!.length > 1],
      })
    }
    let ci = 0
    for (const [p, es] of adj) if (breaks(p)) for (const e of es) if (!used[e]) walk(p, e, ci++)
    for (let e = 0; e < seen.length; e++) if (!used[e]) walk(seen[e][0], e, ci++)
  })
  // §4: a group's runs begin nearest the lantern first, in three batches
  for (const g of new Set(out.map((c) => c.tag.group))) {
    const runs = out.filter((c) => c.tag.group === g).flatMap((c) => c.runs.map((r) => ({ r, d: Math.hypot(c.pts[0] - view.key[0], c.pts[1] - view.key[1]) + r.from * view.u })))
    runs.sort((a, b) => a.d - b.d).forEach((x, i) => (x.r.batch = Math.floor((3 * i) / runs.length)))
  }
  return out
}

const LINE_VERT = /* glsl */ `
in vec3 aNs;   // the edge's normal on the frame (unit) and the side of it this vertex stands on
in vec4 aRun;  // u along the run, the run's length, its widest (u), where it is widest (share)
in vec4 aMore; // hairs at its end, its seed, when it begins (ms), 1: its ink is ink by night
uniform vec4 uView; // the frame in CSS px, CSS px per u, device px per CSS px
out vec4 vRun;
out vec4 vMore;
out vec3 vAt;  // the edge under this fragment, device px from the bottom-left, and its view depth (m)
out float vAcross;
void main() {
  float reach = 0.5 * aRun.z + 1.5;
  vec2 p = position.xy + aNs.xy * aNs.z * reach * uView.z;
  vRun = aRun;
  vMore = aMore;
  vAcross = aNs.z * reach;
  vAt = vec3(position.x * uView.w, (uView.y - position.y) * uView.w, position.z);
  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
}`
const LINE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tND;
uniform vec2 uRes;    // the frame, device px
uniform float uClock; // §4 Arrive: ms into the opening (at rest: far past it)
in vec4 vRun;
in vec4 vMore;
in vec3 vAt;
in float vAcross;
out vec4 oLine;
void main() {
  float len = vRun.y;
  float s = vRun.x;
  float t = s / len;
  // §4: a run is drawn along its own path in four steps
  float k = clamp(floor((uClock - vMore.z) / ${STEP_MS.toFixed(3)}) + 1.0, 0.0, ${DRAW_STEPS}.0) / ${DRAW_STEPS}.0;
  if (t > k) discard;
  // what stands before the edge hides it (15 mm of slack: the edge lies on its own faces)
  float before = textureLod(tND, vAt.xy / uRes, 0.0).z; // 0: the floor or a mark, which hide nothing
  if (before > 0.0 && before < vAt.z - 0.015) discard;
  float wmax = vRun.z;
  float wmin = min(1.5, 0.5 * wmax);
  float left = len - s;
  // the taper: the last 24u or more (a short run: its last two fifths), to nothing; or two or three hairs over 20 to 40u
  float tail = len < 60.0 ? 0.4 * len : max(24.0, 0.1 * len);
  float tEnd = 1.0 - tail / len;
  // blunt at its start (set down at 40% of its belly), widest at the peak, down to its least where the taper begins
  float w = t < vRun.w ? wmax * mix(0.4, 1.0, smoothstep(0.0, vRun.w, t)) : mix(wmax, wmin, smoothstep(vRun.w, tEnd, t));
  float hairs = wmax >= 4.0 && len > 90.0 ? vMore.x : 0.0;
  float a = abs(vAcross);
  if (hairs > 0.5) {
    float reach = 20.0 + 20.0 * vMore.y;
    float h = clamp(1.0 - left / reach, 0.0, 1.0);
    // the brush splays: the line holds 4.2u (5.4u for three hairs) and one or two slits open through its end
    float splay = hairs > 2.5 ? 5.4 : 4.2;
    w = left < tail + reach ? max(w, mix(w, splay, h)) : w;
    if (left < reach) {
      w = splay;
      float slit = 0.2 * h * splay;
      float c = hairs > 2.5 ? splay / 6.0 : 0.0;
      if (abs(a - c) < slit) discard;
    }
  } else if (left < tail) w = wmin * left / tail;
  if (a > 0.5 * w) discard;
  oLine = vec4(1.0, vMore.w, 0.0, 1.0);
}`

/** The ribbons of the drawn runs, one mesh; `set` lays them anew. `shared`: the print pass's normal-and-depth buffer and frame size. */
export function createLines(shared: { tND: THREE.IUniform; uRes: THREE.IUniform }) {
  const geo = new THREE.BufferGeometry()
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: LINE_VERT,
    fragmentShader: LINE_FRAG,
    uniforms: { tND: shared.tND, uRes: shared.uRes, uView: { value: new THREE.Vector4(1, 1, 1, 1) }, uClock: { value: 1e9 } },
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NoBlending,
  })
  const mesh = new THREE.Mesh(geo, material)
  mesh.frustumCulled = false
  const scene = new THREE.Scene()
  scene.add(mesh)
  let count = 0
  return {
    scene,
    get runs() {
      return count
    },
    /** §4 Arrive: ms into the opening; null: at rest, every run whole. */
    clock(ms: number | null) {
      material.uniforms.uClock.value = ms ?? 1e9
    },
    /** `w`, `h`: the frame, CSS px; `u`: CSS px per u; `dpr`: device px per CSS px. */
    set(chains: Chain[], w: number, h: number, u: number, dpr: number) {
      material.uniforms.uView.value.set(w, h, u, dpr)
      const [P, N, R, M, I]: number[][] = [[], [], [], [], []]
      count = 0
      for (const c of chains) {
        const n = c.pts.length / 3
        // the chain's length along its points, u
        const cum = [0]
        for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(c.pts[i * 3] - c.pts[i * 3 - 3], c.pts[i * 3 + 1] - c.pts[i * 3 - 2]) / u)
        const at = (s: number): [number, number, number] => {
          // a point `s` u along the chain; before its start or past its end: straight on (a run passes a corner)
          let i = 1
          while (i < n - 1 && cum[i] < s) i++
          const k = (s - cum[i - 1]) / Math.max(cum[i] - cum[i - 1], 1e-6)
          return [c.pts[i * 3 - 3] + (c.pts[i * 3] - c.pts[i * 3 - 3]) * k, c.pts[i * 3 - 2] + (c.pts[i * 3 + 1] - c.pts[i * 3 - 2]) * k, c.pts[i * 3 - 1] + (c.pts[i * 3 + 2] - c.pts[i * 3 - 1]) * Math.min(1, Math.max(0, k))]
        }
        for (const r of c.runs) {
          if (!r.drawn) continue
          count++
          // §1(a): at half the corners or more a run passes the corner by 3 to 10u
          const pass = (end: boolean) => (end && (r.seed * 97) % 1 < 0.85 ? 3 + 7 * ((r.seed * 53) % 1) : 0)
          const from = r.from - (r.from === 0 ? pass(c.corner[0]) : 0)
          const to = r.to + (r.to === c.length ? pass(c.corner[1]) : 0)
          const stops = [from, ...cum.filter((s) => s > from + 0.5 && s < to - 0.5), to]
          // no step over 6u: the ribbon follows a curve
          const steps = stops.flatMap((s, i) => {
            const parts = i ? Math.ceil((s - stops[i - 1]) / 6) : 0
            return i ? Array.from({ length: parts }, (_, j) => stops[i - 1] + ((s - stops[i - 1]) * (j + 1)) / parts) : [s]
          })
          const pts = steps.map(at)
          const base = P.length / 3
          const start = GROUP_AT[c.tag.group] + r.batch * STEP_MS
          pts.forEach((p, i) => {
            const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]]
            const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
            for (const side of [-1, 1]) {
              P.push(p[0], p[1], p[2])
              N.push(-(b[1] - a[1]) / l, (b[0] - a[0]) / l, side)
              R.push(steps[i] - from, to - from, r.wmax, r.peak)
              M.push(r.hairs, r.seed, start, c.tag.pale ? 1 : 0)
            }
            if (i) I.push(base + i * 2 - 2, base + i * 2 - 1, base + i * 2, base + i * 2 - 1, base + i * 2 + 1, base + i * 2)
          })
        }
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
      geo.setAttribute('aNs', new THREE.Float32BufferAttribute(N, 3))
      geo.setAttribute('aRun', new THREE.Float32BufferAttribute(R, 4))
      geo.setAttribute('aMore', new THREE.Float32BufferAttribute(M, 4))
      geo.setIndex(I)
    },
    dispose() {
      geo.dispose()
      material.dispose()
    },
  }
}
export const LINE_SS = SS
