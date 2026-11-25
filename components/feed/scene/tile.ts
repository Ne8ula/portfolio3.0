// Redesign v4, direction 04 amendment 12 section 1 (owner direction 18), run 24: the tea view on the cartridge's model. The cup made again as a vessel
// (a wall 2.2 mm thick, a rolled lip, a turned foot ring, the glaze pooled over it, one painted band of leaf dabs, the tea's meniscus, the lantern's
// reflection, two leaves), the porcelain tile that carries the stage's words (the canvas never draws a letter), and a small heap of dry leaves at its foot.
// Built after every other part and shown only on the opt-in (`setTeaTile`): without it nothing here is drawn and no other part's id moves.
// No shader text of its own: the cup's body takes the tray cup's own materials; every other part is a plain ink.
import * as THREE from 'three'

import { buildDabs } from './dabs'
import { FAM_LIT, rgb } from './inks'
import type { Ink } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'

const RAD = Math.PI / 180
/**
 * The tile, mm and degrees. Its face is 600k by 400k (`k`), as the stage's words are set. NOT the amendment's 105 by 70 by 9: at the table as built a
 * tile that size prints 0.59 to 0.82u a k wherever it can stand (0.90 is the floor), and neither rung of the ladder (the lens 4 degrees lower; 520k by
 * 360k) reaches the floor (b9-scene/tools/pose24.cjs): the slab is 132 by 88 by 11 with the same face in k. `heel`: the middle of its back lower edge
 * on the table top, left of the tray (the cup stands 50 mm from the tray's left edge: no tile stands left of it on the tray) and BEFORE the gourd (at
 * z 108 the gourd's lower bulb stood through its left third: the gourd is behind it now, as ruled); `yaw`: its face's turn about plumb (toward the
 * lantern: its left edge the far one); `lean` back from plumb; `rock` as it lands; the strut's hinge up its back and its length.
 */
export const TILE = { k: [600, 400] as [number, number], wide: 132, tall: 88, thick: 11, corner: 2.6, chamfer: 1.3, heel: [550, 186] as [number, number], yaw: -22, lean: 24, rock: 1.5, strut: [55, 55] as [number, number] }
/** the yaw of MAIN's lens and of the tea view's, degrees from the table's front: the tea's dashes lie level on that frame */
const LENS_YAW = 15
/** the cup in section, mm from its axis and over the tray (the tray cup's own outline outside): the outer wall from the foot's groove to the lip, and the inner wall down to the floor */
const OUTER = [[24, 3], [28.6, 4.2], [29.6, 5.6], [40.3, 34.1], [45.2, 49], [46.5, 55.1]]
const INNER = [[44.3, 55.1], [43, 49], [38.1, 34.1], [27.6, 6.6], [25, 5.2], [0, 5]]
const LIP = { r: 1.1, at: [45.4, 55.1] }
const hash = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v) }
/** the radius of a wall of stations at a height */
const radiusAt = (wall: number[][], y: number) => {
  const s = [...wall].sort((a, b) => a[1] - b[1])
  for (let i = 0; i + 1 < s.length; i++) if (y <= s[i + 1][1]) return s[i][0] + ((s[i + 1][0] - s[i][0]) * Math.max(0, y - s[i][1])) / Math.max(1e-6, s[i + 1][1] - s[i][1])
  return s[s.length - 1][0]
}

/**
 * `cup`: the tray cup's box; `glaze`, `floor`: its wall's and its floor's own materials (by day they carry the cup's own light); `lamp`: where the lantern hangs.
 * Everything is hidden until `show(true)`.
 */
export function buildTeaTile(kit: Kit, set: { cup: { min: V3; max: V3 }; cupId: number; glaze: THREE.Material | THREE.Material[]; floor: THREE.Material | THREE.Material[]; ink: Ink; tea?: THREE.Material | THREE.Material[] }, lamp: V3) {
  const { INK, SHEET, JADE_DEEP } = kit.ink
  const pal = kit.look?.pal
  const dark = kit.look?.theme === 'dark'
  const [cx, y0, cz] = [(set.cup.min[0] + set.cup.max[0]) / 2, set.cup.min[1], (set.cup.min[2] + set.cup.max[2]) / 2]
  const parts: THREE.Object3D[] = []
  // (FAM_LIT: its token flat, as the pour's stream prints. FAM_FLAT is still shaded by night: the face read 4.84:1 under ink and 1.37:1 uneven, tea24.cjs face)
  const flatInk = (col: readonly number[]): Ink => ({ fam: FAM_LIT, weight: 0, col: col as unknown as Ink['col'] })
  const mixed = (a: string, b: string, t: number) => rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t)
  /** a mesh of the cup's own part (its id: no line between its pieces, and a hover names the tea set) */
  const ofCup = (geo: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], parent: THREE.Object3D) => {
    const m = new THREE.Mesh(geo, material)
    m.userData.id = set.cupId
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    return m
  }
  const lathe = (pts: number[][]) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64)
  /** pointed brush dabs as one geometry: each a leaf of four corners, `at` its middle, `along` its length's direction (unit), `out` its face's normal, `len` and `wide` mm */
  const dabs = (list: { at: V3; along: V3; out: V3; len: number; wide: number }[]) => {
    const pos: number[] = []
    for (const d of list) {
      const side: V3 = [d.out[1] * d.along[2] - d.out[2] * d.along[1], d.out[2] * d.along[0] - d.out[0] * d.along[2], d.out[0] * d.along[1] - d.out[1] * d.along[0]]
      const p = (a: number, s: number): V3 => [d.at[0] + d.along[0] * a + side[0] * s, d.at[1] + d.along[1] * a + side[1] * s, d.at[2] + d.along[2] * a + side[2] * s]
      const [tip, tail, l, r] = [p(d.len / 2, 0), p(-d.len / 2, 0), p(-d.len * 0.12, d.wide / 2), p(-d.len * 0.12, -d.wide / 2)]
      pos.push(...tail, ...r, ...tip, ...tail, ...tip, ...l)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.computeVertexNormals()
    return geo
  }

  // -- the cup --
  const cup = new THREE.Group()
  cup.position.set(cx, y0, cz)
  cup.visible = false
  kit.scene.add(cup)
  parts.push(cup)
  kit.brush.tag = null
  // the wall, outside and in, with the rolled lip between them (r 1.1: the wall is 2.2 thick where it is seen)
  const roll = Array.from({ length: 9 }, (_, i) => [LIP.at[0] + LIP.r * Math.cos((i * Math.PI) / 8), LIP.at[1] + LIP.r * Math.sin((i * Math.PI) / 8)])
  ofCup(lathe([...OUTER.slice(2), ...roll.slice(1), ...INNER.slice(1, 4)]), set.glaze, cup)
  // the glaze pooled in the foot's groove and on the floor: the floor's own deeper tone (a neighbour on the ladder)
  ofCup(lathe(OUTER.slice(0, 3)), set.floor, cup)
  ofCup(lathe(INNER.slice(3)), set.floor, cup)
  // the foot ring, turned and unglazed: 3 mm high, set in 4 mm (the tray's own dark step: its sides' ink)
  ofCup(lathe([[20.9, 0], [23.9, 0], [23.9, 3], [20.9, 3]]), kit.mat(INK, set.cupId, THREE.DoubleSide), cup)
  // one painted band of leaf dabs round the outside of the wall, 14 mm high, broken twice
  const band: Parameters<typeof dabs>[0] = []
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * 2 * Math.PI
    if ((i >= 9 && i <= 11) || (i >= 31 && i <= 34)) continue
    const y = 30 + 14 * (0.2 + 0.6 * hash(i * 3.1))
    const [r, lift] = [radiusAt(OUTER, y) + 0.12, 0.35 + 0.5 * hash(i * 7.7)]
    const tan: V3 = [-Math.sin(a), 0, Math.cos(a)]
    // (the wall leans out 20 degrees: a dab lies on it, pointing along the band and a little up)
    const upW: V3 = [Math.cos(a) * 0.35, 0.94, Math.sin(a) * 0.35]
    const along: V3 = [tan[0] * Math.cos(lift) + upW[0] * Math.sin(lift), upW[1] * Math.sin(lift), tan[2] * Math.cos(lift) + upW[2] * Math.sin(lift)]
    band.push({ at: [r * Math.cos(a), y, r * Math.sin(a)], along, out: [Math.cos(a) * 0.94, -0.35, Math.sin(a) * 0.94], len: 6 + 4 * hash(i * 1.7), wide: 2 + hash(i * 5.3) })
  }
  ofCup(dabs(band), kit.mat(JADE_DEEP, set.cupId, THREE.DoubleSide), cup).castShadow = false
  // the lip's one crisp highlight, on the lantern's side: an arc of its crown (by day the glaze's own point of sheet is the wall's)
  const toLamp = Math.atan2(lamp[2] - cz, lamp[0] - cx)
  const glint = new THREE.TorusGeometry(LIP.at[0], 0.42, 4, 14, 0.5).rotateX(Math.PI / 2).rotateY(-toLamp + 0.25)
  ofCup(glint, kit.mat(flatInk(SHEET.col), set.cupId), cup).position.y = LIP.at[1] + LIP.r - 0.3
  // -- the tea's surface: what rides on the tray cup's own disc of tea (tea.ts `pour`) --
  const surface = new THREE.Group()
  cup.add(surface)
  const R0 = 40.6
  const TEA = pal ? mixed(pal.jadeDeep, pal.jade, 0.28) : JADE_DEEP.col
  // the meniscus: a rim one step lighter where the tea meets the wall
  const meniscus = ofCup(new THREE.RingGeometry(R0 - 1.5, R0, 64).rotateX(-Math.PI / 2), kit.mat(flatInk(TEA), set.cupId), surface)
  meniscus.position.y = 0.12
  // the lantern's reflection on the far side of the tea: three level dashes, warm toward glow
  const dashes = [[14, 13, 1.3], [20, 9, 1.1], [25.5, 5.5, 0.9]].map(([out, len, wide], i) => {
    const m = ofCup(new THREE.PlaneGeometry(len, wide).rotateX(-Math.PI / 2), kit.mat(flatInk(pal ? mixed(pal.warm, pal.glow, 0.3 + 0.3 * i) : SHEET.col), set.cupId), surface)
    // (level on the frame and on the tea's far side from the lens, a little toward the lantern, which hangs to the left)
    m.position.set(out * Math.sin(LENS_YAW * RAD) - 7, 0.2, -out * Math.cos(LENS_YAW * RAD))
    m.rotation.y = -LENS_YAW * RAD
    return m
  })
  // two tea leaves on it (they lie on the cup's floor when it is empty)
  const leaves = [[9, 7, 0.6, 9], [-12, -4, 2.4, 7.5]].map(([x, z, turn, len]) => {
    const m = ofCup(dabs([{ at: [0, 0, 0], along: [1, 0, 0], out: [0, 1, 0], len, wide: len * 0.36 }]), kit.mat(flatInk(pal ? mixed(pal.jadeDeep, pal.ink, 0.55) : INK.col), set.cupId, THREE.DoubleSide), surface)
    m.position.set(x, 0.3, z)
    m.rotation.y = turn
    return { m, x, z, turn }
  })
  // run 25 (item 6): the tea itself, the tray cup's own material (tea.ts's disc is drawn only under the stream): this one goes with the cup when it is picked up
  // run 29 (amendment 12 section 1, "the layers at an angle"; the owner: "make the cup more detailed as well"): the tea as three panes stepping down
  // into the cup: the top one a ring out to the meniscus, the second and the third each smaller, `PANE.step` mm lower and a tone deeper (`PANE.ratio`:1,
  // inside the 1.12 to 1.25 ruled), a riser between them, each one's outer edge kept as a frame line in the meniscus's tone. Geometry and tones only:
  // the tea's own ink family, no term. Seen at the close lens's pitch the steps shift toward the far side, as depth down a wall. One pane the fewer a
  // sip: with two left the second closes into a disc; with one the top does.
  const PANE = { r: [0.78 * R0, 0.56 * R0], step: 2, ratio: 1.18, line: 0.45 }
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const lum = (c: readonly number[]) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])
  /** `from` carried toward black until it stands `PANE.ratio`:1 under it */
  const deeper = (from: readonly number[]) => { let k = 1; while (k > 0 && (lum(from) + 0.05) / (lum(from.map((c) => c * k)) + 0.05) < PANE.ratio) k -= 0.004; return from.map((c) => c * k) }
  const paneInk = [deeper(JADE_DEEP.col), deeper(deeper(JADE_DEEP.col))].map((col) => kit.mat({ ...JADE_DEEP, col: col as unknown as Ink['col'] }, set.cupId, THREE.DoubleSide))
  const teaInk = set.tea ?? kit.mat(JADE_DEEP, set.cupId)
  const pane = (geo: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], y = 0) => { const m = ofCup(geo, material, surface); m.position.y = y; m.castShadow = false; return m }
  const flatRing = (r0: number, r1: number) => new THREE.RingGeometry(r0, r1, 64).rotateX(-Math.PI / 2)
  const flatDisc = (r: number) => new THREE.CircleGeometry(r, 64).rotateX(-Math.PI / 2)
  const body = pane(flatRing(PANE.r[0], R0 - 1.4), teaInk, 0.04)
  /** the top pane closed (one pane left, and while the first third is poured) */
  const plug0 = pane(flatDisc(PANE.r[0]), teaInk, 0.04)
  /** the second pane: its riser down from the top one's edge and its ring; closed by `plug1` when it is the last but one */
  const pane1 = pane(lathe([[PANE.r[0], 0.04], [PANE.r[0], -PANE.step], [PANE.r[1], -PANE.step]]), paneInk[0])
  const plug1 = pane(flatDisc(PANE.r[1]), paneInk[0], -PANE.step)
  /** the third: its riser and its floor, the deepest tone */
  const pane2 = pane(lathe([[PANE.r[1], -PANE.step], [PANE.r[1], -2 * PANE.step], [0.01, -2 * PANE.step]]), paneInk[1])
  /** the frame lines: the second's and the third's outer edges (the top one's is the meniscus) */
  const frames = PANE.r.map((r, i) => pane(flatRing(r - PANE.line, r), kit.mat(flatInk(TEA), set.cupId), 0.06 - i * PANE.step))
  // one ring on the tea as the cup is set down, and under a layer poured back: the meniscus's tone
  const ripple = ofCup(new THREE.RingGeometry(R0 - 2.6, R0 - 1.6, 64).rotateX(-Math.PI / 2), meniscus.material, surface)
  ripple.position.y = 0.16
  ripple.visible = ripple.castShadow = false
  // run 29 (amendment 12 section 1, the pour's rest: "A dimple and a ring every 250 ms where it lands; two or three beads jump 6 mm at most, never over
  // the lip"): a small dark dimple at the stream's landing point and three beads in the meniscus's tone
  const dimple = pane(flatDisc(3.2), paneInk[0], 0.2)
  const jump = [0, 1, 2].map(() => pane(new THREE.OctahedronGeometry(0.9, 1), kit.mat(flatInk(TEA), set.cupId)))
  dimple.visible = false
  for (const m of jump) m.visible = false
  // the tide lines: where the tea stood before a sip, on the inner wall (1.5u as seen: half a mm up the wall), jadeDeep; one a level
  const tides = [1, 2, 3].map((p) => {
    const y = (3 + 8 * p) * 1.55
    const m = ofCup(lathe([[radiusAt(INNER, y - 0.25) - 0.2, y - 0.25], [radiusAt(INNER, y + 0.25) - 0.2, y + 0.25]]), kit.mat(flatInk(JADE_DEEP.col), set.cupId, THREE.DoubleSide), cup)
    m.visible = m.castShadow = false
    return m
  })

  // -- the tile --
  const id = kit.newId()
  const pivot = new THREE.Group()
  pivot.position.set(TILE.heel[0], TOP_Y, TILE.heel[1])
  pivot.rotation.y = TILE.yaw * RAD
  pivot.visible = false
  kit.scene.add(pivot)
  parts.push(pivot)
  /** its own space: x right, y up its face, z out of it; the heel (its back lower edge) the origin */
  const leaf = new THREE.Group()
  pivot.add(leaf)
  const rounded = (w: number, h: number, r: number, inset = 0) => {
    const [x0, x1, y0s, y1] = [-w / 2 + inset, w / 2 - inset, inset, h - inset]
    const q = Math.max(0.1, r - inset)
    const s = new THREE.Shape()
    s.moveTo(x0 + q, y0s); s.lineTo(x1 - q, y0s); s.absarc(x1 - q, y0s + q, q, -Math.PI / 2, 0, false); s.lineTo(x1, y1 - q); s.absarc(x1 - q, y1 - q, q, 0, Math.PI / 2, false)
    s.lineTo(x0 + q, y1); s.absarc(x0 + q, y1 - q, q, Math.PI / 2, Math.PI, false); s.lineTo(x0, y0s + q); s.absarc(x0 + q, y0s + q, q, Math.PI, 1.5 * Math.PI, false)
    return s
  }
  const slabGeo = new THREE.ExtrudeGeometry(rounded(TILE.wide, TILE.tall, TILE.corner), { depth: TILE.thick - 2 * TILE.chamfer, bevelEnabled: true, bevelThickness: TILE.chamfer, bevelSize: TILE.chamfer, bevelOffset: -TILE.chamfer, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, TILE.chamfer)
  const own = (geo: THREE.BufferGeometry, ink: Ink, parent: THREE.Object3D, side: THREE.Side = THREE.FrontSide) => {
    const m = new THREE.Mesh(geo, kit.mat(ink, id, side))
    m.userData.id = id
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    return m
  }
  // the slab: the cup's own celadon, lit by the print pass (its chamfer and its side walls take the light as the cup's wall does)
  own(slabGeo, set.ink, leaf)
  // its unglazed foot edge: the strip of its lower wall
  own(new THREE.BoxGeometry(TILE.wide - 2 * TILE.corner, 0.3, TILE.thick - 2 * TILE.chamfer).translate(0, -0.1, TILE.thick / 2), INK, leaf).castShadow = false
  /**
   * The face under the words, one even tone (amendment 11 section 4's ladder: rung 0 the glaze lit by the print pass, rung 1 its flat token). By night
   * `sheet` carried a quarter toward `glass`, by day `sheet`. Rung 1 by night and rung 0 by day, as the cartridge's paper stands by its script's numbers
   * (cart17.cjs: lit paper by night 3.2 to 5.2:1 under ink, 7 asked); this face's own numbers are tea24.cjs's.
   */
  const rung: 0 | 1 = dark ? 1 : 0
  const faceCol = pal ? (dark ? mixed(pal.sheet, pal.glass, 0.25) : rgb(pal.sheet)) : SHEET.col
  const faceGeo = new THREE.ShapeGeometry(rounded(TILE.wide, TILE.tall, TILE.corner, TILE.chamfer + 0.2), 6).translate(0, 0, TILE.thick + 0.06)
  const face = own(faceGeo, rung ? flatInk(faceCol) : { ...SHEET, col: faceCol as unknown as Ink['col'] }, leaf)
  face.castShadow = false
  // the strut: hinged up its back, folded inside the slab while it lies flat
  const strut = new THREE.Group()
  strut.position.set(0, TILE.strut[0], 1)
  leaf.add(strut)
  own(new THREE.BoxGeometry(16, TILE.strut[1], 4).translate(0, -TILE.strut[1] / 2, 2), INK, strut)
  // its painted pattern (dabs.ts, run 25): the spray at rest, the rows under the coming words, the border; 0.3 mm over the face
  const pattern = buildDabs(kit, leaf, id, { wide: TILE.wide, tall: TILE.tall, z: TILE.thick + 0.3 })

  // -- a small heap of dry leaves on the table by the tile's foot: eleven dabs, jadeDeep and ink (marks: no line of their own) --
  // (beside its right end, between it and the tray: before its foot the frame's foot cut the heap)
  const heapAt: V3 = [TILE.heel[0] + 80, TOP_Y, TILE.heel[1] + 4]
  const heapList = (pick: number) => Array.from({ length: 11 }, (_, i) => i).filter((i) => i % 2 === pick).map((i) => {
    const [a, d, turn] = [hash(i * 4.3) * 2 * Math.PI, 9 * Math.sqrt(hash(i * 9.1)), hash(i * 2.9) * 2 * Math.PI]
    const tilt = 0.5 * (hash(i * 6.1) - 0.5)
    return { at: [heapAt[0] + d * Math.cos(a), heapAt[1] + 0.5 + 0.35 * i * (1 - d / 9), heapAt[2] + d * Math.sin(a)] as V3, along: [Math.cos(turn) * Math.cos(tilt), Math.sin(tilt), Math.sin(turn) * Math.cos(tilt)] as V3, out: [0, 1, 0] as V3, len: 7 + 4 * hash(i * 1.3), wide: 2.4 + 1.2 * hash(i * 8.7) }
  })
  const heapId = -kit.newId()
  for (const pick of [0, 1]) {
    const m = new THREE.Mesh(dabs(heapList(pick)), kit.mat(pick ? INK : JADE_DEEP, heapId, THREE.DoubleSide))
    m.userData.id = heapId
    m.castShadow = false
    m.receiveShadow = true
    m.visible = false
    kit.scene.add(m)
    parts.push(m)
  }

  const v = new THREE.Vector3()
  const st = { up: 0, shown: false, fill: 0, hold: 0, panes: 0 }
  /** run 25 (item 6), the sip: the cup rises `lift` mm toward the lens and tips `tip` degrees to it about its near lip */
  const SIP = { lift: 24, tip: 14 }
  const near = new THREE.Vector3(-Math.sin(LENS_YAW * RAD), 0, Math.cos(LENS_YAW * RAD))
  const tipAxis = new THREE.Vector3(Math.cos(LENS_YAW * RAD), 0, Math.sin(LENS_YAW * RAD))
  const lipNear = near.clone().multiplyScalar(LIP.at[0] + LIP.r).setY(LIP.at[1])
  const [q, w] = [new THREE.Quaternion(), new THREE.Vector3()]
  const sm = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
  /** `up` 0 lying flat on the table, its face up .. 1 standing, leaned back on its strut: its far edge lifts over the first 0.8, then one rock of 1.5 degrees */
  const stand = (up: number) => {
    st.up = up
    const e = sm(up / 0.8)
    const back = 90 - (90 - TILE.lean) * e + (up > 0.8 && up < 1 ? TILE.rock * Math.sin((Math.PI * (up - 0.8)) / 0.2) : 0)
    leaf.rotation.x = -back * RAD
    strut.rotation.x = 2 * TILE.lean * RAD * e
    pivot.updateMatrixWorld(true)
  }
  stand(0)
  /** the tea at `fill` (0 none .. 1 poured, as tea.ts `pour` has it): the meniscus and the dashes ride it; the two leaves lie on the floor of an empty cup */
  const level = (fill: number) => {
    st.fill = fill
    const y = fill > 0 ? (3 + 24 * fill) * 1.55 : INNER[5][1]
    // (run 25: picked up and tipped, the tea stays level: it runs to the near lip, 0.093 of its radius at 14 degrees, and is 1.04 as wide there; the far wall is bared)
    const s = (fill > 0 ? (radiusAt(INNER, y) - 0.15) / R0 : 0.5) * (1 + 0.04 * st.hold)
    surface.quaternion.copy(cup.quaternion).invert()
    surface.position.set(0, y, 0).add(w.copy(near).multiplyScalar(0.093 * st.hold * s * R0).applyQuaternion(surface.quaternion))
    surface.scale.set(s, 1, s)
    body.visible = meniscus.visible = fill > 0
    // (run 29: the panes of tea left, as `tea().bands` counts them: a third of the pour each)
    st.panes = fill > 0 ? Math.min(3, Math.ceil(3 * fill - 1e-6)) : 0
    plug0.visible = st.panes === 1
    pane1.visible = frames[0].visible = st.panes >= 2
    plug1.visible = st.panes === 2
    pane2.visible = frames[1].visible = st.panes === 3
    for (const d of dashes) d.visible = fill > 0.2
    cup.updateMatrixWorld(true)
  }
  level(0)
  /** the cup picked up: `k` 0 on its tray .. 1 risen 24 mm toward the lens and tipped 14 degrees to it about its near lip (the lip stays where the lift has it; the foot swings up behind) */
  const hold = (k: number) => {
    st.hold = k
    q.setFromAxisAngle(tipAxis, SIP.tip * RAD * k)
    cup.quaternion.copy(q)
    cup.position.set(cx, y0, cz).add(lipNear).sub(w.copy(lipNear).applyQuaternion(q)).add(w.copy(near).multiplyScalar(8 * k).setY(22.63 * k))
    level(st.fill)
  }
  /** the two leaves turn on the tea: `t` turns so far (1.1 rad each, and a drift round a 2 mm circle), the far one the other way */
  const spin = (t: number) => {
    leaves.forEach((l, i) => {
      const d = i ? -1 : 1
      l.m.rotation.y = l.turn + 1.1 * d * t
      l.m.position.set(l.x + 2 * (Math.cos(0.9 * d * t + i) - Math.cos(i)), 0.3, l.z + 2 * (Math.sin(0.9 * d * t + i) - Math.sin(i)))
    })
    surface.updateMatrixWorld(true)
  }
  /** the ring on the tea, `k` of its way out from the middle (outside 0..1: none) */
  const ring = (k: number) => {
    ripple.visible = k > 0 && k < 1 && st.fill > 0
    ripple.scale.setScalar(0.15 + 0.8 * k)
    surface.updateMatrixWorld(true)
  }

  /** A 250 ms impact beat at the stream's landing point. Its tallest bead reaches 6 mm including its surface. */
  const splash = (k: number, landing?: V3) => {
    const on = k >= 0 && k < 1 && st.fill > 0
    const x = on && landing ? landing[0] / surface.scale.x : 0
    const y = on && landing ? landing[1] : 0
    const z = on && landing ? landing[2] / surface.scale.z : 0
    ripple.position.set(x, y + 0.16, z)
    dimple.visible = on
    dimple.position.set(x, y + 0.2, z)
    dimple.scale.setScalar(on ? 1 - 0.4 * k : 1)
    jump.forEach((m, i) => {
      m.visible = on
      const [a, out] = [2.1 * i + 0.6, 2 + 3 * Math.max(0, k)]
      m.position.set(x + Math.cos(a) * out, y + 0.9 + 4.2 * Math.sin(Math.PI * Math.min(1, Math.max(0, k))) * (0.6 + 0.2 * i), z + Math.sin(a) * out)
    })
    surface.updateMatrixWorld(true)
  }

  return {
    /** run 29: the stream's landing through one beat (the dimple and the jumping beads) */
    splash,
    /** the tile's part id (the focus pass keeps it sharp) */
    id,
    rung,
    /** the face's token under the words */
    faceHex: `#${faceCol.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`,
    get up() { return st.up },
    /** draw the new cup, the tile and the heap, or none of them */
    show(on: boolean) { st.shown = on; for (const p of parts) p.visible = on },
    stand,
    level,
    /** run 25 (item 6): the cup picked up and tipped (0..1), the leaves' turning, the ring on the tea, the tide line of a level (1 to 3; 0: none) */
    hold,
    spin,
    ring,
    tide(p: number) { tides.forEach((m, i) => (m.visible = i + 1 === p)) },
    get held() { return st.hold },
    sip: SIP,
    /** the painted pattern: its count, its phase and its legs (dabs.ts) */
    dabs: pattern,
    /** its face's four corners in the world: top left, top right, bottom right, bottom left (as seen from before it) */
    corners: (): V3[] => [[-1, 1], [1, 1], [1, 0], [-1, 0]].map(([sx, sy]) => leaf.localToWorld(v.set((sx * TILE.wide) / 2, sy * TILE.tall, TILE.thick)).toArray() as V3),
    /** its face's middle, its normal and its right, in the world */
    facing: () => {
      const at = leaf.localToWorld(v.set(0, TILE.tall / 2, TILE.thick)).toArray() as V3
      const n = v.set(0, 0, 1).transformDirection(leaf.matrixWorld).toArray() as V3
      const right = v.set(1, 0, 0).transformDirection(leaf.matrixWorld).toArray() as V3
      return { at, n, right }
    },
    /** the cup's mouth: its middle and its outer radius, mm */
    mouth: { at: [cx, y0 + LIP.at[1] + LIP.r, cz] as V3, r: LIP.at[0] + LIP.r },
    built: { wide: TILE.wide, tall: TILE.tall, thick: TILE.thick, wall: 2 * LIP.r, footRing: 3, band: band.length, heap: 11 },
    /** run 29: the panes of tea drawn now (0 the empty cup .. 3 poured), their radii and step, mm, and the tone step between neighbours */
    get panes() { return { shown: st.panes, r: [R0 - 1.4, ...PANE.r].map((r) => Math.round(r * 10) / 10), step: PANE.step, ratio: PANE.ratio } },
  }
}
