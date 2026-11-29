// Redesign v4, direction 02 (direction-02.md §1 tea set, §2): the tea tray on the slab's front right corner.
// Ink teapot (lathe body r100 x 128, lid, knob, spout, bail handle) and a paper cup (r48 x 58) of jade tea on
// an ink tray, with one steam stroke, over the cup behind the spout's mouth (amendment 06 §1: two at most; a second, from
// the spout's tip, rose across the label of the single that lies behind the tray, amendment 06 §2): a flat ribbon that faces the MAIN lens, on a smooth S, tapering to
// nothing, its top third dry-broken; stepped through eight baked phases.
import * as THREE from 'three'

import { FAM_LIT, rgb } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { NOISE, STEAM_BODY } from './shaders'

// D03a E1: the tray occupies .30 of the 750 mm slab; the set shrinks with it.
// Direction 04 §3: the table's right end, 0.06 T clear of the gourd; the set stands 1.55 to the player's 1 (the spec
// scales the player and the sleeves down by the same ratio and leaves the tea set: on the frame the two are one picture,
// and the player's own mm, which the flight, the bands and the track shots are written in, stand).
export const TRAY = { x: [650, 925] as [number, number], z: [30, 250] as [number, number], h: 10 }
export const POT = { x: 822, z: 118 }
export const CUP = { x: 700, z: 202 }
const S = 1.55
/**
 * Amendment 06 §1: one stroke. `wide`: 9u at its widest in MAIN (1.02 px a mm at the tray). The S: `sway`
 * mm to each side over `turns` of a wave, in 48 segments (12 showed their corners); its least radius on the frame is
 * measured by the capture script (24u asked).
 */
// (amendment 09 §2, the steam re-ruled: "never a cream slash": a wisp 2.5 mm wide (8 before), its tone what lies behind it carried 35% toward rain)
const STEAM = { ribbons: [1, 1], segs: 48, tall: 132, wide: 2.5, sway: 12, turns: 0.9, phases: 8 }
const RAD = Math.PI / 180
/**
 * Run 23 (amendment 12 section 1), the pour, mm: the kettle's `lift`; its `tip`, rad; the spout's tip `over` the lip and `inset` (a share of the mouth's
 * radius in from the lip, on the kettle's side); the cup's `wall`; the stream `thick` at the spout and where it lands; its tube; the pour's `age`, s
 * (700 ms of stream) and when the spout runs `dry` (the last bead is down before the kettle rights).
 */
const ARC = { lift: 45, tip: 38 * RAD, over: 35, inset: 0.25, wall: 2.2, thick: [3.5, 2], segs: 44, sides: 5, age: 0.7, dry: 0.58 }

// R44 (direction 04 amendment 16 section 5): the vessels' forms in section, mm (radius, height over the tray's top). One place: the print pass's kettle and
// cup (below), the tea view's own (tea-reading.ts), the tea's disc and the pour's wall all read these.
const QUARTER = Math.PI / 2
/** the kettle's body, foot to the lid's seat: 33 stations on two arcs that meet level at the belly's widest (r 62.5 at 32 of the set's own units, as it was built) */
export const POT_WALL: number[][] = [
  ...Array.from({ length: 13 }, (_, i) => { const y = 32 * (i / 12) ** 1.6; return [40 + 22.5 * Math.sin(QUARTER * (y / 32) ** 0.8), y] }),
  ...Array.from({ length: 20 }, (_, i) => { const u = (i + 1) / 20; return [34 + 28.5 * Math.cos(QUARTER * u ** 1.35), 32 + 48 * u] }),
].map(([r, y]) => [r * S, y * S])
/** its lid: a flange standing proud of the seat (the seam), then a dome to the knob's stalk */
export const POT_LID: number[][] = [
  [34.2, 80.2], [35, 80.9], [35, 81.7], [33.6, 82.8],
  ...Array.from({ length: 10 }, (_, i) => { const u = (i + 1) / 10; return [7 + 26.6 * Math.cos(QUARTER * u) ** 0.9, 82.8 + 9.2 * Math.sin(QUARTER * u)] }),
  [0, 92.2],
].map(([r, y]) => [r * S, y * S])
/** the cup's bowl, foot ring to lip: one curve, level where it leaves the ring and upright at the lip (r 46.5: the lip the pour was written for) */
const bowl = (t: number) => [22.4 + 24.1 * (1 - (1 - t) ** 3) ** (1 / 2.1), 4.5 + 50.59 * t]
/** the rim's bead: a round of the wall's own thickness, its crown at 56.19 */
const bead = (deg: number) => [45.4 + 1.1 * Math.cos(deg * RAD), 55.09 + 1.1 * Math.sin(deg * RAD)]
/** the cup's outer wall: the turned foot ring (r 23.5, 4.5 high, cut under), the bowl in 24 stations, the bead's outer quarter up to its crown */
export const CUP_WALL: number[][] = [[23.5, 0], [23.5, 1.5], [23.2, 3.2], [22.4, 4.5], ...Array.from({ length: 24 }, (_, i) => bowl((i + 1) / 24)), bead(30), bead(60), bead(90)]
/** from the crown down the inside: the bead's inner quarter, the bowl 2.2 mm in from its outside (along its own normal), the well */
export const CUP_INSIDE: number[][] = [
  bead(90), bead(120), bead(150),
  ...Array.from({ length: 25 }, (_, i) => {
    const t = 1 - i / 24, [a, b, p] = [bowl(Math.max(0, t - 1e-3)), bowl(Math.min(1, t + 1e-3)), bowl(t)]
    const [dr, dh] = [b[0] - a[0], b[1] - a[1]], n = Math.hypot(dr, dh)
    return [p[0] - (ARC.wall * dh) / n, p[1] + (ARC.wall * dr) / n]
  }),
  [14, 6.55], [0, 6.4],
]
/** the handle: half a round over the lid, lug to lug, in the plane of the spout (its radius, its middle's height over the tray) */
export const BAIL = { r: 36 * S, y: 78 * S }
/** R44 (amendment 16b section 5): the two lugs on the shoulder, pierced rings 10 mm tall in the handle's plane: how far from the axis each stands and its hole's middle over the tray; the handle hooks through them */
export const LUG = { x: 38.6 * S, y: 76.4 * S + 2.6 }
/** and the spout's mouth: cut this far off square (its lower lip reaches further), rad */
const CUT = 25 * RAD
/** a section's radius at a height (its stations rise) */
export const sectionAt = (section: number[][], h: number) => {
  for (let i = 1; i < section.length; i++) if (h <= section[i][1]) { const [[r0, h0], [r1, h1]] = [section[i - 1], section[i]]; return r0 + (r1 - r0) * Math.min(1, Math.max(0, (h - h0) / (h1 - h0))) }
  return section[section.length - 1][0]
}

/**
 * Run 21 (amendment 08 section 2; round 13: "E11 ready light, lower-right kettle/cup: nearly flat filled shapes"). By day the print pass shades a body
 * toward topShade and no further: that is the kettle's own token and a step from the cup's, so each printed as one fill inside a line. By day the two print
 * their own light instead (the cartridge's shell does the same; the print fragment is not touched): by how far a face turns to the lantern, lit, a half-tone
 * and a shade side (0.84 and 0.68 of the lit tone on soft ramps), the shade limb lifted to 0.78 over its last tenth (the pale top bounces), and one point
 * of sheet: `point` is its line (h: the cosine between the face and the mirror direction of the lantern at the lens).
 */
const dayBody = (key: V3, lit: readonly number[], shade: readonly number[], point: string) => `
  {
    vec3 Lv = normalize((viewMatrix * vec4(${key.map((v) => v.toFixed(4)).join(', ')}, 0.0)).xyz);
    float s = dot(n, Lv);
    float w = 0.5 * (1.0 - smoothstep(0.18, 0.48, s)) + 0.5 * (1.0 - smoothstep(-0.48, -0.18, s));
    w = mix(w, 0.69, 1.0 - smoothstep(-1.0, -0.8, s));
    col = mix(vec3(${lit.map((v) => v.toFixed(4)).join(', ')}), vec3(${shade.map((v) => v.toFixed(4)).join(', ')}), w);
    float h = dot(n, normalize(Lv + vec3(0.0, 0.0, 1.0)));
    ${point}
    fam = 5.0;
  }`
const lum = (c: readonly number[]) => { const l = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] }
const mix3 = (a: readonly number[], b: readonly number[], t: number) => a.map((v, i) => v + (b[i] - v) * t)
/** `from` carried toward `to` until its luminance is `share` of what it was */
const darker = (from: readonly number[], to: readonly number[], share: number) => { let t = 0; while (t < 1 && lum(mix3(from, to, t)) > share * lum(from)) t += 0.005; return mix3(from, to, t) }
/** the outline round a set of points (x, z), counter-clockwise */
const hull = (pts: number[][]) => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cr = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (l: number[][]) => { const h: number[][] = []; for (const q of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q) } h.pop(); return h }
  return [...half(p), ...half(p.reverse())]
}

/** `yawDeg`: the yaw of the lens the steam ribbons face; `lamp`: where the lantern hangs (the day's key is on its bearing). */
export function buildTea(kit: Kit, yawDeg: number, lamp: V3 = [325, 1050, 30]) {
  const { span, mesh } = kit
  const { INK, SHEET, TOP_SHADE, TOP_FLAT, ROW, JADE_DEEP } = kit.ink
  const y0 = TOP_Y + TRAY.h
  const day = kit.look?.theme === 'light' && kit.d04 && !!kit.look?.pal
  const turned = (section: number[][], segs: number) => new THREE.LatheGeometry(section.map(([r, h]) => new THREE.Vector2(r, h)), segs)
  const both = { side: THREE.DoubleSide }

  const trayId = kit.peekId()
  // round 5: the tray's top is `top`, a step off the kettle's wash, so the kettle's foot does not run into it
  kit.brush.tag = { name: 'tray', group: 2 }
  kit.brush.warp = 1
  kit.brush.stroke = 239 // amendment 08 §1
  kit.brush.plain = 'py' // amendment 10: a tray 12 mm high holds no taper: its top is one plain stroke, no lift
  kit.brush.lift = 0
  span(TRAY.x, [TOP_Y, y0], TRAY.z, { py: kit.look?.theme === 'dark' ? TOP_SHADE : TOP_FLAT, rest: INK }) // amendment 08 §2: by night `topShade` on the slab's `top`
  kit.brush.stroke = 0
  kit.brush.plain = ''
  kit.brush.lift = 0.6
  // run 21, by day: the shadows the kettle and the cup lay on the tray, away from the lantern (amendment 08 section 2: "its shadow on the tray 1.3:1"; the
  // print pass's own cast shadow is 1.08:1 there by day): each a flat mark lying on the tray's top, the outline of the body's rings as the lantern throws
  // them, kept inside the tray. `rings`: x, z, radius, height over the tray. Of the tray's own part (its id): the kettle and the cup keep their contour where they
  // stand on a shadow (as a mark, a part of its own, the pass drew no line between a body's shade side and the shadow under it).
  const cast = (rings: number[][]) => {
    const pts = rings.flatMap(([x, z, r, up]) => { const k = up / (lamp[1] - y0 - up); return Array.from({ length: 40 }, (_, i) => [x + (x - lamp[0]) * k + r * Math.cos((i * Math.PI) / 20), z + (z - lamp[2]) * k + r * Math.sin((i * Math.PI) / 20)]) })
    const edge = hull(pts).map(([x, z]) => [Math.min(TRAY.x[1] - 1.5, Math.max(TRAY.x[0] + 1.5, x)), Math.min(TRAY.z[1] - 1.5, Math.max(TRAY.z[0] + 1.5, z))])
    const mid = [0, 1].map((k) => edge.reduce((a, q) => a + q[k], 0) / edge.length)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(edge.flatMap((q, i) => { const n = edge[(i + 1) % edge.length]; return [mid[0], y0 + 0.4, mid[1], n[0], y0 + 0.4, n[1], q[0], y0 + 0.4, q[1]] }), 3))
    geo.computeVertexNormals()
    const pal = kit.look!.pal!
    return mesh(geo, { fam: FAM_LIT, weight: 0, col: mix3(rgb(pal.top), rgb(pal.topShade), 0.8) as unknown as typeof SHEET.col }, [0, 0, 0], { cast: false, id: trayId, parent: shade })
  }
  // R43: built in both themes (a change of theme re-tones the parts that stand: tone.ts answers them one for one) and drawn by day: their group is the day's
  const shade = new THREE.Group()
  shade.visible = day
  kit.scene.add(shade)
  const shadows = { pot: cast([[POT.x, POT.z, 40 * S, 0], [POT.x, POT.z, 62.5 * S, 30 * S], [POT.x, POT.z, 50 * S, 68 * S]]), cup: cast([[CUP.x, CUP.z, CUP_WALL[0][0], 0], [CUP.x, CUP.z, 30 * S, 36.25 * S]]) }
  kit.wash.value = 1 // amendment 04 §4: kettle, cup and steam are washed; the tray is the slab's
  /** by day a body prints its own light (`dayBody`): the mesh's material made again with that body, under the brush as it stands */
  const own = (m: THREE.Mesh, ink: typeof SHEET, at: V3, lit: readonly number[], shade: readonly number[], point: string, side: THREE.Side = THREE.DoubleSide, high = 1) => {
    // (R43: the day's material is made by night too, and worn by day: the two themes' builds make the same things in the same order)
    // (`high`: how much of the lantern's height the key keeps: the cup's wall leans out and down, and under the whole of it no part of the wall is lit)
    const to = [lamp[0] - at[0], (lamp[1] - at[1]) * high, lamp[2] - at[2]]
    const d = Math.hypot(...to)
    const worn = kit.mat(ink, m.userData.id as number, side, dayBody([to[0] / d, to[1] / d, to[2] / d], lit, shade, point))
    if (day) m.material = worn
    return m
  }

  // teapot: body, lid, knob, spout at 40 degrees toward the cup (-X), bail over the lid
  const potId = kit.peekId()
  // Round 5: the body is one wash, a step off the wall behind it, so its tide line (one step darker than the darker of
  // the two) shows where they meet; no band rounds it. The lid is told from it by a hard step. By night `row` under a
  // `top` lid (anything darker is lost on the night wall: a flat mass); by day `topShade` under a `row` lid.
  const dark = kit.look?.theme === 'dark'
  // amendment 08 §2: by night the kettle stands toward the lantern: `top` (on the `topShade` wall) under a `row` lid
  const BODY = dark ? TOP_FLAT : TOP_SHADE
  const LID = kit.d04 ? BODY : ROW // direction 04 §1: no second tone
  kit.brush.tag = { name: 'kettle', group: 2, pale: dark }
  kit.brush.warp = 2
  kit.brush.round = 1 // amendment 07 §1(c): body, lid and spout take the one shade stroke
  // amendment 09 §2: the kettle is one group about the foot of its own axis: it lifts, turns its spout over the cup and tips to pour (`pour`, below)
  const pot = new THREE.Group()
  pot.position.set(POT.x, y0, POT.z)
  pot.rotation.order = 'YXZ'
  kit.scene.add(pot)
  // run 21, by day: cast iron: its lit side between topShade and top (0.8 of the tray's top, so it is the darkest of the tea things), its shade side toward ink, one dull patch of sheet on its shoulder
  const iron = mix3(rgb(kit.look!.pal!.topShade), rgb(kit.look!.pal!.top), 0.35)
  const ironShade = darker(iron, rgb(kit.look!.pal!.ink), 0.68)
  const DULL = 'col = mix(col, C_SHEET, 0.3 * smoothstep(0.93, 0.985, h));'
  const potAt: V3 = [POT.x, y0 + 50 * S, POT.z]
  // R44 (amendment 16 section 5): a smooth profile (POT_WALL, POT_LID), the lid's flange proud of its seat
  own(mesh(turned(POT_WALL, 96), BODY, [0, 0, 0], { ...both, parent: pot }), BODY, potAt, iron, ironShade, DULL)
  own(mesh(turned(POT_LID, 96), LID, [0, 0, 0], { ...both, parent: pot }), LID, potAt, iron, ironShade, DULL)
  kit.brush.tag = { name: 'kettle', group: 2 }
  kit.brush.warp = 1
  kit.brush.round = 0
  // (`dark`: the knob and the spout's mouth are the kettle's ink in the tea view's own drawing of it too, tea-reading.ts)
  mesh(new THREE.SphereGeometry(8 * S, 32, 16), INK, [0, 98 * S, 0], { parent: pot }).name = 'dark'
  const lean = 50 * RAD // from upright toward -X: the spout's mouth looks up 40 degrees
  const tip: V3 = [POT.x - (50 + 60 * Math.sin(lean)) * S, y0 + (34 + 60 * Math.cos(lean)) * S, POT.z]
  // round 6: the spout is of the body's part (one wash): at its root the line between the two was a dash of 2 to 5 px
  kit.brush.tag = { name: 'kettle', group: 2, pale: dark }
  kit.brush.warp = 2
  kit.brush.round = 1
  // R44: a tapered, curved spout: out of the belly level, up, and to the mouth the straight one had (the same tip, the same lean: the pour's numbers stand)
  const tipL = [-(50 + 60 * Math.sin(lean)) * S, (34 + 60 * Math.cos(lean)) * S]
  const neck = new THREE.CubicBezierCurve3(new THREE.Vector3(-48 * S, 27 * S, 0), new THREE.Vector3(-73 * S, 28 * S, 0), new THREE.Vector3(tipL[0] + 26 * S * Math.sin(lean), tipL[1] - 26 * S * Math.cos(lean), 0), new THREE.Vector3(tipL[0], tipL[1], 0))
  const neckGeo = new THREE.TubeGeometry(neck, 28, 1, 24, false)
  const [neckPos, at3, mid3] = [neckGeo.getAttribute('position'), new THREE.Vector3(), new THREE.Vector3()]
  for (let i = 0; i <= 28; i++) {
    neck.getPointAt(i / 28, mid3)
    for (let j = 0; j <= 24; j++) { at3.fromBufferAttribute(neckPos, i * 25 + j).sub(mid3).multiplyScalar((6 + 3.6 * (1 - i / 28) ** 1.4) * S); const cut = -Math.tan(CUT) * (at3.x * Math.cos(lean) + at3.y * Math.sin(lean)) * Math.max(0, (i - 24) / 4); at3.add(mid3); neckPos.setXYZ(i * 25 + j, at3.x - cut * Math.sin(lean), at3.y + cut * Math.cos(lean), at3.z) }
  }
  own(mesh(neckGeo, BODY, [0, 0, 0], { id: potId, parent: pot }), BODY, potAt, iron, ironShade, '', THREE.FrontSide)
  // (R44, 16b section 5: a taper of 1.6 to 1; the mouth cut 25 degrees off square and open: its wall's rim, 1.75 mm, round the ink inside)
  const rim = own(mesh(new THREE.RingGeometry(4.87 * S, 6 * S, 32).rotateX(-Math.PI / 2), BODY, [tipL[0], tipL[1], 0], { id: potId, parent: pot }), BODY, potAt, iron, ironShade, '')
  rim.rotation.z = lean - CUT
  rim.scale.x = 1 / Math.cos(CUT)
  // two lugs on the shoulder: pierced rings, the handle's ends hooked through them (tea-reading.ts)
  for (const side of [-1, 1]) own(mesh(new THREE.TorusGeometry(3.4 * S, 1.35 * S, 12, 28), BODY, [side * LUG.x, LUG.y, 0], { id: potId, parent: pot }), BODY, potAt, iron, ironShade, '', THREE.FrontSide)
  // the spout's mouth, ink
  kit.brush.tag = { name: 'kettle', group: 2 }
  kit.brush.warp = 1
  kit.brush.round = 0
  const mouth = mesh(new THREE.CircleGeometry(4.87 * S, 32).rotateX(-Math.PI / 2), INK, [tipL[0] - 0.3 * Math.sin(lean - CUT), tipL[1] + 0.3 * Math.cos(lean - CUT), 0], { id: potId, parent: pot })
  mouth.rotation.z = lean - CUT
  mouth.scale.x = 1 / Math.cos(CUT)
  mouth.name = 'dark'
  // round 6: the bail is whole (amendment 06 §1 changes amendment 04 §4.3: MAIN has two dry breaks at most, both on the floor)
  kit.brush.tag = { name: 'kettle', group: 2, thick: 14 * S }
  kit.brush.warp = 1
  kit.brush.round = 0
  // direction 04 amendment 01 §5: the handle is a brushed stroke (feed-scene.ts boneList), one arc from lug to lug, landing at the lug nearer the lens
  const bail = kit.d04 ? Array.from({ length: 13 }, (_, i): V3 => [POT.x - BAIL.r * Math.cos((i * Math.PI) / 12), y0 + BAIL.y + BAIL.r * Math.sin((i * Math.PI) / 12), POT.z]) : null
  const bailHome = bail?.map((p): V3 => [p[0], p[1], p[2]])
  if (!bail) mesh(new THREE.TorusGeometry(36 * S, 7 * S, 16, 48, Math.PI), INK, [0, 78 * S, 0], { parent: pot })

  const cupId = kit.peekId()
  // amendment 03 §4: glazed celadon, the tea view's cup's own glaze (tea-view.ts): by night between `glass` and `rain`, by day `top`
  const pal = kit.look?.pal
  const CELADON = pal && kit.d04 ? { ...SHEET, col: dark ? (rgb(pal.glass).map((v, i) => v + (rgb(pal.rain)[i] - v) * 0.62) as unknown as typeof SHEET.col) : rgb(pal.top) } : SHEET
  // teacup, paper; tea, jade
  kit.brush.tag = { name: 'cup', group: 2, pale: true }
  kit.brush.round = 1
  // run 21, by day: glazed celadon: its lit side between top and glass, its shade side toward topShade, one hard point of sheet; its inner wall is lit on the other side (a face turned from the lens is read from behind)
  const glaze = mix3(rgb(pal!.top), rgb(pal!.glass), 0.6)
  const cupParts = [
    own(mesh(turned(CUP_WALL, 128), CELADON, [CUP.x, y0, CUP.z], both), CELADON, [CUP.x, y0 + 18 * S, CUP.z], glaze, darker(glaze, rgb(pal!.topShade), 0.68), 'col = mix(col, C_SHEET, step(0.992, h));', THREE.DoubleSide, 0.3),
    // amendment 09 §2 (the owner: "The cup should be empty now"): at rest the cup's floor in the glaze, under the lip's shadow; no tea
    mesh(new THREE.CircleGeometry(sectionAt(CUP_WALL, 6.7), 48).rotateX(-Math.PI / 2), pal && kit.d04 ? { ...CELADON, col: CELADON.col.map((v) => v * (dark ? 0.55 : 0.86)) as unknown as typeof SHEET.col } : TOP_SHADE, [CUP.x, y0 + 6.7, CUP.z], { cast: false }),
  ]
  // the tea poured into it as the about view opens (`pour`): it rises from the floor to 0.85 of the cup's depth; not drawn at rest
  const teaDisc = mesh(new THREE.CircleGeometry(26 * S, 48).rotateX(-Math.PI / 2), JADE_DEEP, [CUP.x, y0 + 27 * S, CUP.z], { cast: false })
  teaDisc.visible = false
  teaDisc.scale.setScalar(1e-4)
  cupParts.push(shadows.cup) // (the cup's shadow goes with the cup while the tea view's cup stands at the lens)
  // and the stream from the spout: a ribbon 3 mm wide, jade carried 40% toward rain, a lit face (flat, no shadow)
  // run 23 (amendment 12 section 1; the owner: "The teapot pour directly clips into the cup"): a tube along the water's own falling arc (`arc`, below),
  // its rings laid again each step of the pour; never drawn at rest
  const streamGeo = new THREE.BufferGeometry()
  streamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((ARC.segs + 1) * ARC.sides * 3), 3))
  streamGeo.setIndex(Array.from({ length: ARC.segs * ARC.sides }, (_, n) => { const [i, j] = [Math.floor(n / ARC.sides), n % ARC.sides]; const [a, b] = [i * ARC.sides + j, i * ARC.sides + ((j + 1) % ARC.sides)]; return [a, a + ARC.sides, b, b, a + ARC.sides, b + ARC.sides] }).flat())
  streamGeo.computeVertexNormals()
  const stream = mesh(streamGeo, { fam: FAM_LIT, weight: 0, col: pal ? (rgb(pal.jade).map((v, i) => v + (rgb(pal.rain)[i] - v) * 0.4) as unknown as typeof SHEET.col) : JADE_DEEP.col }, [0, 0, 0], { cast: false, side: THREE.DoubleSide })
  stream.visible = false
  stream.frustumCulled = false
  const tipAt = new THREE.Vector3()
  /** from the cup toward the kettle on the tray, unit; the kettle's turn that points its spout down that line */
  const away = [(POT.x - CUP.x) / Math.hypot(POT.x - CUP.x, POT.z - CUP.z), (POT.z - CUP.z) / Math.hypot(POT.x - CUP.x, POT.z - CUP.z)]
  const bearing = Math.atan2(CUP.z - POT.z, POT.x - CUP.x)
  /** the spout's tip in the kettle's own frame (x toward the cup is negative), mm */
  const SPOUT = [-(50 + 60 * Math.sin(lean)) * S, (34 + 60 * Math.cos(lean)) * S]
  const LIP = { r: 30 * S, inner: 30 * S - ARC.wall, y: 36.25 * S }
  let tipHeight = ARC.over
  const landing: V3 = [0, 0, 0]
  const sm = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
  /**
   * The kettle `k` of the way into its pour (0 home .. 1 pouring), three beats: it lifts 45 mm (to 0.42), swings its spout down the line to the cup and
   * draws back until the tip stands over the mouth a quarter of the mouth's radius in from the lip on its own side (to 0.75), then tips 38 degrees ABOUT
   * ITS SPOUT (the body and handle rise behind, as a hand pours) while the tip comes down to 35 mm over the lip. Tipped about its foot, as before, the tip
   * went 38 mm past the cup's middle and 9 mm under the lip: through the wall. Returns the kettle's place, turn and tilt and its tip's height over the tray.
   */
  const kettleAt = (k: number) => {
    const [a, b, c] = [sm(k / 0.42), sm((k - 0.42) / 0.33), sm((k - 0.75) / 0.25)]
    const tilt = ARC.tip * c
    const [reach, drop] = [-(SPOUT[0] * Math.cos(tilt) - SPOUT[1] * Math.sin(tilt)), SPOUT[0] * Math.sin(tilt) + SPOUT[1] * Math.cos(tilt)]
    const tipY = SPOUT[1] + ARC.lift * a + (LIP.y + tipHeight - SPOUT[1] - ARC.lift) * c
    const back = (Math.hypot(POT.x - CUP.x, POT.z - CUP.z) - (1 - ARC.inset) * LIP.inner + SPOUT[0]) * -b + (reach + SPOUT[0])
    return { x: POT.x + away[0] * back, y: tipY - drop, z: POT.z + away[1] * back, yaw: bearing * b, tilt, tipY, reach }
  }
  /** the water's speed out of the spout, mm a second: it lands on the tea's middle when the cup is half full (a true fall: level out of the spout, then gravity) */
  const fallS = (h: number) => Math.sqrt((2 * Math.max(0, h)) / 9810)
  const exitSpeed = () => ((1 - ARC.inset) * LIP.inner) / ((fallS(LIP.y + tipHeight - 3 * S) + fallS(LIP.y + tipHeight - 27 * S)) / 2)
  let speed = exitSpeed()
  /**
   * How thick the water is that left the spout `e` s into the pour, as a share of the rope (0: none): three beads, then one rope, thinning into five beads
   * at its end. What is in the air `t` s below the spout left it at `age - t`: so the front falls, and the last beads fall after the spout has run dry.
   */
  const water = (e: number) => {
    if (e < 0 || e > ARC.dry) return 0
    const bead = (x: number) => Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, (x % 0.025) / 0.014))))
    if (e < 0.075) return bead(e)
    if (e < ARC.dry - 0.125) return 1
    return bead(e - (ARC.dry - 0.125)) * (1 - 0.4 * ((e - (ARC.dry - 0.125)) / 0.125))
  }
  /** the stream's ring `i` with the tea at `fill` and the pour `age` s old: its middle, mm from the cup's axis (toward the kettle) and over the tray, and its radius */
  const arc = (i: number, fill: number, age: number) => {
    const top = LIP.y + tipHeight
    const basin = tipHeight === ARC.over ? 0 : 2 * Math.max(0, Math.ceil(3 * fill - 1e-6) - 1)
    const t = (i / ARC.segs) * fallS(top - (3 + 24 * fill) * S + basin)
    return { out: (1 - ARC.inset) * LIP.inner - speed * t, up: top - 4905 * t * t, r: (ARC.thick[0] + (ARC.thick[1] - ARC.thick[0]) * (i / ARC.segs)) / 2 * water(age - t) }
  }
  /** the cup's wall in section, mm (radius, height over the tray): the lathe's own stations (CUP_WALL), and how far a point stands from its solid (2.2 mm thick, inward of them) */
  const WALL_AT = CUP_WALL.map(([r, h]) => [r - ARC.wall / 2, h])
  const toWall = (out: number, up: number) => {
    let least = Infinity
    for (let i = 0; i + 1 < WALL_AT.length; i++) {
      const [[r0, h0], [r1, h1]] = [WALL_AT[i], WALL_AT[i + 1]]
      const k = Math.min(1, Math.max(0, ((Math.abs(out) - r0) * (r1 - r0) + (up - h0) * (h1 - h0)) / ((r1 - r0) ** 2 + (h1 - h0) ** 2)))
      least = Math.min(least, Math.hypot(Math.abs(out) - r0 - (r1 - r0) * k, up - h0 - (h1 - h0) * k) - ARC.wall / 2)
    }
    return least
  }
  /** `info().tea.pour`: the whole pour walked once, 2 ms a step (it is one fixed path: the same numbers before and after it runs) */
  let poured: { wall: number; lip: number; land: number; spout: number } | null = null
  const pourInfo = () => {
    if (poured) return poured
    const m = { wall: Infinity, lip: Infinity, land: 0, spout: Infinity }
    for (let ms = 0; ms <= 700; ms += 2) {
      const [fill, lipS] = [ms / 700, fallS(tipHeight)]
      for (let i = 0; i <= ARC.segs; i++) { const p = arc(i, fill, (ms / 700) * ARC.age); if (p.r > 0) m.wall = Math.min(m.wall, toWall(p.out, p.up) - p.r) }
      m.land = Math.max(m.land, Math.abs(arc(ARC.segs, fill, 1).out))
      m.lip = Math.min(m.lip, LIP.inner - Math.abs((1 - ARC.inset) * LIP.inner - speed * lipS) - ARC.thick[0] / 2)
    }
    // the spout's underside over the lip's level, through the lift, the swing and the tip: its mouth's rim (r 6 S) and its root's (r 9 S, 60 S back along it)
    for (let k = 0; k <= 1.0001; k += 0.01) {
      const p = kettleAt(k)
      // (the lowest point of its mouth's rim, r 6 S; its root stands 80 mm outside the lip)
      m.spout = Math.min(m.spout, p.tipY - 6 * S * Math.sin(lean + p.tilt) - LIP.y)
    }
    return (poured = { wall: Math.round(m.wall * 100) / 100, lip: Math.round(m.lip * 100) / 100, land: Math.round(m.land * 100) / 100, spout: Math.round(m.spout * 100) / 100 })
  }

  kit.brush.tag = null
  kit.brush.warp = kit.brush.round = 0
  // amendment 07 §2: where the cup stood while it is at the lens: one ring of tea on the tray, jade, faint (a mark: flat, no line; shown by the scene)
  const ring = mesh(new THREE.RingGeometry(CUP_WALL[0][0] - 1.7, CUP_WALL[0][0], 64).rotateX(-Math.PI / 2), { ...JADE_DEEP, col: pal ? (rgb(dark ? pal.topShade : pal.top).map((v, i) => v + (rgb(pal.jade)[i] - v) * 0.3) as unknown as typeof SHEET.col) : JADE_DEEP.col }, [CUP.x, y0 + 0.4, CUP.z], { cast: false, id: -kit.newId() })
  ring.visible = false
  const steamId = kit.peekId()
  // steam: `sheet` in both themes (amendment 04 §4.4); no outline (negative id), no shadow (layer 2)
  const right: V3 = [Math.cos(yawDeg * RAD), 0, -Math.sin(yawDeg * RAD)]
  const ink = pal && kit.d04 ? { ...SHEET, col: rgb(dark ? pal.topShade : pal.top).map((v, i) => v + (rgb(pal.rain)[i] - v) * 0.35) as unknown as typeof SHEET.col } : SHEET
  const rows = STEAM.segs + 1
  const cupTop: V3 = [CUP.x, y0 + 30 * S, CUP.z]
  // The stroke stands 62 mm behind the cup along MAIN's line of sight (the same column of that frame) and starts 70 mm
  // higher, just over the spout that reaches across the cup: it rises from the spout, and touches none of its lines.
  // Before the spout, behind it, or rising past it from the cup, it cut the spout's lines into bits of 1 to 5 px.
  const back = 62
  const pitch = 23 * RAD
  const rise: V3 = [cupTop[0] + back * Math.cos(pitch) * right[2], cupTop[1] - back * Math.sin(pitch) + 70, cupTop[2] - back * Math.cos(pitch) * right[0]]
  const sources = [rise].map((from, s) => {
    const ribbons = STEAM.ribbons[s]
    /** vertex positions of this source's ribbons at one baked phase */
    const bake = (phase: number) => {
      const pos: number[] = []
      for (let r = 0; r < ribbons; r++) {
        const tall = STEAM.tall * (1 - 0.05 * r)
        for (let i = 0; i < rows; i++) {
          const t = i / STEAM.segs
          // an S that grows from the source and turns through the phases; it leaves the source straight (t (2 - t): no corner there)
          const mid = STEAM.sway * t * (2 - t) * Math.sin(2 * Math.PI * (STEAM.turns * t - phase / STEAM.phases) + s * 1.9)
          // (the power: full for most of its length, so the top third can hold a slit, and to a point over its last tenth)
          const half = (STEAM.wide / 2) * Math.sin(Math.PI * t) ** 0.35
          for (const side of [-1, 1]) pos.push(from[0] + right[0] * (mid + side * half), from[1] + tall * t, from[2] + right[2] * (mid + side * half))
        }
      }
      return new Float32Array(pos)
    }
    const baked = Array.from({ length: STEAM.phases }, (_, k) => bake(k))
    const uv: number[] = []
    const index: number[] = []
    for (let r = 0; r < ribbons; r++) {
      for (let i = 0; i < rows; i++) uv.push(0, i / STEAM.segs, 1, i / STEAM.segs)
      for (let i = 0; i < STEAM.segs; i++) {
        const a = (r * rows + i) * 2
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(baked[0].slice(), 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const id = -kit.newId()
    const m = mesh(geo, ink, [0, 0, 0], { id, cast: false, side: THREE.DoubleSide })
    m.matrixAutoUpdate = false
    const params = new THREE.Vector4(0, s * 3.7 + 1, STEAM.wide, 0) // w: the share of the stroke not yet drawn (§4 Arrive)
    m.material = kit.mat(ink, id, THREE.DoubleSide, STEAM_BODY, params, NOISE)
    m.receiveShadow = false
    m.frustumCulled = false
    m.layers.set(2)
    return { geo, baked, params, mesh: m, from }
  })
  const [leanAxis, leanM] = [new THREE.Vector3(...right), new THREE.Matrix4()]
  kit.wash.value = 0

  return {
    /** R43: the theme changed: the shadows the kettle and the cup lay on the tray are the day's */
    retone() { shade.visible = kit.look?.theme === 'light' && kit.d04 },
    partIds: { tray: [trayId], pot: Array.from({ length: cupId - potId }, (_, i) => potId + i), cup: Array.from({ length: steamId - cupId }, (_, i) => cupId + i), steam: sources.map((_, i) => -(steamId + i)) },
    /**
     * Run 4 (amendment 06 §3): the ribbon faces MAIN's lens and stands upright: under the tea view's high lens it was a white
     * tick on the kettle. It leans away from MAIN's lens about its source by `angle` rad, so a lens over it sees it trail off the spout.
     */
    steamLean(angle: number) {
      for (const s of sources) {
        s.mesh.matrix.makeTranslation(...s.from).multiply(leanM.makeRotationAxis(leanAxis, -angle)).multiply(leanM.makeTranslation(-s.from[0], -s.from[1], -s.from[2]))
        s.mesh.matrixWorldNeedsUpdate = true
      }
    },
    /**
     * Amendment 09 §2, the pour: `tip` 0..1: the kettle lifts 40 mm, turns its spout over the cup and tips 35 degrees; `fill` 0..1: the tea in the tray's
     * cup (0: none, the cup empty; 1: 0.85 of its depth), the stream standing from the spout to it while it rises. The handle's stroke goes with the kettle.
     */
    pour(tip: number, fill: number) {
      const at = kettleAt(tip)
      pot.position.set(at.x, y0 + at.y, at.z)
      pot.rotation.set(0, at.yaw, at.tilt)
      pot.updateMatrixWorld(true)
      if (bail && bailHome) bailHome.forEach((p, i) => { tipAt.set(p[0] - POT.x, p[1] - y0, p[2] - POT.z).applyMatrix4(pot.matrixWorld); bail[i] = [tipAt.x, tipAt.y, tipAt.z] })
      const level = y0 + (3 + 24 * fill) * S
      teaDisc.visible = fill > 0
      teaDisc.position.y = level
      // (hidden by size as well: the scene's own passes over a part's meshes set `visible` for the whole cup)
      teaDisc.scale.setScalar(fill > 0 ? (sectionAt(CUP_WALL, Math.max(6.7, level - y0)) - 0.4) / (26 * S) : 1e-4)
      // the stream: only from the kettle fully tipped (its tip then stands where `arc` starts); each ring a small polygon about the arc, level
      stream.visible = fill > 0 && fill < 1 && tip >= 1
      if (stream.visible) {
        const pos = streamGeo.getAttribute('position') as THREE.BufferAttribute
        for (let i = 0; i <= ARC.segs; i++) {
          const p = arc(i, fill, fill * ARC.age)
          if (i === ARC.segs) {
            landing[0] = away[0] * p.out
            landing[1] = p.up - (level - y0)
            landing[2] = away[1] * p.out
          }
          for (let j = 0; j < ARC.sides; j++) { const a = (j / ARC.sides) * 2 * Math.PI; pos.setXYZ(i * ARC.sides + j, CUP.x + away[0] * p.out + p.r * Math.cos(a), y0 + p.up, CUP.z + away[1] * p.out + p.r * Math.sin(a)) }
        }
        pos.needsUpdate = true
      }
      teaDisc.updateMatrixWorld(true)
    },
    /** `info().tea.pour` (amendment 12 section 1): the stream's least distance to the cup's wall, its inset where it crosses the lip's level, how far from the tea's middle it lands, the spout's underside over the lip; mm */
    pourInfo,
    landing,
    setTilePour(on: boolean) {
      // Its mouth tilts nearly horizontal. At 40 mm on centre the lower rim clears 30 mm.
      tipHeight = on ? 40 : ARC.over
      speed = exitSpeed()
      poured = null
    },
    /** amendment 06 §1: the cup's own meshes (while the tea view's cup stands before the lens its place on the tray is empty) */
    cupParts,
    potGroup: pot,
    /** run 24 (amendment 12 section 1): the cup's id and its glaze, for the cup made again and the tile of its set (tile.ts) */
    cupId,
    glaze: CELADON,
    /** run 25 (amendment 12 section 1, item 6): the tea's own material, for the tea that goes with the cup made again when it is picked up (tile.ts) */
    teaInk: teaDisc.material,
    /** run 26: on the tile's road the tea is the made-again cup's own (tile.ts): this disc stays on the tray when that cup is picked up, so it is not drawn there */
    noDisc() { teaDisc.visible = false; teaDisc.scale.setScalar(1e-4); teaDisc.updateMatrixWorld(true) },
    /**
     * Run 25, a layer poured back ("from the kettle's own tilt, no lift"): the kettle tilts where it stands, `k` 0..1 of 12 degrees toward the cup, on the
     * edge of its foot (the foot's far side lifts; nothing goes under the tray). The handle's stroke goes with it. `pour(0, fill)` stands it home again.
     */
    nod(k: number) {
      const a = 12 * RAD * k
      pot.position.set(POT.x - 40 * S * (1 - Math.cos(a)), y0 + 40 * S * Math.sin(a), POT.z)
      pot.rotation.set(0, 0, a)
      pot.updateMatrixWorld(true)
      if (bail && bailHome) bailHome.forEach((p, i) => { tipAt.set(p[0] - POT.x, p[1] - y0, p[2] - POT.z).applyMatrix4(pot.matrixWorld); bail[i] = [tipAt.x, tipAt.y, tipAt.z] })
    },
    /** amendment 07 §2: the ring of tea left on the tray where the cup stood */
    ring,
    /** Show baked phase `k` (0..7): six steps a second while the scene moves, one phase under reduced motion. */
    steam(k: number) {
      for (const s of sources) {
        const attr = s.geo.getAttribute('position') as THREE.BufferAttribute
        ;(attr.array as Float32Array).set(s.baked[k % STEAM.phases])
        attr.needsUpdate = true
        s.params.x = k % STEAM.phases
      }
    },
    /** §4 Arrive: the stroke is drawn foot to tip: `k` of it stands (1: whole). */
    reveal(k: number) {
      for (const s of sources) s.params.w = 1 - k
    },
    steamBox: { min: [rise[0] - 30, rise[1], rise[2] - 30] as V3, max: [rise[0] + 30, rise[1] + STEAM.tall, rise[2] + 30] as V3 },
    /** the teapot including its spout and bail */
    all: { min: [tip[0] - 10, y0, POT.z - 62.5 * S] as V3, max: [POT.x + 62.5 * S, y0 + 119 * S, POT.z + 62.5 * S] as V3 },
    /** amendment 01 §5: the handle's path, lug to lug (null: it is a modelled bail) */
    bail,
    /** what was built, mm: for the box report and the stroke count */
    built: { potR: 62.5 * S, potH: 80 * S, cupR: 30 * S, cupH: 36.25 * S, strokes: STEAM.ribbons[0] + STEAM.ribbons[1], steamRise: STEAM.tall * 0.95 },
    /** §A3 Arrive: where the three steam ribbons rise from: the spout twice, the cup */
    sources: [tip, tip, cupTop],
    /** the tray */
    tray: { min: [TRAY.x[0], TOP_Y, TRAY.z[0]] as V3, max: [TRAY.x[1], y0, TRAY.z[1]] as V3 },
    /** the teapot's body, lid and knob (spout, bail and tray excluded) */
    pot: { min: [POT.x - 62.5 * S, y0, POT.z - 62.5 * S] as V3, max: [POT.x + 62.5 * S, y0 + 106 * S, POT.z + 62.5 * S] as V3 },
    cup: { min: [CUP.x - 30 * S, y0, CUP.z - 30 * S] as V3, max: [CUP.x + 30 * S, y0 + 36.25 * S, CUP.z + 30 * S] as V3 },
    /** a point on the tea's far half (the near wall hides the near one), for the hue probe */
    tea: [CUP.x + 9, y0 + 27 * S, CUP.z - 14] as V3,
  }
}
