// Redesign v4, R41 (briefs/r41-desk.md, r41-design.md sections 2.3, 3.1, 5): what is cast over the printed frame. Three small
// programs of their own, each blended onto the canvas after the print and the water (passes.ts): the print fragment and the
// water's pass take nothing of them. (1) by day the water's slight light blue, strongest where it meets the screen; (2) the
// awning's glass panes, tints through which the room behind stays whole; (3) in ASK a field of light on the screen with the
// shadows of the awning's own lattice and of bamboo at two distances. No three.js here.
import type { InkTheme, Palette } from './inks'
import { glsl } from './inks'
import { head, SCREEN } from './light'
import { latticeLines } from './roof'

/**
 * The field in ASK, in its own plane: u on the frame as the dry ASK pose stands at 1920 by 1080, the gourd's mouth at `mouth`
 * (so it keeps its place beside the gourd at every width; feed-scene.ts lays that plane on the wall once, and the lens's own
 * move in rain carries it). `text`: the level rectangle of its quiet core (left, top, right, bottom): no shadow within
 * 16u of it, one flat tone. The questions' field keeps its right and lower margins for the shadows; opened for an answer it
 * reaches the player's top and the shadows draw back to its edges. The left margin (the near lattice and the branch) is the
 * same in both, so no word moves sideways when an answer opens and the branch is read in both.
 * `rim` (briefs/r41-scene-light.md: the owner's third picture is a window's aperture with its corners cut, not a rectangle):
 * the aperture's eight corners, clockwise from the left end of its top edge: top, upper right cut, right, lower right cut,
 * foot, lower left cut, left, upper left cut. It leans as cast light does (its top stands right of its foot), the cuts are of
 * four sizes, and the long one runs over the upper third of the left side only. `soft`: each side's penumbra in that order,
 * u: the top and the upper left are the near, sharp ones; the foot and the right are the far, soft ones.
 */
export const ASK_FIELD = {
  mouth: [1152, 777.6] as [number, number],
  questions: { rim: [[236, 176], [852, 166], [910, 226], [892, 660], [786, 772], [156, 782], [112, 736], [128, 300]], soft: [6, 16, 30, 30, 34, 30, 14, 10], text: [348, 208, 780, 640] },
  answer: { rim: [[236, 174], [896, 163], [930, 198], [912, 866], [890, 902], [156, 906], [108, 858], [128, 300]], soft: [6, 8, 10, 10, 20, 30, 14, 10], text: [348, 208, 872, 840] },
  /**
   * the near lattice (R41 revision): the awning's own lattice (roof.ts latticeLines, the roof as it stands over the table: `roof`, mm) laid down the left margin at
   * `scale` u a mm, its eave's edge upright at `inner` (the slot of light opens in that bar, `half` its half width) and its left end at `top`; a shadow's half
   * width, u: the perimeter's, a fret's, a mullion's, and a collar's half length
   */
  // (0.34 u a mm: the roof's two ends and its far edge fall outside the light, so no box is drawn on the wall: the frets, the stubs and the eave's bar are what is read)
  near: { inner: 318, top: 140, scale: 0.34, roof: [2050, 555], half: 4, bars: [3.2, 2.3, 1.5, 5.5] },
  /** how long the light takes to open, to take an answer's shape, and to close, ms */
  ms: { open: 700, answer: 520, close: 400, slot: 240 },
} as const

const f1 = (n: number) => n.toFixed(1)
const v2 = (p: readonly number[]) => `vec2(${f1(p[0])}, ${f1(p[1])})`
const WET = /* glsl */ `
bool floorFirst(vec3 d) { vec3 dw = toWall(d); return d.y < -1e-5 && (dw.z > -1e-5 || -uCam.y / d.y < (WALL_Z - toWall(eye()).z) / dw.z); }
// 1 where a sample of the frame shows water: a mirror image, or the ground where the ray meets the floor before the wall (light.ts wetAt)
float wetAt(vec2 fc) {
  vec2 uv = fc / uRes;
  vec4 nd = textureLod(tND, uv, 0.0);
  if (nd.z < 0.0) return 1.0;
  if (nd.w < -0.5) return 0.0;
  if (nd.w > 0.5 && abs(famOf(textureLod(tCol, uv, 0.0)) - 6.0) > 0.5) return 0.0;
  return floorFirst(rayOf(fc)) ? 1.0 : 0.0;
}
// 1 where a sample shows the screen itself: the ground, and the ray meets the wall before the floor
float wallAtPx(vec2 fc) {
  vec2 uv = fc / uRes;
  vec4 nd = textureLod(tND, uv, 0.0);
  if (kindOf(nd, famOf(textureLod(tCol, uv, 0.0))) != 0 || nd.z < 0.0) return 0.0;
  return floorFirst(rayOf(fc)) ? 0.0 : 1.0;
}`

/**
 * R41 item 1 (the owner: "Give the daytime water a slight light-blue tint, especially where it meets the screen. Keep that
 * tint confined to the water"): by day only. Every pixel that shows water (the pool and what it mirrors) is carried toward
 * `tint`: `at` of the way along the screen's foot, falling to `far` 600 mm toward the lens and held from there. Nothing
 * above the waterline, no object and no DOM pixel takes it. Toward a plate's edge it leaves with the water (uEdge).
 */
export const WATER_TINT = { hex: '#C4DDEA', at: 0.34, far: 0.12 } as const
export const tintPassFrag = (pal: Palette, theme: InkTheme, floorY: number): string => /* glsl */ `${head(pal, theme, floorY)}
${WET}
uniform float uTint;
void main() {
  vec2 p = gl_FragCoord.xy;
  vec3 d = rayOf(p);
  if (d.y > -1e-5) discard;
  float f = 0.25 * (wetAt(p + vec2(-0.25, -0.25)) + wetAt(p + vec2(0.25, -0.25)) + wetAt(p + vec2(-0.25, 0.25)) + wetAt(p + vec2(0.25, 0.25)));
  if (f <= 0.0) discard;
  vec3 P = eye() + d * (-uCam.y / d.y);
  float a = mix(${WATER_TINT.at.toFixed(2)}, ${WATER_TINT.far.toFixed(2)}, smoothstep(0.0, 600.0, toWall(P).z - WALL_Z));
  if (uEdge.y + uEdge.w > 0.0) a *= (uEdge.y > 0.0 ? smoothstep(uEdge.x, uEdge.x + uEdge.y, p.y) : 1.0) * (uEdge.w > 0.0 ? smoothstep(uEdge.z, uEdge.z + uEdge.w, min(p.x, uRes.x - p.x)) : 1.0);
  gl_FragColor = vec4(${glsl(WATER_TINT.hex)}, f * a * uTint);
}
`

/**
 * R41 item 2, the panes: a quad a pane in the world, drawn over the printed frame. A pane is hidden by what stands nearer the
 * lens (the aux pass's own depth), and tints what is behind it: by night toward `glass`, by day toward `top`; the bay's inner
 * pane more than its ring. `aOn`: the ms of the build at which it comes on, whole.
 */
/** how far a pane carries what is behind it (R41 revision: one glazing plane: a bay's two panes lie side by side and carry it alike; they were a ring and a pane laid over it, which read as a lid); the edge line's own share */
export const PANE = { night: [0.15, 0.15], day: [0.26, 0.26], line: 0.16 } as const
export const PANE_VERT = /* glsl */ `
attribute vec2 aPane; // 0 the bay's pane by the eave, 1 its pane by the wall; the ms of the build at which it comes on
varying vec2 vUv;
varying float vD;
varying vec2 vPane;
void main() {
  vUv = uv;
  vPane = aPane;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vD = -mv.z;
  gl_Position = projectionMatrix * mv;
}`
export const panePassFrag = (pal: Palette, theme: InkTheme): string => /* glsl */ `
precision highp float;
precision highp sampler2D;
uniform sampler2D tND;
uniform vec2 uRes;
uniform float uTau;
varying vec2 vUv;
varying float vD;
varying vec2 vPane;
// 1 where nothing of the scene stands before the pane at a sample (a mark has no depth: it is tinted with the room)
float open(vec2 fc) { float z = textureLod(tND, fc / uRes, 0.0).z; return z > 0.0 && z * 1000.0 < vD - 4.0 ? 0.0 : 1.0; }
void main() {
  if (uTau < vPane.y) discard;
  vec2 p = gl_FragCoord.xy;
  float f = 0.25 * (open(p + vec2(-0.25, -0.25)) + open(p + vec2(0.25, -0.25)) + open(p + vec2(-0.25, 0.25)) + open(p + vec2(0.25, 0.25)));
  if (f <= 0.0) discard;
  float a = vPane.x > 0.5 ? ${(theme === 'dark' ? PANE.night : PANE.day)[1].toFixed(2)} : ${(theme === 'dark' ? PANE.night : PANE.day)[0].toFixed(2)};
  // the pane's edge: one fine line inside two of its sides, where the glass's thickness catches the light
  vec2 w = fwidth(vUv);
  float line = max(1.0 - smoothstep(0.6, 1.6, vUv.x / max(w.x, 1e-6)), 1.0 - smoothstep(0.6, 1.6, (1.0 - vUv.y) / max(w.y, 1e-6)));
  gl_FragColor = vec4(${glsl(theme === 'dark' ? pal.glass : pal.top)}, f * min(1.0, a + ${PANE.line.toFixed(2)} * line));
}
`

const mixHex = (a: string, b: string, k: number) => {
  const c = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  const [x, y] = [c(a), c(b)]
  return `vec3(${x.map((v, i) => (v + (y[i] - v) * k).toFixed(4)).join(', ')})`
}
/**
 * R41 item 4 (the owner: "a shaped field of illumination, recognizable lattice shadows, and foliage at different apparent
 * distances. Let a nearby lattice edge cast a sharper shadow and a farther bamboo branch cast a softer one."): the field,
 * drawn on the screen's own pixels only (what stands before the wall hides it). Where a shadow lies the light is simply not
 * laid, so the screen and its bamboo show there as they are. Its tones (r41-design.md section 5.2): by night the core is the
 * wall's own light at 0.43 (under `letter` words 7:1), its top left edge the wall's MAIN peak; by day the core is `sheet`
 * and the wall round it is carried toward `top`, as a room dims round a lit window. Four shadows: the near lattice down the
 * left margin (the awning's own lattice, roof.ts latticeLines: sharp); a far lattice (the same roof's edge, mullions and
 * fret corners, soft); a bamboo twig in the upper left (jointed, its leaves lance blades that taper to a point, nearly
 * sharp); and a back branch at the top right (the softest and the faintest). The slot: beside the hovered or focused row the
 * near lattice's inner bar lets the light through. Everything is in the field's own plane (ASK_FIELD); uFA, uFB carry a place
 * of the wall into it.
 * `fall`: the light is whole in the core and falls off toward the aperture's sides, more toward the lower right (away from
 * where it comes in) than toward the upper left: the screen's own bamboo shows through it there, so it is read as light on
 * the wall and not as a card laid on it.
 */
/**
 * R41 revision (the reader: "the illumination remains more uniformly card-like, with less convincing optical depth"). The core under the words is as it was: one
 * flat tone. Outside it the light is no longer one fill with a lit rim:
 * - it is strongest where it comes in (the upper left, toward `peak`) and falls toward the lower right (`fall`), and less of it is laid there, so the screen's own
 *   bamboo shows through it more (`fall.far`);
 * - `dapple`: three broad soft patches where far foliage, out of focus, takes some of it (the right margin, the foot, the lower left): none has an edge;
 * - a side's penumbra widens along the side, away from where the light comes in (`grow`: its share of `soft` at the side's start and at its end);
 * - foliage crosses the aperture's edge and breaks it: the twig comes in over the upper left cut with a leaf lying across that edge, and leaf tips hang over the
 *   top edge (`EAVE_LEAVES`), so neither edge is one ruled line;
 * - no lift along the sharp sides (it drew a frame).
 * The shadows stand at four depths: the near lattice (sharp), the twig and the leaf tips (nearly sharp), the far lattice (soft), the back branch (softest).
 */
export const FIELD_TONE = { night: { core: 0.43, peak: 0.66 }, day: { dim: 0.5 }, shadow: { near: 0.74, far: 0.52, sprig: 0.7, eave: 0.56, branch: 0.4 }, fall: { near: 0.84, far: 0.52 }, dapple: 0.34 } as const
const GROW = [[0.6, 1.7], [0.8, 1.5], [0.7, 1.5], [1, 1], [1.6, 0.8], [1.2, 0.9], [1.5, 0.6], [0.8, 1.1]]
/**
 * The twig (the field's plane, u): its stem's joints from where it comes in over the upper left cut, and its leaves: the
 * joint each grows from, its bearing (degrees; 90 hangs straight down, more leans left), its length and its half width.
 * It stands left of the core in both states (the leaves end before x 322), over the lattice's upper end. The first leaf
 * leaves the stem outside the aperture and lies across its upper left cut.
 */
export const TWIG = {
  stem: [[140, 190], [184, 262], [214, 330], [226, 392]],
  leaves: [[0, 40, 92, 8], [1, 112, 72, 7.5], [1, 58, 68, 7], [2, 100, 78, 8], [2, 48, 64, 6.5], [3, 76, 74, 7.5], [3, 118, 66, 7]],
} as const
/** leaf tips over the top edge: where each hangs from (above the edge), its bearing, its length and its half width */
const EAVE_LEAVES = [[428, 142, 100, 58, 9], [450, 148, 78, 50, 8], [472, 140, 112, 62, 9], [636, 144, 84, 54, 8.5], [660, 140, 104, 60, 9], [318, 150, 72, 50, 8]]
export const fieldPassFrag = (pal: Palette, theme: InkTheme, floorY: number): string => {
  const [Q, A, N] = [ASK_FIELD.questions, ASK_FIELD.answer, ASK_FIELD.near]
  const dark = theme === 'dark'
  // the near lattice: the awning's own (roof.ts latticeLines) down the left margin: the roof's length runs down the frame, its eave's edge stands upright at
  // `inner` and the roof lies to the left of it. Every shadow is a distance: a bar's line less its half width, a collar's box
  const [span, depth] = N.roof
  const grid = latticeLines(span, depth)
  const at = (x: number, v: number) => `vec2(${f1(N.inner - v * N.scale)}, ${f1(N.top + x * N.scale)})`
  const bar = (a: readonly number[], b: readonly number[], half: number) => `    dn = min(dn, seg(F, ${at(a[0], a[1])}, ${at(b[0], b[1])}) - ${f1(half)});`
  const nearLattice = [
    ...[[[0, 0], [span, 0]], [[span, 0], [span, depth]], [[span, depth], [0, depth]], [[0, depth], [0, 0]]].map(([a, b]) => bar(a, b, N.bars[0])),
    ...grid.lines.map((l) => bar(l.a, l.b, l.kind === 'fret' ? N.bars[1] : N.bars[2])),
    ...grid.joints.map((j) => { const [hx, hy] = j.node ? [0.76 * N.bars[3], 0.76 * N.bars[3]] : j.up ? [N.bars[3], 0.62 * N.bars[3]] : [0.62 * N.bars[3], N.bars[3]]; return `    dn = min(dn, max(abs(F.x - ${f1(N.inner - j.at[1] * N.scale)}) - ${f1(hx)}, abs(F.y - ${f1(N.top + j.at[0] * N.scale)}) - ${f1(hy)}));` }),
  ].join('\n')
  const sides = [0, 1, 2, 3, 4, 5, 6, 7]
  return /* glsl */ `${head(pal, theme, floorY)}
${WET}
uniform vec3 uFA;   // a place of the wall (x along it, world y) in the field's plane: x = dot(vec3(w, 1), uFA)
uniform vec3 uFB;   // and y (down the frame)
uniform vec4 uFld;  // how far the light has opened, 0..1; how far it has taken the answer's shape, 0..1; the foliage's clock, s; its level
uniform vec4 uSlot; // the active row: its top and foot in the field's plane, how far the slot stands open, 0..1
const vec3 CORE = ${dark ? mixHex(pal.bed, pal.glass, FIELD_TONE.night.core) : mixHex(pal.glass, pal.sheet, 0.85)};
const vec3 PEAK = ${dark ? mixHex(pal.bed, pal.glass, FIELD_TONE.night.peak) : glsl(pal.sheet)};
const vec3 DIM = ${mixHex(pal.top, pal.ink, 0.14)};
const float DIM_A = ${dark ? '0.0' : FIELD_TONE.day.dim.toFixed(2)};
float inside(vec2 p, vec2 a, vec2 b) { vec2 e = b - a; return (e.x * (p.y - a.y) - e.y * (p.x - a.x)) / length(e); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 e = b - a; return length(p - a - e * clamp(dot(p - a, e) / dot(e, e), 0.0, 1.0)); }
// a bamboo leaf: a lance blade from a, the way d (unit), L long and W at its widest (a third along); s: how soft its edge
float blade(vec2 p, vec2 a, float deg, float L, float W, float s) {
  vec2 d = vec2(cos(radians(deg)), sin(radians(deg)));
  vec2 q = p - a;
  float t = dot(q, d) / L;
  float w = 2.2 * W * sqrt(clamp(t, 0.0, 1.0)) * pow(clamp(1.0 - t, 0.0, 1.0), 0.8);
  return (1.0 - smoothstep(w - s, w + s, abs(q.x * d.y - q.y * d.x))) * smoothstep(-s / L, s / L, t) * (1.0 - smoothstep(1.0 - s / L, 1.0 + s / L, t));
}
// the twig's leaf: the same blade drawn out to a long point (its last third is a taper), with a hard edge
float lance(vec2 p, vec2 a, float deg, float L, float W) {
  vec2 d = vec2(cos(radians(deg)), sin(radians(deg)));
  vec2 q = p - a;
  float t = clamp(dot(q, d) / L, 0.0, 1.0);
  float w = 2.9 * W * sqrt(t) * pow(1.0 - t, 1.5);
  return 1.0 - smoothstep(w - 1.6, w + 1.6, length(q - d * (t * L)) + 1.6 * step(w, 0.05));
}
void main() {
  vec2 p = gl_FragCoord.xy;
  float cover = 0.25 * (wallAtPx(p + vec2(-0.25, -0.25)) + wallAtPx(p + vec2(0.25, -0.25)) + wallAtPx(p + vec2(-0.25, 0.25)) + wallAtPx(p + vec2(0.25, 0.25)));
  // (by day the water mirrors the wall: it dims with it, or the pool would stand lighter than the screen over it)
  float wet = DIM_A > 0.0 ? 0.25 * (wetAt(p + vec2(-0.25, -0.25)) + wetAt(p + vec2(0.25, -0.25)) + wetAt(p + vec2(-0.25, 0.25)) + wetAt(p + vec2(0.25, 0.25))) : 0.0;
  if (cover + wet <= 0.0 || uFld.w <= 0.0) discard;
  vec3 dw = toWall(rayOf(p));
  vec3 ew = toWall(eye());
  vec2 w = (ew + ((WALL_Z - ew.z) / min(dw.z, -1e-5)) * dw).xy;
  vec2 F = vec2(dot(vec3(w, 1.0), uFA), dot(vec3(w, 1.0), uFB));
  float ans = uFld.y;
  // the aperture: eight sides (ASK_FIELD rim), each with its own penumbra: the top and the upper left cut are the near, sharp ones
${sides.map((k) => `  vec2 P${k} = mix(${v2(Q.rim[k])}, ${v2(A.rim[k])}, ans);`).join('\n')}
${sides.map((k) => `  float d${k} = inside(F, P${k}, P${(k + 1) % 8});`).join('\n')}
  // (R41 revision: a side's penumbra widens along it, away from where the light comes in: GROW)
${sides.map((k) => `  float g${k} = mix(${f1(GROW[k][0])}, ${f1(GROW[k][1])}, clamp(dot(F - P${k}, P${(k + 1) % 8} - P${k}) / dot(P${(k + 1) % 8} - P${k}, P${(k + 1) % 8} - P${k}), 0.0, 1.0));`).join('\n')}
  float mask = ${sides.map((k) => `smoothstep(0.0, g${k} * mix(${f1(Q.soft[k])}, ${f1(A.soft[k])}, ans), d${k})`).join(' * ')};
  // it opens from its upper left behind a soft front
  vec2 O = vec2(P6.x, P1.y);
  vec2 E = vec2(P2.x, P5.y) - O;
  float along = dot(F - O, E) / dot(E, E);
  mask *= 1.0 - smoothstep(1.16 * uFld.x - 0.16, 1.16 * uFld.x, along);
  // the quiet core: the text's rectangle grown 16u: one tone, no shadow
  vec4 T = mix(vec4(${Q.text.map(f1).join(', ')}), vec4(${A.text.map(f1).join(', ')}), ans);
  float off = max(max(T.x - F.x, F.x - T.z), max(T.y - F.y, F.y - T.w));
  float core = 1.0 - smoothstep(16.0, 26.0, off);
  // -- the shadows --
  // 1. the near lattice, down the left margin: sharp
  // (R41 revision: the awning's own lattice: its perimeter, its mullions and transom, the chain of frets and the collars at the joints)
  float dn = 1e3;
  if (F.x > ${f1(N.inner - depth * N.scale - 16)} && F.x < ${f1(N.inner + 16)}) {
${nearLattice}
  }
  float near = 1.0 - smoothstep(-1.6, 2.2, dn);
  // the slot: beside the active row the inner bar lets the light through, and the light there stands a little over the core
  float slot = uSlot.z * smoothstep(uSlot.x - 3.0, uSlot.x, F.y) * (1.0 - smoothstep(uSlot.y, uSlot.y + 3.0, F.y)) * smoothstep(${f1(N.inner - N.half - 6)}, ${f1(N.inner - N.half - 2)}, F.x) * (1.0 - smoothstep(${f1(N.inner + N.half + 2)}, ${f1(N.inner + N.half + 6)}, F.x));
  near *= 1.0 - slot;
  // 2. the far lattice, soft: the same roof much nearer the light, so larger and out of focus: its perimeter's line under the questions, two mullions hanging from it
  // and the corners of two frets, stepped; it goes to the field's lower right corner as an answer opens. And a rail across the left margin, behind the near lattice
  vec2 C = mix(vec2(566.0, 700.0), vec2(${f1(A.text[2] + 24)}, ${f1(A.text[3] + 34)}), ans);
  float dFar = seg(F, C + vec2(-250.0, 3.8), C + vec2(640.0, -9.6));
  dFar = min(dFar, min(seg(F, C + vec2(60.0, -1.0), C + vec2(54.0, 300.0)), seg(F, C + vec2(221.0, -3.4), C + vec2(215.0, 300.0))));
  dFar = min(dFar, min(seg(F, C + vec2(118.0, 34.0), C + vec2(300.0, 31.0)), seg(F, C + vec2(118.0, 34.0), C + vec2(114.0, 300.0))));
  dFar = min(dFar, min(seg(F, C + vec2(262.0, 58.0), C + vec2(520.0, 54.0)), seg(F, C + vec2(262.0, 58.0), C + vec2(258.0, 300.0))));
  float railY = mix(${f1(Q.text[3] - 6)}, ${f1(A.text[3] - 40)}, ans);
  dFar = min(dFar, seg(F, vec2(-200.0, railY + 6.0), vec2(${f1(N.inner)}, railY)) + 2.0);
  float far = 1.0 - smoothstep(1.0, 13.0, dFar);
  // 3. the twig, before the near lattice: a jointed stem that comes in over the upper left cut (a knot at each joint, the stem a little thinner after it) and
  // lance leaves that hang from the joints; nearly sharp. It stands in both states; it sways a little
  float t = uFld.z;
  vec2 S = F - vec2(3.0 * sin(0.8 * t), 1.2 * sin(0.63 * t + 1.0));
  float dStem = min(min(seg(S, ${v2(TWIG.stem[0])}, ${v2(TWIG.stem[1])}) - 2.6, seg(S, ${v2(TWIG.stem[1])}, ${v2(TWIG.stem[2])}) - 2.1), seg(S, ${v2(TWIG.stem[2])}, ${v2(TWIG.stem[3])}) - 1.6);
  dStem = min(dStem, min(length(S - ${v2(TWIG.stem[1])}) - 4.4, length(S - ${v2(TWIG.stem[2])}) - 3.8));
  float sprig = 1.0 - smoothstep(-1.4, 1.4, dStem);
${TWIG.leaves.map(([j, deg, len, wide]) => `  sprig = max(sprig, lance(S, ${v2(TWIG.stem[j])}, ${f1(deg)}, ${f1(len)}, ${f1(wide)}));`).join('\n')}
  // 4. the back branch, at the top right: far behind the twig, so soft that only its lean and its leaves' fall are read; it draws back to the corner as an answer opens
  vec2 B = F - vec2(64.0, -112.0) * ans - vec2(5.0 * sin(0.55 * t + 1.0), 2.0 * sin(0.41 * t));
  float branch = 1.0 - smoothstep(0.0, 20.0, seg(B, vec2(952.0, 138.0), vec2(846.0, 306.0)) - 2.0);
  branch = max(branch, blade(B, vec2(904.0, 214.0), 124.0, 124.0, 16.0, 14.0));
  branch = max(branch, blade(B, vec2(878.0, 256.0), 150.0, 104.0, 15.0, 14.0));
  branch = max(branch, blade(B, vec2(856.0, 290.0), 104.0, 132.0, 17.0, 14.0));
  branch = max(branch, blade(B, vec2(846.0, 306.0), 136.0, 108.0, 15.0, 14.0));
  // 5. leaf tips over the top edge (R41 revision): a little softer than the twig; they break the edge's line and end before the core
  vec2 S2 = F - vec2(2.2 * sin(0.7 * t + 2.0), 1.0 * sin(0.5 * t));
  float eave = 0.0;
${EAVE_LEAVES.map(([x, y, deg, len, wide]) => `  eave = max(eave, blade(S2, vec2(${f1(x)}, ${f1(y)}), ${f1(deg)}, ${f1(len)}, ${f1(wide)}, 3.0));`).join('\n')}
  float shadow = max(max(max(${FIELD_TONE.shadow.near.toFixed(2)} * near, ${FIELD_TONE.shadow.far.toFixed(2)} * far), max(${FIELD_TONE.shadow.sprig.toFixed(2)} * sprig, ${FIELD_TONE.shadow.branch.toFixed(2)} * branch)), ${FIELD_TONE.shadow.eave.toFixed(2)} * eave) * (1.0 - core);
  // the dapple: three broad patches where far foliage takes some of the light; they drift a little and follow the margins out as an answer opens
  float dap = 1.0 - smoothstep(40.0, 150.0, length((F - vec2(850.0, 500.0) - vec2(60.0, 180.0) * ans - 6.0 * vec2(sin(0.31 * t), cos(0.27 * t))) * vec2(1.0, 0.8)));
  dap = max(dap, 0.8 * (1.0 - smoothstep(30.0, 130.0, length(F - vec2(600.0, 742.0) - vec2(40.0, 150.0) * ans - 5.0 * vec2(cos(0.23 * t), sin(0.29 * t))))));
  dap = max(dap, 0.7 * (1.0 - smoothstep(30.0, 120.0, length(F - vec2(214.0, 700.0) - vec2(0.0, 120.0) * ans))));
  dap *= ${FIELD_TONE.dapple.toFixed(2)} * (1.0 - core);
  // the light itself: flat in the core; outside it the light falls off toward the aperture's sides, least toward the upper left where it comes in and most toward the
  // lower right (the screen's own bamboo shows through it there)
  // (the fall from the core is 16 to 150u out: a rectangle of another tone inside the field would read as a card laid on the wall)
  vec2 out2 = F - 0.5 * (T.xy + T.zw);
  float lee = clamp(0.5 + 0.5 * dot(out2 / max(length(out2), 1.0), vec2(0.64, 0.77)), 0.0, 1.0);
  float lit = mask * (1.0 - shadow) * (1.0 - dap) * mix(1.0, mix(${FIELD_TONE.fall.near.toFixed(2)}, ${FIELD_TONE.fall.far.toFixed(2)}, lee), smoothstep(16.0, 150.0, off)) * cover / max(cover + wet, 1e-4);
  // its tone goes toward the peak where it comes in, over a broad stretch of the upper left and not along the edge
  float lift = 0.8 * (1.0 - lee) * smoothstep(16.0, 170.0, off) * (1.0 - core);
  vec3 tone = mix(CORE, PEAK, min(1.0, lift + 0.5 * slot));
  // by day the wall round the field is carried toward top as the light opens (two layers as one: the dimmed wall, then the light over it)
  float dim = DIM_A * uFld.x;
  float a = 1.0 - (1.0 - dim) * (1.0 - lit);
  vec3 c = (DIM * dim * (1.0 - lit) + tone * lit) / max(a, 1e-4);
  gl_FragColor = vec4(c, a * min(1.0, cover + wet) * uFld.w * (1.0 - textureLod(tLine, p / uRes, 0.0).r));
}
`
}

/** The wall's own axes (light.ts toWall): a place of the world as (x along the wall, world y), and back from them at the wall's plane. */
export const WALL_AXES = { cos: Math.cos((SCREEN.yawDeg * Math.PI) / 180), sin: Math.sin((SCREEN.yawDeg * Math.PI) / 180), z: SCREEN.z }
