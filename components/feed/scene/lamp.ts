// Redesign v4 — the lamp (direction.md §4.2). New object: an ink block and post
// carrying a jade half-cylinder trough, with its light printed on the desk top
// as a paper knock-out. It emits nothing.
import * as THREE from 'three'

import { INK, JADE, JADE_DEEP, LIGHT, SHEET } from './inks'
import type { Kit } from './kit'
import { TOP_Y } from './desk'

const SHADE = { x0: 325, x1: 745, y: 960, z: -220, r: 62 }
const DEG = Math.PI / 180

export function buildLamp(kit: Kit, slabId: number) {
  const { span, box, mesh, decal } = kit
  const object = 'lamp'

  span([615, 765], [TOP_Y, 730], [-275, -165], INK, { object }) // base block 150 x 50 x 110
  span([733, 757], [730, 1020], [-232, -208], INK, { object }) // post 24 x 290 x 24 at the base's right end

  // shade: upper half of a cylinder along X, closed below; one part id, smooth normals
  const len = SHADE.x1 - SHADE.x0
  const at: [number, number, number] = [(SHADE.x0 + SHADE.x1) / 2, SHADE.y, SHADE.z]
  const id = kit.newId()
  // theta runs from the front rim (0) over the top (90) to the back rim (180)
  const arc = (from: number, to: number, seg: number) =>
    new THREE.CylinderGeometry(SHADE.r, SHADE.r, len, seg, 1, true, from * DEG, (to - from) * DEG).rotateZ(Math.PI / 2)
  const shade = mesh(arc(0, 48, 12), JADE, at, { id, object })
  mesh(arc(48, 59, 3), SHEET, at, { id, object }) // 12 mm highlight stripe along the upper front
  mesh(arc(59, 180, 30), JADE, at, { id, object })
  const cap = () => new THREE.CircleGeometry(SHADE.r, 32, 0, Math.PI)
  mesh(cap().rotateY(-Math.PI / 2), JADE_DEEP, [SHADE.x0, SHADE.y, SHADE.z], { id, object })
  mesh(cap().rotateY(Math.PI / 2), JADE_DEEP, [SHADE.x1, SHADE.y, SHADE.z], { id, object })
  mesh(new THREE.PlaneGeometry(len, SHADE.r * 2).rotateX(Math.PI / 2), JADE_DEEP, at, { id, object })

  // pull chain 5 x 110 x 5 from the shade's left end, bead dia 18
  const chain = new THREE.Group()
  chain.position.set(SHADE.x0 + 16, SHADE.y, SHADE.z + 48)
  kit.scene.add(chain)
  // no cast: a 5 mm chain's shadow prints as a 2 px scratch across the light patch
  box(5, 110, 5, [0, -55, 0], INK, { parent: chain, object, cast: false })
  mesh(new THREE.SphereGeometry(9, 16, 12), INK, [0, -118, 0], { parent: chain, object, cast: false })

  // the light: the top left unprinted under the shade, 1 mm above it, no outline.
  // shortcut: 545 x 250 (X 255-800), not §4.2's 560: the base's shadow ends at X 802 and the
  // last 13 mm printed as a detached white sliver beside it; restore 560 if the base moves.
  const light = decal(545, 250, [527.5, TOP_Y + 1, -175], LIGHT, slabId)

  return { shade, chain, light, anchor: [at[0], SHADE.y + SHADE.r, SHADE.z] as [number, number, number] }
}
