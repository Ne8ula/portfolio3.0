// Redesign v4, direction 02 amendment 01 §A1: the glass wall behind the tea table (it replaces the blade of §2).
// One frosted plane running past every frame edge, lit in three zones (core behind the deck, a mid ring, the
// flank), with three layers of bamboo shadow baked into one canvas mask (r near, g mid, b far; no leaf geometry).
// Before it: a ribbed panel on the left, the awning rail at rest, the ink spine that carries the slab's back edge,
// and on the floor under the core one flat reflection band.
import * as THREE from 'three'

import { FAM_WALL, lumOf, rgb, wallTone } from './inks'
import type { Ink } from './inks'
import type { Kit, V3 } from './kit'
import { NOISE, PANEL_BODY, PANEL_HEAD, REFLECT_BODY, WALL_BODY, WALL_HEAD } from './shaders'

/** §A1: front face z -450, x -9000..9000, y 270..2600. */
export const WALL = { z: -450, x: [-9000, 9000], y: [270, 2600] } as const
/**
 * §A1 zones, solved to MAIN (§A2) and recorded here. The core is 822 mm wide, not §A1's 900-1100: MAIN wants it
 * wholly inside block x 660-1320 and it stands there at 668..1312 (0.78u per mm). The fall around it (the mid zone)
 * is 400 mm to the right and below as §A1 has it, but 85 mm to the left: MAIN's zone Z1 runs to block x 600 and may
 * hold no core or mid pixel, which leaves the fall 68u on that side.
 */
export const CORE = { x: [-130, 692], y0: 620, fall: [85, 400, 400] } as const
/**
 * §A1: plane at z -400, full height. Its right edge stands at x -515, not -980: §A2 wants it to cross MAIN between
 * block x 300 and 420 (it crosses at 319..350 above the sleeves). The awning rail's left 305 mm is therefore behind
 * the panel.
 */
export const PANEL = { z: -400, x: [-9000, -515], pitch: 40 } as const
/** §A1: 1420 x 30 x 30 on the wall, x -820..600, y 1100; five 20 mm rib ends show at rest. It does not deploy in round 3a. */
const RAIL = { x: [-820, 600], y: [1085, 1115], deep: 30, rib: 20 } as const
/** §A1 (was the blade): 560 x 300 x 36, ink, unlit. */
const SPINE = { x: [-290, 270], y: [270, 570], z: [-266, -230] } as const
/**
 * Luminance as a fraction of the jade token's (§A1: core 0.60-0.70, flank 0.08-0.14; ribs at most 0.04 lighter;
 * reflection 0.25 or less). The flank is 0.085 so that its darkest leaf (0.55 x) stays within 0.04 of it: a text zone
 * on the flank then passes §A2's zone test with the leaves in it. Mid (0.30-0.40) is the middle of the fall.
 */
export const LUM = { flank: 0.085, core: 0.65, rib: 0.115, band: 0.24 } as const
/** §A1: sway +-6 mm at 4 steps a second. */
const SWAY = 6
/** The leaf mask: 0.5 px per mm, repeating in X only every 8192 mm (no frame of the spike is that wide on the wall). */
const TILE = { x0: -1300, y0: WALL.y[0], w: 8192, h: 1024, px: 0.5 } as const
/**
 * §A1 edge blur, 2u, 8u and 22u in MAIN (0.84u per mm at the wall), as the 10-90% width of the edge: gaussian sigma
 * = width / 2.56, mm. Baked, so a closer shot sees the same shadow larger.
 */
const BLUR = { near: 0.9, mid: 3.7, far: 10.2 } as const

type Node = [x: number, y: number, lean: number]
/**
 * The clusters MAIN sees at 1920 x 1080 (wall x -515..1780 right of the panel, y 480..1060 above the desk), [x, y, lean] in mm on the
 * wall: the node a cluster fans from, and how far it leans from straight down (rad, +: to the left). §A1: near 3-4,
 * mid 3-5, far 3-5; four to six of them in core plus mid.
 */
const SEEN: Record<'near' | 'mid' | 'far', Node[]> = {
  near: [[327, 986, 0.25], [-352, 1030, -0.3], [1230, 929, 0.4]],
  mid: [[141, 838, -0.3], [986, 638, 0.2], [-288, 855, 0.35], [1403, 607, -0.2]],
  far: [[-35, 998, 0.3], [818, 930, -0.25], [1515, 870, 0.2]],
}
/** the far layer's thin stalks: x at the wall's foot, lean (mm of drift over the tile's height) */
const STALKS: [number, number][] = [[-60, 50], [840, -40], [1560, 40]]

function leafMask() {
  const [w, h] = [TILE.w * TILE.px, TILE.h * TILE.px]
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const octx = out.getContext('2d')
  if (!octx) return out
  // a fixed seed: the same shadow on every load
  let seed = 20261120
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  // beyond what MAIN sees at 16:9 the flank carries the same leaves (H2: no blank region in a wider frame): one
  // cluster per layer about every 700 mm, to the tile's end
  const beyond = (from: number, y: [number, number]): Node[] =>
    Array.from({ length: Math.floor((TILE.x0 + TILE.w - 200 - from) / 700) }, (_, i) => [from + i * 700 + rnd() * 380, y[0] + rnd() * (y[1] - y[0]), (rnd() - 0.5) * 0.9])
  const layer = (nodes: Node[], blur: number, scale: number, stalks: [number, number][] = []) => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, w, h)
    // shortcut: canvas `filter` is Chromium and Firefox only; bake the blur by hand if the look ships
    ctx.filter = `blur(${blur * TILE.px}px)`
    ctx.fillStyle = '#fff'
    const at = (x: number, y: number): [number, number] => [(x - TILE.x0) * TILE.px, h - (y - TILE.y0) * TILE.px]
    for (const [x, lean] of stalks) {
      ctx.beginPath()
      ctx.moveTo(...at(x - 4, TILE.y0))
      ctx.lineTo(...at(x + 4, TILE.y0))
      ctx.lineTo(...at(x + lean + 3, TILE.y0 + TILE.h - 40))
      ctx.lineTo(...at(x + lean - 3, TILE.y0 + TILE.h - 40))
      ctx.fill()
    }
    for (const [nx, ny, lean] of nodes) {
      const count = 3 + Math.floor(rnd() * 3)
      const fan = (30 + rnd() * 40) * (Math.PI / 180)
      const main = Math.PI / 2 + lean + (rnd() - 0.5) * 0.3 // down the glass, leaning as given
      for (let i = 0; i < count; i++) {
        const a = main + (i / (count - 1) - 0.5) * fan
        const len = (90 + rnd() * 30) * TILE.px * scale
        const wide = (24 + rnd() * 8) * TILE.px * scale
        ctx.save()
        ctx.translate(...at(nx, ny))
        ctx.rotate(a)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(len * 0.4, -wide / 2, len, 0)
        ctx.quadraticCurveTo(len * 0.4, wide / 2, 0, 0)
        ctx.fill()
        ctx.restore()
      }
    }
    const data = ctx.getImageData(0, 0, w, h).data
    // a blur thins a narrow leaf to a grey: stretch back to the full range
    let peak = 1
    for (let i = 0; i < data.length; i += 4) peak = Math.max(peak, data[i])
    return { data, peak }
  }
  const near = layer([...SEEN.near, ...beyond(2300, [420, 900])], BLUR.near, 1)
  const mid = layer([...SEEN.mid, ...beyond(2050, [380, 940])], BLUR.mid, 1.25)
  const far = layer([...SEEN.far, ...beyond(2450, [360, 960])], BLUR.far, 1.5, STALKS)
  const image = octx.createImageData(w, h)
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] = Math.round((near.data[i] * 255) / near.peak)
    image.data[i + 1] = Math.round((mid.data[i] * 255) / mid.peak)
    image.data[i + 2] = Math.round((far.data[i] * 255) / far.peak)
    image.data[i + 3] = 255
  }
  octx.putImageData(image, 0, 0)
  return out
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
  const mask = new THREE.CanvasTexture(leafMask())
  mask.wrapS = THREE.RepeatWrapping
  const sway = new THREE.Vector4(0, 0, 0, 0) // under reduced motion `drift` is never called: the leaves stand at rest
  const uLum = new THREE.Vector3(LUM.flank, LUM.core, 1)
  wall.material = mat(tone(LUM.flank), wall.userData.id as number, THREE.FrontSide, WALL_BODY, sway, WALL_HEAD, {
    tMap: { value: mask },
    uCore: { value: new THREE.Vector4(CORE.x[0], CORE.x[1], CORE.y0, 0) },
    uFall: { value: new THREE.Vector3(...CORE.fall) },
    uLum: { value: uLum },
    uTile: { value: new THREE.Vector4(TILE.x0, TILE.y0, TILE.w, TILE.h) },
    uSize: { value: new THREE.Vector3(ww, wh, WALL.y[0]) },
    uDeep: { value: linear(pal.jadeDeep) },
    uJade: { value: linear(pal.jade) },
    uTok: { value: new THREE.Vector2(lumOf(rgb(pal.jadeDeep)), lumOf(rgb(pal.jade))) },
  })

  // the ribbed panel, 50 mm before the wall: flank glass, a brush line per rib
  const pw = PANEL.x[1] - PANEL.x[0]
  const panel = mesh(new THREE.PlaneGeometry(pw, wh), tone(LUM.flank), [(PANEL.x[0] + PANEL.x[1]) / 2, (WALL.y[0] + WALL.y[1]) / 2, PANEL.z], { cast: false })
  panel.material = mat(tone(LUM.flank), panel.userData.id as number, THREE.FrontSide, PANEL_BODY, new THREE.Vector4(PANEL.x[0], pw, wh, 0), NOISE + PANEL_HEAD, {
    uRib: { value: new THREE.Vector3(...wallTone(pal, LUM.rib)) },
  })

  // the spine and the awning rail at rest (rail and rib ends are one part: no line between them)
  span([...SPINE.x], [...SPINE.y], [...SPINE.z], INK)
  const rail = span([...RAIL.x], [...RAIL.y], [WALL.z, WALL.z + RAIL.deep], INK)
  for (let i = 0; i < 5; i++) {
    const x = RAIL.x[0] + RAIL.deep / 2 + (i * (RAIL.x[1] - RAIL.x[0] - RAIL.deep)) / 4
    // 0.5 mm short of 20: the first rib end stands behind the ribbed panel, whose plane is 20 mm before the rail's face
    span([x - RAIL.deep / 2, x + RAIL.deep / 2], [...RAIL.y], [WALL.z + RAIL.deep, WALL.z + RAIL.deep + RAIL.rib - 0.5], INK, { id: rail.userData.id as number })
  }

  // the reflection: one flat band on the floor under the core, 300 mm deep from the base line; no outline, no shadow.
  // §A1 asks for jadeDeep at lum 0.25 or less and the token itself is 0.30: it is the wall's hue at 0.24.
  const band: Ink = { fam: 2, weight: 0, col: wallTone(pal, LUM.band) }
  const id = -kit.newId()
  const floor = mesh(new THREE.PlaneGeometry(CORE.x[1] - CORE.x[0], 300).rotateX(-Math.PI / 2), band, [(CORE.x[0] + CORE.x[1]) / 2, WALL.y[0] + 0.2, WALL.z + 150], { id, cast: false })
  floor.material = mat(band, id, THREE.FrontSide, REFLECT_BODY, new THREE.Vector4(), NOISE)

  const core = { min: [CORE.x[0], CORE.y0, WALL.z] as V3, max: [CORE.x[1], WALL.y[1], WALL.z] as V3 }
  return {
    /** Leaf sway (§A1): step 0..23 of a 6 s cycle at 4 steps a second, +-6 mm; near and far half a cycle apart, mid between. */
    drift(step: number) {
      const a = (step / 24) * Math.PI * 2
      sway.set(SWAY * Math.sin(a), SWAY * Math.sin(a + Math.PI / 2), -SWAY * Math.sin(a), 0)
    },
    /** measurement only: the wall without its leaves (the capture script counts clusters on the difference) */
    leaves(on: boolean) {
      uLum.z = on ? 1 : 0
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
