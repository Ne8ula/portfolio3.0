// Redesign v4, direction 02 amendment 01 §A1: the glass wall behind the tea table (it replaces the blade of §2).
// One frosted plane running past every frame edge, lit in three zones (core behind the deck, a mid ring, the
// flank), with three layers of bamboo shadow baked into one canvas mask (r near, g mid, b far; no leaf geometry).
// Before it: a ribbed panel on the left and the ink spine that carries the slab's back edge (round 4a: the awning
// rail and its rib ends are gone with the canopy; at rest nothing of the roof shows),
// and on the floor under the core one flat reflection band.
import * as THREE from 'three'

import { FAM_WALL, lumOf, rgb, wallTone } from './inks'
import type { Ink } from './inks'
import type { Kit, V3 } from './kit'
import { NOISE, PANEL_BODY, PANEL_HEAD, REFLECT_BODY, WALL_BODY, WALL_HEAD } from './shaders'

/** §A1: front face z -450, x -9000..9000, y 270..2600. */
export const WALL = { z: -450, x: [-9000, 9000], y: [270, 2600] } as const
/**
 * §A1 zones, solved to MAIN (§A2) and recorded here. Round 3b, fix 2 (the orchestrator's reading of the owner: "I was
 * hoping for it look similar to this second image"): the light falls more softly on the left. The core is 752 mm
 * wide (§A1: 900-1100; round 3a: 822): its left edge stands 70 mm further right, at block x 730 in MAIN, and the
 * fall on that side is 155 mm (120u), not 85. It cannot be softer: at 672 mm the core is 6.4% of MAIN's frame, under
 * §A1's 7%. The fall's outer edge has not moved (x -215, block 600..638), so MAIN's zone Z1 still holds no core or
 * mid pixel. To the right and below the fall is 400 mm as §A1 has it.
 */
export const CORE = { x: [-60, 692], y0: 620, fall: [155, 400, 400] } as const
/**
 * §A1: plane at z -400, full height. Its right edge stands at x -515, not -980: §A2 wants it to cross MAIN between
 * block x 300 and 420 (it crosses at 319..350 above the sleeves).
 */
export const PANEL = { z: -400, x: [-9000, -515], pitch: 40 } as const
/**
 * §A4b, header variant c, round 3d: 熊浩辰 as a shadow on the wall in the brush face, one row of 225 mm cells (§A4b
 * had 620: at that size it stood behind the ribbed panel, the lantern and the deck). In MAIN at 1920 x 1080 the row
 * stands at x 484..1049, y 176..369: 71u right of the panel's edge, 44u left of the lantern's mast, over the sleeve
 * tops and the deck (the canopy's front edge, when it is out, comes down to y 195 at the row's left end).
 * Mid-layer blur (8u in MAIN), 0.60 x the local wall.
 */
const NAME0 = { text: '熊浩辰', x0: -440, y0: 628, em: 225, pad: 40, px: 1, stack: false, k: 0.4 } as const
/**
 * Amendment 02 §B6 (round 4a), with header b: 山城 as a brush shadow on the wall's right flank, stacked, by the same
 * mechanism. Two 180 mm cells, 360 mm tall, not §B6's 620: in MAIN the flank right of the kettle shows 395 mm of wall
 * between the record index's rect and the floor line. It stands at x 1190..1370 (MAIN 1920 x 1080: about x 1675..1775,
 * y 190..430): right of the kettle, left of the roof's near-right post. `k`: the shadow takes 0.70 of the flank's
 * tone (the flank is dark: at the name's 0.40 it would stand at 1.24:1).
 */
const CITY = { text: '山城', x0: 1190, y0: 330, em: 180, pad: 40, px: 1, stack: true, k: 0.7 } as const
/** §A1 (was the blade): 560 x 300 x 36, ink, unlit. */
const SPINE = { x: [-290, 270], y: [270, 570], z: [-266, -230] } as const
/**
 * Luminance as a fraction of the jade token's (§A1: core 0.60-0.70, flank 0.08-0.14; ribs at most 0.04 lighter;
 * reflection 0.25 or less). The flank is 0.085 so that its darkest leaf (0.55 x) stays within 0.04 of it: a text zone
 * on the flank then passes §A2's zone test with the leaves in it. Mid (0.30-0.40) is the middle of the fall; `dark`
 * is the wall before it comes on (§A3 Arrive).
 */
export const LUM = { flank: 0.085, core: 0.65, mid: 0.35, rib: 0.115, band: 0.24, dark: 0.03 } as const
/** §A1: sway +-6 mm at 4 steps a second. */
const SWAY = 6
/** The leaf mask: 0.5 px per mm, repeating in X only every 8192 mm (no frame of the spike is that wide on the wall). */
const TILE = { x0: -1300, y0: WALL.y[0], w: 8192, h: 1024, px: 0.5 } as const
/**
 * §A1 edge blur, 2u, 8u and 22u in MAIN (0.84u per mm at the wall), as the 10-90% width of the edge: gaussian sigma
 * = width / 2.56, mm. Baked, so a closer shot sees the same shadow larger. §A6's ceiling is 22u on the wall in every
 * shot (round 3b, fix 4), and so at every viewport: the wall stands at up to 2.45u per mm in 壹 at 16:9 and 3.04 at
 * the edge of an overhead frame at 32:9. Near is 7u there. The far layer is baked a second time, `sharp`, and the
 * wall's fragment goes over to it as the wall comes nearer; where mid, or far at its sharper bake, would still be
 * wider than 22u the fragment steepens the baked edge by as much (WALL_BODY). MAIN keeps §A1's 2u, 8u and 22u.
 */
export const BLUR = { near: 0.9, mid: 3.7, far: 10.2, sharp: 3.3 } as const
/** §A3 Arrive: the bar of light, 300 mm wide, leaning 16 degrees. */
export const BAR = { half: 150, lean: Math.tan((16 * Math.PI) / 180) } as const

type Stalk = [x: number, lean: number]
/**
 * Fix 2: many small sprigs on thin stalks, in three depths. The stalks MAIN sees at 1920 x 1080 (wall x -515..1780
 * right of the panel), [x at the wall's foot, drift over the tile's height], mm. Each carries a sprig of three to
 * five slender leaves (42-68 mm) about every 130 mm, on alternate sides. §A1's cluster count (9-14) is exceeded on the
 * orchestrator's instruction; the capture script records the count.
 */
const STALKS: Record<'near' | 'mid' | 'far', Stalk[]> = {
  near: [[-330, 40], [150, -35], [520, -50], [900, 45], [1290, 60], [1640, -40]],
  mid: [[-130, -40], [40, 30], [330, 55], [640, -35], [820, 40], [1110, 45], [1450, -50], [1730, 35]],
  far: [[-450, 50], [-230, -30], [240, -45], [430, 40], [740, 35], [990, -55], [1200, 50], [1380, -35], [1560, 45]],
}
/** per layer: stalk thickness, leaf scale, and the pitch of the stalks beyond what MAIN sees, mm */
const LAYER = { near: [5, 1, 380], mid: [6, 1.1, 300], far: [8, 1.25, 260] } as const

/** The leaf shadows as RGBA bytes: r near, g mid, b far, a far again at the sharper bake. */
function leafMask() {
  const [w, h] = [TILE.w * TILE.px, TILE.h * TILE.px]
  // a fixed seed: the same shadow on every load
  let seed = 20261120
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const at = (x: number, y: number): [number, number] => [(x - TILE.x0) * TILE.px, h - (y - TILE.y0) * TILE.px]
  /** one layer's stalks and sprigs, sharp, white on black */
  const draw = (name: 'near' | 'mid' | 'far') => {
    const [thick, scale, pitch] = LAYER[name]
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = ctx.strokeStyle = '#fff'
    // beyond what MAIN sees at 16:9 the flank carries the same bamboo (H2: no blank region in a wider frame)
    const stalks: Stalk[] = [...STALKS[name]]
    for (let x = 2000 + rnd() * pitch; x < TILE.x0 + TILE.w - 200; x += pitch * (0.7 + rnd() * 0.6)) stalks.push([x, (rnd() - 0.5) * 110])
    for (const [x, lean] of stalks) {
      const on = (y: number) => x + (lean * (y - TILE.y0)) / TILE.h
      ctx.beginPath()
      ctx.moveTo(...at(x - thick / 2, TILE.y0))
      ctx.lineTo(...at(x + thick / 2, TILE.y0))
      ctx.lineTo(...at(x + lean + thick / 3, TILE.y0 + TILE.h))
      ctx.lineTo(...at(x + lean - thick / 3, TILE.y0 + TILE.h))
      ctx.fill()
      let side = rnd() < 0.5 ? -1 : 1
      for (let y = TILE.y0 + 110 + rnd() * 100; y < TILE.y0 + TILE.h - 140; y += 100 + rnd() * 60) {
        side = -side
        // a twig up and out from the node, and at its end a sprig that droops
        const reach = (30 + rnd() * 40) * scale
        const up = (35 + rnd() * 25) * (Math.PI / 180)
        const [tx, ty] = [on(y) + side * reach * Math.sin(up), y + reach * Math.cos(up)]
        ctx.lineWidth = Math.max(1, thick * 0.45 * TILE.px)
        ctx.beginPath()
        ctx.moveTo(...at(on(y), y))
        ctx.lineTo(...at(tx, ty))
        ctx.stroke()
        const count = 3 + Math.floor(rnd() * 3)
        const main = (20 + rnd() * 35) * (Math.PI / 180) // below the horizontal, away from the stalk
        const fan = (55 + rnd() * 35) * (Math.PI / 180)
        for (let i = 0; i < count; i++) {
          const a = main + (i / (count - 1) - 0.5) * fan
          const len = (42 + rnd() * 26) * scale * TILE.px
          const wide = len * (0.17 + rnd() * 0.05)
          ctx.save()
          ctx.translate(...at(tx, ty))
          ctx.scale(side, 1)
          ctx.rotate(a)
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.quadraticCurveTo(len * 0.35, -wide, len, 0)
          ctx.quadraticCurveTo(len * 0.35, wide, 0, 0)
          ctx.fill()
          ctx.restore()
        }
      }
    }
    return canvas
  }
  /** a layer under a gaussian of `blur` mm, stretched back to the full range (a blur thins a narrow leaf to a grey) */
  const bake = (sharp: HTMLCanvasElement, blur: number) => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    // shortcut: canvas `filter` is Chromium and Firefox only; bake the blur by hand if the look ships
    ctx.filter = `blur(${blur * TILE.px}px)`
    ctx.drawImage(sharp, 0, 0)
    const data = ctx.getImageData(0, 0, w, h).data
    let peak = 1
    for (let i = 0; i < data.length; i += 4) peak = Math.max(peak, data[i])
    return { data, peak }
  }
  const far = draw('far')
  const layers = [bake(draw('near'), BLUR.near), bake(draw('mid'), BLUR.mid), bake(far, BLUR.far), bake(far, BLUR.sharp)]
  const out = new Uint8Array(w * h * 4)
  // row 0 of the texture is the wall's foot (the canvas's last row)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) layers.forEach((l, c) => (out[(y * w + x) * 4 + c] = Math.round((l.data[((h - 1 - y) * w + x) * 4] * 255) / l.peak)))
  return { data: out, w, h }
}

export function buildScreen(kit: Kit) {
  const { mesh, mat, span } = kit
  const { INK } = kit.ink
  const pal = kit.look!.pal
  const tone = (k: number): Ink => ({ fam: FAM_WALL, weight: 0, col: wallTone(pal, k) })
  const linear = (hex: string) => new THREE.Vector3(...rgb(hex).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)))

  // the wall: one part; its zones, its tone and its leaves are all the fragment's
  const [ww, wh] = [WALL.x[1] - WALL.x[0], WALL.y[1] - WALL.y[0]]
  const wall = mesh(new THREE.PlaneGeometry(ww, wh), tone(LUM.flank), [(WALL.x[0] + WALL.x[1]) / 2, (WALL.y[0] + WALL.y[1]) / 2, WALL.z], { cast: false })
  const leaf = leafMask()
  const mask = new THREE.DataTexture(leaf.data, leaf.w, leaf.h, THREE.RGBAFormat)
  mask.wrapS = THREE.RepeatWrapping
  mask.minFilter = mask.magFilter = THREE.LinearFilter
  mask.needsUpdate = true
  const sway = new THREE.Vector4(0, 0, 0, 0) // under reduced motion `drift` is never called: the leaves stand at rest
  const uLum = new THREE.Vector3(LUM.flank, LUM.core, 1)
  const uFall = new THREE.Vector3(...CORE.fall)
  const uBar = new THREE.Vector4(0, 0, BAR.lean, LUM.mid)
  const uAuxU = { value: 1 }
  // variant c's name: no texture until `name` is asked for (a 1 px stand-in keeps the sampler bound)
  const tName: { value: THREE.Texture } = { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }
  const uName = new THREE.Vector4(0, 0, 0, 0)
  const uNameK = { value: 0.4 }
  let nameOf: string | null = null
  let spec: typeof NAME0 | typeof CITY = NAME0
  const tokens = {
    uDeep: { value: linear(pal.jadeDeep) },
    uJade: { value: linear(pal.jade) },
    uTok: { value: new THREE.Vector2(lumOf(rgb(pal.jadeDeep)), lumOf(rgb(pal.jade))) },
    uBar: { value: uBar },
  }
  wall.material = mat(tone(LUM.flank), wall.userData.id as number, THREE.FrontSide, WALL_BODY, sway, WALL_HEAD, {
    tMap: { value: mask },
    uCore: { value: new THREE.Vector4(CORE.x[0], CORE.x[1], CORE.y0, 0) },
    uFall: { value: uFall },
    uLum: { value: uLum },
    uTile: { value: new THREE.Vector4(TILE.x0, TILE.y0, TILE.w, TILE.h) },
    uSize: { value: new THREE.Vector3(ww, wh, WALL.y[0]) },
    uBlur: { value: new THREE.Vector3(BLUR.far * 2.56, BLUR.sharp * 2.56, BLUR.mid * 2.56) },
    uAuxU,
    tName,
    uName: { value: uName },
    uNameK,
    ...tokens,
  })

  // the ribbed panel, 50 mm before the wall: flank glass, a brush line per rib
  const pw = PANEL.x[1] - PANEL.x[0]
  const panel = mesh(new THREE.PlaneGeometry(pw, wh), tone(LUM.flank), [(PANEL.x[0] + PANEL.x[1]) / 2, (WALL.y[0] + WALL.y[1]) / 2, PANEL.z], { cast: false })
  panel.material = mat(tone(LUM.flank), panel.userData.id as number, THREE.FrontSide, PANEL_BODY, new THREE.Vector4(PANEL.x[0], pw, wh, 0), NOISE + PANEL_HEAD, {
    uRib: { value: new THREE.Vector3(...wallTone(pal, LUM.rib)) },
    ...tokens,
  })
  const panelInk = [(panel.material as THREE.ShaderMaterial).uniforms.uCol.value as THREE.Vector3, (panel.material as THREE.ShaderMaterial).uniforms.uRib.value as THREE.Vector3]

  // the spine (amendment 02 §B2: the awning rail and its rib ends are gone; at rest nothing of the roof shows)
  span([...SPINE.x], [...SPINE.y], [...SPINE.z], INK)

  // the reflection: one flat band on the floor under the core, 300 mm deep from the base line; no outline, no shadow.
  // §A1 asks for jadeDeep at lum 0.25 or less and the token itself is 0.30: it is the wall's hue at 0.24.
  const band: Ink = { fam: 2, weight: 0, col: wallTone(pal, LUM.band) }
  const id = -kit.newId()
  const floor = mesh(new THREE.PlaneGeometry(CORE.x[1] - CORE.x[0], 300).rotateX(-Math.PI / 2), band, [(CORE.x[0] + CORE.x[1]) / 2, WALL.y[0] + 0.2, WALL.z + 150], { id, cast: false })
  floor.material = mat(band, id, THREE.FrontSide, REFLECT_BODY, new THREE.Vector4(), NOISE)

  const core = { min: [CORE.x[0], CORE.y0, WALL.z] as V3, max: [CORE.x[1], WALL.y[1], WALL.z] as V3 }
  return {
    /** Leaf sway (§A1): step 0..23 of a cycle at 4 steps a second, +-6 mm (in rain, §A5: +-14 at 6); near and far half a cycle apart, mid between. */
    drift(step: number, mm: number = SWAY) {
      const a = (step / 24) * Math.PI * 2
      sway.set(mm * Math.sin(a), mm * Math.sin(a + Math.PI / 2), -mm * Math.sin(a), 0)
    },
    /**
     * §A4b, variant c: the name on the wall in `font` (a CSS font-family the caller has loaded), or none (null). Baked
     * like the mid leaves: sharp glyphs under a gaussian of the mid layer's sigma, stretched back to the full range.
     */
    name(font: string | null, city = false) {
      const key = font && `${city}|${font}`
      if (key === nameOf) return
      nameOf = key
      uName.set(0, 0, 0, 0)
      if (!font) return
      // amendment 02 §B6: `city`: 山城, stacked, on the right flank (header b); else the name's row (header c)
      const NAME = (spec = city ? CITY : NAME0)
      uNameK.value = NAME.k
      const [cols, rows] = NAME.stack ? [1, NAME.text.length] : [NAME.text.length, 1]
      const [w, h] = [(NAME.em * cols + 2 * NAME.pad) * NAME.px, (NAME.em * rows + 2 * NAME.pad) * NAME.px]
      const sharp = document.createElement('canvas')
      sharp.width = w
      sharp.height = h
      const pen = sharp.getContext('2d')!
      pen.fillStyle = '#000'
      pen.fillRect(0, 0, w, h)
      pen.fillStyle = '#fff'
      pen.font = `400 ${NAME.em * NAME.px}px ${font}`
      pen.textBaseline = 'middle'
      ;[...NAME.text].forEach((ch, i) => {
        pen.textAlign = 'center'
        pen.fillText(ch, (NAME.pad + NAME.em * (NAME.stack ? 0.5 : i + 0.5)) * NAME.px, NAME.stack ? (NAME.pad + NAME.em * (i + 0.5)) * NAME.px : h / 2)
      })
      const soft = document.createElement('canvas')
      soft.width = w
      soft.height = h
      const ctx = soft.getContext('2d')!
      // shortcut: canvas `filter` is Chromium and Firefox only (as the leaf mask's is)
      ctx.filter = `blur(${BLUR.mid * NAME.px}px)`
      ctx.drawImage(sharp, 0, 0)
      const image = ctx.getImageData(0, 0, w, h)
      let peak = 1
      for (let i = 0; i < image.data.length; i += 4) peak = Math.max(peak, image.data[i])
      for (let i = 0; i < image.data.length; i += 4) image.data[i] = Math.round((image.data[i] * 255) / peak)
      ctx.filter = 'none'
      ctx.putImageData(image, 0, 0)
      const texture = new THREE.CanvasTexture(soft)
      texture.minFilter = texture.magFilter = THREE.LinearFilter
      texture.generateMipmaps = false
      tName.value.dispose()
      tName.value = texture
      uName.set(NAME.x0 - NAME.pad, NAME.y0 - NAME.pad, w / NAME.px, h / NAME.px)
    },
    /** the name's cells on the wall, mm (for the capture script), and whether it is drawn */
    get named() {
      const n = spec.text.length
      return { on: uName.z > 0, x: [spec.x0, spec.x0 + spec.em * (spec.stack ? 1 : n)], y: [spec.y0, spec.y0 + spec.em * (spec.stack ? n : 1)], em: spec.em, text: spec.text }
    },
    /** measurement only: the wall without its leaves (the capture script counts clusters on the difference) */
    leaves(on: boolean) {
      uLum.z = on ? 1 : 0
    },
    /**
     * How far the wall has come on (§A3 Arrive: three flat steps, core first): 0 dark, 1 the core alone with a hard
     * edge, 2 its fall and the leaf shadows, 3 the flank, the ribs and the reflection: the wall as it stands.
     * `ask` (§A3 Ask): the core drops to mid.
     */
    light(level: number, ask = false) {
      const flank = level >= 3 ? LUM.flank : LUM.dark
      uLum.set(flank, level < 1 ? LUM.dark : ask ? LUM.mid : LUM.core, level >= 2 ? 1 : 0)
      uFall.set(...((level >= 2 ? CORE.fall : [1, 1, 1]) as [number, number, number]))
      panelInk[0].set(...(wallTone(pal, flank) as unknown as V3))
      panelInk[1].set(...(wallTone(pal, level >= 3 ? LUM.rib : LUM.dark) as unknown as V3))
      floor.visible = level >= 3
    },
    /** §A3 Arrive: the bar of light on the flank, its middle at `x` (mm, at the wall's foot), `half` mm to each side; 0: none. */
    bar(x: number, half: number) {
      uBar.x = x
      uBar.y = half
    },
    /** the lens changed: aux px per u, for the far layer's blur ceiling */
    setScale(auxPerU: number) {
      uAuxU.value = auxPerU
    },
    /** the wall's and the panel's part ids: the print pass never outlines one of them against itself */
    ids: [wall.userData.id as number, panel.userData.id as number] as [number, number],
    /** the core zone on the wall: the lit part (`glow` is its old name in the box report) */
    core,
    /** the core with the fall around it: outside this the wall is flank */
    fall: { min: [CORE.x[0] - CORE.fall[0], CORE.y0 - CORE.fall[2], WALL.z] as V3, max: [CORE.x[1] + CORE.fall[1], WALL.y[1], WALL.z] as V3 },
    glow: core,
    /** the spine, for the box report (was the blade) */
    all: { min: [SPINE.x[0], SPINE.y[0], SPINE.z[0]] as V3, max: [SPINE.x[1], SPINE.y[1], SPINE.z[1]] as V3 },
    /** the ribbed panel's face */
    panel: { min: [PANEL.x[0], WALL.y[0], PANEL.z] as V3, max: [PANEL.x[1], WALL.y[1], PANEL.z] as V3 },
    /** a point in the core clear of the leaves, for the hue probe */
    probe: [CORE.x[0] + 60, CORE.y0 + 40, WALL.z] as V3,
    dispose: () => {
      mask.dispose()
      tName.value.dispose()
    },
  }
}
