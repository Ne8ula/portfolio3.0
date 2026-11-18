// Redesign v4 — the feed table (direction.md §4.1), minus the sheet strip.
// A Pi-shaped table: slab top on two end supports with foot rails, a supply
// box under the front, a back panel and stretcher, and the print gantry with
// its carriage along the front of the top. Every face is closed.
import * as THREE from 'three'

import { FACE, INK, SHEET, TOP, TOP_SHADE } from './inks'
import type { Kit } from './kit'

export const TOP_Y = 680
/** Gantry front face: the sheet leaves from under it. */
export const GANTRY = { x: 760, y0: 680, y1: 750, z0: 170, z1: 290 }
/** Parked clear of the crate from the turned camera (X -600 stood in front of it). */
export const CARRIAGE_PARK_X = -328

export function buildDesk(kit: Kit) {
  const { span, box, decal, scene } = kit

  // top slab 1800 x 44 x 620: flat top (never screened), flat shade on its edges
  const slab = span([-900, 900], [636, TOP_Y], [-310, 310], { py: TOP, ny: FACE.ny, rest: TOP_SHADE })

  for (const s of [-1, 1]) {
    // end support 80 x 636 x 560, sunk 6 mm into its foot rail (no coplanar faces)
    span(s < 0 ? [-900, -820] : [820, 900], [30, 636], [-280, 280], { ...FACE, rest: FACE.ny })
    // foot rail 130 x 36 x 700, proud 70 front and back
    box(130, 36, 700, [s * 860, 18, 0], INK)
  }

  // supply box (deep front apron) 1640 x 220 x 240
  // flat, not screened: its front lies in the plane of the supports' fronts and must not merge with them
  span([-820, 820], [416, 636], [40, 280], { ...FACE, pz: TOP_SHADE, rest: FACE.ny })
  // back panel 1640 x 420 x 18; its 18 mm edges are ink
  span([-820, 820], [216, 636], [-280, -262], { pz: FACE.px, nz: FACE.nz, rest: INK })
  // back stretcher 1640 x 60 x 40
  span([-820, 820], [90, 150], [-280, -240], INK)

  // gantry 1520 x 70 x 120 with a 1440 x 10 rail groove printed on its top
  const gantry = span([-GANTRY.x, GANTRY.x], [GANTRY.y0, GANTRY.y1], [GANTRY.z0, GANTRY.z1], { py: TOP_SHADE, rest: INK })
  decal(1440, 10, [0, GANTRY.y1 + 1, 230], INK, gantry.userData.id)

  // carriage 110 x 46 x 150 riding the gantry, one 60 x 12 sheet stripe on top
  const carriage = new THREE.Group()
  carriage.position.set(CARRIAGE_PARK_X, GANTRY.y1, (GANTRY.z0 + GANTRY.z1) / 2)
  scene.add(carriage)
  const head = box(110, 46, 150, [0, 23, 0], INK, { parent: carriage })
  decal(60, 12, [0, 47, 0], SHEET, head.userData.id, carriage)

  return { slabId: slab.userData.id as number, carriage }
}
