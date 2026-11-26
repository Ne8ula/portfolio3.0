// Redesign v4, direction 04 amendment 12 section 3 (owner direction 18: "For the awning, take a look at this cloth physics and try to add it (it doesnt
// have be text/typography, it can just be lines or whatever you feel fits best)"; his answer 4B: the line pattern bending across the cloth), run 27.
// The awning's roof is one sheet held along its back edge and at the four pole heads, its valance a strip sewn to the eave with a free hem; 22 lines run
// the roof's length and 3 follow the hem. The page he names is a Verlet sheet (a grid of points, six pegs, a sine breeze, distance constraints solved
// six times a frame on the CPU, a glyph in every cell); here the sheet's shape is one function of place and clock in the vertex stage, worked for the
// cloth and for its lines alike, so a line never leaves the cloth and nothing is written per frame. Still, it already sags (roof.ts clothSag).
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

import { FAM_DRY, RIM, lumOf } from './inks'
import type { Ink, Rgb } from './inks'
import type { Kit, V3 } from './kit'
import { MARK_ID } from './marks'
import { CLOTH, ROOF, clothSag } from './roof'
import type { Roof } from './roof'

/** linked in a new profile in both themes before this file was saved (b9-scene/tools/link27.cjs, run27/link.txt) */
const CLOTH_FN = /* glsl */ `
uniform vec4 uCloth; // the cloth's clock, s; how much it moves, 0..1; where the roof's fill and the valance's stand down to, world mm
in vec3 aM; // how much of the sheet's movement this point takes (0 at the back edge and the pole heads); its share of the ripples (the eave: 1); its scallop's phase
in vec4 aH; // the valance: the way out of its side (x, z), how far down from the seam (0..1); 1 on the valance
// a gust: every 7 and 9 s by turns, 1.2 s long, to 1.8 times
float clothGust(float t) {
  float c = mod(t, 16.0);
  float a = smoothstep(0.0, 0.4, c) * (1.0 - smoothstep(0.7, 1.2, c));
  float b = smoothstep(7.0, 7.4, c) * (1.0 - smoothstep(7.7, 8.2, c));
  return 1.0 + 0.8 * max(a, b);
}
// where a point of the cloth is carried to from its place at rest, mm; slope: the moved sheet's rise along x and z
vec3 clothMove(vec3 p, vec3 m, vec4 h, out vec2 slope) {
  float t = uCloth.x;
  float k = uCloth.y * clothGust(t);
  float a1 = 6.2832 * (p.x / 2400.0 - t / 5.5);
  float a2 = 6.2832 * (p.x - 400.0 * t) / 300.0 + p.z * 0.004;
  float y = k * m.x * (12.5 * sin(a1) + 4.0 * m.y * sin(a2));
  slope = k * m.x * vec2(12.5 * cos(a1) * 6.2832 / 2400.0 + 4.0 * m.y * cos(a2) * 6.2832 / 300.0, 4.0 * m.y * cos(a2) * 0.004);
  float sw = k * 14.0 * h.z * sin(6.2832 * t / 1.3 + m.z);
  return vec3(h.x * sw, y, h.y * sw);
}
`
const clothVertex = (compact: boolean) => /* glsl */ `${CLOTH_FN}${compact ? `
in float aDraft;
uniform vec4 uPattern;
out vec3 vClip;` : ''}
out vec3 vN;
out float vD;
out vec2 vUv;
out float vK;
out float vWy;
out float vCut;
void main() {
  vec2 s;
  vec3 q = position + clothMove(position, aM, aH, s);
  vec3 n = aH.w > 0.5 ? normal : normalize(vec3(normal.x / normal.y - s.x, 1.0, normal.z / normal.y - s.y));
  vWy = (modelMatrix * vec4(q, 1.0)).y;
  vCut = aH.w > 0.5 ? uCloth.w : uCloth.z;
  vN = normalMatrix * n;
  vUv = ${compact ? '(position.xz - uPattern.xy) * uPattern.zw' : 'vec2(0.0)'};
  vK = ${compact ? 'aH.w' : '0.0'};
  vec4 mv = modelViewMatrix * vec4(q, 1.0);
  vD = -mv.z;
  gl_Position = projectionMatrix * mv;${compact ? `
  vClip = gl_Position.xyw;
  vCut += vWy - aDraft;` : ''}
}`
export const CLOTH_VERT = clothVertex(false)
// Family 5 prints its token flat. Its two otherwise unused weight bits
// identify roof ink in the print resolve without changing the depth or ID.
export const ROOF_INK_WEIGHT = 2
export const ROOF_TIP_WEIGHT = 3
const ROOF_HEAD = /* glsl */ `
in vec3 vClip;
uniform vec4 uCloth;
uniform vec2 uFrame;
uniform float uRimReach;
uniform vec3 uThreadTint;
uniform sampler2D uWidths;
`
const ROOF_INK = /* glsl */ `
  vec2 screen = (vClip.xy / vClip.z) * uFrame;
  vec2 stepU = vec2(dFdx(screen.x), dFdy(screen.y));
  vec2 across = vec2(dFdx(vUv.y), dFdy(vUv.y)) / stepU;
  float thread = floor(vUv.y);
  float distanceU = abs(fract(vUv.y) - 0.5) / max(length(across), 0.000001);
  vec2 table = vec2((vUv.x + 0.5) / 19.0, (thread + 0.5) / 22.0);
  float widthU = texture(uWidths, table).r * (255.0 / 4.0);
  // The print checks a 0.75u contour and, at night, a 3u sample straight up
  // for its glass rim. Leave both visible as the cut passes the ink. Use one
  // decision across the full yarn section at the resolved pixel column (row
  // for steep yarns), accounting for half its width and the resolve footprint.
  float inside = vWy - vCut;
  vec2 delta = vec2(dFdx(inside), dFdy(inside));
  vec2 slope = delta / stepU;
  vec2 toCenter = 2.0 * floor(gl_FragCoord.xy / 2.0) + 1.0 - gl_FragCoord.xy;
  vec2 sampleStep = vec2(dFdx(vUv.y),dFdy(vUv.y));
  vec2 toStripe = abs(sampleStep.y) >= abs(sampleStep.x)
    ? vec2(toCenter.x, (thread + 0.5 - vUv.y - sampleStep.x * toCenter.x) / sampleStep.y)
    : vec2((thread + 0.5 - vUv.y - sampleStep.y * toCenter.y) / sampleStep.x, toCenter.y);
  float clearance = inside + dot(delta,toStripe);
  float finish = max(0.75 * length(slope), -uRimReach * slope.y) + 1.25 * (abs(delta.x) + abs(delta.y)) + 0.5 * widthU * abs(dot(slope, normalize(across)));
  if (vK < 0.5 && uMir < 0.5 && distanceU <= 0.5 * widthU) {
    if (clearance >= finish) {
      // A flat printed face keeps the sheet's ID, normal and depth. Nearby
      // samples can still find the fold when computing its contour and rim.
      col = uThreadTint;
      fam = 5.0;
      if (uCloth.z > -1e4) {
        // One yarn pitch behind the wipe. Both weights carry the row in
        // the unused travel byte so its interior taps can be counted too.
        wt = clearance - finish <= ${(2 * ROOF.rise / CLOTH.lines.roof).toFixed(6)}
          ? ${ROOF_TIP_WEIGHT}.0 : ${ROOF_INK_WEIGHT}.0;
        tv = (thread + 1.0) / 255.0;
      }
    }
  }`
const lineVertex = (combined: boolean) => /* glsl */ `${CLOTH_FN}
in vec3 aQ;     // the next point along its line, at rest
in float aSide; // which edge of the line, -1 or 1${combined ? '\nin float aEdge;\nin float aDraft;\nout float vEdge;' : ''}
uniform vec4 uLine; // the frame's size of one u (x, y, clip space); the line's width, u; its lift toward the lens, mm
out float vWy;
out float vCut;
void main() {
  vec2 s;
  vec3 a = position + clothMove(position, aM, aH, s);
  vec3 b = aQ + clothMove(aQ, aM, aH, s);
  vWy = (modelMatrix * vec4(a, 1.0)).y;
  vCut = aH.w > 0.5 ? uCloth.w : uCloth.z;
  vec4 va = modelViewMatrix * vec4(a, 1.0);
  va.xyz -= normalize(va.xyz) * uLine.w;
  vec4 ca = projectionMatrix * va;
  vec4 cb = projectionMatrix * (modelViewMatrix * vec4(b, 1.0));
  vec2 d = (cb.xy / cb.w - ca.xy / ca.w) / uLine.xy;
  d = normalize(d + vec2(0.000001, 0.0));
  ca.xy += vec2(-d.y, d.x) * uLine.xy * 0.5 * uLine.z * ${combined ? 'mix(1.0, 3.0, aEdge) * ' : ''}aSide * ca.w;${combined ? '\n  vEdge = aH.w < -0.5 ? -1.0 : aEdge; vCut += vWy - aDraft;' : ''}
  gl_Position = ca;
}`
export const LINE_VERT = lineVertex(false)
const lineFragment = (combined: boolean) => /* glsl */ `
precision highp float;
layout(location = 0) out highp vec4 oND;
layout(location = 1) out highp vec4 oCol;
layout(location = 2) out highp vec4 oFlag; // the brush flags' buffer (amendment 07): a mark has none
uniform float uMir;
uniform vec3 uTint;${combined ? '\nuniform vec3 uEdge;\nuniform vec3 uDraft;\nin float vEdge;' : ''}
in float vWy;
in float vCut;
void main() {
  if (uMir > 0.5 || (vWy < vCut${combined ? ' && vEdge >= 0.0' : ''})) discard;
  oND = vec4(0.0, 0.0, 0.0, ${MARK_ID}.0);
  oCol = vec4(${combined ? '(vWy < vCut ? uDraft : mix(uTint, uEdge, max(0.0, vEdge)))' : 'uTint'}, 2.0 / 255.0);
  oFlag = vec4(0.0);
}`
export const LINE_FRAG = lineFragment(false)

const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const blend = (a: Rgb, b: Rgb, k: number): Rgb => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
/** a line's token carried toward the cloth's until it stands `r`:1 on it (amendment 12 section 3: 1.25 to 1.5:1, quieter than any contour) */
const quiet = (line: Rgb, cloth: Rgb, r: number): Rgb => {
  const on = (c: Rgb) => { const [x, y] = [lumOf(c) + 0.05, lumOf(cloth) + 0.05]; return Math.max(x, y) / Math.min(x, y) }
  let [lo, hi] = [0, 1]
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (on(blend(line, cloth, m)) > r) lo = m; else hi = m }
  return blend(line, cloth, hi)
}
type Pt = { p: V3; m: V3; h: [number, number, number, number]; n: V3 }

export function buildCloth(kit: Kit, roof: Roof, compact = false) {
  const plan = roof.plan
  const top = ROOF.eave + ROOF.band
  const at = (x: number, z: number) => (roof.height(x, z) ?? top) - clothSag(plan, x, z)
  /** a point of the sheet at rest: its place, how much of the movement it takes, its normal */
  const sheetPt = (x: number, z: number): Pt => {
    const w = (z - plan.z[0]) / (plan.z[1] - plan.z[0])
    const [xa, xb, za, zb] = [Math.max(plan.x[0], x - 4), Math.min(plan.x[1], x + 4), Math.max(plan.z[0], z - 4), Math.min(plan.z[1], z + 4)]
    const [hx, hz] = [(at(xb, z) - at(xa, z)) / (xb - xa), (at(x, zb) - at(x, za)) / (zb - za)]
    const l = Math.hypot(hx, 1, hz)
    let weight = Math.min(1, clothSag(plan, x, z) / CLOTH.sag.eave)
    if (compact) {
      // A head sits 20 mm inside its corner. Fix the entire cell carrying that
      // support, including every cloth/line vertex inside it, then ease out.
      const dx = Math.min(x - plan.x[0], plan.x[1] - x) * 24 / (plan.x[1] - plan.x[0])
      const dz = Math.min(z - plan.z[0], plan.z[1] - z) * 6 / (plan.z[1] - plan.z[0])
      weight *= Math.min(1, Math.max(0, Math.max(dx, dz) - 1.000001))
    }
    return { p: [x, at(x, z), z], m: [weight, w * w, 0], h: [0, 0, 0, 0], n: [-hx / l, 1 / l, -hz / l] }
  }
  // Nominal height locates each part on the pen's ridge-to-eave wipe. The
  // visible cloth keeps its full sag and wind displacement throughout.
  const draftHeight = (q: Pt) => q.p[1] + clothSag(plan, q.p[0], q.p[2]) - (q.h[3] > 0.5 ? ROOF.band : 0)
  const geoOf = (pts: Pt[], index: number[]) => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((q) => q.p), 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pts.flatMap((q) => q.n), 3))
    g.setAttribute('aM', new THREE.Float32BufferAttribute(pts.flatMap((q) => q.m), 3))
    g.setAttribute('aH', new THREE.Float32BufferAttribute(pts.flatMap((q) => q.h), 4))
    if (compact) g.setAttribute('aDraft', new THREE.Float32BufferAttribute(pts.map(draftHeight), 1))
    g.setIndex(index)
    return g
  }
  const grid = (nx: number, nz: number) => {
    const index: number[] = []
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; index.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2) }
    return index
  }
  // the roof: one sheet
  const [nx, nz] = compact ? [24, 6] : CLOTH.grid
  const sheet: Pt[] = []
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) sheet.push(sheetPt(lerp(plan.x[0], plan.x[1], i / nx), lerp(plan.z[0], plan.z[1], j / nz)))
  const draft = compact ? sheet.map(draftHeight) : []
  // the valance: a strip a side (far, right, near, left), sewn to the sheet's edge, a swag a bay; `v`: how far down from the seam
  const corner = [[plan.x[0], plan.z[0]], [plan.x[1], plan.z[0]], [plan.x[1], plan.z[1]], [plan.x[0], plan.z[1]]]
  const out = [[0, -1], [1, 0], [0, 1], [-1, 0]]
  const hang = (s: number, a: number, v: number): Pt => {
    const [c, d] = [corner[s], corner[(s + 1) % 4]]
    const len = Math.hypot(d[0] - c[0], d[1] - c[1])
    const bays = Math.max(1, Math.round(len / ROOF.bay))
    const e = sheetPt(lerp(c[0], d[0], a), lerp(c[1], d[1], a))
    const drop = ROOF.hem + ROOF.swag * Math.abs(Math.sin(Math.PI * a * bays))
    return { p: [e.p[0], e.p[1] - drop * v, e.p[2]], m: [e.m[0], e.m[1], a * bays * 2.4 + s * 1.7], h: [out[s][0], out[s][1], v, 1], n: [out[s][0], 0, out[s][1]] }
  }
  const along = (s: number) => compact ? (s % 2 ? 8 : 24) : (s % 2 ? 16 : CLOTH.seg)
  const depth = compact ? 1 : CLOTH.valance
  const strips = [0, 1, 2, 3].map((s) => {
    const pts: Pt[] = []
    for (let j = 0; j <= depth; j++) for (let i = 0; i <= along(s); i++) pts.push(hang(s, i / along(s), j / depth))
    return geoOf(pts, grid(along(s), depth))
  })
  const uCloth = { value: new THREE.Vector4(0, 0, -1e5, -1e5) }
  const uFrame = { value: new THREE.Vector2() }
  const uRimReach = { value: kit.look?.theme === 'dark' ? 3 : 0 }
  const uThreadTint = { value: new THREE.Vector3() }
  const uPattern = { value: new THREE.Vector4(plan.x[0], plan.z[0], 18 / (plan.x[1] - plan.x[0]), CLOTH.lines.roof / (plan.z[1] - plan.z[0])) }
  const uWidths: THREE.IUniform<THREE.DataTexture | null> = { value: null }
  const tone: Ink = { ...kit.ink.TOP_SHADE, fam: FAM_DRY }
  const was = kit.rim.value
  kit.rim.value = RIM.wash
  const part = (geo: THREE.BufferGeometry) => {
    const m = kit.mesh(geo, tone, [0, 0, 0], { cast: false, side: THREE.DoubleSide })
    // the kit's own fragment with the fill's cut (the build wipes the cloth on from the ridge down)
    const cut = 'if (vWy < vCut) discard;'
    const material = kit.mat(tone, m.userData.id as number, THREE.DoubleSide, compact ? ROOF_INK + cut : cut, new THREE.Vector4(),
      'in float vCut;' + (compact ? ROOF_HEAD : ''), { uCloth, uPattern, uFrame, uThreadTint, uWidths, uRimReach })
    material.vertexShader = clothVertex(compact)
    m.material = material
    m.frustumCulled = false
    m.visible = false
    return m
  }
  const panels = [geoOf(sheet, grid(nx, nz)), ...strips]
  const parts = compact ? [part(mergeGeometries(panels))] : panels.map(part)
  if (compact) for (const geometry of panels) geometry.dispose()
  kit.rim.value = was

  // These sections of the compact sheet thinned below 1.25:1 through the sag
  // at V16 / V32. Vertex widths interpolate back to 1u on the adjoining sections.
  // Each span gives its first segment, last segment and printed width.
  // Five threads still thinned after the 1.25u trial; their thin sections use 1.5u.
  type Fold = readonly [first: number, last: number, width: number]
  const foldSpans: Readonly<Record<number, readonly Fold[]>> = {
    0: [[0, 0, 1.25], [6, 12, 1.5]],
    4: [[2, 5, 1.25], [6, 12, 1.5], [13, 13, 1.25]],
    5: [[0, 0, 1.25], [2, 9, 1.5], [10, 10, 1.25], [12, 14, 1.5], [16, 16, 1.5], [17, 17, 1.25]],
    6: [[2, 2, 1.25], [4, 13, 1.25], [16, 16, 1.25]],
    8: [[3, 14, 1.5], [15, 16, 1.25]],
    9: [[3, 14, 1.5], [15, 15, 1.25], [16, 16, 1.5]],
    10: [[2, 15, 1.25]],
  }
  function threadWidth(thread: number, vertex: number) {
    let width = 1
    if (compact) for (const [first, last, localWidth] of foldSpans[thread] ?? []) {
      if (vertex >= first && vertex <= last + 1) width = Math.max(width, localWidth)
    }
    return width
  }
  // One width sample at each historical ribbon endpoint. Linear filtering
  // retains its taper while the actual displaced sheet supplies depth/coverage.
  if (compact) {
    const data = Uint8Array.from({ length: 19 * CLOTH.lines.roof }, (_, i) => 4 * threadWidth(Math.floor(i / 19), i % 19))
    const texture = new THREE.DataTexture(data, 19, CLOTH.lines.roof, THREE.RedFormat)
    texture.magFilter = texture.minFilter = THREE.LinearFilter
    texture.needsUpdate = true
    uWidths.value = texture
  }

  /** Polylines measured in screen units and moved with their attached cloth vertices. */
  const ribbons = (lines: Pt[][], tint: Rgb, wide: number, edgeFrom = lines.length) => {
    const [pos, nxt, side, aM, aH]: number[][] = [[], [], [], [], []]
    const edgeFlag: number[] = []
    const draft: number[] = []
    for (const [i, l] of lines.entries()) for (let k = 0; k + 1 < l.length; k++) {
      const [a, b] = [l[k], l[k + 1]]
      const on: V3 = [2 * b.p[0] - a.p[0], 2 * b.p[1] - a.p[1], 2 * b.p[2] - a.p[2]]
      for (const [q, to, sd] of [[a, b.p, 1], [a, b.p, -1], [b, on, 1], [a, b.p, -1], [b, on, -1], [b, on, 1]] as [Pt, V3, number][]) {
        pos.push(...q.p); nxt.push(...to); side.push(sd); aM.push(...q.m); aH.push(...q.h)
        if (compact) { edgeFlag.push(i >= edgeFrom ? 1 : 0); draft.push(draftHeight(q)) }
      }
    }
    const geo = new THREE.BufferGeometry()
    if (compact) {
      geo.setAttribute('aEdge', new THREE.Float32BufferAttribute(edgeFlag, 1))
      geo.setAttribute('aDraft', new THREE.Float32BufferAttribute(draft, 1))
    }
    for (const [name, list, n] of [['position', pos, 3], ['aQ', nxt, 3], ['aSide', side, 1], ['aM', aM, 3], ['aH', aH, 4]] as [string, number[], number][]) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, n))
    const uTint = compact ? uThreadTint : { value: new THREE.Vector3(...tint) }
    const uLine = { value: new THREE.Vector4(2 / 1776, 2 / 1080, wide, 6) }
    const material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader: lineVertex(compact), fragmentShader: lineFragment(compact), uniforms: { uCloth, uLine, uTint, uMir: kit.uMir, uEdge: { value: new THREE.Vector3(...kit.ink.WARM.col) }, uDraft: { value: new THREE.Vector3(...kit.ink.JADE.col) } } })
    const mesh = new THREE.Mesh(geo, material)
    mesh.frustumCulled = false
    mesh.layers.set(2) // drawn in the aux pass, in no shadow pass
    mesh.userData.id = -1
    mesh.castShadow = mesh.receiveShadow = false
    mesh.visible = false
    kit.scene.add(mesh)
    return { mesh, geo, material, uTint, uLine, verts: pos.length / 3 }
  }
  // the weave: 22 lines the roof's whole length, evenly from the back edge to the eave, and 3 along the hem, each 1u
  const lines: Pt[][] = []
  if (!compact) for (let i = 0; i < CLOTH.lines.roof; i++) lines.push(Array.from({ length: CLOTH.seg + 1 }, (_, k) => sheetPt(lerp(plan.x[0], plan.x[1], k / CLOTH.seg), lerp(plan.z[0], plan.z[1], (i + 0.5) / CLOTH.lines.roof))))
  for (let i = 0; i < CLOTH.lines.valance; i++) for (let s = 0; s < 4; s++) lines.push(Array.from({ length: along(s) + 1 }, (_, k) => hang(s, k / along(s), 0.3 + 0.25 * i)))
  // amendment 13, U2: the seven rafters a slope (the far one and the near one) were drafted in the cloth: they stay as the weave's cross lines
  const half = (plan.z[1] - plan.z[0]) / 2
  if (CLOTH.rafters) for (const zEdge of [plan.z[0], plan.z[1]]) for (let j = 1; j <= 7; j++) {
    const a = ((plan.x[1] - plan.x[0]) * j) / 8
    const reach = Math.min(half, a, plan.x[1] - plan.x[0] - a) * (zEdge === plan.z[0] ? 1 : -1)
    const cross = compact ? 6 : 12
    lines.push(Array.from({ length: cross + 1 }, (_, k) => {
      const p = sheetPt(plan.x[0] + a, zEdge + (reach * k) / cross)
      if (compact) p.h[3] = -1 // a completed drafting line remains visible across the fill's moving cut
      return p
    }))
  }
  const jade = kit.ink.JADE.col
  const light = kit.look?.theme === 'light'
  const swatch = quiet(light ? kit.ink.INK.col : kit.ink.ROW.col, tone.col, 1.4)
  // The cloth is lit after its swatch is chosen. Match the printed stroke core
  // to that ground in each theme (run29/cloth-opt/weave.txt).
  const rest = compact ? blend([0, 0, 0], swatch, light ? 0.97 : 0.89) : swatch
  uThreadTint.value.set(...rest)
  // the red edge on the hem stands: 3u, drawn on along the hem as the valance drops (it rides the hem, so it is the cloth's and not the rain's buffer's)
  const hem = [0, 1, 2, 3].map((s) => Array.from({ length: along(s) + 1 }, (_, k) => hang(s, k / along(s), 1)))
  // Sew the 3u piping just inside the free edge. The hem itself remains the
  // boundary used by the dry hull and falling drops.
  const piping = compact ? hem.map((line, s) => line.map((_, i) => hang(s, i / along(s), 0.975))) : hem
  const hemVerts = hem.reduce((sum, line) => sum + (line.length - 1) * 6, 0)
  const weave = ribbons(compact ? [...lines, ...piping] : lines, rest, 1, lines.length)
  const edge = compact ? null : ribbons(hem, kit.ink.WARM.col, 3)
  const strokes = edge ? [weave, edge] : [weave]
  const all = [...parts, ...strokes.map(s => s.mesh)]
  const sewn = hem.map((line, s) => [...line, ...line.map((_, i) => hang(s, i / along(s), 0)).reverse()])
  const movedPoint = (q: Pt, t: number, move: number): V3 => {
    const pulse = (age: number) => {
      const smooth = (v: number) => { const a = Math.min(1, Math.max(0, v)); return a * a * (3 - 2 * a) }
      return smooth(age / 0.4) * (1 - smooth((age - 0.7) / 0.5))
    }
    const [x, y, z] = q.p
    const gain = move * (1 + 0.8 * Math.max(pulse(t % 16), pulse(t % 16 - 7)))
    const lift = gain * q.m[0] * (12.5 * Math.sin(6.2832 * (x / 2400 - t / 5.5)) + 4 * q.m[1] * Math.sin(6.2832 * (x - 400 * t) / 300 + z * 0.004))
    const sway = gain * 14 * q.h[2] * Math.sin(6.2832 * t / 1.3 + q.m[2])
    return [x + q.h[0] * sway, y + lift, z + q.h[1] * sway]
  }
  let shapeClock = NaN
  let shapeMove = NaN
  let shape = { eave: [] as V3[][], top: [] as V3[], canopy: [] as V3[] }

  return {
    /** triangles: the cloth's, the lines' */
    tris: { cloth: parts.reduce((n, m) => n + (m.geometry.index?.count ?? 0) / 3, 0), lines: strokes.reduce((n, s) => n + s.verts / 3, 0) },
    draws: { cloth: parts.length, lines: strokes.length },
    // Exact vertex positions on demand for layout and captures. Exclusion during rain
    // uses a conservative swept hull prepared once, without reading back the GPU mesh.
    shape(t: number, move: number) {
      if (t !== shapeClock || move !== shapeMove) {
        const eave = sewn.map(line => line.map(q => movedPoint(q, t, move)))
        const top = sheet.map(q => movedPoint(q, t, move))
        shape = { eave, top, canopy: [...eave.flat(), ...top] }
        shapeClock = t; shapeMove = move
      }
      return shape
    },
    swept: compact ? [...sewn.flat(), ...sheet].flatMap(({ p, m, h }): V3[] => [-1, 1].flatMap(swing => [-1, 1].map((rise): V3 => [
      p[0] + swing * 25.2 * h[0] * h[2], p[1] + rise * 1.8 * m[0] * (12.5 + 4 * m[1]), p[2] + swing * 25.2 * h[1] * h[2],
    ]))) : [],
    hemPoint(s: number, fraction: number, t: number, move: number): V3 {
      const index = Math.max(0, Math.min(along(s), fraction * along(s)))
      const a = movedPoint(hem[s][Math.floor(index)], t, move)
      const b = movedPoint(hem[s][Math.ceil(index)], t, move)
      return [lerp(a[0], b[0], index % 1), lerp(a[1], b[1], index % 1), lerp(a[2], b[2], index % 1)]
    },
    /** the weave's quiet tone and the cloth's (0..1 sRGB): `info().awning` reports their contrast */
    tones: { line: rest, cloth: tone.col },
    /** Does the compact roof already cover this position on the drafting plan? */
    coversDraft(p: V3) {
      const x = nx * (p[0] - plan.x[0]) / (plan.x[1] - plan.x[0])
      const z = nz * (p[2] - plan.z[0]) / (plan.z[1] - plan.z[0])
      const i = Math.min(nx - 1, Math.floor(x)), j = Math.min(nz - 1, Math.floor(z))
      const u = x - i, v = z - j, a = j * (nx + 1) + i
      const x1 = draft[a + 1], z1 = draft[a + nx + 1]
      const height = u + v <= 1
        ? (1 - u - v) * draft[a] + u * x1 + v * z1
        : (u + v - 1) * draft[a + nx + 2] + (1 - v) * x1 + (1 - u) * z1
      return height >= uCloth.value.z
    },
    get shown() { return weave.mesh.visible },
    /** true when it came or went */
    show(on: boolean) { const moved = weave.mesh.visible !== on; for (const m of all) m.visible = on; return moved },
    /** `t`: its clock, s; `k`: how much it moves, 0..1; `roofCut`, `valCut`: the fill's edge, world mm (nothing of the cloth under it); `settle`: 0 the lines as drafted (`jade`), 1 the quiet line; `piping`: the red edge's share drawn on */
    set(t: number, k: number, roofCut: number, valCut: number, settle: number, piping: number) {
      uCloth.value.set(t, k, compact && roofCut <= top ? -1e5 : roofCut, valCut)
      if (!compact) weave.uTint.value.set(...blend(jade, rest, Math.min(1, Math.max(0, settle))))
      const shownHem = Math.round((hemVerts / 6) * Math.min(1, Math.max(0, piping))) * 6
      if (edge) edge.geo.setDrawRange(0, shownHem)
      else weave.geo.setDrawRange(0, weave.verts - hemVerts + shownHem)
    },
    /** the frame, in u: a line is 1u wide on it */
    frame(wide: number, tall: number) { uFrame.value.set(wide / 2, tall / 2); for (const r of strokes) { r.uLine.value.x = 2 / wide; r.uLine.value.y = 2 / tall } },
    dispose() { uWidths.value?.dispose(); for (const m of parts) { m.geometry.dispose(); (m.material as THREE.Material).dispose() } for (const r of strokes) { r.geo.dispose(); r.material.dispose() } },
  }
}
export type Cloth = ReturnType<typeof buildCloth>
