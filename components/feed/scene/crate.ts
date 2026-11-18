// Redesign v4 — the crate and its six sleeves (direction.md §4.4). An open tray
// with a high back wall, a low front wall and sloping sides; sleeves stand on
// edge leaning back 20 deg, catalogue order front to back, each carrying its
// cover from the print library's painter (poster mode, §11).
import * as THREE from 'three'

import type { PaintCover } from '@/components/feed/contract'
import { PROJECTS } from '@/lib/projects/catalog'

import { FACE, HEX, INK, SHEET, TOP_SHADE, rgb } from './inks'
import type { Ink } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './desk'
import { COVER_BODY, COVER_HEAD } from './shaders'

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
const COVER_PX = 512
// §11 ground per cover, catalogue order: what a sleeve shows if its cover cannot be painted
const GROUNDS = [HEX.sheet, HEX.ink, HEX.ink, HEX.top, HEX.ink, HEX.sheet]

export function buildCrate(kit: Kit, paintCover: PaintCover, anisotropy: number) {
  const { span, quads, mesh, mat, scene } = kit
  const object = 'crate'
  const id = kit.newId() // the tray is one part: creases inside, one outline around
  const textures: THREE.Texture[] = []

  span([X0, X1], [TOP_Y, BASE_TOP], [Z0, Z1], INK, { id, object }) // 16 base
  // front wall: screened outside, flat inside, ink rim
  span([X0, X1], [BASE_TOP, FRONT_TOP], [Z1 - WALL, Z1], { ...FACE, nz: TOP_SHADE, py: INK, rest: INK }, { id, object })
  // back wall
  span([X0, X1], [BASE_TOP, BACK_TOP], [Z0, Z0 + WALL], { ...FACE, pz: TOP_SHADE, py: INK, rest: INK }, { id, object })
  // side walls: tops slope from the back wall down to the front wall
  for (const [xa, xb, negX, posX] of [
    [X0, X0 + WALL, FACE.nx, TOP_SHADE],
    [X1 - WALL, X1, TOP_SHADE, FACE.px],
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

  /** The cover as a texture, bytes as painted (no colour management); null if the painter is not ready. */
  const cover = (slug: string) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = COVER_PX
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    try {
      paintCover(ctx, slug, COVER_PX, 'poster')
    } catch {
      return null
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.anisotropy = anisotropy
    textures.push(texture)
    return texture
  }

  // sleeves 315 x 315 x 5: cover faces +Z, back is sheet, side edges are outline only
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
    const ground: Ink = { fam: SHEET.fam, weight: 0, col: rgb(GROUNDS[i]) }
    const texture = PROJECTS[i] ? cover(PROJECTS[i].slug) : null
    // +Z group carries the cover
    mats[4] = texture
      ? mat(ground, m.userData.id, THREE.FrontSide, COVER_BODY, undefined, COVER_HEAD, { tMap: { value: texture } })
      : mat(ground, m.userData.id)
    // the top edge takes the cover's ground, so the fan reads as six different records, not six paper edges
    mats[2] = mat(ground, m.userData.id)
    m.material = mats
    sleeves.push(g)
  }

  return {
    sleeves,
    /** the callout's dot: middle of the tray's outer left wall */
    anchor: [X0, TOP_Y + 110, (Z0 + Z1) / 2 + 40] as V3,
    dispose: () => textures.forEach((t) => t.dispose()),
  }
}
