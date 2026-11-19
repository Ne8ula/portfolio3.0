// Redesign v4 — the deck (direction.md §4.3; amendment 01 §A3): plinth on an inset
// ink base, the platter with its exposed jade mat, an ink tonearm with a paper line
// along its top, parked pointing +Z on the left margin, and two records (one plays; the second exists only while a swap is
// in the air). A record's label is its cover, so the deck says which project plays.
import * as THREE from 'three'

import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { COVER_BODY, COVER_HEAD } from './shaders'

const PLINTH_TOP = TOP_Y + 8 + 54
export const PLATTER = { x: -70, z: -90, r: 158, h: 14, top: PLINTH_TOP + 14 }
export const RECORD = { r: 151, h: 3, label: 59 }
/**
 * The tonearm stands on the plinth's left margin and parks along it, pointing +Z (stage 4). On the old
 * back right pivot the playing arm pointed almost straight at the lens (yaw -33) and showed 45 px of
 * itself. From here it swings in over the record's near left quarter: two thirds of its length lie on
 * the disc, 56 degrees off the line of sight, and it never crosses the label.
 */
const PIVOT = { x: -241, z: -200, r: 13, h: 24 }
const ARM_LEN = 200
/** The arm plays 24 degrees inward of its park (toward +X, onto the record). */
export const ARM_IN = (24 * Math.PI) / 180

/** `dx`, `dz`: the whole deck moved on the desk top (direction 02 spike Â§2: +30, +120); the platter's place is `platter.position`. */
export function buildDeck(kit: Kit, dx = 0, dz = 0) {
  const { span, box, mesh, decal, scene, mat } = kit
  const { INK, JADE_LIT, RULE, SHEET, TOP_SHADE, END, WARM } = kit.ink
  const object = 'deck'

  span([dx - 245, dx + 185], [TOP_Y, TOP_Y + 8], [dz - 260, dz + 80], INK, { object }) // inset base 430 x 8 x 340
  // plinth 450 x 54 x 360: lit end bare paper, front one tint down, top the top's shade
  span([dx - 255, dx + 195], [TOP_Y + 8, PLINTH_TOP], [dz - 270, dz + 90], { py: TOP_SHADE, nx: END, pz: RULE, rest: INK }, { object })

  // platter and mat dia 316 x 14: ink side, jade top, one 8 x 44 radial sheet notch
  const platter = new THREE.Group()
  platter.position.set(PLATTER.x + dx, PLINTH_TOP, PLATTER.z + dz)
  scene.add(platter)
  // CylinderGeometry groups: side, top cap, bottom cap
  const disc = mesh(new THREE.CylinderGeometry(PLATTER.r, PLATTER.r, PLATTER.h, 128), [INK, JADE_LIT, INK], [0, PLATTER.h / 2, 0], {
    parent: platter,
    object,
  })
  const notch = decal(8, 44, [0, PLATTER.h + 0.5, PLATTER.r - 10 - 22], SHEET, disc.userData.id, platter)
  mesh(new THREE.CylinderGeometry(4, 4, 12, 12), INK, [0, PLATTER.h + 6, 0], { parent: platter, object }) // spindle dia 8

  // tonearm: pivot dia 26 x 24, tube 12 x 8 x 200, headshell 20 x 9 x 40 hung at the tube's end 2 mm over
  // the record, counterweight dia 38 x 36. The tube's and the headshell's tops are paper knock-outs: one
  // light line from pivot to stylus, or the arm is lost on the black record it plays. The pivot's cap is
  // paper too and the counterweight stands 17 mm clear of it, so the two ink masses read as separate parts.
  mesh(new THREE.CylinderGeometry(PIVOT.r, PIVOT.r, PIVOT.h, 32), [INK, SHEET, INK], [PIVOT.x + dx, PLINTH_TOP + PIVOT.h / 2, PIVOT.z + dz], { object })
  const arm = new THREE.Group()
  arm.position.set(PIVOT.x + dx, PLINTH_TOP + PIVOT.h, PIVOT.z + dz)
  scene.add(arm)
  const armId = kit.newId() // one part: no outline between tube, stub and headshell
  box(12, 8, ARM_LEN, [0, 4, ARM_LEN / 2], { py: SHEET, rest: INK }, { parent: arm, object, id: armId })
  box(20, 9, 40, [0, -0.5, ARM_LEN], { py: SHEET, rest: INK }, { parent: arm, object, id: armId })
  box(12, 8, 48, [0, 4, -24], INK, { parent: arm, object, id: armId }) // stub the counterweight rides on
  // direction 02 spike Â§3: the stylus head 12 x 8 x 10, warm, at the arm's tip
  if (kit.look) box(12, 8, 10, [0, -0.5, ARM_LEN + 25], WARM, { parent: arm, object })
  mesh(new THREE.CylinderGeometry(19, 19, 36, 24).rotateX(Math.PI / 2), INK, [0, 4, -48], { parent: arm, object })

  // records dia 302 x 3: ink disc, a jade ring, and inside it the project's cover as the label.
  // The group's origin is the centre of the disc's underside; its local Y is the disc's axis.
  const records = [0, 1].map(() => {
    const group = new THREE.Group()
    group.visible = false
    scene.add(group)
    const id = kit.newId()
    mesh(new THREE.CylinderGeometry(RECORD.r, RECORD.r, RECORD.h, 96), INK, [0, RECORD.h / 2, 0], { parent: group, object, id })
    mesh(new THREE.CircleGeometry(RECORD.label, 48).rotateX(-Math.PI / 2), kit.ink.JADE, [0, RECORD.h + 0.3, 0], { parent: group, object, id, cast: false })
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
    anchor: [PLATTER.x + dx, PLATTER.top, PLATTER.z + dz] as V3,
    box: { min: [dx - 255, TOP_Y, dz - 270] as V3, max: [dx + 195, PLINTH_TOP + 60, dz + 90] as V3 },
  }
}
