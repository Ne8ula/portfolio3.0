// Redesign v4 — the deck (direction.md §4.3): plinth on an inset ink base, the
// platter with its exposed jade mat, and an all-ink tonearm parked pointing +Z.
// The record (A2) loads onto `platter`; `arm.rotation.y` swings it 24 deg inward.
import * as THREE from 'three'

import { FACE, INK, JADE, SHEET, TOP_SHADE } from './inks'
import type { Kit } from './kit'
import { TOP_Y } from './desk'

const PLINTH_TOP = TOP_Y + 8 + 54
export const PLATTER = { x: -70, z: -90, r: 158, h: 14, top: PLINTH_TOP + 14 }
const PIVOT = { x: 140, z: -220 }

export function buildDeck(kit: Kit) {
  const { span, box, mesh, decal, scene } = kit
  const object = 'deck'

  span([-245, 185], [TOP_Y, TOP_Y + 8], [-260, 80], INK, { object }) // inset base 430 x 8 x 340
  span([-255, 195], [TOP_Y + 8, PLINTH_TOP], [-270, 90], { ...FACE, py: TOP_SHADE, nx: SHEET, rest: INK }, { object }) // plinth 450 x 54 x 360; its lit end is too low to carry the crate's shadow as lines

  // platter and mat dia 316 x 14: ink side, jade top, one 8 x 44 radial sheet notch
  const platter = new THREE.Group()
  platter.position.set(PLATTER.x, PLINTH_TOP, PLATTER.z)
  scene.add(platter)
  // CylinderGeometry groups: side, top cap, bottom cap
  const disc = mesh(new THREE.CylinderGeometry(PLATTER.r, PLATTER.r, PLATTER.h, 128), [INK, JADE, INK], [0, PLATTER.h / 2, 0], {
    parent: platter,
    object,
  })
  decal(8, 44, [0, PLATTER.h + 0.5, PLATTER.r - 10 - 22], SHEET, disc.userData.id, platter)
  mesh(new THREE.CylinderGeometry(4, 4, 12, 12), INK, [0, PLATTER.h + 6, 0], { parent: platter, object }) // spindle dia 8

  // tonearm: pivot dia 40 x 46, arm 9 x 9 x 235, headshell 26 x 8 x 44, counterweight dia 38 x 46.
  // Pivot and counterweight are both ink and overlap on screen: the pivot's cap is a paper knock-out and
  // the counterweight stands 14 mm clear of it, so the two read as separate parts.
  mesh(new THREE.CylinderGeometry(20, 20, 46, 32), [INK, SHEET, INK], [PIVOT.x, PLINTH_TOP + 23, PIVOT.z], { object })
  const arm = new THREE.Group()
  arm.position.set(PIVOT.x, PLINTH_TOP + 46, PIVOT.z)
  scene.add(arm)
  box(9, 9, 235, [0, 4.5, 117.5], INK, { parent: arm, object })
  box(26, 8, 44, [0, 0, 235], INK, { parent: arm, object })
  box(9, 9, 60, [0, 4.5, -30], INK, { parent: arm, object }) // stub the counterweight rides on
  mesh(new THREE.CylinderGeometry(19, 19, 46, 24).rotateX(Math.PI / 2), INK, [0, 4.5, -57], { parent: arm, object })

  return { platter, arm, anchor: [PLATTER.x, PLATTER.top, PLATTER.z] as [number, number, number] }
}
