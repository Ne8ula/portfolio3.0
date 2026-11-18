// Redesign v4 — the feed table (direction.md §4.1; amendment 01 §A6), minus the sheet.
// A Pi-shaped table: slab top on two end supports with foot rails, a supply box
// under the front, a back panel and stretcher, and the print bridge along the
// front of the top, overhanging the edge so the sheet drops straight out of it.
// Every face is closed.
//
// Values (stage 3): faces separate by flat tint first. The table's body is bare
// paper under a tinted top whose edges take the top's shade. The line screen is
// kept for what stands in the table's own shade, at three weights: the supply
// box's front under the slab (lightest), the far support's inner face and the
// back panel (middle), undersides (heaviest).
import * as THREE from 'three'

import { INK, SHEET, TOP, TOP_SHADE } from './inks'
import type { Ink } from './inks'
import type { Kit } from './kit'
import { FALL_Z, TOP_Y } from './path'

export { TOP_Y }
/** Slab underside. */
const UNDER = TOP_Y - 44
/** The print bridge; its front face stands 6 mm proud of the slab's, over the fall. */
export const GANTRY = { x: 760, y0: TOP_Y, y1: TOP_Y + 70, z0: FALL_Z - 117, z1: FALL_Z + 3 }
/** Carriage travel along the bridge: the ends of a crossing. It parks at the right end (§A3). */
export const CARRIAGE = { left: -590, right: 590 }

const line = (weight: number): Ink => ({ fam: 1, weight, col: SHEET.col })

export function buildDesk(kit: Kit) {
  const { span, box, decal, mesh, scene } = kit

  // top slab 1800 x 44 x 620: flat top (never screened), flat shade on its edges
  const slab = span([-900, 900], [UNDER, TOP_Y], [-310, 310], { py: TOP, ny: line(3), rest: TOP_SHADE })

  for (const s of [-1, 1]) {
    // end support 80 deep in X, 560 in Z, sunk 6 mm into its foot rail (no coplanar faces).
    // Near one: its outer end is the lit face. Far one: its inner face looks at the lens from the table's shade.
    span(s < 0 ? [-900, -820] : [820, 900], [30, UNDER], [-280, 280], {
      nx: s < 0 ? SHEET : line(2),
      px: line(2),
      pz: SHEET,
      nz: line(2),
      rest: line(3),
    })
    // foot rail 130 x 36 x 700, proud 70 front and back
    box(130, 36, 700, [s * 860, 18, 0], INK)
    // contact: the rail's footprint let out 12 mm on the sides away from the light, printed on the floor
    // under it. No outline, no cast, and not part of the light plate: it stays when the chain is pulled.
    mesh(new THREE.PlaneGeometry(142, 712).rotateX(-Math.PI / 2), TOP_SHADE, [s * 860 + 6, 0.3, -6], { id: -kit.newId(), cast: false })
  }

  // supply box (deep front apron) 1640 x 170 x 240: its front lies in the plane of the supports' fronts, one tint down
  span([-820, 820], [UNDER - 170, UNDER], [40, 280], { pz: line(1), nz: line(2), ny: line(3), rest: line(2) })
  // back panel 1640 x 18, from Y 216 up to the slab; seen from the front it stands in the table's shade
  span([-820, 820], [216, UNDER], [-280, -262], { pz: line(2), nz: line(2), rest: INK })
  // back stretcher 1640 x 60 x 40
  span([-820, 820], [90, 150], [-280, -240], INK)

  // print bridge 1520 x 70 x 120 with a 1440 x 10 rail groove printed on its top
  const gantry = span([-GANTRY.x, GANTRY.x], [GANTRY.y0, GANTRY.y1], [GANTRY.z0, GANTRY.z1], { py: TOP_SHADE, rest: INK })
  decal(1440, 10, [0, GANTRY.y1 + 1, (GANTRY.z0 + GANTRY.z1) / 2], INK, gantry.userData.id)

  // carriage 110 x 46 x 150 riding the bridge, one 60 x 12 sheet stripe on top
  const carriage = new THREE.Group()
  carriage.position.set(CARRIAGE.right, GANTRY.y1, (GANTRY.z0 + GANTRY.z1) / 2)
  scene.add(carriage)
  const head = box(110, 46, 150, [0, 23, 0], INK, { parent: carriage })
  decal(60, 12, [0, 47, 0], SHEET, head.userData.id, carriage)

  return { slabId: slab.userData.id as number, carriage }
}
