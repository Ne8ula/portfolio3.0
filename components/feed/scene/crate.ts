// Redesign v4 — the crate and its six sleeves (direction.md §4.4; amendment 01 §A2).
// An open tray: high back wall, low front wall, a sloping wall on the lit end and
// only a low lip on the end that faces the deck, because that is where the sleeves'
// mouths are and a record leaves sideways (§A3). Sleeves stand on edge leaning
// back 20 deg, catalogue order front to back, each carrying its cover from the
// print library's painter (poster mode, §11).
import * as THREE from 'three'

import { coverGround, hasOwnCover, paintCover } from './covers'
import { PROJECTS, type Project } from '@/lib/projects/catalog'

import { NUMERALS, recordNumberParts } from '@/lib/projects/record-number'
import { FAN_CAPACITY, rowPitch, type FanVariant } from './record-layout'
export { rowPitch, fanPlace, dealGap } from './record-layout'

import { HEX, RIM, rgb } from './inks'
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
/**
 * The deck-side lip. 12 mm (it was 30): in the fan the second sleeve is drawn out over it standing only one
 * rise (16 mm at the least, 15 mm of height) out of the tray (amendment 02 §B5).
 */
const LIP_TOP = BASE_TOP + 12
export const SLEEVE = { size: 315, thick: 5, lean: 20 }
/** Where a sleeve stands: `lift` mm out of the tray along its own plane, `x` mm slid toward the deck (§B5). */
export type SleevePose = { lift: number; x: number }
export const REST: SleevePose = { lift: 0, x: 0 }
const LEAN = (SLEEVE.lean * Math.PI) / 180
/** A sleeve's axes in the world: up its plane, and the way its cover faces. */
export const UP: V3 = [0, Math.cos(LEAN), -Math.sin(LEAN)]
export const NORMAL: V3 = [0, Math.sin(LEAN), Math.cos(LEAN)]
/** The cover's face for a sleeve standing at `base` in `pose`: its bottom-centre point and its axes (pick.ts). */
export const face = (base: V3, pose: SleevePose) => {
  const o: V3 = [
    base[0] + pose.x,
    base[1] + UP[1] * pose.lift + (NORMAL[1] * SLEEVE.thick) / 2,
    base[2] + UP[2] * pose.lift + (NORMAL[2] * SLEEVE.thick) / 2,
  ]
  return { o, up: UP, normal: NORMAL }
}
// shortcut: 44 mm pitch, not §4.4's 46: six sleeves at 46 with a 20 deg lean are 338 mm
// deep and pass through the back wall of a 316 mm tray; restore 46 if the tray grows.
const COVER_PX = 1024 // (r27 run 3: the size `repaint` always took them to at the first layout: painted once now, not twice)
/** A sleeve standing less than this out of the row, mm, is shut: its spine band is not printed (see `band`). */
const SHUT = 20
/** Confirmed numerals on the sleeves and strips. */
export { NUMERALS }

/** `dx`, `dy`, `dz`: the whole crate moved (direction-02.md §2: onto the shelf, +55, -120, +110), as `buildDeck` has. */
/** `blank` (R43): the covers are made and not painted (the other theme's kit, which tone.ts reads: `warm` paints them one a turn). */
export function buildCrate(kit: Kit, anisotropy: number, dx = 0, dy = 0, dz = 0, catalogue: readonly Project[] = PROJECTS, fanVariant: FanVariant = 'c', blank = false) {
  // Below 12 mm the distinct seats end: surplus shut sleeves share the nineteenth seat.
  const lastSeat = Math.min(18, Math.max(0, catalogue.length - 1))
  const pitch = rowPitch(lastSeat + 1)
  const rowDepth = lastSeat * pitch
  // Ink look (direction-02.md §1 deck share, §3 CRATE: the crate 600-660u wide): the tray is 350 wide, not 420, about
  // the same sleeves, and its front wall is as low as the deck-side lip, so the front cover's title is not cut.
  const trim = kit.look ? 35 : 0
  const [x0, x1, z0, z1, topY] = [X0 + dx + trim, X1 + dx - trim, Z0 + dz, Z1 + dz, TOP_Y + dy]
  const [baseTop, backTop, lipTop] = [BASE_TOP + dy, BACK_TOP + dy, LIP_TOP + dy]
  const frontTop = kit.look ? lipTop : FRONT_TOP + dy
  const { span, quads, mesh, mat, scene } = kit
  const { INK, RULE, SHEET, TOP_SHADE, TOP_FLAT, END } = kit.ink
  // Amendment 06 §1, the dark steps: by night the tray is `top` where the lantern lights it (its fronts, its rims, the
  // side toward the deck) and `topShade` elsewhere, never `row` and never the floor's own dark; by day it stays ink.
  const night = kit.look?.theme === 'dark'
  const [BODY, RIM_TOP, FRONT, LIT_END] = kit.d04 ? [TOP_FLAT, TOP_FLAT, TOP_FLAT, TOP_FLAT] : night ? [TOP_SHADE, TOP_FLAT, TOP_FLAT, TOP_SHADE] : [INK, INK, RULE, END]
  const hex = kit.look?.pal ?? HEX
  // §11 ground per cover, catalogue order: the sleeve's top edge, and its front if the cover cannot be painted
  /** the top edge's tone at rest: a paper ground stands in `row` in the ink look */
  const edge = (g: string) => (kit.look && g === hex.sheet ? hex.row : g)
  // ink look: the covers are painted from the theme's tokens, and each carries its number
  // (R43: read as the cover is painted: `hex` is the theme's tokens as they stand)
  const themed = () => (kit.look ? { palette: { sheet: hex.sheet, ink: hex.ink, jade: hex.jade, top: hex.top, shade: hex.topShade } } : undefined)
  const paint = (ctx: CanvasRenderingContext2D, i: number, px: number) => {
    paintCover(ctx, catalogue[i].slug, px, 'poster', { ...themed(), catalogue })
    const han = kit.look?.han
    if (!han) return
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    const ownCover = hasOwnCover(catalogue[i].slug)
    const labelInk = ownCover ? hex.ink : hex.sheet
    const { han: characters, figures } = recordNumberParts(i)
    if (!ownCover) {
      // The standalone pressing carries its title once. The narrow spine has its own label in the crate.
      const label = catalogue[i].title.toUpperCase()
      ctx.font = `600 ${px * .06}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-mono') || 'monospace'}`
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = labelInk
      ctx.fillText(label, px * .035, px * .022 + ctx.measureText(label).actualBoundingBoxAscent, px * (figures ? .56 : .67))
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    // on the spine band, left of the jade dot
    ctx.fillStyle = labelInk
    if (figures) {
      ctx.textAlign = 'right'
      ctx.font = `900 ${px * .078}px ${han}`
      ctx.fillText(characters, px * .79, px * .056, px * .17)
      ctx.textAlign = 'center'
      ctx.font = `500 ${px * .07}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-mono') || 'monospace'}`
      ctx.fillText(figures, px * .841, px * .056, px * .08)
    } else {
      ctx.font = `900 ${px * 0.1}px ${han}`
      ctx.fillText(characters, px * .8, px * (catalogue.length > FAN_CAPACITY ? .056 : .072))
    }
    // (direction 04 §6 "Any sleeve": the cover's numeral square is gone; the strip's numeral is the sleeve's one number)
    ctx.restore()
  }
  const object = 'crate'
  kit.wash.value = kit.look ? 1 : 0 // amendment 04 §4: the crate is washed, the covers in it are tight
  kit.brush.tag = { name: 'crate', group: 3 }
  kit.brush.warp = 2 // its walls are 28u high: a full warp stood them off their lines as loose bands
  kit.brush.stroke = 241 // amendment 08 §1
  const id = kit.newId() // the tray is one part: creases inside, one outline around
  const textures: (THREE.Texture | null)[] = []

  // (amendment 08 §2: by night its front looks away from the lantern: `topShade`, under the `glass` stroke; the side toward the deck and the rims are `top`)
  span([x0, x1], [topY, baseTop], [z0, z1], night ? { px: FRONT, rest: BODY } : INK, { id, object }) // 16 base
  // front wall: one tint down outside, the top's shade inside, ink rim
  span([x0, x1], [baseTop, frontTop], [z1 - WALL, z1], { pz: night ? BODY : FRONT, nz: TOP_SHADE, nx: LIT_END, py: RIM_TOP, rest: BODY }, { id, object })
  // back wall
  span([x0, x1], [baseTop, backTop], [z0, z0 + WALL], { pz: TOP_SHADE, nx: LIT_END, py: RIM_TOP, rest: BODY }, { id, object })
  // lit-end wall: its top slopes from the back wall down to the front wall
  const zb = z0 + WALL
  const zf = z1 - WALL
  const p = (x: number, y: number, z: number): V3 => [x, y, z]
  quads(
    [
      { p: [p(x0, baseTop, zf), p(x0, frontTop, zf), p(x0, backTop, zb), p(x0, baseTop, zb)], ink: LIT_END },
      { p: [p(x0 + WALL, baseTop, zb), p(x0 + WALL, backTop, zb), p(x0 + WALL, frontTop, zf), p(x0 + WALL, baseTop, zf)], ink: TOP_SHADE },
      { p: [p(x0, backTop, zb), p(x0, frontTop, zf), p(x0 + WALL, frontTop, zf), p(x0 + WALL, backTop, zb)], ink: RIM_TOP }, // sloping rim
    ],
    { id, object },
  )
  // deck-side lip
  span([x1 - WALL, x1], [baseTop, lipTop], [zb, zf], night ? { nx: TOP_SHADE, px: FRONT, py: RIM_TOP, rest: BODY } : { nx: TOP_SHADE, rest: INK }, { id, object })
  kit.wash.value = 0
  // amendment 06 §1: where two sleeves of the row meet the line is a 2u `rule` gap by night (the print pass reads this rim code)
  const rimWas = kit.rim.value
  kit.rim.value = RIM.sleeve
  kit.brush.warp = kit.brush.stroke = 0
  kit.brush.tag = { name: 'sleeve', group: 3, protect: true, pale: night, thick: 40 }

  let coverPx = COVER_PX
  let lean = SLEEVE.lean
  /** The cover as a texture, bytes as painted (no colour management); null if the painter is not ready. */
  const cover = (i: number) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = COVER_PX
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    try {
      if (!blank) paint(ctx, i, COVER_PX)
    } catch {
      return null
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.anisotropy = anisotropy
    texture.userData.blank = blank
    return texture
  }

  // sleeves 315 x 315 x 5: cover faces +Z, back is sheet, side edges are outline only
  const sleeves = catalogue.map((project, i) => {
    const base: V3 = [(x0 + x1) / 2, baseTop, z1 - WALL - 6 - Math.min(i, lastSeat) * pitch]
    /** where it stands in the row, 0 the front (amendment 08 §6(b): the record last played stands there) */
    let slot = i
    const group = new THREE.Group()
    group.position.set(...base)
    group.rotation.x = -LEAN
    scene.add(group)
    // direction 03 §2: in the ink look a sleeve's paper is `row` (only the raised one's cover prints `sheet`: COVER_BODY)
    const m = mesh(new THREE.BoxGeometry(SLEEVE.size, SLEEVE.size, SLEEVE.thick), kit.look ? kit.ink.ROW : SHEET, [0, SLEEVE.size / 2, 0], {
      parent: group,
      object: `sleeve-${i}`,
    })
    const partId = m.userData.id as number
    const paper = m.material as THREE.ShaderMaterial
    const ground: Ink = { fam: SHEET.fam, weight: 0, col: rgb(edge(hex[coverGround(project.slug)])) }
    const texture = cover(i)
    textures.push(texture)
    // x: 1 while the record is out; y, z: the die-cut window's radius and its ink ring, in uv (66 and 4 mm);
    // w: the spine band, 1 jade (highlighted), -1 blank (shut in the row)
    const cut = new THREE.Vector4(0, 66 / SLEEVE.size, 4 / SLEEVE.size, 0)
    let jade = false
    // Shut in the row behind another sleeve, 7 mm of a cover's head shows: the tops of its spine label's caps,
    // which print as a broken line. The band stays blank until the sleeve stands out of the row or is fanned.
    // direction 04 §6: where the cover itself is in view (the row's front sleeve; one lifted clear of the sleeve before it)
    // the strip's title is not printed a second time (+0.25: shaders.ts COVER_BODY); the strip's numeral stays
    const band = (p: SleevePose) => (cut.w = (slot >= FAN_CAPACITY && p.x > 0 && fanVariant !== 'b' ? -1 : jade ? 1 : slot > 0 && p.x === 0 && p.lift < SHUT ? -1 : 0) + (slot === 0 || p.lift >= SLEEVE.size ? 0.25 : 0))
    band(REST)
    const front = texture
      ? mat(ground, partId, THREE.FrontSide, COVER_BODY, cut, COVER_HEAD, { tMap: { value: texture }, uRow: { value: kit.look ? 1 : 0 } })
      : mat(ground, partId, THREE.FrontSide, '', cut)
    // the top edge takes the cover's ground, so the fan reads as six different records, not six paper edges
    const top = mat(ground, partId, THREE.FrontSide, '', new THREE.Vector4(1))
    const topInk = top.uniforms.uCol.value as THREE.Vector3
    let packedInk = rgb(hex[coverGround(project.slug)])
    let packed = false, atLens = false, pickedUp = false, dealing = false
    const syncVisibility = () => { group.visible = dealing || (!atLens && (fanVariant !== 'c' || !packed || pickedUp)) }
    const printEdge = () => topInk.set(...((packed ? packedInk : jade ? rgb(hex.jade) : ground.col) as unknown as V3))
    // BoxGeometry groups: +X, -X, +Y, -Y, +Z, -Z
    m.material = [paper, paper, top, paper, front, paper]
    return {
      group,
      get visible() { return group.visible && m.visible },
      /** R43: the theme changed: its cover is the theme's print (the table has laid it on the face), its edge the theme's ground */
      retone() {
        ground.col = rgb(edge(hex[coverGround(project.slug)]))
        packedInk = rgb(hex[coverGround(project.slug)])
        if (texture) textures[i] = (front.uniforms.tMap?.value as THREE.Texture | undefined) ?? textures[i]
        printEdge()
      },
      setAtLens(on: boolean) { atLens = on; syncVisibility() },
      setPickedUp(on: boolean) { pickedUp = on; syncVisibility() },
      setDealing(on: boolean) { dealing = on; syncVisibility() },
      id: partId,
      /** where the sleeve stands in the tray, unlifted */
      base,
      /** how it stands right now */
      pose: { ...REST },
      get slot() {
        return slot
      },
      setSlot(k: number) {
        slot = k
        base[2] = z1 - WALL - 6 - Math.min(k, lastSeat) * pitch
        this.setPose(this.pose)
      },
      setPose(p: SleevePose) {
        this.pose = { ...p }
        const nextPacked = slot >= FAN_CAPACITY && p.x > 0 && fanVariant !== 'b'
        if (nextPacked !== packed) { packed = nextPacked; printEdge(); syncVisibility() }
        band(p)
        group.position.set(base[0] + p.x, base[1] + UP[1] * p.lift, base[2] + UP[2] * p.lift)
      },
      /** the record is out: the sleeve keeps its cover and shows an empty die-cut window (no window without a painted cover) */
      setEmpty(on: boolean) {
        cut.x = on ? 1 : 0
      },
      /** §A2, §B5: the highlighted sleeve's top edge prints jade, and so does its cover's spine band under its ink type */
      setJade(on: boolean) {
        jade = on
        printEdge()
        band(this.pose)
      },
    }
  })

  kit.rim.value = rimWas
  kit.brush.tag = null

  // Round 6 (amendment 06 §1): the six sleeves cast as one block. The light passed between their top corners and drew a
  // saw of six teeth along the shadow's edge. The block is as wide as the tray and runs to its back wall (the wall's own
  // corner cut one more notch); it is never printed (its material writes nothing): it casts only.
  let caster: THREE.Mesh | null = null
  if (kit.look) {
    const [cx, half, zf] = [(x0 + x1) / 2, (x1 - x0) / 2, z1 - WALL - 6]
    const at = [zf, z0 + 220 - rowDepth].flatMap((z) => [0, SLEEVE.size].flatMap((up) => [-half, half].flatMap((x) => [cx + x, baseTop + UP[1] * up, z + UP[2] * up])))
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
    geo.setIndex([0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3])
    caster = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }))
    caster.castShadow = true
    scene.add(caster)
  }

  /**
   * Paint the covers again at `px` a side: about the size a sleeve is drawn at in the supersampled buffer, so
   * the spine label (0.06 of the cover) reaches the plate texel for sample, not through three mip levels.
   */
  const repaint = (px: number) => {
    const size = Math.min(1024, Math.max(128, Math.round(px)))
    if (size === coverPx) return
    coverPx = size
    textures.forEach((texture, i) => {
      if (!texture) return
      const canvas = texture.image as HTMLCanvasElement
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      texture.dispose() // storage is immutable: a resized canvas takes new storage on the next upload
      canvas.width = canvas.height = size
      paint(ctx, i, size)
      texture.needsUpdate = true
    })
  }

  return {
    sleeves,
    catalogue,
    fanVariant,
    /** Direction 04 amendment 01 §6: the order is a ring: sleeve `front` stands at the front of the row, front + 1 behind it, and round; null: catalogue order. */
    order(front: number | null) {
      sleeves.forEach((s, i) => s.setSlot((i - (front ?? 0) + sleeves.length) % sleeves.length))
    },
    /**
     * Amendment 01 §6: every sleeve's lean, degrees: 20 in the row, the CRATE lens's pitch in the open crate (the covers
     * then stand parallel to the lens plane). `UP` and `NORMAL` follow, so the flight, the picking and the anchors read
     * the sleeves as they stand.
     */
    setLean(deg: number) {
      lean = deg
      const a = (deg * Math.PI) / 180
      ;[UP[1], UP[2], NORMAL[1], NORMAL[2]] = [Math.cos(a), -Math.sin(a), Math.sin(a), Math.cos(a)]
      sleeves.forEach((s) => { s.group.rotation.x = -a; s.setPose(s.pose) })
    },
    get lean() {
      return lean
    },
    /** where the front sleeve's foot stands in the tray (slot 0, unlifted) */
    front: [(x0 + x1) / 2, baseTop, z1 - WALL - 6] as V3,
    /** the block the sleeves cast as (ink look): hidden with the crate */
    caster,
    repaint,
    /** R43: the theme changed under it; a cover printed for the other theme at another size than the row's is painted again at this one */
    retone() {
      sleeves.forEach((s) => s.retone())
      textures.forEach((texture, i) => {
        const canvas = texture?.image as HTMLCanvasElement | undefined
        const ctx = canvas && canvas.width !== coverPx ? canvas.getContext('2d') : null
        if (!texture || !canvas || !ctx) return
        texture.dispose()
        canvas.width = canvas.height = coverPx
        paint(ctx, i, coverPx)
        texture.needsUpdate = true
      })
    },
    /** R43, a crate made `blank`: one cover not yet painted is painted; true where one was */
    warm() {
      const i = textures.findIndex((t) => t?.userData.blank === true)
      const texture = textures[i]
      const ctx = (texture?.image as HTMLCanvasElement | undefined)?.getContext('2d')
      if (!texture || !ctx) return false
      texture.userData.blank = false
      paint(ctx, i, coverPx)
      texture.needsUpdate = true
      return true
    },
    /** amendment 03 §1: the cover painter itself (the sleeve at the lens is painted at its own size) */
    paint,
    /** each cover as painted, catalogue order: the deck uses them as record labels */
    textures,
    /** the callout's dot: middle of the tray's outer left wall */
    anchor: [x0, topY + 110, (z0 + z1) / 2 + 40] as V3,
    box: { min: [x0, topY, Math.min(z0, z1 - WALL - 6 - rowDepth - SLEEVE.size * Math.sin(LEAN) - SLEEVE.thick / 2)] as V3, max: [x1, baseTop + SLEEVE.size * Math.cos(LEAN) + SLEEVE.thick / 2, z1] as V3 },
    /** world X of the deck-side lip's outer face */
    lipX: x1,
    dispose: () => textures.forEach((t) => t?.dispose()),
  }
}
