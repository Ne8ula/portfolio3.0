// Redesign v4 — FEED TABLE scene (direction.md §4, §5; amendment 01 §A2, §A3, §A6-§A8).
// Imperative three.js, WebGL2. `three` is imported only in this folder.
//
// One camera, never moved. The stage owns the tape (it paints `options.printed`
// and calls `reprint()`); the scene owns the objects: fan, lift, record, arm,
// platter, carriage, lamp plate, picking. Frames are printed on invalidation and
// while something moves; the turning platter re-prints only its own box, and the
// shadows are baked only when a caster moved.
import * as THREE from 'three'

import type { AnchorBox, Anchors, FeedScene, FeedSceneOptions, FeedState, SceneTarget } from '@/components/feed/contract'

import { FOV_DEG, FRAME_U, PITCH_DEG, SHEET_U, SHEET_W, YAW_DEG, add, solvePose } from './camera'
import type { V3 } from './camera'
import { buildCrate, REST, SLEEVE, face } from './crate'
import type { SleevePose } from './crate'
import { BANDS, armYaw, buildDeck, PLATTER, RECORD } from './deck'
import { buildDesk, CARRIAGE, FLOOR_Y, TOP_Y } from './desk'
import { INK_DARK, INK_LIGHT, RIM, lumOf, rgb } from './inks'
import { createKit } from './kit'
import { buildLamp } from './lamp'
import { buildLantern } from './lantern'
import { createTimeline, easeOut } from './motion'
import type { Clip } from './motion'
import { createPasses } from './passes'
import { pickSleeve } from './pick'
import { WALL, buildScreen } from './screen'
import { SS } from './shaders'
import { BLOCK, ZONES, cutFor, isShot, shotPose } from './shots'
import type { Shot, ShotName, Zone } from './shots'
import { buildSheetStrip } from './sheet-strip'
import { buildTea } from './tea'
import { FAN, LIFT, createVinyl } from './vinyl'

/** Internal knobs (harness and comparisons only); the product uses the defaults. */
export type FeedSceneDebug = { yawDeg?: number; pitchDeg?: number; fovDeg?: number; foldYU?: number }
export type FeedSceneWithInfo = FeedScene & {
  info(): Record<string, unknown>
  mask?(on: boolean | 'wall' | 'field'): void
  tryPose?(c: V3, t: V3, fov?: number, up?: V3): void
  leaves?(on: boolean): void
}

/** Direction 02 §2, ink look only: where the deck and the crate stand on the tea table, mm from where the print look builds them. */
const PLACE = { deck: [30, 120] as const, crate: [55, -120, 110] as const }
/** Ink look: the lens's planes, mm. The 壹 shot stands close over the record; the glass wall runs to x +-9000. */
const LENS = { near: 30, far: 30000 }
/**
 * Amendment 01 §A2: a lens looking down more steeply than this (the sine of its pitch) stands above the lantern,
 * which hangs over the deck and would cover the plinth it has to show whole: the lantern is left out (DECK, ASK, 叁).
 */
const STEEP = 0.9
/** Direction 02 §5: the pointer keeps its band until it is this far past the band's edge, mm. */
const BAND_HYSTERESIS = 2
/** Direction 02 §4 arm cursor: three steps in 0.12 s. §5 bars: a band's 14 mm between its grooves. */
const ARM = { ms: 120, band: 14 }
/** The stylus tip stands 2.5 mm over the record; in a track it rests on it (the arm tips this far, rad). */
const DIP = Math.asin(2.5 / 225)
/** §4 Arrive: MAIN's opening, ms; opened on another shot (the harness), the scene is busy this long. */
const ARRIVE_MS = 2000
const ARRIVE_SHORT = 160
/** `info().frameMs`: how many frames back it looks. */
const FRAMES = 120
/** sRGB byte to linear light */
const LIN = Float32Array.from({ length: 256 }, (_, i) => (i <= 10 ? i / 3294.6 : ((i / 255 + 0.055) / 1.055) ** 2.4))
/** §5: a sleeve not yet pressed shakes +-8 mm three times in 240 ms. */
const SHAKE = { mm: 8, ms: 240 }
const isTrack = (s: ShotName) => /^T\d$/.test(s)

const NEAR = 1500
const FAR = 12000
/** Join J in u from the top of the frame: where the DOM sheet takes over (§A0: 834-840). */
const FOLD_YU = 838
/** The DOM sheet's cut edge is a 1.5 px box; Chrome snaps both of its sides to device pixels. */
const DOM_EDGE_PX = 1.5
/** §A2: a sleeve lifted by the highlight while the fan is down keeps its top this far from the frame's top. */
const LIFT_CLEAR_U = 90
/** §B5: the fanned back sleeve's top corners stay 16 px under the 48 px bail (CSS px from the canvas's top, which is the page's). */
const FAN_CLEAR_PX = 48 + 16
/** The platter alone is re-printed about 12 times a second. */
const SPIN_MS = 1000 / 12
/** §A7: the bead's dip. */
const BEAD = { mm: 12, ms: 120 }

export function createFeedScene(canvas: HTMLCanvasElement, options: FeedSceneOptions, debug: FeedSceneDebug = {}): FeedSceneWithInfo {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true, // the bed shows through around the plate
    antialias: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true, // printed on demand; the frame must persist
  })
  renderer.setClearColor(0x000000, 0)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false

  const gl = renderer.getContext()
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const rendererString: string = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'no debug ext'

  const yawDeg = debug.yawDeg ?? YAW_DEG
  const pitchDeg = debug.pitchDeg ?? PITCH_DEG
  const fovDeg = debug.fovDeg ?? FOV_DEG
  const foldYU = debug.foldYU ?? FOLD_YU
  const reduced = options.reducedMotion

  // direction 02 spike: the ink look. Off (no `options.look`), everything below is the print look as it was.
  const look =
    options.look?.name === 'ink'
      ? {
          theme: options.look.theme,
          pal: options.look.theme === 'light' ? INK_LIGHT : INK_DARK,
          han: options.look.hanFont,
          // the Latin face of the record labels, as the page sets it
          sans: getComputedStyle(canvas).getPropertyValue('--font-sans').trim() || 'sans-serif',
          grain: options.look.grain,
        }
      : undefined

  // direction 02 §1 warm light: what stands under the lantern (deck, tea set, crate) carries a warm rim line
  const kit = createKit(look)
  const desk = buildDesk(kit)
  kit.rim.value = look ? RIM.warm : 0
  const lantern = look ? buildLantern(kit) : null
  const lamp = lantern ?? buildLamp(kit, desk.slabId)
  // the steam ribbons face the MAIN lens (about 30 degrees to the left of the desk's front)
  const tea = look ? buildTea(kit, -30) : null
  kit.rim.value = 0
  const screen = look ? buildScreen(kit) : null
  const deckIds: [number, number] = [kit.peekId(), 0]
  kit.rim.value = look ? RIM.warm : 0
  const deck = look ? buildDeck(kit, ...PLACE.deck) : buildDeck(kit)
  deckIds[1] = kit.peekId() - 1
  const crateIds: [number, number] = [kit.peekId(), 0]
  const crate = look ? buildCrate(kit, renderer.capabilities.getMaxAnisotropy(), ...PLACE.crate) : buildCrate(kit, renderer.capabilities.getMaxAnisotropy())
  kit.rim.value = 0
  crateIds[1] = kit.peekId() - 1
  const strip = buildSheetStrip(kit, yawDeg, pitchDeg)

  // the tape: the stage's canvas, row for row on the fall and the floor run
  let printed: THREE.CanvasTexture | null = null
  let printedSize = ''
  const upload = () => {
    const source = options.printed
    if (!source || !source.width || !source.height) return
    const key = `${source.width}x${source.height}`
    if (!printed || key !== printedSize) {
      printed?.dispose() // storage is immutable: a resized canvas takes a new texture
      printed = new THREE.CanvasTexture(source)
      printed.flipY = false
      printed.anisotropy = renderer.capabilities.getMaxAnisotropy()
      printedSize = key
      strip.print(printed)
    }
    printed.needsUpdate = true
  }
  upload()

  // what the plate box frames: the desk and what stands on it at rest, as each part's own box (world corners)
  const plateCorners: THREE.Vector3[] = []
  const pickable: THREE.Mesh[] = []
  kit.scene.updateMatrixWorld(true)
  kit.scene.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    if (m.userData.object) pickable.push(m)
    if (m === strip.mesh || (m.userData.id as number) < 0 || !m.parent?.visible || !m.visible) return
    m.geometry.computeBoundingBox()
    const { min, max } = m.geometry.boundingBox!
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) plateCorners.push(new THREE.Vector3(x, y, z).applyMatrix4(m.matrixWorld))
  })

  const camera = new THREE.PerspectiveCamera(fovDeg, 1, NEAR, FAR)
  camera.rotation.order = 'YXZ'
  const passes = createPasses(renderer, kit.scene, camera, look)
  if (screen) passes.setFlat(...screen.ids)
  const timeline = createTimeline()

  let sheet = { width: 0, left: -1 }
  let size = { w: 0, h: 0, u: 1, dpr: 1 }
  let pose: { pos: V3; d: number; f: number } | null = null
  let steamStep = -1
  let driftStep = -1
  let fold = { y: 0, left: 0, right: 0 }
  let frame = 0
  let last = 0
  let spun = 0
  let dirty = true
  let bake = true
  let disposed = false
  let ready = false
  let visible = true
  let lampOn = true
  let hover: { target: SceneTarget; index?: number } = { target: null }
  let pointer: { target: SceneTarget; index?: number } = { target: null }
  let state: FeedState = { view: 'desk', record: null }
  // ink look (direction 02 §3, §5): the shot the lens stands in, and the band under the stylus
  let shot: ShotName = 'MAIN'
  let band: number | null = null
  /** measurement only (`tryPose`): a pose that stands in for the shot's until the next `setShot` */
  let trial: Shot | null = null
  // direction 02 §4: the change in flight. The scene's clock leads: `busy` is true for exactly its length, and
  // the stage's lettering follows the `busy` events.
  let busy = false
  /** a change of shot is in flight: the pointer means nothing until it lands */
  let cutting = false
  /** jumping the clips to their ends (a skip): nothing need be held */
  let landing = false
  /** the pointer is asked again once the change has landed and `busy` has been reported */
  let repoint = false
  /** the pose the lens stands in between two shots (every change is camera travel, amendment 01 §A3) */
  let whip: Shot | null = null
  /** §5 bars: the bar the stylus stands on, of how many */
  let bar: [number, number] = [0, 1]
  /** `info().frameMs`: the last frames' cost (this tick's script and GL calls) and the time since the frame before, ms */
  const frames = { cost: [] as number[], gap: [] as number[] }
  const poseNow = () => trial ?? whip ?? shotPose(shot)
  let platterRect: { x: number; y: number; w: number; h: number } | null = null

  const v = new THREE.Vector3()
  const toCss = (x: number, y: number, z: number) => {
    v.set(x, y, z).project(camera)
    return { x: ((v.x + 1) / 2) * size.w, y: ((1 - v.y) / 2) * size.h }
  }
  /** CSS-px box of world points; `cut` when one of them stands behind the lens (the box then means nothing). */
  const boxOf = (points: V3[]) => {
    const b = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity, cut: false }
    for (const [x, y, z] of points) {
      if (v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse).z > -camera.near) b.cut = true
      const p = toCss(x, y, z)
      b.left = Math.min(b.left, p.x)
      b.right = Math.max(b.right, p.x)
      b.top = Math.min(b.top, p.y)
      b.bottom = Math.max(b.bottom, p.y)
    }
    return b
  }
  /** CSS-px box of a world box's eight corners. */
  const boxCss = (min: V3, max: V3) => boxOf([min[0], max[0]].flatMap((x) => [min[1], max[1]].flatMap((y) => [min[2], max[2]].map((z): V3 => [x, y, z]))))

  /** A sleeve's top face in `pose`, CSS px: front edge left and right, back edge left and right. */
  const sleeveTop = (k: number, pose: SleevePose) => {
    const f = face(crate.sleeves[k].base, pose)
    const half = SLEEVE.size / 2
    return [0, -SLEEVE.thick].flatMap((back) =>
      [-half, half].map((x) => {
        const p = add(add(f.o, f.up, SLEEVE.size), f.normal, back)
        return toCss(p[0] + x, p[1], p[2])
      }),
    )
  }

  const schedule = () => {
    if (!frame && !disposed) frame = requestAnimationFrame(tick)
  }
  /** Print a whole frame on the next tick; `cast` when something that throws a shadow moved. */
  const invalidate = (cast = false) => {
    dirty = true
    bake ||= cast
    schedule()
  }

  const vinyl = createVinyl({
    crate,
    deck,
    timeline,
    reduced,
    now: () => performance.now(),
    // ink look: `busy` is the change of shot or band (below), not the record's flight alone
    onBusy: (on) => !look && options.onEvent({ type: 'busy', busy: on }),
    invalidate,
    needle: !!look,
  })
  /** The stylus tip, in the world, where the arm stands now. */
  const stylusAt = () => deck.arm.localToWorld(new THREE.Vector3(...deck.stylus))
  /** The arm's yaw now due: parked, over the band's middle, or (§5 bars) 14/n mm further in per bar of n. */
  const yawDue = () => (band === null ? 0 : armYaw(BANDS[band] + (bar[1] > 1 ? ARM.band / 2 - ((bar[0] + 0.5) * ARM.band) / bar[1] : 0)))
  /** Ink look: the arm over the band (or parked) and that band lit, at once. In a track the stylus rests on the record. */
  const applyBand = () => {
    if (!look) return
    deck.arm.rotation.order = 'YXZ'
    deck.arm.rotation.y = yawDue()
    deck.arm.rotation.x = band !== null && isTrack(shot) ? DIP : 0
    deck.arm.updateMatrixWorld(true)
    deck.setBand(band)
  }
  const syncBusy = () => {
    const on = timeline.active('cut')
    if (on === busy) return
    busy = on
    options.onEvent({ type: 'busy', busy })
  }
  /** §4 arm cursor: the arm goes where it is due in three steps; on the third the band lights (`relight`: it went out on the first). */
  const stepArm = (relight: boolean) => {
    if (reduced || !ready || landing) {
      applyBand()
      return invalidate(true)
    }
    const [from, to, lit] = [deck.arm.rotation.y, yawDue(), band]
    if (relight) deck.setBand(null)
    const run = (k: number) => {
      const step = k >= 1 ? 1 : k >= 0.5 ? 2 / 3 : 1 / 3
      deck.arm.rotation.y = from + (to - from) * step
      deck.arm.updateMatrixWorld(true)
      if (step === 1) deck.setBand(lit)
    }
    timeline.add(performance.now(), [{ at: 0, dur: ARM.ms, key: 'arm', group: 'cut', cast: true, run }])
    syncBusy()
    schedule()
  }

  /** Fit the drawing buffer and the camera to the canvas and to the DOM sheet. */
  const layout = (moving = false) => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return false
    const u = Math.min(h / FRAME_U, w / 1500)
    // backing store = device pixels exactly, so the screen period is whole device rows
    const dpr = window.devicePixelRatio || 1
    const snap = (px: number) => Math.round(px * dpr) / dpr
    size = { w, h, u, dpr }
    // travel lays the lens out every frame: the buffer is not reallocated (and cleared) while its size stands
    if (!moving || canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      renderer.setPixelRatio(1)
      renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false)
    }

    // J on a whole device row; the sheet exactly as wide as the DOM sheet and where it is
    const width = sheet.width > 0 ? sheet.width : SHEET_U * u
    const left = sheet.left >= 0 ? sheet.left : (w - width) / 2
    fold = { y: snap(foldYU * u), left, right: left + width }
    // ink look: the pose is the shot's (the same mm at every viewport) and the lens is not shifted
    const cut = look ? poseNow() : null
    pose = cut
      ? { pos: cut.c, d: Math.hypot(cut.t[0] - cut.c[0], cut.t[1] - cut.c[1], cut.t[2] - cut.c[2]), f: FRAME_U / 2 / Math.tan((cut.fov * Math.PI) / 360) }
      : solvePose({ yawDeg, pitchDeg, fovDeg, join: strip.join, foldYU: fold.y / u, sheetU: width / u })

    // FOV over a 1080u frame whose principal point is (50% x, 540u); a taller canvas only adds rows below.
    // The lens shifts sideways by whatever the DOM sheet's centre is off the canvas centre (sub-pixel as a rule).
    camera.aspect = w / (FRAME_U * u)
    camera.setViewOffset(w, FRAME_U * u, cut ? 0 : w / 2 - (left + width / 2), 0, w, h)
    camera.position.set(...pose.pos)
    if (cut) {
      camera.fov = cut.fov
      camera.near = LENS.near
      camera.far = LENS.far
      camera.up.set(...(cut.up ?? [0, 1, 0]))
      camera.lookAt(...cut.t)
    } else camera.rotation.set((-pitchDeg * Math.PI) / 180, (yawDeg * Math.PI) / 180, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    kit.uD0.value = cut ? 0 : pose.d - 1000
    if (cut && lantern) lantern.show((cut.c[1] - cut.t[1]) / pose.d < STEEP)

    strip.uniforms.uP.set(width / SHEET_W, SHEET_W / 2, u, dpr)
    strip.uniforms.uE.set(
      snap(left) - left,
      snap(left + DOM_EDGE_PX) - left,
      left + width - snap(left + width),
      left + width - snap(left + width - DOM_EDGE_PX),
    )
    // Chrome paints the DOM sheet's 28u x 24u hole tile and its 1 px tear line on whole device pixels
    strip.uniforms.uH.set(snap(28 * u) / 2, snap(24 * u), 5 * u, snap(28 * u))

    // §B5: the fan's rise is the most, 30 mm down to 16, that keeps the back sleeve's top corners 16 px under the
    // bail at its seat (drawn out by the highlight its far corner stands about 2 px higher). §A2: the highlight's
    // lift while the fan is down, 150 mm down to 110, keeps a sleeve's top 90u from the frame's top.
    const clear = (k: number, pose: SleevePose, y: number) => sleeveTop(k, pose).every((p) => p.y >= y)
    const back = SLEEVE.count - 1
    let rise = FAN.rise
    while (!look && rise > FAN.floor && !clear(back, { lift: rise * back, x: FAN.slide * back }, FAN_CLEAR_PX)) rise = Math.max(FAN.floor, rise - 0.5)
    // ink look: no bail to clear and the shots are fixed, so the fan and the lift are as written
    if (!look)
      vinyl.setFit(
        rise,
        crate.sleeves.map((_, k) => {
          let mm = LIFT.max
          while (mm > LIFT.min && !clear(k, { lift: mm, x: 0 }, LIFT_CLEAR_U * u)) mm -= 2
          return mm
        }),
      )
    // the covers are painted at the size the front sleeve is drawn at in the supersampled buffer
    const [l, r] = sleeveTop(0, REST)
    // ink look: one size for every shot (the raised cover in CRATE needs it). Painting six covers takes about
    // 250 ms: done per shot it froze the first frame of every change of shot and the frame a change landed on.
    if (!moving) crate.repaint(look ? 1024 : Math.hypot(r.x - l.x, r.y - l.y) * dpr * SS)
    // the platter's own box, device px from the bottom-left: all that is re-printed while only it turns
    const at = deck.platter.position
    const b = boxCss([at.x - PLATTER.r, PLATTER.top - PLATTER.h, at.z - PLATTER.r], [at.x + PLATTER.r, PLATTER.top + 6, at.z + PLATTER.r])
    const x0 = Math.max(0, Math.floor((b.left - 4) * dpr))
    const y0 = Math.max(0, Math.floor((b.top - 4) * dpr))
    const x1 = Math.min(canvas.width, Math.ceil((b.right + 4) * dpr))
    const y1 = Math.min(canvas.height, Math.ceil((b.bottom + 4) * dpr))
    // a close shot may stand the platter's box across the lens: the whole plate is re-printed then
    platterRect = b.cut ? { x: 0, y: 0, w: canvas.width, h: canvas.height } : x1 > x0 && y1 > y0 ? { x: x0, y: canvas.height - y1, w: x1 - x0, h: y1 - y0 } : null
    if (look && lantern && screen) {
      // the ray through a pixel, for the floor wash (device px from the bottom-left); the glazes read the glow mask
      const k = u * dpr
      const [cx, cy] = [canvas.width / 2, canvas.height - (FRAME_U / 2) * k]
      const e = camera.matrixWorld.elements
      const [right, up, fwd]: V3[] = [[e[0], e[1], e[2]], [e[4], e[5], e[6]], [-e[8], -e[9], -e[10]]]
      passes.setInk({
        u: k,
        // the floor wash is found on the plane y = 0 of this point: the lens, measured from the floor
        cam: [pose.pos[0], pose.pos[1] - FLOOR_Y, pose.pos[2]],
        ray0: add(add(add([0, 0, 0], fwd, pose.f * k), right, -cx), up, -cy),
        rayX: right,
        rayY: up,
      })
    }
    dirty = bake = true
    return true
  }

  const print = () => {
    passes.render(canvas.width, canvas.height, size.dpr, bake)
    dirty = bake = false
    if (ready) return
    ready = true
    options.onEvent({ type: 'ready' })
  }

  function tick(now: number) {
    frame = 0
    if (disposed || !size.w) return
    const began = performance.now()
    const dt = last ? Math.min(now - last, 250) : 0
    if (last) frames.gap.push(now - last)
    last = now
    const { moved, cast } = timeline.tick(now)
    if (moved) {
      dirty = true
      bake ||= cast
    }
    if (look) {
      syncBusy()
      if (repoint && !cutting) {
        repoint = false
        point()
      }
    }
    // ink look: steam at six steps a second, the leaf shadow at four; both are flat shapes and cast nothing
    if (tea && !reduced && Math.floor(now / (1000 / 6)) !== steamStep) {
      steamStep = Math.floor(now / (1000 / 6))
      tea.steam(steamStep % 8)
      dirty = true
    }
    if (screen && !reduced && Math.floor(now / 250) !== driftStep) {
      driftStep = Math.floor(now / 250)
      screen.drift(driftStep % 24)
      dirty = true
    }
    spun += dt
    const turned = (dirty || spun >= SPIN_MS) && vinyl.spin(spun)
    if (turned) spun = 0
    if (dirty) print()
    else if (turned && platterRect) passes.render(canvas.width, canvas.height, size.dpr, false, platterRect)
    frames.cost.push(performance.now() - began)
    for (const list of [frames.cost, frames.gap]) if (list.length > FRAMES) list.splice(0, list.length - FRAMES)
    if (timeline.active() || (!reduced && visible)) schedule()
    else last = 0
  }

  // -- hover and pick ---------------------------------------------------------
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  /** What is under a client point. Hover and pick both ask this, on the same state. */
  const under = (clientX: number, clientY: number): { target: SceneTarget; index?: number } => {
    const r = canvas.getBoundingClientRect()
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2)
    raycaster.setFromCamera(ndc, camera)
    const hits = raycaster.intersectObjects(pickable, false).filter((h) => h.object.visible && h.object.parent?.visible)
    const named = (h?: THREE.Intersection) => h?.object.userData.object as string | undefined
    // ink look, any shot past the crate, a record on the platter (direction 02 §5): the pointer's distance from P
    // picks the band; it keeps the band it has until it is 2 mm past that band's edge
    if (look && shot !== 'MAIN' && shot !== 'CRATE' && vinyl.loaded !== null && named(hits[0]) === 'deck') {
      const { origin, direction } = raycaster.ray
      const top = PLATTER.top + RECORD.h
      const t = (top - origin.y) / direction.y
      const r = Math.hypot(origin.x + direction.x * t - deck.platter.position.x, origin.z + direction.z * t - deck.platter.position.z)
      const k = (BANDS[0] + 8 - r) / 16 // 0..5 across the five bands, outermost first
      const held = pointer.target === 'band' && pointer.index !== undefined ? pointer.index : null
      if (held !== null && k > held - BAND_HYSTERESIS / 16 && k < held + 1 + BAND_HYSTERESIS / 16) return { target: 'band', index: held }
      if (t > 0 && k >= 0 && k < BANDS.length) return { target: 'band', index: Math.floor(k) }
    }
    if (!vinyl.fan) {
      // the fan is down: the crate and its sleeves are one target
      const name = named(hits[0])
      return { target: name ? (name.startsWith('sleeve-') ? 'crate' : (name as SceneTarget)) : null }
    }
    // the fan is up: sleeves answer one by one, by their seats (pick.ts), unless something else stands in front
    const other = hits.find((h) => !named(h)!.startsWith('sleeve-'))
    const { origin, direction } = raycaster.ray
    const seats = crate.sleeves.map((s, k) => face(s.base, vinyl.seat(k)))
    const lit = vinyl.highlight
    const out = lit === null ? null : { index: lit, face: face(crate.sleeves[lit].base, vinyl.target(lit)) }
    const sleeve = pickSleeve(origin.toArray(), direction.toArray(), seats, out, SLEEVE.size)
    if (sleeve && !(other && other.distance < sleeve.distance - 1)) return { target: 'sleeve', index: sleeve.index }
    return { target: (named(other) as SceneTarget) ?? null }
  }
  const none: [number, number] = [-1, -1]
  /** The hovered object's outline prints jade (the lamp's chain and bead instead, §A7); the sheet's edge is the DOM's and stays ink. */
  const applyHover = () => {
    const { target, index } = hover
    lamp.setHot(target === 'lamp')
    const sleeve = target === 'sleeve' && index !== undefined ? crate.sleeves[index] : undefined
    const lit = vinyl.highlight === null ? undefined : crate.sleeves[vinyl.highlight]
    passes.setHot(target === 'crate' ? crateIds : target === 'deck' ? deckIds : sleeve ? [sleeve.id, sleeve.id] : none, lit ? [lit.id, lit.id] : none)
    invalidate()
  }
  /** where the pointer last was over the canvas (client px), or null */
  let at: { x: number; y: number } | null = null
  /** Report what the pointer is on, if that changed. Also run when the fan turns: the same point then means a sleeve, or the crate. */
  const point = () => {
    if (cutting) return pointer
    const next = at ? under(at.x, at.y) : { target: null }
    if (next.target === pointer.target && next.index === pointer.index) return next
    pointer = next
    hover = next
    canvas.style.cursor = next.target ? 'pointer' : ''
    applyHover()
    options.onEvent({ type: 'hover', ...next })
    return next
  }
  const onMove = (e: PointerEvent) => {
    at = e.type === 'pointerleave' ? null : { x: e.clientX, y: e.clientY }
    point()
  }
  const onClick = (e: MouseEvent) => {
    if (cutting) return
    // A click's coordinates are whole px and a pointermove's are not: on a band's edge the same pointer named two
    // sleeves (hover 01 at y 191.6, pick 02 at y 191). The pick is asked at the pointer's own last position when
    // the click is that pointer; a touch has no hover and is asked where it landed. Either way the click reports
    // its hover first, on the state as it is now, so the pick is always what the hover says.
    if (!at || Math.abs(at.x - e.clientX) > 1 || Math.abs(at.y - e.clientY) > 1) at = { x: e.clientX, y: e.clientY }
    const picked = point()
    if (picked.target) options.onEvent({ type: 'pick', ...picked })
  }
  // The context is back (three.js has rebuilt its GL state on this same event, registered before this one):
  // nothing of the old frame exists, so print a whole one, tape and shadows included.
  const onRestored = () => {
    upload()
    invalidate(true)
  }
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerleave', onMove)
  canvas.addEventListener('click', onClick)
  canvas.addEventListener('webglcontextrestored', onRestored)

  // out of view: nothing is printed and the platter's clock stops (§A4)
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) schedule()
  })
  watcher.observe(canvas)

  /** A point on one of the sheet's cut edges (side -1 left, 1 right) at strip section `i`. */
  const edge = (i: number, side: number): V3 => {
    const { c, r } = strip.secs[i]
    return [c[0] + (r[0] * side * SHEET_W) / 2, c[1], c[2] + (r[2] * side * SHEET_W) / 2]
  }

  /** A flat face's part inside the frame, CSS px: its corners (in order) clipped to the lens's five near planes. */
  const clipFace = (corners: V3[]) => {
    let poly = corners.map(([x, y, z]) => new THREE.Vector4(x, y, z, 1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix))
    const planes: ((p: THREE.Vector4) => number)[] = [(p) => p.w + p.z, (p) => p.w + p.x, (p) => p.w - p.x, (p) => p.w + p.y, (p) => p.w - p.y]
    for (const side of planes) {
      const next: THREE.Vector4[] = []
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length]
        const [da, db] = [side(a), side(b)]
        if (da >= 0) next.push(a)
        if (da >= 0 !== db >= 0) next.push(a.clone().lerp(b, da / (da - db)))
      })
      poly = next
    }
    return poly.map((p) => ({ x: ((p.x / p.w + 1) / 2) * size.w, y: ((1 - p.y / p.w) / 2) * size.h }))
  }
  /** A rectangle on a wall plane (z), its corners clockwise from the top left as the lens sees them. */
  const wallFace = (x0: number, x1: number, y0: number, y1: number, z: number): V3[] => [[x0, y1, z], [x1, y1, z], [x1, y0, z], [x0, y0, z]]
  /** Block points to CSS px. */
  const zoneCss = ([x0, y0, x1, y1]: Zone): AnchorBox => {
    const left = size.w / 2 - (BLOCK.w / 2) * size.u
    return { left: left + x0 * size.u, top: y0 * size.u, right: left + x1 * size.u, bottom: y1 * size.u }
  }
  /** Amendment 01 §A7: the ribbed panel's visible face (four points) and the named zones, CSS px. */
  const wallAnchors = (glass: NonNullable<typeof screen>): Pick<Anchors, 'silk' | 'zones'> => {
    const face = clipFace(wallFace(glass.panel.min[0], glass.panel.max[0], glass.panel.min[1], glass.panel.max[1], glass.panel.max[2]))
    // a face cut by the frame's corner has five or six points: the bluntest is dropped until four are left
    const area = (i: number) => {
      const [a, b, c] = [face[(i + face.length - 1) % face.length], face[i], face[(i + 1) % face.length]]
      return Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y))
    }
    while (face.length > 4) face.splice(face.reduce((least, _, i) => (area(i) < area(least) ? i : least), 0), 1)
    const core = clipFace(wallFace(glass.core.min[0], glass.core.max[0], glass.core.min[1], glass.core.max[1], glass.core.max[2]))
    const box = core.length < 3 ? null : { left: Math.min(...core.map((p) => p.x)), top: Math.min(...core.map((p) => p.y)), right: Math.max(...core.map((p) => p.x)), bottom: Math.max(...core.map((p) => p.y)) }
    return { silk: face.length === 4 ? [face] : [], zones: { z1: zoneCss(ZONES.z1), z2: zoneCss(ZONES.z2), core: box, text: zoneCss(poseNow().zone) } }
  }

  const anchors = (): Anchors => {
    const mid = (b: { min: V3; max: V3 }) => toCss((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2)
    const objects: Anchors['objects'] = {
      crate: toCss(...crate.anchor),
      deck: toCss(...deck.anchor),
      lamp: mid(lamp.box),
      sheet: toCss(...strip.anchor),
      // the middle of the carriage's top face (its head stands 46 high on the bridge), where it is now
      carriage: toCss(desk.carriage.position.x, desk.carriage.position.y + 46, desk.carriage.position.z),
    }
    if (look) {
      // direction 02 §5, §6: the stylus tip (the leader's foot) and P, the platter's centre on the record's top
      const tip = stylusAt()
      objects.stylus = toCss(tip.x, tip.y, tip.z)
      objects.platter = toCss(deck.platter.position.x, PLATTER.top + RECORD.h, deck.platter.position.z)
    }
    // each object's projected box as two more points (top-left, bottom-right), for the stage's DOM targets
    for (const [name, b] of [['lamp', lamp.box], ['crate', crate.box], ['deck', deck.box]] as const) {
      const css = boxCss(b.min, b.max)
      objects[`${name}Min`] = { x: css.left, y: css.top }
      objects[`${name}Max`] = { x: css.right, y: css.bottom }
    }
    // Sleeves, where they are going (never half way through a move). `sleeveTop-k`: the middle of its top edge,
    // drawn out if it is the highlighted one. `sleeve-k`: the middle of its spine label's row at its seat, which
    // is inside its hit region whatever is highlighted.
    crate.sleeves.forEach((s, i) => {
      const [tl, tr] = sleeveTop(i, vinyl.target(i))
      objects[`sleeveTop-${i}`] = { x: (tl.x + tr.x) / 2, y: (tl.y + tr.y) / 2 }
      const f = face(s.base, vinyl.seat(i))
      objects[`sleeve-${i}`] = toCss(...add(f.o, f.up, SLEEVE.size * 0.95))
    })
    const plate = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
    for (const c of plateCorners) {
      const p = toCss(c.x, c.y, c.z)
      plate.left = Math.min(plate.left, p.x)
      plate.right = Math.max(plate.right, p.x)
      plate.top = Math.min(plate.top, p.y)
      plate.bottom = Math.max(plate.bottom, p.y)
    }
    // the head panel on the straight fall: both cut edges at the bridge lip (tape row 0) and the landing perforation (row H)
    const { lip, floor } = strip.marks
    const head = { tl: toCss(...edge(lip, -1)), tr: toCss(...edge(lip, 1)), bl: toCss(...edge(floor, -1)), br: toCss(...edge(floor, 1)) }
    return { foldY: fold.y, sheetLeft: fold.left, sheetRight: fold.right, objects, plate, rows: { ...strip.rows }, head, ...(screen ? wallAnchors(screen) : {}) }
  }

  /**
   * Amendment 01 §A2 zone test, on the printed frame: the share of a zone's pixels within 0.04 of the zone's median
   * luminance (as fractions of the jade token's), and that median.
   */
  const zoneShare = (zone: Zone) => {
    if (dirty && size.w) print()
    const css = zoneCss(zone)
    const [x0, x1] = [css.left, css.right].map((x) => Math.min(canvas.width, Math.max(0, Math.round(x * size.dpr))))
    const [y0, y1] = [css.top, css.bottom].map((y) => Math.min(canvas.height, Math.max(0, Math.round(y * size.dpr))))
    const [w, h] = [x1 - x0, y1 - y0]
    if (w <= 0 || h <= 0) return { share: 0, median: 0 }
    const px = new Uint8Array(w * h * 4)
    renderer.setRenderTarget(null)
    gl.readPixels(x0, canvas.height - y1, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px)
    const jade = lumOf(rgb(look!.pal.jade))
    const lum = new Float32Array(w * h)
    const hist = new Uint32Array(1001) // 0.002 a bin, to twice the jade token
    for (let i = 0; i < lum.length; i++) {
      lum[i] = (0.2126 * LIN[px[i * 4]] + 0.7152 * LIN[px[i * 4 + 1]] + 0.0722 * LIN[px[i * 4 + 2]]) / jade
      hist[Math.min(1000, Math.floor(lum[i] * 500))]++
    }
    let [seen, bin] = [0, 0]
    while (bin < 1000 && (seen += hist[bin]) < lum.length / 2) bin++
    const median = (bin + 0.5) / 500
    let inside = 0
    for (let i = 0; i < lum.length; i++) if (Math.abs(lum[i] - median) <= 0.04) inside++
    return { share: inside / lum.length, median }
  }

  /** Ink look: what `info()` adds. Boxes are each object's projected box in CSS px and in block points (u). */
  const inkInfo = (lit: NonNullable<typeof lantern>, set: NonNullable<typeof tea>, glass: NonNullable<typeof screen>) => {
    const { w, u } = size
    const left = w / 2 - (BLOCK.w / 2) * u // the block's left edge, CSS px
    const block = (p: { x: number; y: number }) => ({ x: (p.x - left) / u, y: p.y / u })
    const report = (b: ReturnType<typeof boxOf>) => ({
      px: { left: b.left, top: b.top, right: b.right, bottom: b.bottom },
      u: { left: (b.left - left) / u, top: b.top / u, right: (b.right - left) / u, bottom: b.bottom / u },
      cut: b.cut,
    })
    const box = (b: { min: V3; max: V3 }) => report(boxCss(b.min, b.max))
    const at = deck.platter.position
    const top = PLATTER.top + RECORD.h
    /** a circle of radius `r` about P on the record's top */
    const ring = (r: number) => Array.from({ length: 48 }, (_, i): V3 => [at.x + r * Math.cos((i * Math.PI) / 24), top, at.z + r * Math.sin((i * Math.PI) / 24)])
    const tip = stylusAt()
    const cut = poseNow()
    // an object's box from its own meshes as they stand (each mesh's box corners), not from one loose world box
    const parts = (own: (name: string) => boolean) =>
      pickable
        .filter((m) => own(m.userData.object as string) && m.visible && m.parent?.visible)
        .flatMap((m) => {
          m.updateWorldMatrix(true, false)
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
          const { min, max } = m.geometry.boundingBox!
          return [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z): V3 => new THREE.Vector3(x, y, z).applyMatrix4(m.matrixWorld).toArray())))
        })
    const f = face(crate.sleeves[0].base, crate.sleeves[0].pose)
    const cover = [0, SLEEVE.size].flatMap((y) => [-1, 1].map((x): V3 => add(add(f.o, f.up, y), [1, 0, 0], (x * SLEEVE.size) / 2)))
    /** a mesh's own box corners, in the world */
    const cornersOf = (m: THREE.Object3D) => {
      const mesh = m as THREE.Mesh
      if (!mesh.isMesh) return []
      mesh.updateWorldMatrix(true, false)
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      const { min, max } = mesh.geometry.boundingBox!
      return [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z): V3 => new THREE.Vector3(x, y, z).applyMatrix4(mesh.matrixWorld).toArray())))
    }
    const stats = (list: number[]) => {
      const sorted = [...list].sort((a, b) => a - b)
      return { mean: sorted.length ? sorted.reduce((sum, v) => sum + v, 0) / sorted.length : 0, p95: sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 0 }
    }
    const zones = { text: zoneShare(cut.zone), z1: zoneShare(ZONES.z1), z2: zoneShare(ZONES.z2) }
    const d = Math.hypot(cut.c[0] - cut.t[0], cut.c[1] - cut.t[1], cut.c[2] - cut.t[2])
    /** the wall's base line (and the panel's) where it stands in the frame, block points left to right */
    const base = (z: number, x0: number, x1: number) => clipFace([[x0, WALL.y[0], z], [x1, WALL.y[0], z]]).map(block)
    return {
      shot,
      /** direction-02.md §4: a change (of shot, of band, the opening) is in flight */
      busy,
      band,
      bar,
      /** amendment 01 §A7: the wall's zones as shares of the frame (what stands before the wall is not counted) and the core's median luminance (a fraction of jade's) */
      wall: passes.measureWall(),
      /** amendment 01 §A7: the share of the present text zone's pixels within 0.04 lum of its median */
      zone: zones.text.share,
      /** the same for MAIN's two zones, with each median (lum as a fraction of jade's) */
      zones,
      /** amendment 01 §A7: the last frames, ms: what a frame cost this thread (script and GL calls), and the time between frames */
      frameMs: { ...stats(frames.cost), interval: stats(frames.gap), frames: frames.cost.length },
      /** the stylus tip's distance from P, mm */
      stylusR: Math.hypot(tip.x - at.x, tip.z - at.z),
      look: {
        theme: look!.theme,
        shot,
        /** the pose the frame is drawn from, mm and degrees (贰, 肆, 伍 report 壹's this round) */
        pose: { c: cut.c, t: cut.t, up: cut.up ?? [0, 1, 0], fovDeg: cut.fov, focalU: pose?.f },
        /** the lens: degrees down, and degrees about Y (negative: it stands to the left and looks right) */
        pitchDeg: (Math.asin((cut.c[1] - cut.t[1]) / d) * 180) / Math.PI,
        yawDeg: (-Math.atan2(cut.t[0] - cut.c[0], cut.c[2] - cut.t[2]) * 180) / Math.PI,
        rect: cut.rect,
        zone: cut.zone,
        zones: ZONES,
        lanternShown: lit.chain.visible,
        blockLeftPx: left,
        uPx: u,
        boxes: {
          // §1 deck share: plinth, platter and arm (and the record on it)
          deck: report(boxOf(parts((name) => name === 'deck'))),
          plinth: box({ min: [deck.box.min[0], TOP_Y, deck.box.min[2]], max: [deck.box.max[0], PLATTER.top - PLATTER.h, deck.box.max[2]] }),
          // amendment 01 §A8 test 4: the arm (tube, headshell, stub, stylus head, counterweight) and the counterweight alone
          arm: report(boxOf(deck.arm.children.flatMap(cornersOf))),
          counterweight: report(boxOf(cornersOf(deck.weight))),
          platter: report(boxOf(ring(PLATTER.r).map(([x, , z]): V3 => [x, PLATTER.top, z]))),
          // the tea table's parts and the tea tray, for the zone tests
          ...(desk.boxes ? Object.fromEntries(Object.entries(desk.boxes).map(([name, b]) => [name, box(b as { min: V3; max: V3 })])) : {}),
          teaTray: box(set.tray),
          // the six sleeves' top edges as they stand
          sleeveTops: report(boxOf(crate.sleeves.flatMap((sl) => { const sf = face(sl.base, sl.pose); return [-1, 1].map((x): V3 => add(add(sf.o, sf.up, SLEEVE.size), [1, 0, 0], (x * SLEEVE.size) / 2)) }))),
          // tray and sleeves as they stand (fanned, lifted)
          crate: report(boxOf(parts((name) => name === 'crate' || name.startsWith('sleeve-')))),
          tray: report(boxOf(parts((name) => name === 'crate'))),
          glass: box(glass.glow),
          blade: box(glass.all),
          lantern: box(lit.all),
          shade: box(lit.glow),
          teapot: box(set.pot),
          cup: box(set.cup),
          record: report(boxOf(ring(RECORD.r))),
          label: report(boxOf(ring(RECORD.label))),
          bands: BANDS.map((r) => report(boxOf(ring(r)))),
          // the front sleeve's cover as it stands (lifted when highlighted)
          cover0: report(boxOf(cover)),
        },
        points: {
          stylus: block(toCss(tip.x, tip.y, tip.z)),
          platter: block(toCss(at.x, top, at.z)),
          // the lit face's four corners (top left, top right, bottom right, bottom left), for the area and cluster counts
          glassQuad: ([[0, 1], [1, 1], [1, 0], [0, 0]] as const).map(([i, j]) => block(toCss(i ? glass.glow.max[0] : glass.glow.min[0], j ? glass.glow.max[1] : glass.glow.min[1], glass.glow.max[2]))),
          // amendment 01 §A2: the core as it stands in the frame (clipped to it), the ribbed panel's right edge from
          // the frame's top to its foot, and the base line of the wall and of the panel
          core: clipFace(wallFace(glass.core.min[0], glass.core.max[0], glass.core.min[1], glass.core.max[1], glass.core.max[2])).map(block),
          fall: clipFace(wallFace(glass.fall.min[0], glass.fall.max[0], glass.fall.min[1], glass.fall.max[1], glass.fall.max[2])).map(block),
          panelEdge: clipFace([[glass.panel.max[0], glass.panel.max[1], glass.panel.max[2]], [glass.panel.max[0], glass.panel.min[1], glass.panel.max[2]]]).map(block),
          wallBase: base(WALL.z, glass.panel.max[0], WALL.x[1]),
          panelBase: base(glass.panel.max[2], WALL.x[0], glass.panel.max[0]),
          // a long straight silhouette for the line test: the slab's front bottom edge, clear of the shelf
          slabEdge: [block(toCss(-280, TOP_Y - 16, 310)), block(toCss(540, TOP_Y - 16, 310))],
        },
        // §1 warm light: the shade's centre over the plinth's footprint (mm)
        lantern: { centre: [(lit.glow.min[0] + lit.glow.max[0]) / 2, (lit.glow.min[1] + lit.glow.max[1]) / 2, (lit.glow.min[2] + lit.glow.max[2]) / 2], plinth: { x: [deck.box.min[0], deck.box.max[0]], z: [deck.box.min[2], deck.box.max[2]] } },
        tea: set.built,
        printUniforms: passes.uniformNames(),
        probes: { platter: toCss(at.x - 120, PLATTER.top, at.z + 30), screen: toCss(...glass.probe), tea: toCss(...set.tea) },
      },
    }
  }

  /** Solved numbers for the harness and the capture script; u = CSS px / u unless named otherwise. */
  const info = () => {
    const { w, u } = size
    const pu = (p: V3) => {
      const c = toCss(...p)
      return { x: (c.x - w / 2) / u, y: c.y / u } // x from the frame centre
    }
    const dist = (a: V3, b: V3) => Math.hypot(pu(a).x - pu(b).x, pu(a).y - pu(b).y)
    // on-screen angle from horizontal of an edge, degrees
    const angle = (a: V3, b: V3) => {
      const [p, q] = [pu(a), pu(b)]
      const deg = Math.abs((Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI)
      return Math.min(deg, 180 - deg)
    }
    const a = anchors()
    const { secs, marks } = strip
    // the name's baseline: across the fall, 60% of the way down the head panel
    const across = (side: number): V3 => {
      const [a, b] = [edge(marks.lip, side), edge(marks.floor - 1, side)]
      return [a[0], a[1] + (b[1] - a[1]) * 0.6, a[2]]
    }
    return {
      renderer: rendererString,
      canvas: size,
      camera: { fovDeg, pitchDeg, yawDeg, position: pose?.pos, joinDepthMm: pose?.d, focalU: pose?.f },
      rows: a.rows,
      sheetWidthMm: SHEET_W,
      deskTopY: TOP_Y,
      fold: { yU: fold.y / u, widthU: (fold.right - fold.left) / u },
      deskTopFrontEdgeU: dist([-900, TOP_Y, 310], [900, TOP_Y, 310]),
      deskTopFrontEdgeDeg: angle([-900, TOP_Y, 310], [900, TOP_Y, 310]),
      nameBaselineDeg: angle(across(-1), across(1)),
      perforationDeg: angle(edge(marks.floor, -1), edge(marks.floor, 1)),
      plateU: { left: (a.plate!.left - w / 2) / u, right: (a.plate!.right - w / 2) / u, top: a.plate!.top / u, bottom: a.plate!.bottom / u },
      sheetU: {
        lip: [pu(edge(marks.lip, -1)), pu(edge(marks.lip, 1))],
        perforation: [pu(edge(marks.floor, -1)), pu(edge(marks.floor, 1))],
        roll: [pu(edge(marks.roll, -1)), pu(edge(marks.roll, 1))],
        // each cut edge from the landing perforation to J, for the single-arc check
        near: secs.slice(marks.floor, marks.join + 1).map((_, i) => pu(edge(marks.floor + i, -1))),
        far: secs.slice(marks.floor, marks.join + 1).map((_, i) => pu(edge(marks.floor + i, 1))),
      },
      // Each sleeve as it stands, in CSS px, for the capture script's M3 (§B10): its top face (front edge `left`,
      // `right`; back edge `backLeft`, `backRight`), its cover's bottom right corner, and the spine label's cap
      // line and baseline at the label's left end (0.022 and 0.022 + 0.06 x 0.698 of the cover under the top edge).
      fan: { riseMm: vinyl.rise, slideMm: FAN.slide, drawMm: FAN.draw, liftCapsMm: [...vinyl.caps] },
      sleeves: crate.sleeves.map((s, k) => {
        const [left, right, backLeft, backRight] = sleeveTop(k, s.pose)
        const f = face(s.base, s.pose)
        const on = (x: number, down: number) => toCss(...add(add(f.o, f.up, SLEEVE.size * (1 - down)), [1, 0, 0], SLEEVE.size * (x - 0.5)))
        return { ...s.pose, left, right, backLeft, backRight, bottomRight: on(1, 1), capTop: on(0.035, 0.022), capBase: on(0.035, 0.022 + 0.06 * 0.698) }
      }),
      // a record in the air or on the platter: its rim's box, CSS px
      records: deck.records.filter((r) => r.group.visible).map((r) => {
        r.group.updateMatrixWorld()
        const b = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
        for (let i = 0; i < 24; i++) {
          const p = r.group.localToWorld(v.set(RECORD.r * Math.cos((i * Math.PI) / 12), 0, RECORD.r * Math.sin((i * Math.PI) / 12)))
          const c = toCss(p.x, p.y, p.z)
          b.left = Math.min(b.left, c.x)
          b.right = Math.max(b.right, c.x)
          b.top = Math.min(b.top, c.y)
          b.bottom = Math.max(b.bottom, c.y)
        }
        return b
      }),
      state: { ...state, fan: vinyl.fan, highlight: vinyl.highlight, lamp: lampOn, busy: timeline.active('move'), carriageX: desk.carriage.position.x },
      // direction 02 (direction-02.md §3, §5), ink look: the shot, and where its things stand
      ...(look && lantern && tea && screen ? inkInfo(lantern, tea, screen) : {}),
      anchors: a,
      // CSS px of flat, unshadowed spots, for the capture script's hex check
      probes: {
        top: toCss(-880, TOP_Y, 150),
        light: toCss(430, TOP_Y + 1, -150),
        jade: toCss(deck.platter.position.x - 120, PLATTER.top, deck.platter.position.z + 30),
        sheet: toCss(strip.join[0], strip.join[1] + 12, strip.join[2]),
        ink: toCss(-860, 18, 300),
      },
    }
  }

  /** Amendment 02 §B9: a place on the bridge (0 parked right, 1 the left end) and nothing else; the stage's stepper owns the timing. */
  const carriageAt = (t: number) => {
    const x = CARRIAGE.right + (CARRIAGE.left - CARRIAGE.right) * Math.min(1, Math.max(0, t))
    if (x === desk.carriage.position.x) return
    desk.carriage.position.x = x
    invalidate(true)
  }

  /** The change has landed: the lens in its shot. */
  const endCut = () => {
    cutting = false
    whip = null
    repoint = true
  }
  /** Jump whatever is in flight to its end (a skip, an instant cut). */
  const land = (group?: Clip['group']) => {
    landing = true
    const hit = timeline.finish(group)
    landing = false
    if (hit || cutting) endCut()
    return hit
  }
  /**
   * Leave `shot` for `to` (amendment 01 §A3, round 3a: plain camera travel until the new devices are designed). C, T
   * and up go from where the lens stands to the new shot's in mm on easeOut. Every clip is in the 'cut' group;
   * `busy` is their span.
   */
  const startCut = (to: ShotName) => {
    const plan = cutFor(shot, to)
    const [a, b] = [poseNow(), shotPose(to)]
    const mix = (p: V3, q: V3, k: number): V3 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]
    const end: V3 = [deck.platter.position.x, PLATTER.top + RECORD.h, deck.platter.position.z]
    const clips: Clip[] = []
    let first: V3 | null = null
    cutting = true
    shot = to
    trial = null
    // needle drop: the stylus dips onto the record over the change's first 100 ms; any other change stands the arm at once
    if (plan.pre) {
      clips.push({ at: 0, dur: plan.pre, group: 'cut', cast: true, run: (k) => {
        deck.arm.rotation.x = DIP * k
        deck.arm.updateMatrixWorld(true)
      } })
    } else applyBand()
    clips.push({ at: 0, dur: plan.ms, group: 'cut', cast: true, run: (k) => {
      const e = easeOut(k)
      let t = mix(a.t, b.t, e)
      if (plan.kind === 'flight') {
        // Choose: T rides the flying disc: its offset from the disc goes from what it is in the shot that leaves to
        // what it is in the one that comes, so the disc lands as the lens does
        const disc = deck.records.find((r) => r.group.visible)?.group.position.toArray() ?? end
        first ??= disc
        t = add(disc, mix([a.t[0] - first[0], a.t[1] - first[1], a.t[2] - first[2]], [b.t[0] - end[0], b.t[1] - end[1], b.t[2] - end[2]], e), 1)
      }
      whip = k < 1 ? { ...b, c: mix(a.c, b.c, e), t, up: mix(a.up ?? [0, 1, 0], b.up ?? [0, 1, 0], e), fov: a.fov + (b.fov - a.fov) * e } : null
      layout(k < 1)
    } })
    clips.push({ at: plan.ms, dur: 0, group: 'cut', run: endCut })
    timeline.add(performance.now(), clips)
    syncBusy()
    schedule()
  }

  layout()
  schedule()

  return {
    setState(next, opts) {
      state = next
      vinyl.setRecord(next.record, !!opts?.instant || !ready)
    },
    /**
     * Direction 02 §3, amendment 01 §A3, ink look: take the lens to a shot by camera travel (`cutFor`). `instant`
     * (a skip), reduced motion, or a scene not yet printed: whatever is in flight lands and the shot is cut to at once.
     */
    setShot(next, opts) {
      if (!look || !isShot(next)) return
      if (opts?.instant || reduced || !ready) {
        const landed = land()
        if (next !== shot || trial || landed) {
          shot = next
          trial = null
          applyBand()
          if (layout()) print() // synchronous, as `resize` is: the next frame read is the new shot
        }
        syncBusy()
        repoint = false
        point()
        return
      }
      if (next === shot && !trial) return
      land('cut') // `busy` is not reported between the two: the arm's step and the cut it leads into are one span
      startCut(next)
    },
    /** Direction 02 §5, ink look: 0..4 stands the arm over that band (in three steps, §4) and lights it flat jade; null parks the arm. */
    setBand(next) {
      const to = next !== null && next >= 0 && next < BANDS.length ? Math.floor(next) : null
      if (!look || to === band) return
      band = to
      bar = [0, 1]
      stepArm(true)
    },
    /** Direction 02 §5 bars, ink look: per bar the stylus steps 14/n mm inward across its band. */
    setBar(at, of, opts) {
      const n = Math.max(1, Math.floor(of) || 1)
      const k = Math.min(n - 1, Math.max(0, Math.floor(at) || 0))
      if (!look || (k === bar[0] && n === bar[1])) return
      bar = [k, n]
      if (band === null) return
      if (!opts?.instant) return stepArm(false)
      // a correction (the lettering has counted its bars), not a move: the arm is stood there
      timeline.drop('arm')
      applyBand()
      syncBusy()
      invalidate(true)
    },
    /** Direction 02 §4 Arrive, ink look: the scene is `busy` for the opening's length (2.0 s on MAIN); its device comes with amendment 01 §A3. */
    arrive() {
      if (!look || reduced || timeline.active('cut')) return
      timeline.add(performance.now(), [{ at: shot === 'MAIN' ? ARRIVE_MS : ARRIVE_SHORT, dur: 0, group: 'cut', run: () => {} }])
      syncBusy()
      schedule()
    },
    busy: () => busy,
    /** Direction 02 §5, ink look: a sleeve not yet pressed shakes sideways, six half-swings in 240 ms. */
    shake(index) {
      const s = crate.sleeves[index]
      if (!look || !s || reduced) return
      const home = vinyl.target(index)
      const run = (k: number) => s.setPose({ lift: home.lift, x: home.x + (k >= 1 ? 0 : SHAKE.mm * (Math.floor(k * 6) % 2 ? 1 : -1)) })
      timeline.add(performance.now(), [{ at: 0, dur: SHAKE.ms, key: `lift-${index}`, group: 'fx', cast: true, run }])
      schedule()
    },
    setHover(target, index) {
      hover = { target, index }
      applyHover()
    },
    setFan(on) {
      vinyl.setFan(on, !ready)
      point()
    },
    setHighlight(index) {
      vinyl.setHighlight(index)
      applyHover()
    },
    setLamp(on) {
      if (on === lampOn) return
      lampOn = on
      let flipped = false
      const flip = () => {
        if (flipped) return
        flipped = true
        passes.setLamp(on)
        lamp.setLit(on)
        invalidate()
      }
      if (reduced || !ready) return flip()
      // the bead dips 12 mm and comes back; the plate changes at the bottom of the pull
      const run = (k: number) => {
        lamp.chain.position.y = lamp.chainY - (k < 1 ? BEAD.mm * Math.sin(Math.PI * k) : 0)
        if (k >= 0.5) flip()
      }
      timeline.add(performance.now(), [{ at: 0, dur: BEAD.ms, key: 'bead', group: 'fx', run }])
      schedule()
    },
    reprint() {
      upload()
      invalidate()
    },
    carriage(step) {
      // Alternating crossings from the park at the right end, about one per four steps, in two legs that each
      // end parked: the head's H steps (the entry's name: four crossings, §A5) and the rest of a feed
      // (D - H steps, D = H + F + 11: four more). So the last step of either run is the park, and
      // `carriage(0)` after it moves nothing. Each crossing turns on a whole step.
      const { H, F } = strip.rows
      const s = Math.max(0, Math.floor(step))
      const [from, n] = s <= H ? [0, H] : [H, F + 11]
      let k = 0
      for (let j = 0; j < 4; j++) {
        const [a, b] = [Math.round((j * n) / 4), Math.round(((j + 1) * n) / 4)]
        if (s - from <= a || s - from > b) continue
        const along = (s - from - a) / (b - a)
        k = j % 2 ? 1 - along : along
      }
      carriageAt(k)
    },
    carriageAt,
    resize(widthPx, leftPx) {
      const next = { width: widthPx, left: leftPx ?? -1 }
      const same = next.width === sheet.width && next.left === sheet.left
      if (same && canvas.clientWidth === size.w && canvas.clientHeight === size.h && window.devicePixelRatio === size.dpr) return
      sheet = next
      if (layout()) print() // synchronous: resizing the buffer clears it
    },
    anchors,
    info,
    /** Ink look, measurement only: stand the lens at another C and T (mm; and FOV, and up) in the current shot, until the next `setShot`. */
    tryPose(c, t, fov, up) {
      if (!look) return
      land('cut')
      trial = { ...shotPose(shot), c, t, ...(fov ? { fov } : {}), ...(up ? { up } : {}) }
      if (layout()) print()
    },
    /** Ink look, measurement only: the wall with or without its leaf shadows, at once. */
    leaves(on) {
      screen?.leaves(on)
      print()
    },
    /** Ink look, measurement only: print the desk-top mask (white), the glass wall's ('wall') or the bare field's ('field') instead of the picture, at once. */
    mask(on) {
      passes.setOnly(on)
      print()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      watcher.disconnect()
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onMove)
      canvas.removeEventListener('click', onClick)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      canvas.style.cursor = ''
      passes.dispose()
      crate.dispose()
      deck.dispose()
      screen?.dispose()
      printed?.dispose()
      kit.scene.traverse((o) => {
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        m.geometry.dispose()
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat.dispose()
      })
      renderer.dispose()
    },
  }
}
