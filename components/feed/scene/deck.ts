// Redesign v4 — the deck (direction.md §4.3; amendment 01 §A3): plinth on an inset
// ink base, the platter with its exposed jade mat, an all-ink tonearm parked
// pointing +Z, and two records (one plays; the second exists only while a swap is
// in the air). A record's label is its cover, so the deck says which project plays.
import * as THREE from 'three'

import { INK, JADE, RULE, SHEET, TOP_SHADE } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { COVER_BODY, COVER_HEAD } from './shaders'

const PLINTH_TOP = TOP_Y + 8 + 54
export const PLATTER = { x: -70, z: -90, r: 158, h: 14, top: PLINTH_TOP + 14 }
export const RECORD = { r: 151, h: 3, label: 59 }
const PIVOT = { x: 140, z: -220 }
/** The arm plays 24 degrees inward of its park (toward -X). */
export const ARM_IN = (-24 * Math.PI) / 180

export function buildDeck(kit: Kit) {
  const { span, box, mesh, decal, scene, mat } = kit
  const object = 'deck'

  span([-245, 185], [TOP_Y, TOP_Y + 8], [-260, 80], INK, { object }) // inset base 430 x 8 x 340
  // plinth 450 x 54 x 360: lit end bare paper, front one tint down, top the top's shade
  span([-255, 195], [TOP_Y + 8, PLINTH_TOP], [-270, 90], { py: TOP_SHADE, nx: SHEET, pz: RULE, rest: INK }, { object })

  // platter and mat dia 316 x 14: ink side, jade top, one 8 x 44 radial sheet notch
  const platter = new THREE.Group()
  platter.position.set(PLATTER.x, PLINTH_TOP, PLATTER.z)
  scene.add(platter)
  // CylinderGeometry groups: side, top cap, bottom cap
  const disc = mesh(new THREE.CylinderGeometry(PLATTER.r, PLATTER.r, PLATTER.h, 128), [INK, JADE, INK], [0, PLATTER.h / 2, 0], {
    parent: platter,
    object,
  })
  const notch = decal(8, 44, [0, PLATTER.h + 0.5, PLATTER.r - 10 - 22], SHEET, disc.userData.id, platter)
  mesh(new THREE.CylinderGeometry(4, 4, 12, 12), INK, [0, PLATTER.h + 6, 0], { parent: platter, object }) // spindle dia 8

  // tonearm: pivot dia 40 x 46, arm 9 x 9 x 235, headshell 26 x 8 x 44, counterweight dia 38 x 46.
  // Pivot and counterweight are both ink and overlap on screen: the pivot's cap is a paper knock-out and
  // the counterweight stands 14 mm clear of it, so the two read as separate parts.
  mesh(new THREE.CylinderGeometry(20, 20, 46, 32), [INK, SHEET, INK], [PIVOT.x, PLINTH_TOP + 23, PIVOT.z], { object })
  const arm = new THREE.Group()
  arm.position.set(PIVOT.x, PLINTH_TOP + 46, PIVOT.z)
  scene.add(arm)
  box(9, 9, 235, [0, 4.5, 117.5], INK, { parent: arm, object })
  // headshell: its top is a paper knock-out, or the arm's end is lost on the black record it plays
  box(26, 8, 44, [0, 0, 235], { py: SHEET, rest: INK }, { parent: arm, object })
  box(9, 9, 60, [0, 4.5, -30], INK, { parent: arm, object }) // stub the counterweight rides on
  mesh(new THREE.CylinderGeometry(19, 19, 46, 24).rotateX(Math.PI / 2), INK, [0, 4.5, -57], { parent: arm, object })

  // records dia 302 x 3: ink disc, a jade ring, and inside it the project's cover as the label.
  // The group's origin is the centre of the disc's underside; its local Y is the disc's axis.
  const records = [0, 1].map(() => {
    const group = new THREE.Group()
    group.visible = false
    scene.add(group)
    const id = kit.newId()
    mesh(new THREE.CylinderGeometry(RECORD.r, RECORD.r, RECORD.h, 96), INK, [0, RECORD.h / 2, 0], { parent: group, object, id })
    mesh(new THREE.CircleGeometry(RECORD.label, 48).rotateX(-Math.PI / 2), JADE, [0, RECORD.h + 0.3, 0], { parent: group, object, id, cast: false })
    const label = mesh(new THREE.CircleGeometry(RECORD.label - 7, 48).rotateX(-Math.PI / 2), SHEET, [0, RECORD.h + 0.6, 0], {
      parent: group,
      object,
      id,
      cast: false,
    })
    const tMap = { value: null as THREE.Texture | null }
    label.material = mat(SHEET, id, THREE.FrontSide, COVER_BODY, undefined, COVER_HEAD, { tMap })
    return { group, tMap, label }
  })

  return {
    platter,
    /** the mat's notch: hidden under a record */
    notch,
    arm,
    records,
    anchor: [PLATTER.x, PLATTER.top, PLATTER.z] as V3,
    box: { min: [-255, TOP_Y, -270] as V3, max: [195, PLINTH_TOP + 60, 90] as V3 },
  }
}
