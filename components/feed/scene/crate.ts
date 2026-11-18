// Redesign v4 — the crate and its six sleeves (direction.md §4.4). An open tray
// with a high back wall, a low front wall and sloping sides; sleeves stand on
// edge leaning back 20 deg, catalogue order front to back.
import * as THREE from 'three'

import { HEX, INK, SHEET, TOP_SHADE, rgb, scr } from './inks'
import type { Ink } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './desk'
import { SLEEVE_BODY } from './shaders'

const X0 = -820
const X1 = -400
const Z0 = -280
const Z1 = 60
const WALL = 12
const BASE_TOP = TOP_Y + 16
const BACK_TOP = TOP_Y + 250
const FRONT_TOP = TOP_Y + 120
export const SLEEVE = { size: 315, thick: 5, lean: 20, count: 6 }
// shortcut: 44 mm pitch, not §4.4's 46: six sleeves at 46 with a 20 deg lean are 338 mm
// deep and pass through the back wall of a 316 mm tray; restore 46 if the tray grows.
const PITCH = 44
// §11 ground per cover, catalogue order (sheet, ink, ink, top, ink, sheet)
const GROUNDS = [HEX.sheet, HEX.ink, HEX.ink, HEX.top, HEX.ink, HEX.sheet]

export function buildCrate(kit: Kit) {
  const { span, quads, mesh, mat, scene } = kit
  const object = 'crate'
  const id = kit.newId() // the tray is one part: creases inside, one outline around

  span([X0, X1], [TOP_Y, BASE_TOP], [Z0, Z1], INK, { id, object }) // 16 base
  // front wall: outer front SCR .30, rim ink, inner flat
  span([X0, X1], [BASE_TOP, FRONT_TOP], [Z1 - WALL, Z1], { pz: scr(0.3), nz: TOP_SHADE, nx: scr(0.18), rest: INK }, { id, object })
  // back wall
  span([X0, X1], [BASE_TOP, BACK_TOP], [Z0, Z0 + WALL], { pz: TOP_SHADE, nz: scr(0.45), nx: scr(0.18), rest: INK }, { id, object })
  // side walls: tops slope from the back wall down to the front wall
  for (const [xa, xb, negX, posX] of [
    [X0, X0 + WALL, scr(0.18), TOP_SHADE],
    // shortcut: outer +X side is ink, not §4.4's SCR .55: from camera A it is an 8 px sliver and the
    // screen breaks into ragged dashes (§4 thin-part rule); restore the screen if a camera shows it wide.
    [X1 - WALL, X1, TOP_SHADE, INK],
  ] as [number, number, Ink, Ink][]) {
    const zb = Z0 + WALL
    const zf = Z1 - WALL
    const p = (x: number, y: number, z: number): V3 => [x, y, z]
    quads(
      [
        { p: [p(xa, BASE_TOP, zf), p(xa, FRONT_TOP, zf), p(xa, BACK_TOP, zb), p(xa, BASE_TOP, zb)], ink: negX },
        { p: [p(xb, BASE_TOP, zb), p(xb, BACK_TOP, zb), p(xb, FRONT_TOP, zf), p(xb, BASE_TOP, zf)], ink: posX },
        { p: [p(xa, BACK_TOP, zb), p(xa, FRONT_TOP, zf), p(xb, FRONT_TOP, zf), p(xb, BACK_TOP, zb)], ink: INK }, // sloping rim
      ],
      { id, object },
    )
  }

  // sleeves 315 x 315 x 5: cover faces +Z, back is sheet, edges are outline only
  const lean = (-SLEEVE.lean * Math.PI) / 180
  const sleeves: THREE.Group[] = []
  for (let i = 0; i < SLEEVE.count; i++) {
    const g = new THREE.Group()
    g.position.set((X0 + X1) / 2, BASE_TOP, Z1 - WALL - 6 - i * PITCH)
    g.rotation.x = lean
    scene.add(g)
    const m = mesh(new THREE.BoxGeometry(SLEEVE.size, SLEEVE.size, SLEEVE.thick), SHEET, [0, SLEEVE.size / 2, 0], {
      parent: g,
      object: `sleeve-${i}`,
    })
    const mats = Array<THREE.ShaderMaterial>(6).fill(m.material as THREE.ShaderMaterial)
    // +Z group carries the cover; A2 swaps this stand-in for opts.paintCover's poster texture
    mats[4] =mat({ fam: SHEET.fam, weight: 0, col: rgb(GROUNDS[i]) }, m.userData.id, THREE.FrontSide, SLEEVE_BODY)
    m.material = mats
    sleeves.push(g)
  }

  return { sleeves, anchor: [(X0 + X1) / 2, BACK_TOP, (Z0 + Z1) / 2] as V3 }
}
