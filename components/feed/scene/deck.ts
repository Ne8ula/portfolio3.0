// Redesign v4 — the deck (direction.md §4.3; amendment 01 §A3): plinth on an inset
// ink base, the platter with its exposed jade mat, an ink tonearm with a paper line
// along its top, parked pointing +Z on the left margin, and two records (one plays; the second exists only while a swap is
// in the air). A record's label is its cover, so the deck says which project plays.
import * as THREE from 'three'

import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS, type Project } from '@/lib/projects/catalog'

import { FAM_JADE } from './inks'
import type { Palette } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { COVER_BODY, COVER_HEAD, RECORD_BODY } from './shaders'

const PLINTH_TOP = TOP_Y + 8 + 54
// (direction 04 amendment 07 §1: the mat is 0.93 of the disc's radius, so the stone's outer 7% hangs over the plinth's lit top; the disc is drawn 5 mm thick: at the 4 mm ruled its rim stood 2.7u in MAIN, a third of it under its own contour line, and 3u or more is asked)
export const PLATTER = { x: -70, z: -90, r: 146.5, h: 14, top: PLINTH_TOP + 14 }
// (`thin`: in the air and in its sleeve it is the 3 mm the pockets were cut for: at 5 it showed through a sleeve's face in the swap)
export const RECORD = { r: 157.5, h: 5, thin: 3, label: 59 }
/**
 * The tonearm stands on the plinth's left margin and parks along it, pointing +Z (stage 4). On the old
 * back right pivot the playing arm pointed almost straight at the lens (yaw -33) and showed 45 px of
 * itself. From here it swings in over the record's near left quarter: two thirds of its length lie on
 * the disc, 56 degrees off the line of sight, and it never crosses the label.
 */
const PIVOT = { x: -223, z: -200, r: 13, h: 24 }
const ARM_LEN = 200
/** The arm plays 24 degrees inward of its park (toward +X, onto the record). */
export const ARM_IN = (24 * Math.PI) / 180
/** Ink look: the stylus tip, in the arm's own axes (the underside of the warm head at the arm's end). */
const STYLUS: V3 = [0, -4.5, ARM_LEN + 25]
/** Direction-02.md §5: the five bands' mid radii, mm from the platter's centre, outermost first. */
export const BANDS = [138, 122, 106, 90, 74]
/**
 * The arm's yaw that stands the stylus tip `r` mm from the platter's centre, on the park's side of it: the
 * triangle pivot, platter centre, tip. One yaw per band (§5): 20.0, 24.5, 29.0, 33.5 and 38.1 degrees.
 */
export const armYaw = (r: number) => {
  const [x, z] = [PLATTER.x - PIVOT.x, PLATTER.z - PIVOT.z]
  const [d, l] = [Math.hypot(x, z), STYLUS[2]]
  return Math.atan2(x, z) - Math.acos((l * l + d * d - r * r) / (2 * l * d))
}

/**
 * Direction-02.md §6 Loop, ink look: a record's label, the title on its upper arc and the name on its lower,
 * both as the catalogue and the profile give them, set in capitals. Paper and ink only.
 */
function labelTexture(pal: Palette, font: string, upper: string, lower: string) {
  const px = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = px
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = pal.sheet
  ctx.fillRect(0, 0, px, px)
  ctx.fillStyle = pal.ink
  ctx.font = `800 ${px * 0.12}px ${font}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const r = px * 0.35
  /** letters on a circle about the centre, centred on its top (or its foot), reading left to right */
  const arc = (text: string, top: boolean) => {
    const widths = [...text].map((ch) => ctx.measureText(ch).width + px * 0.014)
    let a = -widths.reduce((sum, w) => sum + w, 0) / 2 / r
    widths.forEach((w, i) => {
      const mid = a + w / 2 / r
      ctx.save()
      ctx.translate(px / 2, px / 2)
      ctx.rotate(top ? mid : -mid)
      ctx.fillText(text[i], 0, top ? -r : r)
      ctx.restore()
      a += w / r
    })
  }
  arc(upper.toUpperCase(), true)
  arc(lower.toUpperCase(), false)
  ctx.beginPath()
  ctx.arc(px / 2, px / 2, px * 0.07, 0, Math.PI * 2)
  ctx.fill()
  return new THREE.CanvasTexture(canvas)
}

/** `dx`, `dz`: the whole deck moved on the desk top (direction 02 spike Â§2: +30, +120); the platter's place is `platter.position`. */
export function buildDeck(kit: Kit, dx = 0, dz = 0, catalogue: readonly Project[] = PROJECTS) {
  const { span, box, mesh, decal, scene, mat } = kit
  const { INK, RULE, SHEET, TOP_SHADE, END, WARM } = kit.ink
  const object = 'deck'

  kit.brush.tag = { name: 'plinth', group: 1 }
  kit.brush.warp = 3
  kit.brush.stroke = 233 // amendment 08 §1; the top under the platter and the Arm keeps its fill (legibility beats ink on the player)
  kit.brush.plain = 'py'
  kit.brush.tide = true
  span([dx - 245, dx + 185], [TOP_Y, TOP_Y + 8], [dz - 260, dz + 80], INK, { object }) // inset base 430 x 8 x 340
  // plinth 450 x 54 x 360: lit end bare paper, front one tint down, top the top's shade
  // amendment 08 §2, night: its top `topShade`, the side toward the lantern `row`, the faces away `topShade`
  span([dx - 255, dx + 210], [TOP_Y + 8, PLINTH_TOP], [dz - 270, dz + 90], kit.look?.theme === 'dark' ? { py: TOP_SHADE, px: kit.ink.ROW, nx: TOP_SHADE, pz: TOP_SHADE, rest: INK } : { py: TOP_SHADE, nx: END, pz: kit.ink.TOP_FLAT, rest: INK }, { object }) // (amendment 08 §2's test: by day its front is `top`, a step off the slab's `topShade` top; it was the top's own hex)

  // platter and mat dia 316 x 14: ink side, jade top, one 8 x 44 radial sheet notch
  const platter = new THREE.Group()
  platter.position.set(PLATTER.x + dx, PLINTH_TOP, PLATTER.z + dz)
  scene.add(platter)
  // CylinderGeometry groups: side, top cap, bottom cap. Ink look, round 5 (the brief: "light the player more"): the
  // platter's rim is lit with its mat, so a level lens (CRATE) sees the player lit, not the mat's sliver alone.
  kit.brush.tag = { name: 'platter', group: 1, protect: true }
  kit.brush.stroke = 0
  kit.brush.plain = ''
  kit.brush.tide = false
  kit.brush.warp = 0 // the platter, the arm and the disc keep their fills on their lines (legibility beats ink on the player)
  const disc = mesh(new THREE.CylinderGeometry(PLATTER.r, PLATTER.r, PLATTER.h, 128), [INK, RULE, INK], [0, PLATTER.h / 2, 0], {
    parent: platter,
    object,
  })
  const notch = decal(8, 44, [0, PLATTER.h + 0.5, PLATTER.r - 10 - 22], SHEET, disc.userData.id, platter)
  mesh(new THREE.CylinderGeometry(4, 4, 12, 12), INK, [0, PLATTER.h + 6, 0], { parent: platter, object }) // spindle dia 8

  // tonearm: pivot dia 26 x 24, tube 12 x 8 x 200, headshell 20 x 9 x 40 hung at the tube's end 2 mm over
  // the record, counterweight dia 38 x 36. The tube's and the headshell's tops are paper knock-outs: one
  // light line from pivot to stylus, or the arm is lost on the black record it plays. The pivot's cap is
  // paper too and the counterweight stands 17 mm clear of it, so the two ink masses read as separate parts.
  kit.brush.tag = { name: 'arm', group: 1, protect: true }
  mesh(new THREE.CylinderGeometry(PIVOT.r, PIVOT.r, PIVOT.h, 32), [INK, SHEET, INK], [PIVOT.x + dx, PLINTH_TOP + PIVOT.h / 2, PIVOT.z + dz], { object })
  const arm = new THREE.Group()
  arm.position.set(PIVOT.x + dx, PLINTH_TOP + PIVOT.h, PIVOT.z + dz)
  scene.add(arm)
  const armId = kit.newId() // one part: no outline between tube, stub and headshell
  box(12, 8, ARM_LEN, [0, 4, ARM_LEN / 2], { py: SHEET, rest: INK }, { parent: arm, object, id: armId })
  const shell = box(20, 9, 40, [0, -0.5, ARM_LEN], { py: SHEET, rest: INK }, { parent: arm, object, id: armId })
  box(12, 8, 48, [0, 4, -24], INK, { parent: arm, object, id: armId }) // stub the counterweight rides on
  // direction 02 spike Â§3: the stylus head 12 x 8 x 10, warm, at the arm's tip
  const head = kit.look ? box(12, 8, 10, [0, -0.5, ARM_LEN + 25], WARM, { parent: arm, object }) : null
  const weight = mesh(new THREE.CylinderGeometry(19, 19, 36, 24).rotateX(Math.PI / 2), INK, [0, 4, -48], { parent: arm, object })

  // records dia 302 x 3: ink disc, a jade ring, and inside it the project's cover as the label.
  // The group's origin is the centre of the disc's underside; its local Y is the disc's axis.
  kit.brush.tag = { name: 'disc', group: 1, protect: true }
  const records = [0, 1].map(() => {
    const group = new THREE.Group()
    group.visible = false
    scene.add(group)
    const id = kit.newId()
    const disc = mesh(new THREE.CylinderGeometry(RECORD.r, RECORD.r, RECORD.h, 96), INK, [0, RECORD.h / 2, 0], { parent: group, object, id })
    // ink look: the top is the menu (§5), five bands; x = the lit band, -1 none
    const band = new THREE.Vector4(-1)
    // direction 04 amendment 03 §4: the disc is jade stone all through: its rim and the ring round its label too
    const STONE = { fam: FAM_JADE, weight: 0, col: kit.ink.JADE_DEEP.col }
    if (kit.look) disc.material = [mat(STONE, id), mat(INK, id, THREE.FrontSide, RECORD_BODY, band), mat(STONE, id)]
    // amendment 05 §3: in its sleeve the disc is as wide as the pocket: where its rim touches a card's edge the card wins the pixel
    if (kit.look) for (const m of disc.material as THREE.ShaderMaterial[]) { m.polygonOffset = true; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = 8 } // (run 4: the factor was 2: by the slope, so the rim's steep facets were pushed behind what stood behind them and a thin crescent at a sleeve's mouth was cut in two, at some turns of the disc and not at others: amendment 05 §4(2))
    mesh(new THREE.CircleGeometry(RECORD.label, 48).rotateX(-Math.PI / 2), kit.look ? STONE : kit.ink.JADE, [0, RECORD.h + 0.3, 0], { parent: group, object, id, cast: false })
    const label = mesh(new THREE.CircleGeometry(RECORD.label - 7, 48).rotateX(-Math.PI / 2), SHEET, [0, RECORD.h + 0.6, 0], {
      parent: group,
      object,
      id,
      cast: false,
    })
    const tMap = { value: null as THREE.Texture | null }
    // ink look: the label is its own texture, not a cover: no spine band (a default Vector4's w is 1, the cover's jade band)
    label.material = mat(SHEET, id, THREE.FrontSide, COVER_BODY, kit.look ? new THREE.Vector4(0, 0, 0, 0) : undefined, COVER_HEAD, { tMap, uRow: { value: 0 } })
    return { group, tMap, label, band }
  })
  kit.brush.tag = null
  // (R43: a label is printed in a theme's tokens: one a record and theme, each painted once)
  const labels = new Map<string, THREE.Texture | null>()
  let seated = false
  const tint = () => {
    if (!kit.look) return
    const col = seated ? kit.ink.JADE_DEEP.col : RULE.col
    for (const m of (disc.material as THREE.ShaderMaterial[]).slice(0, 2)) m.uniforms.uCol.value.set(...col)
  }

  return {
    platter,
    /** the mat's notch: hidden under a record */
    notch,
    arm,
    /** the arm's counterweight (amendment 01 §A8 test 4 reports its box) */
    weight,
    /** round 5: the headshell and (ink look) the stylus head: `Anchors.solids` reports their box as 'cartridge' */
    cartridge: head ? [shell, head] : [shell],
    records,
    /** ink look: the stylus tip, in the arm's axes */
    stylus: STYLUS,
    /** ink look: light band 0..4 on the records (flat jade), or none (null) */
    setBand(band: number | null) {
      for (const r of records) r.band.x = band ?? -1
      tint()
    },
    /** amendment 05 §3: a record lies on the mat (it is stone with it) or the mat is bare (`rule`: no second disc while one is in the air) */
    setSeated(on: boolean) {
      seated = on
      tint()
    },
    /** ink look: record `i`'s label (§6 Loop), painted once; null without a look */
    label(i: number) {
      if (!kit.look || !catalogue[i]) return null
      const key = `${kit.look.theme}|${i}`
      if (!labels.has(key)) labels.set(key, labelTexture(kit.look.pal, kit.look.sans ?? 'sans-serif', catalogue[i].title, PROFILE.name))
      return labels.get(key) ?? null
    },
    /** R43: the theme changed under it: the mat's tone as it stands */
    retone: () => tint(),
    dispose: () => labels.forEach((t) => t?.dispose()),
    anchor: [PLATTER.x + dx, PLATTER.top, PLATTER.z + dz] as V3,
    box: { min: [dx - 255, TOP_Y, dz - 270] as V3, max: [dx + 210, PLINTH_TOP + 60, dz + 90] as V3 },
  }
}
