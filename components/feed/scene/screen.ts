// Redesign v4, direction 02 amendment 01 §A1: the glass wall behind the tea table (it replaces the blade of §2).
// One frosted plane running past every frame edge, lit in three zones (core behind the deck, a mid ring, the
// flank), with three layers of bamboo shadow baked into one canvas mask (r near, g mid, b far; no leaf geometry).
// Before it: a ribbed panel on the left and the ink spine that carries the slab's back edge (round 4a: the awning
// rail and its rib ends are gone with the canopy; at rest nothing of the roof shows),
// and on the floor under the core one flat reflection band.
import * as THREE from 'three'

import { FAM_WALL, wallEnds, wallTone } from './inks'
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
/** §A1 (was the blade): 560 x 300 x 36, ink, unlit. */
const SPINE = { x: [-290, 270], y: [270, 570], z: [-266, -230] } as const
/**
 * Direction 03 §2: the wall's tones as places between its flank (0) and `glass` (1) (inks.ts `wallTone`): the core is
 * the `glass` token itself, the mid ring half way, the flank `jadeDeep` (dimmed by night). `rib`: a rib line, a
 * little lighter than the flank by night ([k, m]), a little darker by day; `band`: the reflection on the floor;
 * `off`: the wall before it comes on (Arrive): the flank at 0.35.
 */
export const LUM = { flank: 0, core: 1, mid: 0.5, off: -0.65, dark: { rib: [0.06, 1], band: 0.35 }, light: { rib: [0, 0.85], band: 1 } } as const
/** §A1: sway +-6 mm at 4 steps a second. */
const SWAY = 6
/** The leaf mask: 0.5 px per mm, repeating in X only every 8192 mm (no frame of the spike is that wide on the wall). */
const TILE = { x0: -1300, y0: WALL.y[0], w: 8192, h: 1536, px: 0.5 } as const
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

/**
 * Direction 03 §2 "The wall": small sprigs (60 to 140 mm) in three depth layers, 22 to 30 of them in MAIN's frame at
 * 1920 x 1080; no stalks but two or three thin ones in the far layer. One sprig per `cell` mm of wall, a third of the
 * cells left empty. Seeded choices exclude any shape already within 600 mm; each is turned and may be mirrored.
 */
const SPRIGS = { cell: 240, skip: 3, y: [330, 1770] } as const
/** Eight sprig shapes: leaves, the fan they open over (degrees), its droop under the horizontal, and relative leaf lengths. */
const SHAPES: { fan: number; droop: number; leaves: number[] }[] = [
  { fan: 70, droop: 30, leaves: [0.8, 1, 0.7] },
  { fan: 95, droop: 20, leaves: [0.6, 0.9, 1, 0.75] },
  { fan: 50, droop: 45, leaves: [1, 0.85] },
  { fan: 120, droop: 25, leaves: [0.55, 0.8, 1, 0.8, 0.6] },
  { fan: 80, droop: 55, leaves: [0.7, 1, 0.9, 0.5] },
  { fan: 40, droop: 10, leaves: [0.9, 1, 0.8] },
  { fan: 140, droop: 35, leaves: [0.5, 0.75, 1, 0.95, 0.7, 0.5] },
  { fan: 60, droop: 40, leaves: [1, 0.55, 0.85, 0.6] },
]
/** the far layer's thin stalks: x at the wall's foot and drift over the tile's height, mm; MAIN sees the first three */
const STALKS: [number, number][] = [[250, -40], [1010, 55], [1590, -30], [2600, 45], [3500, -50], [4400, 35], [5300, -45], [6200, 50]]
const LAYERS = ['near', 'mid', 'far'] as const

type Sprig = { x: number; y: number; layer: number; shape: number; size: number; turn: number; flip: number }
/** Every sprig of the tile, the same on every load (a fixed seed). */
function sprigs(): Sprig[] {
  let seed = 20261121
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const out: Sprig[] = []
  const rows = Math.floor((SPRIGS.y[1] - SPRIGS.y[0]) / SPRIGS.cell)
  for (let col = 0; col * SPRIGS.cell < TILE.w - SPRIGS.cell; col++) for (let row = 0; row < rows; row++) {
    const [jx, jy, size, turn, flip] = [rnd(), rnd(), rnd(), rnd(), rnd()]
    if ((col * 2 + row * 5) % SPRIGS.skip === 0) continue
    out.push({
      x: TILE.x0 + (col + 0.2 + 0.6 * jx) * SPRIGS.cell,
      y: SPRIGS.y[0] + (row + 0.2 + 0.6 * jy) * SPRIGS.cell,
      layer: (col + row * 2) % 3,
      shape: (col + 3 * row) % SHAPES.length,
      size: 60 + 80 * size,
      turn: (turn - 0.5) * 80,
      flip: flip < 0.5 ? -1 : 1,
    })
  }
  for (let i = 0; i < out.length; i++) {
    const s = out[i]
    const used = new Set(out.slice(0, i).filter((p) => Math.hypot(s.x - p.x, s.y - p.y) < 600).map((p) => p.shape))
    const shape = SHAPES.map((_, k) => (s.shape + k) % SHAPES.length).find((k) => !used.has(k))
    if (shape === undefined) throw new Error('Sprig layout needs another shape to preserve 600 mm spacing')
    s.shape = shape
  }
  return out
}
/** The sprigs' places on the wall, mm (for `info().glass.sprigs`: the count in a frame). */
export const SPRIG_AT: [number, number][] = sprigs().map((s) => [s.x, s.y])

/** The leaf shadows as RGBA bytes: r near, g mid, b far, a far again at the sharper bake. */
function leafMask() {
  const [w, h] = [TILE.w * TILE.px, TILE.h * TILE.px]
  // a fixed seed: the same shadow on every load
  const at = (x: number, y: number): [number, number] => [(x - TILE.x0) * TILE.px, h - (y - TILE.y0) * TILE.px]
  const all = sprigs()
  /** one layer's sprigs (and the far layer's stalks), sharp, white on black: tone without outline */
  const draw = (layer: number) => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff'
    if (LAYERS[layer] === 'far')
      for (const [x, lean] of STALKS) {
        ctx.beginPath()
        ctx.moveTo(...at(x - 4, TILE.y0))
        ctx.lineTo(...at(x + 4, TILE.y0))
        ctx.lineTo(...at(x + lean + 2.5, TILE.y0 + TILE.h))
        ctx.lineTo(...at(x + lean - 2.5, TILE.y0 + TILE.h))
        ctx.fill()
      }
    for (const s of all) {
      if (s.layer !== layer) continue
      const shape = SHAPES[s.shape]
      ctx.save()
      ctx.translate(...at(s.x, s.y))
      ctx.scale(s.flip, 1)
      ctx.rotate(((shape.droop + s.turn) * Math.PI) / 180)
      shape.leaves.forEach((share, i) => {
        const a = ((i / (shape.leaves.length - 1) - 0.5) * shape.fan * Math.PI) / 180
        const len = s.size * share * TILE.px
        const wide = len * 0.2
        ctx.save()
        ctx.rotate(a)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(len * 0.35, -wide, len, 0)
        ctx.quadraticCurveTo(len * 0.35, wide, 0, 0)
        ctx.fill()
        ctx.restore()
      })
      ctx.restore()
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
  const far = draw(2)
  const layers = [bake(draw(0), BLUR.near), bake(draw(1), BLUR.mid), bake(far, BLUR.far), bake(far, BLUR.sharp)]
  const out = new Uint8Array(w * h * 4)
  // row 0 of the texture is the wall's foot (the canvas's last row)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) layers.forEach((l, c) => (out[(y * w + x) * 4 + c] = Math.round((l.data[((h - 1 - y) * w + x) * 4] * 255) / l.peak)))
  return { data: out, w, h }
}

export function buildScreen(kit: Kit) {
  const { mesh, mat, span } = kit
  const { INK } = kit.ink
  const { pal, theme } = kit.look!
  const tone = (k: number, m = 1): Ink => ({ fam: FAM_WALL, weight: 0, col: wallTone(pal, theme, k, m) })
  const ends = wallEnds(pal, theme)
  const lum = LUM[theme]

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
  const tokens = {
    uFlank: { value: new THREE.Vector3(...ends.flank) },
    uGlass: { value: new THREE.Vector3(...ends.glass) },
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
    ...tokens,
  })

  // the ribbed panel, 50 mm before the wall: flank glass, a brush line per rib
  const pw = PANEL.x[1] - PANEL.x[0]
  const panel = mesh(new THREE.PlaneGeometry(pw, wh), tone(LUM.flank), [(PANEL.x[0] + PANEL.x[1]) / 2, (WALL.y[0] + WALL.y[1]) / 2, PANEL.z], { cast: false })
  panel.material = mat(tone(LUM.flank), panel.userData.id as number, THREE.FrontSide, PANEL_BODY, new THREE.Vector4(PANEL.x[0], pw, wh, 0), NOISE + PANEL_HEAD, {
    uRib: { value: new THREE.Vector3(...tone(lum.rib[0], lum.rib[1]).col) },
    ...tokens,
  })
  const panelInk = [(panel.material as THREE.ShaderMaterial).uniforms.uCol.value as THREE.Vector3, (panel.material as THREE.ShaderMaterial).uniforms.uRib.value as THREE.Vector3]

  // the spine (amendment 02 §B2: the awning rail and its rib ends are gone; at rest nothing of the roof shows)
  span([...SPINE.x], [...SPINE.y], [...SPINE.z], INK)

  // the reflection: one flat band on the floor under the core, 300 mm deep from the base line; no outline, no shadow.
  // The wall's own tone, a third of the way to `glass` by night; by day `glass` itself.
  const band: Ink = { fam: 2, weight: 0, col: tone(lum.band).col }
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
      const flank = level >= 3 ? LUM.flank : LUM.off
      uLum.set(flank, level < 1 ? LUM.off : ask ? LUM.mid : LUM.core, level >= 2 ? 1 : 0)
      uFall.set(...((level >= 2 ? CORE.fall : [1, 1, 1]) as [number, number, number]))
      panelInk[0].set(...(tone(flank).col as unknown as V3))
      panelInk[1].set(...((level >= 3 ? tone(lum.rib[0], lum.rib[1]) : tone(LUM.off)).col as unknown as V3))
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
    dispose: () => mask.dispose(),
  }
}
