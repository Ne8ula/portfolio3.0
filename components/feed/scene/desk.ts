// Redesign v4 — the feed table (direction.md §4.1; amendment 01 §A6), minus the sheet.
// A Pi-shaped table: slab top on two end supports with foot rails, a supply box
// under the front, a back panel and stretcher, and the print bridge along the
// front of the top, overhanging the edge so the sheet drops straight out of it.
// Every face is closed.
//
// Values (stage 4): three flat values say which way a face looks. Ends turned to
// the light (-X) are bare paper, tops the top's tint, and the supports' fronts (+Z)
// take the top's tint too (flat, no cast shadow): next to the floor shadow seen
// through the knee gaps a front in the crate's `--rule` would be the same value.
// What stands in the table's own shade is flat too (round 2): the supply box's front
// is the shade tint and the far support's inner face, the one face under the table
// that looks at the lens, is `--rule`, a value apart from the box's front above it and
// from its own front beside it. No face the frozen camera sees carries a line screen
// any more: the screens left are on undersides, backs and the ends turned from the lens.
import * as THREE from 'three'

import { RIM } from './inks'
import type { Ink } from './inks'
import type { Kit } from './kit'
import { FALL_Z, TOP_Y } from './path'

export { TOP_Y }
/** Slab underside. */
const UNDER = TOP_Y - 44
/** The print bridge; its front face stands 6 mm proud of the slab's, over the fall. */
export const GANTRY = { x: 760, y0: TOP_Y, y1: TOP_Y + 70, z0: FALL_Z - 117, z1: FALL_Z + 3 }
/**
 * Carriage travel along the bridge: the ends of a crossing. It parks at the right end (§A3). At either end the
 * 100 mm carriage stands on the 110 mm of bridge outside the 1300 mm sheet (amendment 02 §B9), 5 mm clear each side.
 */
export const CARRIAGE = { left: -705, right: 705, width: 100 }

/** Direction 02 §2, ink look only: the floor under the tea table. `TOP_Y` stays 570, so deck, crate and flight maths are untouched. */
export const FLOOR_Y = 270

/** D03a E1/F3: a compact slab, two modelled end supports and a low stretcher. */
function buildTeaTable(kit: Kit) {
  const { span, scene } = kit
  const { INK, TOP_FLAT, TOP_SHADE, TOP3 } = kit.ink
  kit.rim.value = RIM.wash
  // D03a E1: W=750; depth .60W, plinth .62W × .48W, left inset .03W, disc .42W.
  // amendment 08 §2, night: faces toward the lantern `top` (the slab's top, one hex; the legs' fronts), faces away `topShade`
  const dark = kit.look?.theme === 'dark'
  const faces = { py: TOP_FLAT, nx: dark ? TOP_SHADE : TOP_FLAT, pz: TOP_SHADE, ny: INK, rest: TOP_SHADE }
  kit.brush.tag = { name: 'slab', group: 1 }
  kit.brush.warp = 1 // a board 24 mm thick: its wash stands 4 to 6u off its line (and the top keeps its reserves under 2%)
  kit.brush.stroke = 211 // amendment 08 §1: each face a mass of one to three strokes; the top keeps its fill (H3)
  kit.brush.plain = 'py'
  // direction 04 §3: one long low table, 1,780 mm: crate, player, gourd and tea, left to right
  const SLAB: [number, number] = [-800, 980]
  const slab = span(SLAB, [TOP_Y - 24, TOP_Y], [-180, 270], { ...faces, py: kit.d04 ? TOP_FLAT : dark ? kit.ink.TOP : TOP3 })
  type Bounds = { min: [number, number, number]; max: [number, number, number] }
  // round 6: the left one stands 20 mm further in (it was x -210): its outer face stood 3 px inside amendment 06 §2's margin round the Arm
  const supportL: Bounds = { min: [-730, FLOOR_Y, -110], max: [-670, TOP_Y - 24, 220] }
  const supportR: Bounds = { min: [850, FLOOR_Y, -110], max: [910, TOP_Y - 24, 220] }
  // round 6: flush with the left support (it stood 10 mm proud: a sliver of shadow and a dot of line at its corner)
  // (direction 04: nothing of the set touches the floor but legs and post: the stretcher hangs between the legs, 90 mm up)
  const base: Bounds = { min: [-670, FLOOR_Y + 90, 30], max: [850, FLOOR_Y + 120, 80] }
  kit.wash.value = 1 // amendment 04 §4: the slab is drawn tight, its legs are washed
  for (const b of [supportL, supportR, base]) {
    kit.brush.warp = b === base ? 2 : 3
    kit.brush.stroke = b === base ? 223 : b === supportL ? 227 : 229
    kit.brush.plain = ''
    kit.brush.along = b === base ? '' : 'y'
    kit.brush.tag = { name: b === base ? 'base' : b === supportL ? 'legL' : 'legR', group: 1 }
    span([b.min[0], b.max[0]], [b.min[1], b.max[1]], [b.min[2], b.max[2]], b === base ? faces : { ...faces, pz: TOP_FLAT, nx: TOP_SHADE })
  }
  kit.wash.value = 0
  kit.brush.tag = null
  kit.brush.warp = kit.brush.stroke = 0
  kit.brush.along = ''
  // The crate stands on the floor beside the compact table, not on an overhanging shelf.
  // no print bridge in this look; the scene's API still names the carriage
  const carriage = new THREE.Group()
  carriage.visible = false
  scene.add(carriage)
  // amendment 01 §A2: what may not stand in a text zone (mm boxes: x, y, z spans)
  const boxes: Record<string, Bounds> = {
    slab: { min: [SLAB[0], TOP_Y - 24, -180], max: [SLAB[1], TOP_Y, 270] },
    supportL, supportR, base,
  }
  return { slabId: slab.userData.id as number, carriage, boxes }
}

export function buildDesk(kit: Kit) {
  if (kit.look) return buildTeaTable(kit)
  const { span, box, decal, mesh, scene } = kit
  // END: a lit end (bare paper in the print look, wash1 in the ink look); GROUND: a contact shadow on the floor
  const { INK, RULE, SHEET, TOP, TOP_FLAT, TOP_SHADE, END, GROUND } = kit.ink
  const line = (weight: number): Ink => ({ fam: 1, weight, col: SHEET.col })

  // top slab 1800 x 44 x 620: flat top (never screened), its lit end bare paper, flat shade on its other edges
  const slab = span([-900, 900], [UNDER, TOP_Y], [-310, 310], { py: TOP, ny: line(3), nx: END, rest: TOP_SHADE })

  for (const s of [-1, 1]) {
    // end support 80 deep in X, 560 in Z, sunk 6 mm into its foot rail (no coplanar faces).
    // Near one: its outer end is the lit face. Far one: its inner face looks at the lens from the table's shade.
    // Both fronts are a flat tint down from the lit end, so the near support shows two faces, not one white shape.
    span(s < 0 ? [-900, -820] : [820, 900], [30, UNDER], [-280, 280], {
      nx: s < 0 ? END : RULE, // round 2: flat (it was the 2 px screen, the one busy hatch block in view)
      px: line(2),
      pz: TOP_FLAT,
      nz: line(2),
      rest: line(3),
    })
    // foot rail 130 x 36 x 700, proud 70 front and back
    box(130, 36, 700, [s * 860, 18, 0], INK)
    // contact: the rail's footprint let out 22 mm on the sides away from the light, printed on the floor
    // under it. No outline, no cast, and not part of the light plate: it stays when the chain is pulled.
    mesh(new THREE.PlaneGeometry(152, 722).rotateX(-Math.PI / 2), GROUND, [s * 860 + 11, 0.3, -11], { id: -kit.newId(), cast: false })
  }

  // supply box (deep front apron) 1640 x 170 x 240: its front lies in the plane of the supports' fronts, under the
  // slab's overhang: the flat shade tint, a value below them
  span([-820, 820], [UNDER - 170, UNDER], [40, 280], { pz: TOP_SHADE, nz: line(2), ny: line(3), rest: line(2) })
  // back panel 1640 x 18, from Y 216 up to the slab; seen from the front it stands in the table's shade
  span([-820, 820], [216, UNDER], [-280, -262], { pz: line(2), nz: line(2), rest: INK })
  // back stretcher 1640 x 60 x 40
  span([-820, 820], [90, 150], [-280, -240], INK)

  // print bridge 1520 x 70 x 120 with a 1440 x 10 rail groove printed on its top
  const gantry = span([-GANTRY.x, GANTRY.x], [GANTRY.y0, GANTRY.y1], [GANTRY.z0, GANTRY.z1], { py: TOP_SHADE, rest: INK })
  decal(1440, 10, [0, GANTRY.y1 + 1, (GANTRY.z0 + GANTRY.z1) / 2], INK, gantry.userData.id)

  // carriage 100 x 46 x 96 riding the bridge's top only (round 2: it overhung the front by 15 mm and joined the
  // bridge's ink front into one mass over the print), one 60 x 12 sheet stripe on top
  const carriage = new THREE.Group()
  carriage.position.set(CARRIAGE.right, GANTRY.y1, (GANTRY.z0 + GANTRY.z1) / 2)
  scene.add(carriage)
  const head = box(CARRIAGE.width, 46, GANTRY.z1 - GANTRY.z0 - 24, [0, 23, 0], INK, { parent: carriage })
  decal(60, 12, [0, 47, 0], SHEET, head.userData.id, carriage)

  return { slabId: slab.userData.id as number, carriage, boxes: null }
}
