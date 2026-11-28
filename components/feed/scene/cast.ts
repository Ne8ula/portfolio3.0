// Redesign v4, R41 (briefs/r41-desk.md, r41-design.md sections 2.3, 3.1, 5): what is cast over the printed frame. Three small
// programs of their own, each blended onto the canvas after the print and the water (passes.ts): the print fragment and the
// water's pass take nothing of them. (1) by day the water's slight light blue, strongest where it meets the screen; (2) the
// awning's glass panes, tints through which the room behind stays whole; (3) in ASK a field of light on the screen with the
// shadows of a hanging lattice, a bamboo sprig and the seated figure, each source drawn in the frame. No three.js here.
import type { InkTheme, Palette } from './inks'
import { glsl } from './inks'
import { head, SCREEN } from './light'
import { bayLines } from './roof'

/**
 * The field in ASK, in its own plane: u on the frame as the dry ASK pose stands at 1920 by 1080, the gourd's mouth at `mouth`
 * (so it keeps its place beside the gourd at every width; feed-scene.ts lays that plane on the wall once, and the lens's own
 * move in rain carries it). `text`: the level rectangle of its quiet core (left, top, right, bottom): no shadow within
 * 16u of it, one flat tone. The left margin is the same in both states, so no word
 * moves sideways when an answer opens.
 * `rim` (briefs/r41-scene-light.md: the owner's third picture is a window's aperture with its corners cut, not a rectangle):
 * the beam's footprint on the wall, eight corners clockwise from the left end of its top edge: top, upper right cut, right,
 * lower right cut, foot, lower left cut, left, upper left cut. R42: its right side stands at the figure's left hand in
 * both states (it stood left of the lantern's post): the rays that end there pass the seated figure, and the figure's shade
 * falls there (BEAM). `soft`: each side's penumbra in that order, u: the top and the right, where the light comes in, are
 * the sharp ones; the foot and the left the soft ones.
 */
export const ASK_FIELD = {
  mouth: [1152, 777.6] as [number, number],
  questions: { rim: [[236, 176], [1082, 164], [1140, 222], [1128, 700], [1066, 786], [156, 782], [112, 736], [128, 300]], soft: [6, 8, 12, 24, 34, 30, 26, 16], text: [348, 208, 780, 640] },
  answer: { rim: [[236, 174], [1086, 163], [1140, 198], [1126, 866], [1102, 902], [156, 906], [108, 858], [128, 300]], soft: [6, 8, 10, 14, 20, 30, 26, 16], text: [348, 208, 872, 840] },
  /**
   * R42 final brush (briefs/r42-final-brush.md; the reading: the figure's shadow was "primarily detached facial marks"). Measured (captures/r42/final-brush/diagram.cjs:
   * the figure's own cover carried along BEAM to the wall): a fifth of its cast fell inside the footprint, all of it the head's; the forelimb's and the shoulder's fell
   * just right of the rim's right side, on unlit wall, where a shadow cannot be seen. `bay`: the same light let past the rim's lower right corner, beside the gourd's
   * mouth: five corners clockwise from its upper left (the same in both states: under an answer the footprint's own foot goes on down beside it; carried down with
   * it, the bay stood as a straight slab of light beside the gourd), and each side's penumbra. Nothing is drawn in it: where
   * the figure's cover crosses the light's rays the light is not laid (figureShade, as before). So the forelimb's cast now crosses lit wall as one dark diagonal with
   * both its edges, and the light that passes between the forelimb and the back falls beyond it, as the figure's open belly does. Its top and its right side lie inside
   * the shoulder's and the back's own casts, so no new straight edge of light is seen, and it stays 150u under the mouth dab: no light is laid behind the head.
   */
  bay: { rim: [[1100, 672], [1292, 672], [1292, 760], [1262, 790], [1066, 790]], soft: [26, 14, 20, 32, 8] },
  /** R42 revision: the bar of light beside the active row, the field's plane, u: its left and its right (where the fret screen's shadow had its gap) */
  slot: [308, 328],
  /**
   * ms. R42 (the owner: the beam and every shadow fully formed on the same single rendered frame): the light is switched on, not opened: `settle` after the
   * figure stands (the wall is its ordinary ambient self until then), whole, in one frame; and off in one. Only an answer's shape and the slot still travel.
   */
  ms: { settle: 200, answer: 520, slot: 240 },
} as const

/**
 * R42 (the owner: "Near lattice casts identifiable crisp offset shadow, far bamboo casts a softer shadow along same ray, seated figure blocks corresponding rays on
 * wall. Derive occlusion from geometry or actual painted subject projected in the same light direction"): one light, one direction. It comes from the upper right,
 * before the wall and over the figure: for every mm it travels toward the wall it goes `left` mm along it and `down` mm. Each caster stands at its own distance
 * before the wall on that ray and its shadow is itself, carried `left` and `down` times that distance: the hanging lattice (`lattice` mm), the bamboo sprig
 * (`sprig`), and the figure where it sits (its own plane, about 1,150 mm: gourd.ts `shade`, the particles' own cover). `soft`: the light's half angle, rad: a
 * shadow's edge is soft over that times its caster's distance along the ray, so the lattice's is the crisp one (2 mm each way) and the sprig's twice as soft.
 * Nothing else throws a shadow in it: the lantern is a lamp, and its post is not laid.
 */
export const BEAM = { left: 0.13, down: 0.29, soft: 0.009, lattice: 450, sprig: 900 } as const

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
 * wall's own light at 0.43 (under `letter` words 7:1), toward the wall's MAIN peak where it comes in; by day the core is
 * `sheet` and the wall round it is carried toward `top`, as a room dims round a lit window.
 * R42: a beam with one direction (BEAM), switched on whole.
 * R42 revision (the first reading: "the lattice and bamboo sources cannot be individually matched to their shadows ... a common
 * projection direction is not visually established"): every shadow now has its source in the frame. A source is a shape in
 * its own plane before the wall (CASTERS, the wall's axes, mm); this pass draws that shape where the lens's ray crosses the
 * plane, and lays its shadow where the light's ray that ends at a place of the wall crossed the same plane: one function, read
 * twice, so the shadow is the source carried BEAM's way by its distance and nothing else. The hanging lattice (near, crisp),
 * the bamboo sprig (farther, softer: its fork and its two pairs of leaves) and the seated figure (its particles' cover,
 * gourd.ts `shade`). The sources stand behind everything on the table (the table's far edge is 770 mm before the wall at
 * its nearest), so they are drawn on the wall's own pixels as the light is. A source takes the light where the light passes
 * it, and is dark where it does not. The shadows that had no source in the frame (the screen of frets down the left margin,
 * the leaf tips over the top, the far branch, the dapple) are gone.
 * `fall`: the light is whole in the core and falls off toward the footprint's sides, least toward the upper right where it
 * comes in and most toward the lower left. `grain`: the wall's own bamboo (the print pass's own leaf shadow at the pixel)
 * takes that share of the light where it lies, so the wall itself shows through the pool; not under the words (the core is
 * one flat tone: DESIGN.md).
 */
export const FIELD_TONE = { night: { core: 0.43, peak: 0.66 }, day: { dim: 0.5 }, shadow: { lattice: 0.8, sprig: 0.82, figure: 0.8 }, fall: { near: 0.84, far: 0.52 }, grain: 0.3 } as const
const GROW = [[1.4, 0.7], [0.8, 0.8], [0.7, 1.4], [1, 1], [0.8, 1.6], [1, 1.2], [1.3, 0.8], [1, 0.8]]
/**
 * The sources, in the wall's own axes (x along it, world y; mm), each in its plane BEAM.<name> mm before the wall.
 * `lattice`: a hanging frieze of fretwork over the figure, its foot rail at `y`, from `x[0]` to `x[1]` and up out of the frame:
 * `bay` wide bays `row` high between two rails, each the awning's first bay (roof.ts bayLines: a rectangle inset `inset` and
 * four stubs in a pinwheel), the mullions on up above; its end stiles hang `drop` under the foot rail; `bar`: a bar's half
 * width. Its left end stands in the light: that end's shadow lies in the footprint's upper right corner, 58 mm to the left and 130 mm lower.
 * `frame`: the least frame, u wide, on which it hangs there: its bars end where the top bar's words do. On a narrower frame the scene stands farther left under
 * that bar and the frieze would run under its words (it was not laid there at all, nor its shadow). R42 ambient (the brief: 'Fit at least the distinctive
 * end/corner of the near lattice into a visible portion beside the reading area on a narrow camera and project its offset shadow from that identical shape'):
 * there it is the same frieze hung `low` (mm along the wall, and up: one row lower, under the bar), and only its row of bays between the two rails: no mullion
 * goes on up. Its end and first bay stand in the footprint's upper right corner, beside the questions; the one function draws it and lays its shadow.
 * `sprig`: one bamboo culm rising from behind the table (`culm`: its joints, a knot at each), forked at its last joint into
 * two twigs (`twigs`: each from the fork to its end), a pair of leaves at each twig's end (`leaves`: the end it grows from,
 * its bearing in degrees up from the wall's x, its length, its half width). Its shadow lies 91 mm to the left and 203 mm lower.
 */
export const CASTERS = {
  lattice: { x: [445, 1099], y: 1594, bay: 130.8, row: 110, inset: 26, bar: 4, drop: 24, top: 420, frame: 1900, low: [-45, -110] },
  sprig: {
    culm: [[214, 470], [209, 760], [205, 1050], [202, 1282]], radius: 3.2,
    twigs: [[[202, 1282], [226, 1400]], [[202, 1282], [252, 1352]]],
    leaves: [[0, 35, 100, 11], [0, -8, 112, 12], [1, 2, 94, 11], [1, -30, 92, 10.5]],
  },
} as const
export const fieldPassFrag = (pal: Palette, theme: InkTheme, floorY: number): string => {
  const [Q, A, L, S, Y] = [ASK_FIELD.questions, ASK_FIELD.answer, CASTERS.lattice, CASTERS.sprig, ASK_FIELD.bay]
  const dark = theme === 'dark'
  const sides = [0, 1, 2, 3, 4, 5, 6, 7]
  const ray = Math.hypot(1, BEAM.left, BEAM.down)
  // the lattice's bay, as distances in the bay's own axes (the rails and the mullions are laid apart)
  const bay = bayLines(L.bay, L.row, L.inset).filter((l) => l.kind === 'stub').map((l) => `  d = min(d, seg(q, ${v2(l.a)}, ${v2(l.b)}));`).join('\n')
  return /* glsl */ `${head(pal, theme, floorY)}
${WET}
uniform sampler2D tBam; // the wall's own bamboo as the print pass read it at this pixel (light.ts bamPassFrag)
uniform float uBamX;
uniform vec3 uFA;   // a place of the wall (x along it, world y) in the field's plane: x = dot(vec3(w, 1), uFA)
uniform vec3 uFB;   // and y (down the frame)
uniform vec4 uFld;  // 1 while the light is on (a switch: never between); how far it has taken the answer's shape, 0..1; the foliage's clock, s; its level
uniform vec4 uSlot; // the active row: its top and foot in the field's plane, how far the slot stands open, 0..1
uniform sampler2D tFig; // the figure's shade: the share of each cell of its room its particles cover (gourd.ts)
uniform vec4 uFigBox;   // that room, world mm: left, foot, right, top
uniform vec2 uFigAt;    // the plane it stands in (world z), and how much of the figure is laid, 0..1
const vec3 CORE = ${dark ? mixHex(pal.bed, pal.glass, FIELD_TONE.night.core) : mixHex(pal.glass, pal.sheet, 0.85)};
const vec3 PEAK = ${dark ? mixHex(pal.bed, pal.glass, FIELD_TONE.night.peak) : glsl(pal.sheet)};
const vec3 DIM = ${mixHex(pal.top, pal.ink, 0.14)};
const float DIM_A = ${dark ? '0.0' : FIELD_TONE.day.dim.toFixed(2)};
// the sources' own tones, in the light and out of it: the lattice is dark timber, the sprig is leaf
const vec3 BAR_LIT = ${dark ? mixHex(pal.ink, pal.row, 0.9) : mixHex(pal.ink, pal.jadeDeep, 0.2)};
const vec3 BAR_OFF = ${dark ? mixHex(pal.bed, pal.ink, 0.5) : mixHex(pal.ink, pal.top, 0.5)};
const vec3 LEAF_LIT = ${dark ? mixHex(pal.jadeDeep, pal.jade, 0.35) : mixHex(pal.ink, pal.jadeDeep, 0.55)};
const vec3 LEAF_OFF = ${dark ? mixHex(pal.bed, pal.jadeDeep, 0.35) : mixHex(pal.ink, pal.top, 0.35)};
// the one light (BEAM): toward it from the wall, a mm before the wall: along the wall and up; and a shadow's softness, mm a mm of its caster's distance
const vec2 RAY = vec2(${BEAM.left.toFixed(3)}, ${BEAM.down.toFixed(3)});
const float SOFT = ${(0.5 * BEAM.soft * ray).toFixed(5)};
float inside(vec2 p, vec2 a, vec2 b) { vec2 e = b - a; return (e.x * (p.y - a.y) - e.y * (p.x - a.x)) / length(e); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 e = b - a; return length(p - a - e * clamp(dot(p - a, e) / dot(e, e), 0.0, 1.0)); }
// a place of the wall (its axes, mm) in the field's plane
vec2 fieldOf(vec2 w) { return vec2(dot(vec3(w, 1.0), uFA), dot(vec3(w, 1.0), uFB)); }
// the footprint: eight sides (ASK_FIELD rim), each with its own penumbra: the top and the right, where the light comes in, are the sharp ones
float footprint(vec2 F, float ans) {
${sides.map((k) => `  vec2 P${k} = mix(${v2(Q.rim[k])}, ${v2(A.rim[k])}, ans);`).join('\n')}
${sides.map((k) => `  float d${k} = inside(F, P${k}, P${(k + 1) % 8});`).join('\n')}
  // (a side's penumbra widens along it, away from where the light comes in: GROW)
${sides.map((k) => `  float g${k} = mix(${f1(GROW[k][0])}, ${f1(GROW[k][1])}, clamp(dot(F - P${k}, P${(k + 1) % 8} - P${k}) / dot(P${(k + 1) % 8} - P${k}, P${(k + 1) % 8} - P${k}), 0.0, 1.0));`).join('\n')}
  return ${sides.map((k) => `smoothstep(0.0, g${k} * mix(${f1(Q.soft[k])}, ${f1(A.soft[k])}, ans), d${k})`).join(' * ')};
}
// the bay (ASK_FIELD bay): the same light past the footprint's lower right corner: five sides, each with its own penumbra
float bay(vec2 F) { return ${Y.rim.map((p, k) => `smoothstep(0.0, ${f1(Y.soft[k])}, inside(F, ${v2(p)}, ${v2(Y.rim[(k + 1) % 5])}))`).join(' * ')}; }
// the hanging lattice at a place of its plane: how far from its timber, mm (under 0: inside a bar); top: how far its stiles and mullions go up from the foot rail
float latticeAt(vec2 c, float top) {
  vec2 q = c - vec2(${f1(L.x[0])}, ${f1(L.y)});
  float span = ${f1(L.x[1] - L.x[0])};
  if (q.x < -40.0 || q.x > span + 40.0 || q.y < -80.0 || q.y > top + 40.0) return 1e3;
  // its two end stiles, its two rails, the mullions on up
  float d = min(seg(q, vec2(0.0, ${f1(-L.drop)}), vec2(0.0, top)), seg(q, vec2(span, ${f1(-L.drop)}), vec2(span, top)));
  d = min(d, min(seg(q, vec2(0.0), vec2(span, 0.0)), seg(q, vec2(0.0, ${f1(L.row)}), vec2(span, ${f1(L.row)}))));
  float cx = clamp(q.x, 0.0, span);
  float mx = mod(cx + ${f1(L.bay / 2)}, ${f1(L.bay)}) - ${f1(L.bay / 2)};
  d = min(d, length(vec2(mx + q.x - cx, q.y - clamp(q.y, 0.0, top))));
  // a bay's own rectangle and its four stubs
  q.x -= ${f1(L.bay)} * min(floor(cx / ${f1(L.bay)}), ${f1(Math.round((L.x[1] - L.x[0]) / L.bay) - 1)}); // (the bay it stands in, or the nearest: a place past either end stile is outside every bay)
  vec2 b = abs(q - vec2(${f1(L.bay / 2)}, ${f1(L.row / 2)})) - vec2(${f1(L.bay / 2 - L.inset)}, ${f1(L.row / 2 - L.inset)});
  d = min(d, abs(length(max(b, 0.0)) + min(max(b.x, b.y), 0.0)));
${bay}
  return d - ${f1(L.bar)};
}
// a bamboo leaf: a blade from a, the way deg (up from the wall's x), L long and W at its widest, drawn out to a long point; s: how soft its edge
float lance(vec2 p, vec2 a, float deg, float L, float W, float s) {
  vec2 d = vec2(cos(radians(deg)), sin(radians(deg)));
  vec2 q = p - a;
  float t = clamp(dot(q, d) / L, 0.0, 1.0);
  float w = 2.9 * W * sqrt(t) * pow(1.0 - t, 1.5);
  return 1.0 - smoothstep(w - s, w + s, length(q - d * (t * L)) + s * step(w, 0.05));
}
// the bamboo sprig at a place of its plane: how much of it stands there, its edge s mm soft. Its crown sways a little (t: the clock; 0: still)
float sprigAt(vec2 c, float s, float t) {
  if (c.x < ${f1(S.culm[0][0] - 60)} || c.x > ${f1(S.twigs[1][1][0] + 110)} || c.y > ${f1(S.twigs[0][1][1] + 80)}) return 0.0;
  float lift = smoothstep(${f1(S.culm[1][1])}, ${f1(S.twigs[0][1][1])}, c.y);
  c.x -= (5.0 * sin(0.8 * t) + 2.0 * sin(1.9 * t + 1.0)) * lift * lift;
  float d = 1e3;
${S.culm.slice(1).map((p, i) => `  d = min(d, seg(c, ${v2(S.culm[i])}, ${v2(p)}) - ${f1(S.radius)});\n  d = min(d, length((c - ${v2(p)}) * vec2(1.0, 2.2)) - ${f1(S.radius + 1.6)});`).join('\n')}
${S.twigs.map((t) => `  d = min(d, seg(c, ${v2(t[0])}, ${v2(t[1])}) - 2.4);`).join('\n')}
  float on = 1.0 - smoothstep(-s, s, d);
${S.leaves.map(([k, deg, len, wide]) => `  on = max(on, lance(c, ${v2(S.twigs[k][1])}, ${f1(deg)}, ${f1(len)}, ${f1(wide)}, s));`).join('\n')}
  return on;
}
// the seated figure: the ray back from w toward the light meets the figure's plane (world z = uFigAt.x) t mm before the wall; its particles' cover there
float figureShade(vec2 w) {
  float t = (uFigAt.x - WALL_CS.y * w.x - WALL_CS.x * WALL_Z) / (WALL_CS.y * RAY.x + WALL_CS.x);
  vec2 q = w + t * RAY;
  vec2 uv = (vec2(WALL_CS.x * q.x - WALL_CS.y * (WALL_Z + t), q.y) - uFigBox.xy) / (uFigBox.zw - uFigBox.xy);
  return uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0 ? 0.0 : textureLod(tFig, uv, 0.0).r;
}
void main() {
  vec2 p = gl_FragCoord.xy;
  float cover = 0.25 * (wallAtPx(p + vec2(-0.25, -0.25)) + wallAtPx(p + vec2(0.25, -0.25)) + wallAtPx(p + vec2(-0.25, 0.25)) + wallAtPx(p + vec2(0.25, 0.25)));
  // (by day the water mirrors the wall: it dims with it, or the pool would stand lighter than the screen over it)
  float wet = DIM_A > 0.0 ? 0.25 * (wetAt(p + vec2(-0.25, -0.25)) + wetAt(p + vec2(0.25, -0.25)) + wetAt(p + vec2(-0.25, 0.25)) + wetAt(p + vec2(0.25, 0.25))) : 0.0;
  if (cover + wet <= 0.0 || uFld.w <= 0.0) discard;
  vec3 dw = toWall(rayOf(p));
  vec3 ew = toWall(eye());
  float along = 1.0 / min(dw.z, -1e-5);
  vec2 w = (ew + (WALL_Z - ew.z) * along * dw).xy;
  vec2 F = fieldOf(w);
  float ans = uFld.y;
  float t = uFld.z;
  // (R42: no front, no aperture that opens: the light is on or it is not. R42 ambient: off, this pass still draws the two sources, unlit: they are things of the
  // room and stand on the ambient wall while the figure forms; the pool, every shadow and the sources' lit tones all come with the switch, in the one frame)
  float on = step(0.5, uFld.x);
  float mask = on * max(footprint(F, ans), bay(F));
  // the quiet core: the text's rectangle grown 16u: one tone, no shadow
  vec4 T = mix(vec4(${Q.text.map(f1).join(', ')}), vec4(${A.text.map(f1).join(', ')}), ans);
  float off = max(max(T.x - F.x, F.x - T.z), max(T.y - F.y, F.y - T.w));
  float core = 1.0 - smoothstep(16.0, 26.0, off);
  // -- the shadows: each source where this place's ray of light crossed its plane (the source itself is drawn below, from the same two functions) --
  // (the lattice hangs where the top bar's words end on a frame 1,900u wide or wider; on a narrower one it hangs lower, under the bar, its one row of bays: CASTERS.lattice.low)
  vec3 hang = uRes.x / uU < ${f1(L.frame)} ? vec3(${v2(L.low)}, ${f1(L.row)}) : vec3(0.0, 0.0, ${f1(L.top)});
  float near = 1.0 - smoothstep(-SOFT * ${f1(BEAM.lattice)}, SOFT * ${f1(BEAM.lattice)}, latticeAt(w + ${f1(BEAM.lattice)} * RAY - hang.xy, hang.z));
  float sprig = sprigAt(w + ${f1(BEAM.sprig)} * RAY, SOFT * ${f1(BEAM.sprig)}, t);
  // the seated figure, where it sits: its particles block the rays that pass through them
  float fig = uFigAt.y * figureShade(w);
  float shadow = max(max(${FIELD_TONE.shadow.lattice.toFixed(2)} * near, ${FIELD_TONE.shadow.figure.toFixed(2)} * fig), ${FIELD_TONE.shadow.sprig.toFixed(2)} * sprig) * (1.0 - core);
  // the slot: beside the active row a short bar of the light stands over the core (it was a gap in the fret screen's shadow, which is gone)
  float slot = uSlot.z * smoothstep(uSlot.x - 3.0, uSlot.x, F.y) * (1.0 - smoothstep(uSlot.y, uSlot.y + 3.0, F.y)) * smoothstep(${f1(ASK_FIELD.slot[0] - 4)}, ${f1(ASK_FIELD.slot[0])}, F.x) * (1.0 - smoothstep(${f1(ASK_FIELD.slot[1])}, ${f1(ASK_FIELD.slot[1] + 4)}, F.x));
  // the wall's own bamboo under the pool: where its leaf shadow lies the light is laid thinner, and the wall as printed shows through (never under the words)
  float grain = ${FIELD_TONE.grain.toFixed(2)} * textureLod(tBam, (p + vec2(uBamX, 0.0)) / uRes, 0.0).r * (1.0 - core) * (1.0 - slot);
  // the light itself: flat in the core; outside it the light falls off toward the footprint's sides, least toward the upper right where it comes in and most toward
  // the lower left, the way it travels (the screen's own bamboo shows through it there)
  // (the fall from the core is 16 to 150u out: a rectangle of another tone inside the field would read as a card laid on the wall)
  vec2 out2 = F - 0.5 * (T.xy + T.zw);
  float lee = clamp(0.5 + 0.5 * dot(out2 / max(length(out2), 1.0), normalize(vec2(-RAY.x, RAY.y))), 0.0, 1.0);
  float lit = mask * (1.0 - shadow) * (1.0 - grain) * mix(1.0, mix(${FIELD_TONE.fall.near.toFixed(2)}, ${FIELD_TONE.fall.far.toFixed(2)}, lee), smoothstep(16.0, 150.0, off)) * cover / max(cover + wet, 1e-4);
  // its tone goes toward the peak where it comes in, over a broad stretch and not along the edge
  float lift = 0.8 * (1.0 - lee) * smoothstep(16.0, 170.0, off) * (1.0 - core);
  vec3 tone = mix(CORE, PEAK, min(1.0, lift + 0.9 * slot));
  // by day the wall round the field is carried toward top with the light (two layers as one: the dimmed wall, then the light over it)
  float dim = DIM_A * on;
  float a = 1.0 - (1.0 - dim) * (1.0 - lit);
  vec3 c = (DIM * dim * (1.0 - lit) + tone * lit) / max(a, 1e-4);
  // -- the sources themselves, over the wall and its light: each where the lens's own ray crosses its plane; lit where the light that passes it reaches the footprint --
  vec2 cs = (ew + (WALL_Z + ${f1(BEAM.sprig)} - ew.z) * along * dw).xy;
  vec2 cl = (ew + (WALL_Z + ${f1(BEAM.lattice)} - ew.z) * along * dw).xy;
  float edge = 0.7 * fwidth(cl.x);
  float bar = (1.0 - smoothstep(-edge, edge, latticeAt(cl - hang.xy, hang.z))) * cover / max(cover + wet, 1e-4);
  float leaf = sprigAt(cs, 0.7 * fwidth(cs.x), t) * cover / max(cover + wet, 1e-4);
  vec3 barC = mix(BAR_OFF, BAR_LIT, on * footprint(fieldOf(cl - ${f1(BEAM.lattice)} * RAY), ans));
  vec3 leafC = mix(LEAF_OFF, LEAF_LIT, on * footprint(fieldOf(cs - ${f1(BEAM.sprig)} * RAY), ans));
  // (the lattice first, the sprig over it: the sprig stands nearer the lens)
  c = mix(c, barC, bar / max(a + (1.0 - a) * bar, 1e-4));
  a = a + (1.0 - a) * bar;
  c = mix(c, leafC, leaf / max(a + (1.0 - a) * leaf, 1e-4));
  a = a + (1.0 - a) * leaf;
  gl_FragColor = vec4(c, a * min(1.0, cover + wet) * uFld.w * (1.0 - textureLod(tLine, p / uRes, 0.0).r));
}
`
}

/** The wall's own axes (light.ts toWall): a place of the world as (x along the wall, world y), and back from them at the wall's plane. */
export const WALL_AXES = { cos: Math.cos((SCREEN.yawDeg * Math.PI) / 180), sin: Math.sin((SCREEN.yawDeg * Math.PI) / 180), z: SCREEN.z }
