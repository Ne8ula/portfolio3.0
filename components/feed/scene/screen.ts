// Redesign v4, direction 02 amendment 01 §A1: the glass wall behind the tea table (it replaces the blade of §2).
// One plane running past every frame edge, in flat tokens (amendment 04 §4): its flank and the lit panel behind the deck
// (the core), with bamboo leaves at three depths cut from one canvas mask (r near, g mid, b far; no leaf geometry).
// Before it: a ribbed panel on the left and the ink spine that carries the slab's back edge (round 4a: the awning
// rail and its rib ends are gone with the canopy; at rest nothing of the roof shows),
// and on the floor under the core one flat reflection band.
import * as THREE from 'three'

import { FAM_WALL, rgb } from './inks'
import type { Ink } from './inks'
import type { Kit, V3 } from './kit'
import { NOISE, PANEL_BODY, PANEL_HEAD, REFLECT_BODY, WALL_BODY, WALL_HEAD } from './shaders'

/** Amendment 04 §4.1: the wall's flat tokens per theme: before it comes on (Arrive), its flank, the mid step (Ask's core, the bar of light), the lit core; and the leaves' two dark steps. A far leaf is one step under the wall where it falls. */
const TONES = {
  dark: { wall: ['topShade', 'top', 'row', 'glass'], under: ['bed', 'topShade', 'top', 'row'], leaf: ['ink', 'bed'], band: 'top' },
  light: { wall: ['topShade', 'top', 'row', 'row'], under: ['jadeDeep', 'topShade', 'top', 'top'], leaf: ['ink', 'jadeDeep'], band: 'row' },
} as const

/** §A1: front face z -450, x -9000..9000, y 270..2600. */
export const WALL = { z: -450, x: [-9000, 9000], y: [270, 2600] } as const
/** D03b: the compact core centres behind MAIN's deck; the panel stays below CRATE's 25% share. */
export const CORE = { x: [-195, 485], y0: 620, fall: [155, 400, 400] } as const
/** The panel also covers the summary plate's complete name ground.
 * `rise` (round 5): how high a rib rises from the wall's foot, mm (0.7 to 1.3 of it): MAIN's lettering stands over what is above. */
export const PANEL = { z: -400, x: [-9000, -500], pitch: 40, rise: 330 } as const
/** §A1 (was the blade): 560 x 300 x 36, ink, unlit. */
const SPINE = { x: [-290, 270], y: [270, 570], z: [-266, -230] } as const
/**
 * The wall's tones as places between its flank (0) and its core (1), as the fragment steps them to tokens (`TONES`):
 * under -0.5 the wall before it comes on, to 0.25 the flank, to 0.75 the mid step, over it the core.
 */
export const LUM = { flank: 0, core: 1, mid: 0.5, off: -0.65 } as const
/** §A1: sway +-6 mm at 4 steps a second. */
const SWAY = 6
/** The leaf mask: 0.5 px per mm, repeating in X only every 8192 mm (no frame of the spike is that wide on the wall). */
const TILE = { x0: -1300, y0: WALL.y[0], w: 8192, h: 1536, px: 0.5 } as const
/**
 * Amendment 04 §4.5: the leaves are hard strokes, not blurred shadows. The mask is baked under a gaussian of 0.9 mm only
 * so that its 0.5 level, where the fragment cuts it, is a smooth curve. (`info().blur` still reports from these.)
 */
export const BLUR = { near: 0.9, mid: 0.9, far: 0.9, sharp: 0.8 } as const
/** §A3 Arrive: the bar of light, 300 mm wide, leaning 16 degrees. */
export const BAR = { half: 150, lean: Math.tan((16 * Math.PI) / 180) } as const

/**
 * Amendment 04 §4.5: the leaves, boneless single strokes, three to five from one node, in groups at three depths (0 near,
 * 1 middle, 2 far). MAIN at 1920 x 1080 sees the wall from x -470 to 1500 mm and up to y 950: eight groups stand there,
 * three of them left of and across the lit panel's left edge (MAIN's region c); none behind the ribbed panel, where the
 * name stands. Past x 1700 (a wider frame) the same eight are set again every 2200 mm, turned.
 * `x`, `y`: the node, mm; `size`: the longest leaf, mm; `turn`: degrees.
 */
const GROUPS: { x: number; y: number; layer: number; shape: number; size: number; turn: number; flip: number }[] = [
  { x: -330, y: 860, layer: 0, shape: 0, size: 215, turn: 8, flip: 1 },
  { x: -70, y: 800, layer: 1, shape: 1, size: 180, turn: -22, flip: -1 },
  { x: -250, y: 660, layer: 2, shape: 3, size: 170, turn: 14, flip: 1 },
  { x: 330, y: 930, layer: 2, shape: 4, size: 160, turn: -30, flip: 1 },
  { x: 700, y: 900, layer: 1, shape: 2, size: 170, turn: 18, flip: -1 },
  { x: 1010, y: 840, layer: 0, shape: 5, size: 200, turn: -12, flip: -1 },
  { x: 1290, y: 640, layer: 2, shape: 1, size: 180, turn: 26, flip: 1 },
  { x: 1480, y: 900, layer: 1, shape: 0, size: 170, turn: -6, flip: 1 },
]
/** Six group shapes: the fan the leaves open over (degrees), its droop under the horizontal, and relative leaf lengths (three to five). */
const SHAPES: { fan: number; droop: number; leaves: number[] }[] = [
  { fan: 70, droop: 30, leaves: [0.8, 1, 0.7] },
  { fan: 95, droop: 20, leaves: [0.6, 0.9, 1, 0.75] },
  { fan: 60, droop: 45, leaves: [1, 0.85, 0.6] },
  { fan: 120, droop: 25, leaves: [0.55, 0.8, 1, 0.8, 0.6] },
  { fan: 80, droop: 55, leaves: [0.7, 1, 0.9, 0.5] },
  { fan: 50, droop: 10, leaves: [0.9, 1, 0.8] },
]

type Sprig = (typeof GROUPS)[number]
/** Every group of the tile: MAIN's eight, and two more sets of them to the right. */
function sprigs(): Sprig[] {
  return [0, 1, 2].flatMap((k) => GROUPS.map((g, i) => (k ? { ...g, x: g.x + 2200 * k + 60 * ((i * 3 + k) % 4), shape: (g.shape + k) % SHAPES.length, turn: g.turn + 37 * k, flip: (k % 2 ? -1 : 1) * g.flip } : g)))
}
/** The groups' nodes on the wall, mm (for `info().glass.sprigs`: the count in a frame). */
export const SPRIG_AT: [number, number][] = sprigs().map((s) => [s.x, s.y])

/** The leaves as RGBA bytes: r near, g mid, b far; the fragment cuts each at its half level. */
function leafMask() {
  const [w, h] = [TILE.w * TILE.px, TILE.h * TILE.px]
  const at = (x: number, y: number): [number, number] => [(x - TILE.x0) * TILE.px, h - (y - TILE.y0) * TILE.px]
  const all = sprigs()
  /** one layer's groups, sharp, white on black: tone without outline */
  const draw = (layer: number) => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff'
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
        // one stroke: pointed at both ends, widest at 35% of its length, its spine bent a little one way or the other
        const bend = len * 0.09 * (i % 2 ? 1 : -1)
        ctx.save()
        ctx.rotate(a)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(len * 0.35, bend - wide, len, 0)
        ctx.quadraticCurveTo(len * 0.35, bend + wide, 0, 0)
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
  const layers = [bake(draw(0), BLUR.near), bake(draw(1), BLUR.mid), bake(draw(2), BLUR.far)]
  const out = new Uint8Array(w * h * 4)
  // row 0 of the texture is the wall's foot (the canvas's last row)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) layers.forEach((l, c) => (out[(y * w + x) * 4 + c] = Math.round((l.data[((h - 1 - y) * w + x) * 4] * 255) / l.peak)))
  return { data: out, w, h }
}

export function buildScreen(kit: Kit) {
  const { mesh, mat } = kit
  const { pal, theme } = kit.look!
  const set = TONES[theme]
  const hex = (name: keyof typeof pal) => rgb(pal[name])
  const vec = (name: keyof typeof pal) => new THREE.Vector3(...hex(name))
  const flank: Ink = { fam: FAM_WALL, weight: 0, col: hex(set.wall[1]) }
  // round 5, tokens only: a rib is a brush line one step under the flank (it was a twelfth of the way to the next step)
  const rib = vec(set.under[1])

  // the wall: one part; its zones, its tone and its leaves are all the fragment's
  const [ww, wh] = [WALL.x[1] - WALL.x[0], WALL.y[1] - WALL.y[0]]
  const wall = mesh(new THREE.PlaneGeometry(ww, wh), flank, [(WALL.x[0] + WALL.x[1]) / 2, (WALL.y[0] + WALL.y[1]) / 2, WALL.z], { cast: false })
  const leaf = leafMask()
  const mask = new THREE.DataTexture(leaf.data, leaf.w, leaf.h, THREE.RGBAFormat)
  mask.wrapS = THREE.RepeatWrapping
  mask.minFilter = mask.magFilter = THREE.LinearFilter
  mask.needsUpdate = true
  const sway = new THREE.Vector4(0, 0, 0, 0) // under reduced motion `drift` is never called: the leaves stand at rest
  const uLum = new THREE.Vector3(LUM.flank, LUM.core, 1)
  const uFall = new THREE.Vector3(...CORE.fall)
  const uBar = new THREE.Vector4(0, 0, BAR.lean, LUM.mid)
  const uMm = { value: 1 }
  const tokens = { uBar: { value: uBar } }
  wall.material = mat(flank, wall.userData.id as number, THREE.FrontSide, WALL_BODY, sway, WALL_HEAD, {
    tMap: { value: mask },
    uCore: { value: new THREE.Vector4(CORE.x[0], CORE.x[1], CORE.y0, PANEL.x[1]) },
    uFall: { value: uFall },
    uLum: { value: uLum },
    uTile: { value: new THREE.Vector4(TILE.x0, TILE.y0, TILE.w, TILE.h) },
    uSize: { value: new THREE.Vector3(ww, wh, WALL.y[0]) },
    uTone: { value: set.wall.map(vec) },
    uUnder: { value: set.under.map(vec) },
    uLeaf: { value: set.leaf.map(vec) },
    uMm,
    ...tokens,
  })

  // the ribbed panel, 50 mm before the wall: flank glass, a brush line per rib
  const pw = PANEL.x[1] - PANEL.x[0]
  const panel = mesh(new THREE.PlaneGeometry(pw, wh), flank, [(PANEL.x[0] + PANEL.x[1]) / 2, (WALL.y[0] + WALL.y[1]) / 2, PANEL.z], { cast: false })
  panel.material = mat(flank, panel.userData.id as number, THREE.FrontSide, PANEL_BODY, new THREE.Vector4(PANEL.x[0], pw, wh, PANEL.rise), NOISE + PANEL_HEAD, {
    uRib: { value: rib.clone() },
    uLit: { value: vec(set.wall[2]) },
    ...tokens,
  })
  const panelInk = [(panel.material as THREE.ShaderMaterial).uniforms.uCol.value as THREE.Vector3, (panel.material as THREE.ShaderMaterial).uniforms.uRib.value as THREE.Vector3]

  // the reflection: one flat band on the floor under the core, 300 mm deep from the base line; no outline, no shadow.
  // One token: `top` by night, `row` by day.
  const band: Ink = { fam: 2, weight: 0, col: hex(set.band) }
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
      panelInk[0].copy(vec(set.wall[level >= 3 ? 1 : 0]))
      panelInk[1].copy(level >= 3 ? rib : vec(set.wall[0]))
      floor.visible = level >= 3
    },
    /** §A3 Arrive: the bar of light on the flank, its middle at `x` (mm, at the wall's foot), `half` mm to each side; 0: none. */
    bar(x: number, half: number) {
      uBar.x = x
      uBar.y = half
    },
    /** the lens changed: mm per device px where the shot's subject stands (the dry breaks' streaks are sized in px) */
    setScale(mmPerPx: number) {
      uMm.value = mmPerPx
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
    /** the reflection band on the floor: hidden where a lens stands over the deck and the wall it reflects is out of the frame */
    reflection: floor,
    /** the ribbed panel's mesh: not drawn in the deck shots (its corner would stand behind the lettering) */
    ribbed: panel,
    /** the ribbed panel's face */
    panel: { min: [PANEL.x[0], WALL.y[0], PANEL.z] as V3, max: [PANEL.x[1], WALL.y[1], PANEL.z] as V3 },
    /** a point in the core clear of the leaves, for the hue probe */
    probe: [CORE.x[0] + 60, CORE.y0 + 40, WALL.z] as V3,
    dispose: () => mask.dispose(),
  }
}
