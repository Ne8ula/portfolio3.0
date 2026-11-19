// Redesign v4, direction 02 spike (direction-02-spike.md §3, §4): the model object, a table
// screen along the desk's back edge. Ink feet and rails; a lit jade glass slab whose face
// carries a bamboo leaf shadow (one baked canvas mask, two drifting copies, no leaf geometry);
// the owner-confirmed characters: 问 by the caret, and the seal 渝 in the warm accent.
import * as THREE from 'three'

import { RIM } from './inks'
import type { Ink } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { COVER_HEAD, GLASS_BODY, GLASS_HEAD, GLYPH_BODY } from './shaders'

const X = [-340, 360] as const
const Z = -288
const GLASS = { w: 680, h: 300, d: 10, y0: TOP_Y + 36 }
const MASK = { w: 1024, h: 512 }

/** §4: five clusters of three to five lanceolate leaves, 60-110 x 12-18 mm, fanned 25-70 degrees, blurred 12 px. White on black. */
function leafMask() {
  const canvas = document.createElement('canvas')
  canvas.width = MASK.w
  canvas.height = MASK.h
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  // a fixed seed: the same shadow on every load
  let seed = 20261119
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const px = MASK.w / GLASS.w // canvas px per mm of glass
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, MASK.w, MASK.h)
  // shortcut: canvas `filter` is Chromium and Firefox only; bake the blur by hand if the look ships
  ctx.filter = 'blur(12px)'
  ctx.fillStyle = '#fff'
  // the clusters hang in from the top and the right, clear of the lower left (the caret) and the lower right (the seal)
  const nodes = [[0.2, 0.14], [0.42, 0.3], [0.62, 0.1], [0.8, 0.34], [0.93, 0.12]]
  for (const [nx, ny] of nodes) {
    const count = 3 + Math.floor(rnd() * 3)
    const fan = (25 + rnd() * 45) * (Math.PI / 180)
    const main = Math.PI / 2 + (rnd() - 0.5) * 0.9 // down the glass, leaning either way
    for (let i = 0; i < count; i++) {
      const a = main + (count > 1 ? i / (count - 1) - 0.5 : 0) * fan
      const len = (60 + rnd() * 50) * px
      const wide = (12 + rnd() * 6) * px
      ctx.save()
      ctx.translate(nx * MASK.w, ny * MASK.h)
      ctx.rotate(a)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(len * 0.4, -wide / 2, len, 0)
      ctx.quadraticCurveTo(len * 0.4, wide / 2, 0, 0)
      ctx.fill()
      ctx.restore()
    }
  }
  // the blur thins a 12-18 mm leaf to a grey: stretch the mask back to its full range, so 0.55 x mask means what §4 says
  const image = ctx.getImageData(0, 0, MASK.w, MASK.h)
  let peak = 1
  for (let i = 0; i < image.data.length; i += 4) peak = Math.max(peak, image.data[i])
  for (let i = 0; i < image.data.length; i += 4) image.data[i] = Math.round((image.data[i] * 255) / peak)
  ctx.putImageData(image, 0, 0)
  return canvas
}

export function buildScreen(kit: Kit) {
  const { span, mesh, mat } = kit
  const { INK, JADE_DEEP, JADE_LIT, WARM, SHEET } = kit.ink
  const textures: THREE.Texture[] = []
  const zf = Z + GLASS.d / 2 // the glass's front face

  kit.rim.value = RIM.jade
  for (const x of [X[0] + 50, X[1] - 50]) span([x - 15, x + 15], [TOP_Y, TOP_Y + 20], [Z - 22, Z + 48], INK) // feet 30 x 20 x 70
  span([...X], [TOP_Y + 20, GLASS.y0], [Z - 12, Z + 12], INK) // bottom rail 700 x 16 x 24
  span([...X], [GLASS.y0 + GLASS.h, GLASS.y0 + GLASS.h + 10], [Z - 8, Z + 8], INK) // top rail 700 x 10 x 16
  kit.rim.value = RIM.wash

  // glass 680 x 300 x 10: jadeDeep edges, the leaf shadow on the face
  const cx = (X[0] + X[1]) / 2
  const glass = mesh(new THREE.BoxGeometry(GLASS.w, GLASS.h, GLASS.d), JADE_DEEP, [cx, GLASS.y0 + GLASS.h / 2, Z])
  const id = glass.userData.id as number
  const mask = new THREE.CanvasTexture(leafMask())
  textures.push(mask)
  const drift = new THREE.Vector4()
  const face = mat(JADE_LIT, id, THREE.FrontSide, GLASS_BODY, drift, GLASS_HEAD, { tMap: { value: mask }, uStripe: { value: kit.look?.theme === 'light' ? 1 : 0 } })
  const edge = glass.material as THREE.ShaderMaterial
  // BoxGeometry groups: +X, -X, +Y, -Y, +Z, -Z
  glass.material = [edge, edge, edge, edge, face, edge]

  /** A character cut from the look's Chinese face, `size` mm square, on the glass (no outline: the glass's id). */
  const glyph = (char: string, size: number, at: V3, ink: Ink) => {
    const han = kit.look?.han
    if (!han) return
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.font = `900 216px ${han}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fff'
    ctx.fillText(char, 128, 136)
    const texture = new THREE.CanvasTexture(canvas)
    textures.push(texture)
    const m = mesh(new THREE.PlaneGeometry(size, size), ink, at, { id, cast: false })
    m.material = mat(ink, id, THREE.FrontSide, GLYPH_BODY, undefined, COVER_HEAD, { tMap: { value: texture } })
  }
  const flatOn = (w: number, h: number, at: V3, ink: Ink) => mesh(new THREE.PlaneGeometry(w, h), ink, at, { id, cast: false })

  // the prompt: 问 and the caret 5 x 40, ink. §3 puts the caret at the face's lower left, which the crate hides
  // from the frozen camera; it stands at the first place on the lower edge that the lens sees.
  const ask = { x: cx - 40, y: GLASS.y0 + 52 }
  glyph('问', 72, [ask.x, ask.y, zf + 0.6], INK)
  flatOn(5, 40, [ask.x + 50, ask.y, zf + 0.6], INK)
  // T1, the seal: 渝 in paper on a warm 60 x 60 square at the face's lower right
  const seal: V3 = [X[1] - 10 - 16 - 30, GLASS.y0 + 16 + 30, zf + 0.6]
  flatOn(60, 60, seal, WARM)
  glyph('渝', 52, [seal[0], seal[1], zf + 1.2], SHEET)

  return {
    /** Leaf drift (§4): step 0..23 of a 6 s cycle, two copies +-5 mm; uv offsets. */
    drift(step: number) {
      const a = (step / 24) * Math.PI * 2
      drift.set((5 * Math.sin(a)) / GLASS.w, (2 * Math.cos(a)) / GLASS.h, (-5 * Math.sin(a + 1.3)) / GLASS.w, (3 * Math.sin(2 * a)) / GLASS.h)
    },
    /** the lit part: the glass */
    glow: { min: [cx - GLASS.w / 2, GLASS.y0, Z - GLASS.d / 2] as V3, max: [cx + GLASS.w / 2, GLASS.y0 + GLASS.h, zf] as V3 },
    /** feet to top rail, for the spike's box report */
    all: { min: [X[0], TOP_Y, Z - 22] as V3, max: [X[1], GLASS.y0 + GLASS.h + 10, Z + 48] as V3 },
    /** a point on the face clear of the leaves, for the hue probe */
    probe: [cx + 150, GLASS.y0 + 40, zf] as V3,
    dispose: () => textures.forEach((t) => t.dispose()),
  }
}
