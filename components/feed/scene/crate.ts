// Redesign v4 — the crate and its six sleeves (direction.md §4.4; amendment 01 §A2).
// An open tray: high back wall, low front wall, a sloping wall on the lit end and
// only a lip on the end that faces the deck, because that is where the sleeves'
// mouths are and a record leaves sideways (§A3). Sleeves stand on edge leaning
// back 20 deg, catalogue order front to back, each carrying its cover from the
// print library's painter (poster mode, §11).
import * as THREE from 'three'

import { paintCover } from '@/components/print/covers'
import { PROJECTS } from '@/lib/projects/catalog'

import { HEX, INK, RULE, SHEET, TOP_SHADE, rgb } from './inks'
import type { Ink } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { COVER_BODY, COVER_HEAD } from './shaders'

const X0 = -820
const X1 = -400
const Z0 = -280
const Z1 = 60
const WALL = 12
const BASE_TOP = TOP_Y + 16
const BACK_TOP = TOP_Y + 250
const FRONT_TOP = TOP_Y + 120
/** The deck-side lip: a record tipped 45 mm up its sleeve clears it. */
const LIP_TOP = BASE_TOP + 30
export const SLEEVE = { size: 315, thick: 5, lean: 20, count: 6 }
// shortcut: 44 mm pitch, not §4.4's 46: six sleeves at 46 with a 20 deg lean are 338 mm
// deep and pass through the back wall of a 316 mm tray; restore 46 if the tray grows.
const PITCH = 44
const COVER_PX = 512
// §11 ground per cover, catalogue order: the sleeve's top edge, and its front if the cover cannot be painted
const GROUNDS = [HEX.sheet, HEX.ink, HEX.ink, HEX.top, HEX.ink, HEX.sheet]

export function buildCrate(kit: Kit, anisotropy: number) {
  const { span, quads, mesh, mat, scene } = kit
  const object = 'crate'
  const id = kit.newId() // the tray is one part: creases inside, one outline around
  const textures: (THREE.Texture | null)[] = []

  span([X0, X1], [TOP_Y, BASE_TOP], [Z0, Z1], INK, { id, object }) // 16 base
  // front wall: one tint down outside, the top's shade inside, ink rim
  span([X0, X1], [BASE_TOP, FRONT_TOP], [Z1 - WALL, Z1], { pz: RULE, nz: TOP_SHADE, nx: SHEET, py: INK, rest: INK }, { id, object })
  // back wall
  span([X0, X1], [BASE_TOP, BACK_TOP], [Z0, Z0 + WALL], { pz: TOP_SHADE, nx: SHEET, py: INK, rest: INK }, { id, object })
  // lit-end wall: its top slopes from the back wall down to the front wall
  const zb = Z0 + WALL
  const zf = Z1 - WALL
  const p = (x: number, y: number, z: number): V3 => [x, y, z]
  quads(
    [
      { p: [p(X0, BASE_TOP, zf), p(X0, FRONT_TOP, zf), p(X0, BACK_TOP, zb), p(X0, BASE_TOP, zb)], ink: SHEET },
      { p: [p(X0 + WALL, BASE_TOP, zb), p(X0 + WALL, BACK_TOP, zb), p(X0 + WALL, FRONT_TOP, zf), p(X0 + WALL, BASE_TOP, zf)], ink: TOP_SHADE },
      { p: [p(X0, BACK_TOP, zb), p(X0, FRONT_TOP, zf), p(X0 + WALL, FRONT_TOP, zf), p(X0 + WALL, BACK_TOP, zb)], ink: INK }, // sloping rim
    ],
    { id, object },
  )
  // deck-side lip
  span([X1 - WALL, X1], [BASE_TOP, LIP_TOP], [zb, zf], { nx: TOP_SHADE, rest: INK }, { id, object })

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
    return texture
  }

  // sleeves 315 x 315 x 5: cover faces +Z, back is sheet, side edges are outline only
  const lean = (-SLEEVE.lean * Math.PI) / 180
  const up: V3 = [0, Math.cos(lean), Math.sin(lean)]
  const sleeves = Array.from({ length: SLEEVE.count }, (_, i) => {
    const base: V3 = [(X0 + X1) / 2, BASE_TOP, Z1 - WALL - 6 - i * PITCH]
    const group = new THREE.Group()
    group.position.set(...base)
    group.rotation.x = lean
    scene.add(group)
    const m = mesh(new THREE.BoxGeometry(SLEEVE.size, SLEEVE.size, SLEEVE.thick), SHEET, [0, SLEEVE.size / 2, 0], {
      parent: group,
      object: `sleeve-${i}`,
    })
    const partId = m.userData.id as number
    const paper = m.material as THREE.ShaderMaterial
    const ground: Ink = { fam: SHEET.fam, weight: 0, col: rgb(GROUNDS[i]) }
    const texture = PROJECTS[i] ? cover(PROJECTS[i].slug) : null
    textures.push(texture)
    // x: 1 while the record is out; y, z: the die-cut window's radius and its ink ring, in uv (66 and 4 mm)
    const cut = new THREE.Vector4(0, 66 / SLEEVE.size, 4 / SLEEVE.size, 0)
    const front = texture
      ? mat(ground, partId, THREE.FrontSide, COVER_BODY, cut, COVER_HEAD, { tMap: { value: texture } })
      : mat(ground, partId, THREE.FrontSide, '', cut)
    // the top edge takes the cover's ground, so the fan reads as six different records, not six paper edges
    const top = mat(ground, partId, THREE.FrontSide, '', new THREE.Vector4(1))
    const topInk = top.uniforms.uCol.value as THREE.Vector3
    // BoxGeometry groups: +X, -X, +Y, -Y, +Z, -Z
    m.material = [paper, paper, top, paper, front, paper]
    return {
      group,
      id: partId,
      /** where the sleeve stands in the tray, unlifted */
      base,
      /** mm the sleeve stands out of the crate, along its own plane */
      lift: 0,
      setLift(mm: number) {
        this.lift = mm
        group.position.set(base[0] + up[0] * mm, base[1] + up[1] * mm, base[2] + up[2] * mm)
      },
      /** the record is out: the sleeve keeps its cover and shows an empty die-cut window (no window without a painted cover) */
      setEmpty(on: boolean) {
        cut.x = on ? 1 : 0
      },
      /** §A2: the highlighted sleeve's top edge prints jade */
      setJade(on: boolean) {
        topInk.set(...((on ? rgb(HEX.jade) : ground.col) as unknown as V3))
      },
    }
  })

  return {
    sleeves,
    /** each cover as painted, catalogue order: the deck uses them as record labels */
    textures,
    /** a sleeve's axes in the world: its plane's up, and its normal (the cover's facing) */
    up,
    normal: [0, -Math.sin(lean), Math.cos(lean)] as V3,
    /** the callout's dot: middle of the tray's outer left wall */
    anchor: [X0, TOP_Y + 110, (Z0 + Z1) / 2 + 40] as V3,
    box: { min: [X0, TOP_Y, Z0] as V3, max: [X1, BASE_TOP + SLEEVE.size, Z1] as V3 },
    /** world X of the deck-side lip's outer face */
    lipX: X1,
    dispose: () => textures.forEach((t) => t?.dispose()),
  }
}
