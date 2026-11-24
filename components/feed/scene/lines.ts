// Redesign v4, direction 03 amendment 08 §1(e): the bone strokes. The line is no longer an outline (07's ribbons from
// every silhouette and crease edge, their gaps, split hairs and corner passes are gone): MAIN holds six to ten heavy
// strokes, one per mass at most, each laid on its mass along one edge. A stroke is pressed blunt at its start, swells
// to a belly of 8 to 14u between 40 and 70% of its length, never runs under 3u but in its last 30u, and ends in a taper
// or a three-slit tail; at its one corner, a knuckle 1.3 x its width. Drawn as a ribbon on the frame. Static: a stroke
// is its seed and the lens; nothing here moves in a held frame.
import * as THREE from 'three'

import { STEP_MS } from './marks'
import { SS } from './shaders'

/** §3 Arrive: when a group takes its laps and loads, ms (0: what frame 0 has, 1 the deck, 2 single and tea set, 3 crate); its bone strokes begin a step later. */
export const GROUP_AT = [-1e6, 300, 600, 900] as const
/** A stroke is drawn along its own path in this many steps of 1/24 s. */
export const DRAW_STEPS = 4

/** A bone stroke as its builder says it: world points along it (mm), on its mass. `wide`: its belly, u; `peak`: where (share of its length); `tail`: 0 a taper, 3 a three-slit tail, 4 (direction 04 amendment 01 §5) its last third runs dry in gaps of bare ground; `knuckle`: the index of its corner point. */
export type Bone = { name: string; group: number; pts: [number, number, number][]; wide: number; peak: number; tail: 0 | 3 | 4; seed: number; knuckle?: number }

/** A stroke on the frame: its points (CSS px and view depth, m). */
export type Chain = {
  name: string
  group: number
  pts: number[]
  /** u */
  length: number
  wide: number
  peak: number
  tail: number
  seed: number
  /** u along it to its corner; -1: none */
  knuckle: number
}

export type LineView = {
  /** a world point on the frame: CSS px and view depth (m); null behind the lens */
  proj: (v: THREE.Vector3) => { x: number; y: number; d: number } | null
  /** CSS px per u */
  u: number
}

/** The bone strokes under this lens. A stroke with a point behind the lens, or under 60u long on the frame, is not drawn. */
export function bonesOf(list: Bone[], view: LineView): Chain[] {
  const out: Chain[] = []
  const v = new THREE.Vector3()
  for (const b of list) {
    const pts: number[] = []
    let [length, knuckle, ok] = [0, -1, true]
    b.pts.forEach((p, i) => {
      // no step over 60 mm: depth is not linear along a long edge on the frame
      const from = i ? b.pts[i - 1] : p
      const parts = i ? Math.max(1, Math.ceil(Math.hypot(p[0] - from[0], p[1] - from[1], p[2] - from[2]) / 60)) : 1
      for (let k = 1; k <= parts; k++) {
        const q = view.proj(v.set(from[0] + ((p[0] - from[0]) * k) / parts, from[1] + ((p[1] - from[1]) * k) / parts, from[2] + ((p[2] - from[2]) * k) / parts))
        if (!q) return void (ok = false)
        if (pts.length) length += Math.hypot(q.x - pts[pts.length - 3], q.y - pts[pts.length - 2]) / view.u
        pts.push(q.x, q.y, q.d)
      }
      if (i === b.knuckle) knuckle = length
    })
    if (ok && length >= 60) out.push({ name: b.name, group: b.group, pts, length, wide: b.wide, peak: b.peak, tail: b.tail, seed: b.seed, knuckle })
  }
  return out
}

const LINE_VERT = /* glsl */ `
in vec3 aNs;   // the stroke's normal on the frame (unit) and the side of it this vertex stands on
in vec4 aRun;  // u along the stroke, its length, its belly (u), where its belly lies (share)
in vec4 aMore; // u along it to its knuckle (-1: none), its seed, when it begins (ms), 3: a three-slit tail
uniform vec4 uView; // the frame in CSS px, CSS px per u, device px per CSS px
out vec4 vRun;
out vec4 vMore;
out vec3 vAt;  // the stroke's middle under this fragment, device px from the bottom-left, and its view depth (m)
out float vAcross;
void main() {
  float reach = 0.7 * aRun.z + 1.5;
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
uniform float uClock; // §3 Arrive: ms into the opening (at rest: far past it)
in vec4 vRun;
in vec4 vMore;
in vec3 vAt;
in float vAcross;
out vec4 oLine;
void main() {
  float len = vRun.y;
  float s = vRun.x;
  float t = s / len;
  // §3: a stroke is drawn along its own path in four steps
  float k = clamp(floor((uClock - vMore.z) / ${STEP_MS.toFixed(3)}) + 1.0, 0.0, ${DRAW_STEPS}.0) / ${DRAW_STEPS}.0;
  if (t > k) discard;
  // what stands before the stroke hides it (15 mm of slack: it lies on its own face)
  float before = textureLod(tND, vAt.xy / uRes, 0.0).z; // 0: the floor or a mark, which hide nothing
  if (before > 0.0 && before < vAt.z - 0.015) discard;
  float wmax = vRun.z;
  float left = len - s;
  float tail = min(30.0, 0.25 * len);
  // set down at three fifths of its belly, widest at the belly, down to half of it (3.4u at least) where the tail begins
  float w = t < vRun.w ? wmax * mix(0.62, 1.0, smoothstep(0.0, vRun.w, t)) : mix(wmax, max(3.4, 0.5 * wmax), smoothstep(vRun.w, 1.0 - tail / len, t));
  // the knuckle at its corner
  if (vMore.x >= 0.0) w *= 1.0 + 0.3 * (1.0 - smoothstep(0.0, wmax, abs(s - vMore.x)));
  float a = abs(vAcross);
  // pressed blunt: its start is a flat round cap
  if (s < 0.3 * w) { vec2 e = vec2(a / (0.5 * w), (0.3 * w - s) / (0.3 * w)); if (dot(e, e) > 1.0) discard; }
  if (vMore.w > 3.5) {
    // amendment 01 §5: the last third runs dry: the brush's seven tracks give out one after another, each in its own gaps
    float dry = clamp((t - 0.64) / 0.36, 0.0, 1.0);
    float lane = floor((vAcross / w + 0.5) * 7.0);
    float hold = fract(sin((lane + 1.0) * 12.9898 + vMore.y) * 43758.5453);
    if (dry * 1.25 > hold * (0.7 + 0.3 * sin(s / 6.0 + lane * 2.3 + vMore.y)) + 0.08) discard;
  } else if (left < tail) {
    float h = 1.0 - left / tail;
    if (vMore.w > 2.5) {
      // the brush splays: it holds its width and three slits open through its end
      float c0 = -0.24 * w + 0.5 * sin(vMore.y * 7.0);
      if (abs(vAcross - c0) < 0.085 * w * h || abs(vAcross - 0.03 * w) < 0.06 * w * max(0.0, h - 0.25) || abs(vAcross - 0.27 * w) < 0.075 * w * max(0.0, h - 0.1)) discard;
    } else w *= left / tail;
  }
  if (a > 0.5 * w) discard;
  oLine = vec4(1.0, 1.0, 0.0, 1.0);
}`

/** The ribbons of the bone strokes, one mesh; `set` lays them anew. `shared`: the print pass's normal-and-depth buffer and frame size. */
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
    /** §3 Arrive: ms into the opening; null: at rest, every stroke whole. */
    clock(ms: number | null) {
      material.uniforms.uClock.value = ms ?? 1e9
    },
    /** `w`, `h`: the frame, CSS px; `u`: CSS px per u; `dpr`: device px per CSS px. */
    set(chains: Chain[], w: number, h: number, u: number, dpr: number) {
      material.uniforms.uView.value.set(w, h, u, dpr)
      const [P, N, R, M, I]: number[][] = [[], [], [], [], []]
      count = chains.length
      for (const c of chains) {
        const n = c.pts.length / 3
        const cum = [0]
        for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(c.pts[i * 3] - c.pts[i * 3 - 3], c.pts[i * 3 + 1] - c.pts[i * 3 - 2]) / u)
        const at = (s: number): [number, number, number] => {
          let i = 1
          while (i < n - 1 && cum[i] < s) i++
          const k = Math.min(1, Math.max(0, (s - cum[i - 1]) / Math.max(cum[i] - cum[i - 1], 1e-6)))
          return [c.pts[i * 3 - 3] + (c.pts[i * 3] - c.pts[i * 3 - 3]) * k, c.pts[i * 3 - 2] + (c.pts[i * 3 + 1] - c.pts[i * 3 - 2]) * k, c.pts[i * 3 - 1] + (c.pts[i * 3 + 2] - c.pts[i * 3 - 1]) * k]
        }
        // no step over 5u, and the hand wanders: the stroke's middle sways 1 to 2u off its path at 80 and 190u
        const count = Math.ceil(c.length / 5)
        const steps = Array.from({ length: count + 1 }, (_, i) => (c.length * i) / count)
        const raw = steps.map(at)
        const pts = raw.map((p, i): [number, number, number] => {
          const [a, b] = [raw[Math.max(0, i - 1)], raw[Math.min(raw.length - 1, i + 1)]]
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
          // (direction 04 §1: its four strokes, group 0, are straight where the geometry is straight: no sway)
          const sway = c.group === 0 ? 0 : (1.3 * Math.sin(steps[i] / 30 + c.seed) + 0.7 * Math.sin(steps[i] / 13 + 2.1 * c.seed)) * u
          return [p[0] - ((b[1] - a[1]) / l) * sway, p[1] + ((b[0] - a[0]) / l) * sway, p[2]]
        })
        const base = P.length / 3
        const start = GROUP_AT[c.group] + STEP_MS
        pts.forEach((p, i) => {
          const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]]
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
          for (const side of [-1, 1]) {
            P.push(p[0], p[1], p[2])
            N.push(-(b[1] - a[1]) / l, (b[0] - a[0]) / l, side)
            R.push(steps[i], c.length, c.wide, c.peak)
            M.push(c.knuckle, c.seed, start, c.tail)
          }
          if (i) I.push(base + i * 2 - 2, base + i * 2 - 1, base + i * 2, base + i * 2 - 1, base + i * 2 + 1, base + i * 2)
        })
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
