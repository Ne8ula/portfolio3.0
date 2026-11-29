// Needle Drop: imperative WebGL scene. The ink room is the only construction path.
import * as THREE from 'three'

import type { AnchorBox, Anchors, FeedScene, FeedSceneOptions, FeedState, SceneObject, SceneTarget } from '@/components/feed/contract'

import { inkSwitch } from './bakeoff'
import { jadeSwitch } from './jade'
import { FOV_DEG, FRAME_U, PITCH_DEG, SHEET_U, YAW_DEG, add, cross, dot, unit } from './camera'
import { SHORE_SLOTS } from './shore'
import { ASK_FIELD } from './cast'
import type { V3 } from './camera'
import { PROJECTS } from '@/lib/projects/catalog'
import { dealGap, sleeveStagger, FAN_CAPACITY, type FanVariant } from './record-layout'
import { buildCrate, SLEEVE, UP, face } from './crate'
import type { SleevePose } from './crate'
import { BANDS, armYaw, buildDeck, PLATTER, RECORD } from './deck'
import { buildDesk, FLOOR_Y, TABLE, TOP_Y, VALVES } from './desk'
import { CULMS, GROVES, SHORT, SHORT_TONE, TWIGS } from './bamboo'
import { CARD_MS, CART, CART_MS, buildCard } from './card'
import type { CartRest } from './card'
import { createDevices } from './devices'
import { INK_DARK, INK_LIGHT, RIM, rgb } from './inks'
import type { InkTheme, Rgb } from './inks'
import { harvest, pristine } from './tone'
import type { Tone } from './tone'
import { WIRE, createWire } from './wire'
import { createKit } from './kit'
import { FIGURE, GOURD, buildGourd } from './gourd'
import { buildLamps } from './lamps'
import { LANTERN, SWAY, buildLantern } from './lantern'
import { GROUP_AT, bonesOf } from './lines'
import type { Bone, Chain } from './lines'
import { STEP_MS, createMarks } from './marks'
import type { Fx, P2 } from './marks'
import { bezier, createTimeline, easeInOut, easeOut } from './motion'
import type { Clip } from './motion'
import { createPasses, FLOOR_WASH, KEY_WALL } from './passes'
import { pickSleeve } from './pick'
import { BLUR, PANEL, SPRIG_AT, WALL, buildScreen } from './screen'
import { ASK_VIEW, BLOCK, CRATE_VIEW, NAME_CLEAR, P, PLATES, RAIN_POSES, TEA_POSE, VIEW_MS, ZONES, askPose, contactPose, cratePose, cutFor, fitPose, isShot, shotPose, zoneOf } from './shots'
import type { Shot, ShotName, Zone } from './shots'
import { SINGLE } from './single'
import { FAR_LAMPS, LANTERN_NIGHT, SCREEN } from './light'
import type { buildSingle } from './single'
import { buildSleeveTurn } from './sleeve-turn'
import { SS } from './shaders'
import { COVER_BOX, coverBoxAt, discBoxAt } from './cover-box'
import { SLEEVE_VIEW, buildSleeveView } from './sleeve-view'
import { buildTea } from './tea'
import { TEA_VIEW, buildTeaView } from './tea-view'
import { buildTeaReading, readingFaces, readingPose, type ReadingLayer } from './tea-reading'
import { DRAW, DRAW_MS, FAN, LIFT, RING, TURN, createVinyl } from './vinyl'
import { createWeather, hull, inHull, weatherClock } from './weather'
import type { Box, WeatherView } from './weather'

/** Internal knobs (harness and comparisons only); the product uses the defaults. */
export type FeedSceneDebug = { yawDeg?: number; pitchDeg?: number; fovDeg?: number; foldYU?: number; fanVariant?: FanVariant }
export type FeedSceneWithInfo = FeedScene & {
  info(): Record<string, unknown>
  /** Direction 04 §4, captures only: hold the lantern at an angle on its hook, degrees (null: it sways again). */
  holdLantern?(deg: number | null): void
  /** Direction 04 amendment 04 §6, captures only: hold the figure's lazy clock at `sec` seconds into the hold (null: it runs again). */
  holdFigure?(sec: number | null): void
  /** captures: the figure's thrown light held at a level, 0..1 (null: as it stands) */
  holdFigureLight?(level: number | null): void
  /** amendment 09 §6, captures: the focus pass held at a strength (0: off; null: its own) */
  holdFocus?(level: number | null): void
  /** captures (r27 run 5): the card's mesh held on the DOM card's box as it stands the frame before the handoff (false: hidden again) */
  holdCard?(on: boolean): void
  holdCartRung?(rung: number, keys?: number): void
  /** amendment 11 section 2, captures: the pips drawn or not (a reader is asked which key is down without them) */
  holdCartPips?(on: boolean): void
  /** amendment 11 section 1, captures: the rest pose held at other numbers (null: its own), printed at once */
  holdCartPose?(at: Partial<CartRest> | null): void
  /** amendment 11 section 3's Fallback, captures: the lantern's level held at a value (until a view changes it), printed at once */
  holdLampLevel?(level: number): void
  cartProbes?(): Record<string, { x: number; y: number }[]>
  /** the cartridge's plates (run 21): per key the corners of what a press changes and of its pip, CSS px of the canvas */
  cartClips?(): Record<string, { x: number; y: number }[]>
  /** capture tooling (amendment 05 §4): one byte a pixel, 1 where the part drawn there is one of `ids` */
  idMask?(ids: number[], any?: boolean, share?: boolean): { w: number; h: number; data: Uint8Array }
  /** captures (the cartridge's plates): the shade it lays on the plinth drawn or not, printed at once */
  holdCartShade?(on: boolean): void
  mirror?(on: boolean): void
  /** run 8, the plates (make-plate.cjs): the ground returns to bed toward the frame's foot and sides: the foot's hold and ramp, the sides' hold and ramp, CSS px (null: none), at once */
  edge?(v: [number, number, number, number] | null): void
  /** R43, captures: the theme that stands, how far the other is made ready (7: ready; -1: none can be made), its first frame (`used`: 0 not drawn, 1 the GPU not yet through it, 2 done), the change in flight, the table's counts */
  themeInfo?(): { theme: 'dark' | 'light'; prep: number; used: number; change: { to: 'dark' | 'light'; shown: boolean } | null; table: Record<string, number> | null; kit: { meshes: number; calls: number } }
  mask?(on: boolean | 'wall' | 'field' | 'slab' | 'slab-lit' | 'pool' | 'shadow' | 'room' | 'parts' | 'runout' | 'line' | 'strokes' | 'bone' | 'wash' | 'fibre' | 'bamboo' | 'mirror' | 'marks' | 'awning-out'): void
  tryPose?(c: V3, t: V3, fov?: number, up?: V3): void
  leaves?(on: boolean): void
  /** Ink look, the harness's `?fx=0` and the Reach measure: draw the marks of the devices (true) or not, at once. */
  fx?(on: boolean): void
  /** amendment 08 §3: hold MAIN at frame 0 of the opening (the plates) */
  frame0?(on: boolean): void
  /** Ink look, capture only: stand the roof at `ms` of its 4.8 s arrival, whatever the weather (null: as the weather has it). */
  roofAt?(ms: number | null, back?: boolean): void
  /** Ink look, pose fitting only: `info().boxes` with the lens stood at another pose (as `tryPose`), nothing printed. */
  boxesAt?(c: V3, t: V3, fov?: number, up?: V3): Record<string, unknown>
}

/** Direction 02 §2, ink look only: where the deck and the crate stand on the tea table, mm from where the print look builds them. */
// direction 04 §3: the crate stands on the table's left end (it stood on the floor, 300 mm lower)
const PLACE = { deck: [30, 120] as const, crate: [45, 0, 110] as const }
/** Ink look: the lens's planes, mm. The 壹 shot stands close over the record; the glass wall runs to x +-9000. */
const LENS = { near: 30, far: 30000 }
/** amendment 09 section 8 "Back": how far before the lens the dealt sleeves land, mm */
const DEAL_MM = 120
/** amendment 09 section 8 "Handover": how long the flat record form takes to become the lit stone after the first beat's hold, ms (200 to 400 ruled) */
const HANDOVER_MS = 300
/**
 * Amendment 01 §A2: a lens looking down more steeply than this (the sine of its pitch) stands above the lantern,
 * which hangs over the deck and would cover the plinth it has to show whole. Round 3b, fix 3: the lantern's rod swings
 * a quarter turn clear of the deck for such a shot (DECK, ASK, 叁), in four steps at the start of the travel.
 */
const STEEP = 0.9
/** §A3 sleeve riffle: a sleeve tips this far forward, rad (33 mm at its top: short of the sleeve before it). */
const TIP = (6 * Math.PI) / 180
/** amendment 05 §1, §3, a record change in the sleeve view, ms: the arm parks; the cover is shut and the sleeve home in the crate (its disc is slid into it from 584) */
const CHANGE = { park: 200, home: 580 }
/** Amendment 07 §4 Arrive (direction 03 §4's order): the wall's core comes on whole at 1.1 s, its flanks at 1.4 s, the steam is drawn last, ms. */
const ARRIVE = { core: 1100, flank: 1400, steam: 1500, arm: 1750 }
/** Direction 02 §5: the pointer keeps its band until it is this far past the band's edge, mm. */
const BAND_HYSTERESIS = 2
/** Direction 02 §4 arm cursor: three steps in 0.12 s. §5 bars: a band's 14 mm between its grooves. */
const ARM = { ms: 120, band: 14 }
/** The stylus tip stands 2.5 mm over the record; in a track it rests on it (the arm tips this far, rad). */
const DIP = Math.asin(2.5 / 225)
/** Round 5: the lantern's light reaches this far from its axis on what stands under it, mm (the full step to 0.6 of it). */
const POOL = 300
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
/** amendment 03 §1: the lens's yaw about the player per part, degrees; and how long it takes to a new stop, ms */
const ARC_DEG = 1.5
const ARC_MS = 420
const dot3 = (p: V3, q: V3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
const unit3 = (p: V3): V3 => { const n = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / n, p[1] / n, p[2] / n] }

/** The platter alone is re-printed about 12 times a second. */
const SPIN_MS = 1000 / 12
/** §A7: the bead's dip. */
const BEAD = { mm: 12, ms: 120 }

/** the cartridge's lean at rest, degrees (CART_REST) */
const CART_LEAN = 32
const finish = <T,>(run: Generator<undefined, T, undefined>): T => { let r = run.next(); while (!r.done) r = run.next(); return r.value }
/**
 * R43: the table and what stands on it, built by one kit in one order: the scene's own, and once more by a second kit for the other theme's palette
 * (tone.ts reads that kit and drops it). It stops between builders (`yield`): the scene runs it through at once, the second kit a builder an idle turn.
 * `blank`: the second kit's covers are not painted here (crate.ts `warm`: one a turn).
 */
function* tableParts(kit: ReturnType<typeof createKit>, catalogue: NonNullable<FeedSceneOptions['catalogue']>, anisotropy: number, fanVariant?: FanVariant, blank = false) {
  const desk = buildDesk(kit)
  yield
  kit.rim.value = RIM.wash
  const lantern = buildLantern(kit)
  // the steam ribbons face the MAIN lens (about 30 degrees to the left of the desk's front)
  const teaIds: [number, number] = [kit.peekId(), 0]
  const tea = buildTea(kit, -30, lantern.centre()) as ReturnType<typeof buildTea> | null
  teaIds[1] = kit.peekId() - 1
  yield
  // direction 03 §2: the jade single, in its cradle on the slab between the deck and the tea tray
  const singleIds: [number, number] = [kit.peekId(), 0]
  const gourd = buildGourd(kit)
  singleIds[1] = kit.peekId() - 1
  yield
  kit.rim.value = 0
  kit.wash.value = 1 // amendment 04 §4: the wall's reflection on the floor is a wash (the wall itself is loose by its family)
  const screen = buildScreen(kit) as ReturnType<typeof buildScreen> | null
  kit.wash.value = 0
  yield
  const deckIds: [number, number] = [kit.peekId(), 0]
  kit.rim.value = RIM.wash
  const deck = buildDeck(kit, PLACE.deck[0], PLACE.deck[1], catalogue)
  deckIds[1] = kit.peekId() - 1
  yield
  const crateIds: [number, number] = [kit.peekId(), 0]
  const [crateX, crateY, crateZ] = PLACE.crate
  const crate = buildCrate(kit, anisotropy, crateX, crateY, crateZ, catalogue, fanVariant, blank)
  kit.rim.value = 0
  crateIds[1] = kit.peekId() - 1
  yield
  // direction 04 amendment 03 §5: the three real culms, in the pool between the glass and the table, right of the table's end
  // (r26, the owner's direction 13, point 9: the three real stems at the table's right end are not built: "the scene feels too busy especially when its raining". The wall's shadows stay. stems.ts is kept, unused.)
  // direction 04 amendment 01 §2: the tea warmer and the pilot lamp (the valves are the table's own)
  const lampId = kit.peekId() // the warmer's; the pilot's is the next
  const lamps = tea ? buildLamps(kit, { tray: tea.tray, pot: tea.pot, plinth: deck.box, plinthTop: PLATTER.top - PLATTER.h }) : null
  return { desk, lantern, tea, gourd, screen, deck, crate, lamps, teaIds, singleIds, deckIds, crateIds, lampId }
}
/** R43: the rigs that stand before the lens (the turned sleeve, the sleeve view, the cartridge, the tea view's round), after the table, in this order */
function rigParts(kit: ReturnType<typeof createKit>, table: { crate: ReturnType<typeof buildCrate>; gourd: ReturnType<typeof buildGourd>; tea: ReturnType<typeof buildTea> | null }, camera: THREE.PerspectiveCamera, redraw: () => void, need: () => number) {
  const sleeveTurn = buildSleeveTurn(kit, table.crate, camera)
  // amendment 03 §1: the sleeve view's rig (the sleeve and its insert at the lens)
  const sleeveView = buildSleeveView(kit, table.crate, camera, redraw, need)
  // amendment 04: the contact card (in the gourd's slot; out of it for a hover; across the room to the DOM card's box)
  const card = buildCard(kit, camera, table.gourd.slot, CART_LEAN)
  // amendment 03 §2: the tea view's round (the cup from above, at the lens); `grow` 0 the cup's own tea .. 1 at rest
  const teaView = buildTeaView(kit, camera, { r: table.tea?.built.cupR ?? 46.5, h: table.tea?.built.cupH ?? 56.2 }, shotPose('MAIN').fov)
  return { sleeveTurn, sleeveView, card, teaView }
}

/** `again`: built anew over a canvas that already shows a scene (createFeedScene `rebuild`): its first frame is printed at once (`print`) */
function buildFeedScene(canvas: HTMLCanvasElement, options: FeedSceneOptions, debug: FeedSceneDebug = {}, again = false): FeedSceneWithInfo {
  const catalogue = options.catalogue ?? PROJECTS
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
  renderer.info.autoReset = false // reset once per printed frame (`print`), so `info().calls` counts every pass

  const gl = renderer.getContext()
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const rendererString: string = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'no debug ext'

  const yawDeg = debug.yawDeg ?? YAW_DEG
  const pitchDeg = debug.pitchDeg ?? PITCH_DEG
  const fovDeg = debug.fovDeg ?? FOV_DEG
  const reduced = options.reducedMotion

  const look = {
    theme: options.look?.theme ?? 'dark',
    pal: { ...(options.look?.theme === 'light' ? INK_LIGHT : INK_DARK) }, // (R43: its own copy: a change of theme writes the other theme's tokens into it)
    han: options.look?.hanFont,
    sans: getComputedStyle(canvas).getPropertyValue('--font-sans').trim() || 'sans-serif',
    grain: options.look?.grain,
    lantern: options.look?.lantern,
    ink: inkSwitch(options.look?.ink),
    jade: jadeSwitch(options.look?.jade),
  }

  // D03a G3: silhouettes use the neutral brush rim, not a second warm contour.
  const kit = createKit(look)
  const camera = new THREE.PerspectiveCamera(fovDeg, 1, LENS.near, LENS.far)
  camera.rotation.order = 'YXZ'
  // (r27 run 3, the cold visit: the passes are made before anything is built, so the print pass's link, 1.9 s in a new profile, runs beside the whole
  // build: it began 250 ms late, after the covers were painted and the wall's layers baked)
  const passes = createPasses(renderer, kit.scene, camera, look, kit.uMir)
  const { desk, lantern, tea, gourd, screen, deck, crate, lamps, teaIds, singleIds, deckIds, crateIds, lampId } = finish(tableParts(kit, catalogue, renderer.capabilities.getMaxAnisotropy(), debug.fanVariant))
  const lamp = lantern
  // direction 04 §8: the 问 gourd stands in the single's place; the single is not built (its module is left unreferenced)
  const single = null as ReturnType<typeof buildSingle> | null
  const singleHome = gourd.box
  // what the plate box frames: the desk and what stands on it at rest, as each part's own box (world corners)
  const plateCorners: THREE.Vector3[] = []
  const pickable: THREE.Mesh[] = []
  /** amendment 07 §1: the parts the one ink is laid on (kit.ts `brush`) */
  const brushed: THREE.Mesh[] = []
  /**
   * Direction 04 amendment 01 §6 Neighbours, §11: the table's other things, each as the meshes it is drawn from. In a frame
   * that closes on the crate or on the disc a neighbour is whole or not drawn (`layout`); its light still falls.
   */
  const neighbours = { deck: [] as THREE.Mesh[], gourd: [] as THREE.Mesh[], tea: [] as THREE.Mesh[] }
  kit.scene.updateMatrixWorld(true)
  kit.scene.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const mid = Math.abs(m.userData.id as number)
    if (m.userData.object === 'deck' || mid === lampId + 1) neighbours.deck.push(m)
    else if (m.userData.object === 'gourd') neighbours.gourd.push(m)
    else if ((mid >= teaIds[0] && mid <= teaIds[1]) || mid === lampId) { neighbours.tea.push(m); if ((m.userData.id as number) > 0 && mid !== lampId) m.userData.object = 'tea' } // (amendment 03 §2: kettle, cup and tray are one target)
    if (m.userData.object) pickable.push(m)
    if (m.userData.brush) brushed.push(m)
    if ((m.userData.id as number) < 0 || !m.parent?.visible || !m.visible) return
    m.geometry.computeBoundingBox()
    const { min, max } = m.geometry.boundingBox!
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) plateCorners.push(new THREE.Vector3(x, y, z).applyMatrix4(m.matrixWorld))
  })

  const { sleeveTurn, sleeveView, card, teaView } = rigParts(kit, { crate, gourd, tea }, camera, () => invalidate(), () => SLEEVE_VIEW.side * size.u * size.dpr)
  let coverTarget: AnchorBox | null = null
  // amendment 03 §1: the sleeve view's rig (the sleeve and its insert at the lens)
  /** how they stand: `fly` 0 in the crate .. 1 at the lens; `open` 0 the insert inside .. 2 at rest over the cover (sleeve-view.ts `place`) */
  /** amendment 05 §1: `theta` the cover's angle on its spine, degrees; `back` the gatefold's draw back, mm; `home` the cover rests open with the page in its box */
  const sv = { fly: 0, theta: 0, back: 0, home: false }
  /** amendment 05 §3: the arm stays parked until the disc is down: a band set meanwhile is taken up by the arm's own clip */
  let armHold = false
  /** the sleeve that is out of the crate (at the lens, or on its way): its place in the row is not drawn */
  let sleeveOut: number | null = null
  /** the lens's turn about the player, degrees: one stop a part (-3 .. 3) */
  let arc = 0
  gourd.still(reduced)
  // amendment 04: the contact card (in the gourd's slot; out of it for a hover; across the room to the DOM card's box)
  /**
   * Amendment 11 section 1 (owner direction 15), where the cartridge stands at rest on the new road: one spot in the world at every width. Not where the
   * amendment puts it: the table before the plinth is 60 mm deep (the plinth's near face stands at z 210, the table's edge at 270) and lies under the
   * frame's foot in CONTACT but for a corner at its right, where anything standing covers the gourd. The ladder's third rung, "a strut of its own behind
   * it with the heel moved": its heel stands on the player's plinth, along its near edge and before the disc, leaned back on its strut over the disc's
   * near edge (4 mm clear of it), turned and leaned as far as the limits go (the most of the lantern: `cartridge().light`).
   */
  // (x 90: its right foot stands 10 mm clear of the plinth's pilot lamp; yaw 7: 26 degrees as seen, the limit)
  const CART_REST: CartRest = { x: 90, y: PLATTER.top - PLATTER.h, z: 185, yaw: 7, lean: CART_LEAN, wide: 250, lift: 18 }
  /** captures: the rest pose held at other numbers (null: its own) */
  let restHeld: Partial<CartRest> | null = null
  const restNow = (): CartRest => ({ ...CART_REST, ...restHeld })
  /** `out`: its grip edge out of the slot, mm; `fly`: 0 in the slot .. 1 on the DOM card's box */
  const cd = { out: 0, fly: 0 }
  let contact = false
  /** the shot contact was opened from, the DOM card's box (CSS px of the canvas), and whether the mesh has been handed over */
  let contactFrom: ShotName = 'MAIN'
  let cardBox: AnchorBox | null = null
  let handed = false
  /**
   * Amendment 10 (owner direction 15): `stay`: the cartridge is a scene object from the slot to rest and back (`setContact` called without `card`): the scene
   * owns its rest pose and never hides it. Else the road as built: it flies to the stage's box, flat on, and is hidden at the handoff.
   */
  let stay = false
  /** amendment 11 section 4's Fallback rung the paper stands on, a face, by the script's numbers (b9-scene/tools/cart17.cjs): 0 lit, 1 its flat token */
  // (run 17, V16 by night: lit on the printed card the worst px under ink stood 3.2:1 on the label and 3.5 to 5.2:1 on the legends, 7 asked, with the turn and the
  // lean at their limits; with the lantern's level at 1.00, the ladder's next step, 3.9 to 7.3:1: both classes take rung 1 by night, and the lantern stays at 0.70)
  const cartRungs = () => (look?.theme === 'light' ? { label: 0, keys: 0 } : { label: 1, keys: 1 })
  /** R43: the rung the paper was last stood on by the theme (`setContact`): a change of theme stands it again */
  let rungLaid = false
  const layRung = () => { rungLaid = true; if (stay) card.rung(cartRungs().label, cartRungs().keys); else card.rung(look?.theme === 'dark' ? 2 : 1) }
  /** the box round its face's four corners on the frame (the new road), or the stage's box (the road as built) */
  const restBox = (): AnchorBox | null => {
    if (!stay) return cardBox
    const q = card.corners().map((p) => toCss(...p))
    return { left: Math.min(...q.map((c) => c.x)), top: Math.min(...q.map((c) => c.y)), right: Math.max(...q.map((c) => c.x)), bottom: Math.max(...q.map((c) => c.y)) }
  }
  const layCard = () => (stay ? card.stand(cd.out, cd.fly, restNow()) : card.place(cd.out, cd.fly, cardBox, size.w, size.h))
  // amendment 03 §2: the tea view's round (the cup from above, at the lens); `grow` 0 the cup's own tea .. 1 at rest
  const tv = { grow: 0 }
  let tea2 = false
  /**
   * R43: the reading in both themes. Its tones are built into it (tea-reading.ts: a small scene of its own on the pot's group, the same programs in either
   * theme), so it is made once a theme and both are told the same things: a passage in flight stands in both. The one of the theme that stands is drawn;
   * the other is made in an idle turn (`twin`), as this one stands.
   */
  const readingPair = (potGroup: THREE.Group) => {
    const made: Partial<Record<InkTheme, ReturnType<typeof buildTeaReading>>> = { [look.theme]: buildTeaReading(look.theme === 'dark', potGroup, look.han, () => invalidate()) }
    let layer: ReadingLayer = 3
    let fill: number | null = null
    const all = () => Object.values(made)
    return {
      level(f: number) { fill = f; for (const r of all()) r.level(f) },
      settle(l: ReadingLayer) { layer = l; for (const r of all()) r.settle(l) },
      /** R44: the flight from one passage to another (3: the pile), in both themes (tea-reading.ts `flight`): how long it is, and the reading `k` of the way through it */
      flight(from: ReadingLayer, to: ReadingLayer) { layer = to; const flights = all().map((r) => r.flight(from, to)); return { ms: flights[0].ms, move(k: number) { layer = k <= 0 ? from : to; for (const f of flights) f.move(k) } } },
      /** R44: the settled passage's landings, mm in the room (none in flight or on the pile) */
      landings() { return made[look.theme]?.landings() ?? [] },
      draw(r: THREE.WebGLRenderer, c: THREE.PerspectiveCamera) { made[look.theme]?.draw(r, c) },
      /** the words of the theme that stands, over a change of theme's drawing (tea-reading.ts `letters`) */
      letters(r: THREE.WebGLRenderer, c: THREE.PerspectiveCamera, tone: Rgb, deep: boolean, cover: number) { made[look.theme]?.letters(r, c, tone, deep, cover) },
      twin() { for (const t of ['dark', 'light'] as const) if (!made[t]) { const r = (made[t] = buildTeaReading(t === 'dark', potGroup, look.han, () => invalidate())); r.settle(layer); if (fill !== null) r.level(fill) } },
      retone() { this.twin() },
      /** only one theme's is made yet (the idle turns make the other: `idle`) */
      get lone() { return !made.dark || !made.light },
      dispose() { for (const r of all()) r.dispose() },
      get moving() { return !!made[look.theme]?.moving },
    }
  }
  let reading: ReturnType<typeof readingPair> | null = null
  /** R44: the settled passage's landings on the frame (`tea().landings`): the box round each landing's ink and its x-height, CSS px of the canvas; none in flight, on the pile or off the reading's road */
  const teaLandings = () => (shot === 'TEA' && tea2 && reading && !whip ? reading.landings() : []).map((l) => {
    const [q, t] = [l.corners.map((p) => toCss(...p)), l.tall.map((p) => toCss(...p))]
    const [x, y] = [Math.min(...q.map((c) => c.x)), Math.min(...q.map((c) => c.y))]
    return { key: l.key, lines: l.lines, box: [x, y, Math.max(...q.map((c) => c.x)) - x, Math.max(...q.map((c) => c.y)) - y] as [number, number, number, number], xHeight: Math.hypot(t[0].x - t[1].x, t[0].y - t[1].y) }
  })
  /** R44 (amendment 16 section 4): the reading's faces, asked of the document as the scene is made; the desk is not said ready before they are proved (or four seconds have gone) */
  const teaFaces = readingFaces(options.look?.hanFont)
  const fillTea = (tip: number, fill: number) => {
    if (tea2) { tea?.noDisc(); reading?.level(fill) }
    else tea?.pour(tip, fill)
  }
  // amendment 09 §2: the tea in the lens cup: its layer (0 壹 .. 3 肆 the empty cup), the panes of tea left (3 poured; a fraction while the level falls), the
  // tip's slide, the tide line's radius (u), and when the next words may be shown (ms on the page's clock)
  const teaL = { layer: 0 as 0 | 1 | 2 | 3, panes: 3, slide: 0, tide: 0, wordsAt: 0 }
  // (run 24: on the tile's road the level is the tray cup's own: a pane a third of the pour)
  const setTea = (panes: number, slide = 0, tide = 0) => { Object.assign(teaL, { panes, slide, tide }); teaView.level(panes, slide, tide); if (tea2 && shot === 'TEA') fillTea(0, panes / 3) }
  let teaQuiet = false
  /** amendment 06 §3: from this much of its lift on, the cup covers what stands under it */
  /** run 4: from this share of the lift a round opens from the cup's lip over the player and the crate (to WIPE_TO lip radii as it lands): they go under the cup, not in one frame */
  /** run 5: it opens from WIPE_FROM of the lift and has passed over all of them by WIPE_BY (1,085 ms of the opening): from then to the landing nothing of the
   * player or the crate shows beside the cup (it reached 2.7 lip radii only as the cup landed, and a corner of the plinth with its pilot lamp stood out until then) */
  const WIPE_BY = 0.55
  /** what the round is passing over, or has: its ink stroke goes with it (run 5: the plinth's stayed on the bare top until the cup landed) */
  let wiping = { deck: false, crate: false }
  let teaTick = -1
  /** the leader's DOM end, CSS px of the canvas (`setLeader`) */
  let leaderFrom: { x: number; y: number } | null = null
  let ringStep = -1
  const AFLOAT = [[desk.boxes!.supportL.min[0] - 560, desk.boxes!.slab.max[2] - 120, 0.5], [desk.boxes!.slab.max[0] + 120, desk.boxes!.slab.max[2] + 420, 2.3]]
  const configureSmallParts = () => {
    if (!lamps || !tea) return
    const K = GOURD.h / 216
    passes.setSmall({
      valves: VALVES,
      warmer: lamps.warmer,
      pilot: lamps.pilot,
      spec: [[(tea.pot.min[0] + tea.pot.max[0]) / 2, tea.pot.min[1] + 0.55 * (tea.pot.max[1] - tea.pot.min[1]), (tea.pot.min[2] + tea.pot.max[2]) / 2, (tea.pot.max[0] - tea.pot.min[0]) / 2 + 6], [GOURD.x, TOP_Y + 155 * K, GOURD.z, 40 * K]],
      // amendment 03 §5b (5): two fallen leaves afloat: 300 mm left of the near left sled, and off the table's right end (250 mm from the real stems): x, z, bearing
      // (run 4, §5b's Fallback: a third, before the table between the lantern's path and the right sled, with its still ring)
      // (amendment 07 §4: two, each 160u or more from every object's box in MAIN: off the table's left end toward the lens, and before its right end; the third and its ring are gone)
      leaves: tea2 ? [[1e6, 1e6, 0], [1e6, 1e6, 0]] : AFLOAT,
    })
  }
  configureSmallParts()
  passes.setOnly(false, desk.slabId)
  if (screen) passes.setFlat(...screen.ids)
  const timeline = createTimeline()

  let sheet = { width: 0, left: -1 }
  let size = { w: 0, h: 0, u: 1, dpr: 1 }
  let topInset = 0
  // Round 8: the stage's top inset is CSS px of a band sized in c (the chrome's unit), and c is not u off V16: divided by u it
  // moved every fitted pose by 2 to 17 mm at V21 (A01 E-5). A wide frame fits against round 6's band foot (128u, so 144u)
  // unless the band really stands lower than that in u.
  const safeTop = () => (narrow() ? Math.max(166, topInset / size.u + 16) : topInset / size.u + 16 > MAIN_TOP + 0.5 ? topInset / size.u + 16 : MAIN_TOP)
  /** MAIN's room beyond amendment 04 §3's edge clearances, u: what holds the object share at 20% of a 1920 x 1080 frame (measured from the `room` mask) */
  const MAIN_PAD = 28
  /** direction 04 §3: MAIN's side room, u: what stands the table top's near edge at 58 to 64% of a 1920u frame */
  const MAIN_SIDE = 368
  const MAIN_TOP = 144
  let pose: { pos: V3; d: number; f: number } | null = null
  let steamStep = -1
  /** the leaves' sway: its step (0..23) and when it was last taken (the weather sets its pace, §A5) */
  let driftStep = -1
  let driftAt = 0
  /** §A3 Arrive: the platter has not started yet */
  let still = false
  /** amendment 07 §4: the opening is in flight: the steam's shape stands until it ends */
  let arriving = false
  /** amendment 07 Hold: how much of the steam stroke this lens shows (1: whole) */
  let steamShare = 1
  /** full frames printed, for `info()`'s read-backs */
  let prints = 0
  /** amendment 09 §10: every draw to the canvas (a whole frame or the platter's rect), for `frames()`: "nothing rendered while nothing moves" is this standing still */
  let draws = 0
  /** amendment 09 §10: the water's clock, s: the swell travels in MAIN, CRATE and the sleeve view and is held at one phase in the tea view, ASK and CONTACT */
  const water = { t: 0, at: 0 }
  const waterClock = () => {
    const now = performance.now() / 1000
    if (shot !== 'TEA' && shot !== 'ASK' && shot !== 'CONTACT') water.t += Math.min(now - water.at, 0.25)
    water.at = now
    return water.t
  }
  /** the device last played, for `info().fx` */
  let device = { kind: 'none', back: false }
  /** round 5, `info().arrive`: when the first frame was printed (`ready`) and when `arrive()` was first called, ms */
  const stamps: { ready: number | null; arrive: number | null; linked?: number } = { ready: null, arrive: null }
  let frame = 0
  let last = 0
  let spun = 0
  let turns = 0
  const turn = () => ({ count: turns, phase: -deck.platter.rotation.y / (Math.PI * 2), angle: -deck.platter.rotation.y })
  let dirty = true
  let bake = true
  let disposed = false
  let ready = false
  /** run 8: when the scene was made: the first frame waits for the print programs this long at most without holding the page */
  const made = performance.now()
  let visible = true
  let lampOn = true
  let hover: { target: SceneTarget; index?: number } = { target: null }
  let pointer: { target: SceneTarget; index?: number } = { target: null }
  let state: FeedState = { view: 'desk', record: null }
  // ink look (direction 02 §3, §5): the shot the lens stands in, and the band under the stylus
  let shot: ShotName = 'MAIN'
  let band: number | null = null
  let ask = false, answering = false, answerProgress = 0
  let askOver: number | null = null
  let question: number | null = 0
  let blankBand: 'cut' | 'uncut' = 'uncut'
  const questionCount = () => askOver === null ? 5 : 3
  // The project questions draw on WHAT IT IS, THE WORK and OUTCOMES respectively.
  const playedBand = () => ask ? askOver === null || question === null ? null : [0, 2, 3][question] ?? null : band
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
  const frames = { cost: [] as number[], gap: [] as number[], change: { cost: [] as number[], gap: [] as number[] } }
  /** round 4b: how far the lens stands toward the shot's rain pose (weather.ts `fit`: 0 the shot's own, 1 the rain pose) */
  let fitK = 0
  const fits = new Map<string, Shot>()
  const memo = (key: string, make: () => Shot) => fits.get(key) ?? fits.set(key, make()).get(key)!
  const corners = (b: { min: V3; max: V3 }) => [b.min[0], b.max[0]].flatMap((x) => [b.min[1], b.max[1]].flatMap((y) => [b.min[2], b.max[2]].map((z): V3 => [x, y, z])))
  /** the desk and every object on it, as boxes at rest (mm): what a frame may not cut (direction 03 §3 "whole or absent") */
  const deckShot = (name: ShotName) => name === 'DECK'
  // direction 04 §3: MAIN and the plates hold the whole table; CRATE closes on its left end (crate and player); DECK holds
  // the player with gourd and tea whole (the crate is out); a track shot its own subject and the player
  const things = (name: ShotName = shot): { min: V3; max: V3 }[] => {
    // run 2: CRATE and DECK hold the whole table too. A frame that closes on one end cuts a neighbour at some width (the
    // gaps are 57 to 110 mm), and DECK's table end stood in frame with no crate on it. DECK's overhead lens draws no lantern.
    const whole = name === 'MAIN' || name === 'PLATE' || name === 'PLATE-P' || name === 'ASK' || name === 'CRATE' || name === 'DECK'
    const right = whole || name === 'T5'
    // CRATE: the room the highlighted sleeve takes when it lifts until its cover is whole (vinyl.ts `LIFT.whole`), from the row's back
    const steps = Math.min(catalogue.length, FAN_CAPACITY)
    const lift = name === 'CRATE' ? FAN.rise * Math.max(0, steps - 2) + LIFT.whole : 0
    return [
      ...(whole ? Object.values(desk.boxes ?? {}) : []),
      ...(whole ? [{ min: [crate.box.min[0], crate.box.min[1], crate.box.min[2] + lift * UP[2]], max: [crate.box.max[0] + (lift ? 28 * Math.max(0, steps - 1) : 0), crate.box.max[1] + lift * UP[1], crate.box.max[2]] }] : []),
      { min: [deck.box.min[0] - 12, deck.box.min[1], deck.box.min[2]], max: deck.box.max },
      ...(tea && right ? [tea.tray, tea.all, tea.cup, tea.steamBox] : []),
      ...(lantern && ((whole && name !== 'DECK') || name === 'T4' || name === 'T5') ? [lantern.all] : []),
      ...(right ? [singleHome] : []),
    ] as { min: V3; max: V3 }[]
  }
  /** the frame: its width in u, and the rows it adds under the 1080u line (a taller canvas only adds rows below) */
  const frameW = () => Math.round(size.w / size.u)
  const footRows = () => Math.round(size.h / size.u) - FRAME_U
  /** direction 03 units: the narrow layout (aspect under 25:18): the frame is 1500u across and taller than 1080u */
  const narrow = () => size.w * 18 < size.h * 25
  /**
   * R42 (briefs/r42-portrait-and-flecks.md, "leave an actual right shoreline lane wide enough for the widest label"): narrow MAIN's lane at the right shore, u.
   * The narrow frame is 1500u across and the stage's label is set in c (u there), so one lane serves every narrow size: nothing of the table, of what stands on
   * it or of a pillar where it crosses the lettering stands within `right` of the frame's right side (128 px at 768 wide, 171 at 1024: the widest label at
   * 40c with its inset). The room is taken at the left: dry, the table's left end may stand at `left` (it was L+488: the old text column, which holds no
   * lettering now); in rain a pillar keeps `gap` from the signature (48c was the least allowed; the bar's own words pinned it 272u off, by accident). Dry, the
   * rest is a draw-back along the lens's own axis (shots.ts fitPose). `laneK`: how much of it holds: all at 4:3 and narrower, none at 25:18, where the narrow
   * layout ends, eased between: nothing is added at that threshold, and a wide frame (1366 by 768) never asks.
   */
  const SHORE_LANE = { right: 250, left: 424, gap: 128 }
  const laneK = () => { const t = Math.min(1, Math.max(0, (25 / 18 - size.w / size.h) / (25 / 18 - 4 / 3))); return narrow() ? t * t * (3 - 2 * t) : 0 }
  /**
   * The pose a shot is drawn from in this frame, the weather apart (direction 03 §3). A wide frame: the shot's own, the
   * same mm at every width. The narrow layout: that pose drawn back along its own axis (and slid in the frame's plane:
   * the "lens offset") until the desk and every object stand whole between the two-row top band (150u) and the foot
   * band, 8u inside the sides and right of the text column (L+468, 16u let out) where they would enter it. The plates
   * (§9, §11): MAIN's view drawn back until the whole desk stands inside the plate's desk box.
   */
  // (R42: `lane` false: narrow MAIN as it stood before the shore's lane: the sleeve view is solved from that and keeps its place)
  const base = (name: ShotName, lane = true): Shot => {
    const a = shotPose(name)
    if (!look || !size.u) return a
    const [w, foot] = [frameW(), footRows()]
    // direction 04 §8: solved from the gourd's mouth (shots.ts `askPose`)
    if (name === 'ASK') return memo(`ASK|${w}`, () => askPose(a, gourd.mouth, FIGURE.h, w))
    // amendment 01 §6: square to the covers: solved from the front sleeve's cover as it stands in the open crate (shots.ts `cratePose`)
    if (name === 'CRATE') return memo(`CRATE|${w}`, () => {
      const p = (CRATE_VIEW.pitch * Math.PI) / 180
      const centre = add(add(crate.front, [0, Math.cos(p), -Math.sin(p)], RING.front + SLEEVE.size / 2), [0, Math.sin(p), Math.cos(p)], SLEEVE.thick / 2)
      return cratePose(a, centre, SLEEVE.size, w)
    })
    if (name === 'SLEEVE') return sleevePose(w)
    if (name === 'TEA') return teaPose(w)
    if (name === 'CONTACT') return memo(`CONTACT|${w}`, () => contactPose(base('MAIN'), gourd.slot.at, gourd.slot.n, GOURD.h, w))
    // CRATE must hold the tea side and mast too, not just the raised sleeve and player.
    const all = things(name).flatMap(corners)
    if (name === 'PLATE' || name === 'PLATE-P') {
      const k = PLATES[name]
      const points = all.map((p) => ({ p, m: w - (k.x[1] - 3) / size.u, left: (k.x[0] + 3) / size.u, top: (k.y[0] + 3) / size.u, bottom: 1080 - (k.y[1] - 3) / size.u }))
      for (let i = 0; i < 96; i++) {
        const angle = i * Math.PI / 48
        points.push({ p: [FLOOR_WASH[0] + FLOOR_WASH[2] * Math.cos(angle), FLOOR_Y, FLOOR_WASH[1] + FLOOR_WASH[3] * Math.sin(angle)], m: 8 / size.u, left: 8 / size.u, top: 8 / size.u, bottom: 1080 - (size.h - 8) / size.u })
      }
      return memo(`${name}|${w}|${foot}`, () => fitPose(a, points, w, FLOOR_Y + 60))
    }
    // Track lenses keep their direction, but their surrounding objects must also clear the band.
    if (isTrack(name) && topInset > 0) return memo(`${name}|stage|${w}|${foot}|${safeTop()}`, () => fitPose(a,
      all.map(p => ({ p, m: 48, left: narrow() ? 500 : 740, top: safeTop(), bottom: 100 - (narrow() ? foot : 0) })), narrow() ? w : 1920, FLOOR_Y + 60))
    if (isTrack(name)) {
      const subject = name === 'T2' ? deck.arm.children.flatMap(cornersOf)
        : name === 'T4' && lantern ? [...corners(lantern.glow), ...corners({ min: [-99, 649, -29], max: [19, 650, 89] })]
        : name === 'T5' && tea ? [tea.all, tea.cup, tea.steamBox].flatMap(corners)
        : narrow() ? [...deck.cartridge.flatMap(cornersOf), ...corners({ min: [-99, 649, -29], max: [19, 650, 89] })] : []
      return subject.length ? fitPose(a, subject.map(p => ({ p, m: 48, left: narrow() ? 500 : 740, top: safeTop(), bottom: 100 - (narrow() ? foot : 0) })), narrow() ? w : 1920, FLOOR_Y + 60) : a
    }
    // Fit against V16 once: wider canvases add field, never scale the furniture.
    const fw = narrow() ? w : 1920
    // Amendment 04 §3: MAIN pulls back until the objects cover 20% of the frame at most, none within 96u of the left,
    // right or bottom edge or 48u of the band, and none within 48u of the name block (L+48..408, to 240u under it).
    if (name === 'MAIN' && !narrow()) {
      // Amendment 08 §5: MAIN at rest has no band, and its pose does not change: the fit keeps the band's foot of round 6
      // (128u, so 144u here) whatever the stage's top inset is. (The inset is in c, the chrome's unit, not u: read here it
      // moved the pose by 2 to 17 mm at V21.)
      const [side, top, nameFoot] = [MAIN_SIDE, MAIN_TOP + 32 + MAIN_PAD, 320 + 48] // (direction 04: the name block ends 320u down; 48u under it)
      return memo('MAIN|field', () => fitPose(a,
        [...all.map((p) => ({ p, m: side, top, bottom: 96 + MAIN_PAD })), ...corners(crate.box).map((p) => ({ p, m: side, top: nameFoot, bottom: 96 + MAIN_PAD }))], fw, FLOOR_Y + 60))
    }
    // R42: narrow MAIN's lane at the right shore (SHORE_LANE): the right margin grows to it and the left gives its share
    const k = name === 'MAIN' && lane ? laneK() : 0
    const left = (deckShot(name) ? 690 : (narrow() ? 468 : 680) + 20) - (488 - SHORE_LANE.left) * k
    return memo(`${name}|base|${fw}|${safeTop()}|${narrow() ? foot : 0}|${k.toFixed(4)}`, () => fitPose(a,
      all.map((p) => ({ p, m: (deckShot(name) ? 56 : 48) + (SHORE_LANE.right - 48) * k, left, top: safeTop(), bottom: 88 - (narrow() ? foot : 0) })), fw, FLOOR_Y + 60))
  }
  /**
   * Amendment 03 §1, R's picture: MAIN's own lens (its height's share, pitch and field) dollied to 1.07 and trucked until
   * the crate's left edge stands 40u inside R (R starts at 960u); in a frame wide enough to hold MAIN's whole composition
   * right of that, the composition is centred in R. Then turned `arc` degrees about the player's plumb line.
   */
  const sleevePose = (w: number): Shot => {
    const m = memo(`SLEEVE|${w}`, () => {
      const a = base('MAIN', false)
      const fwd = unit3(add(a.t, a.c, -1))
      const right = unit3([-fwd[2], 0, fwd[0]])
      const d = Math.hypot(a.t[0] - a.c[0], a.t[1] - a.c[1], a.t[2] - a.c[2])
      const c = add(a.c, fwd, d * (1 - 1 / 1.07))
      const f = 540 / Math.tan((a.fov * Math.PI) / 360)
      const rel = (p: V3) => { const r = add(p, c, -1); return [r[0] * right[0] + r[2] * right[2], r[0] * fwd[0] + r[1] * fwd[1] + r[2] * fwd[2]] }
      // the crate's left edge at 1,000u: the least truck that holds every corner right of it
      let s = Math.min(...corners(crate.box).map(rel).map(([x, z]) => x - ((1000 - w / 2) * z) / f))
      const xs = things('MAIN').flatMap(corners).map(rel).map(([x, z]) => w / 2 + (f * (x - s)) / z)
      const [x0, x1] = [Math.min(...xs), Math.max(...xs)]
      if (x1 <= w - 64 && (960 + w) / 2 > (x0 + x1) / 2) s -= (((960 + w) / 2 - (x0 + x1) / 2) * (d / 1.07)) / f
      return { ...a, c: add(c, right, s), t: add(a.t, right, s), zone: zoneOf('SLEEVE'), rect: zoneOf('SLEEVE') }
    })
    if (!arc) return m
    const [co, si] = [Math.cos((arc * Math.PI) / 180), Math.sin((arc * Math.PI) / 180)]
    const turn = (p: V3): V3 => [P[0] + (p[0] - P[0]) * co + (p[2] - P[2]) * si, p[1], P[2] - (p[0] - P[0]) * si + (p[2] - P[2]) * co]
    return { ...m, c: turn(m.c), t: turn(m.t) }
  }
  /**
   * Amendment 06 §1: the tea view's lens, on top of the tea set (shots.ts `TEA_POSE`): solved from the kettle (its body
   * `kettle` u across fixes the height), then trucked in its own plane until the stretch from the lantern's post to the
   * table's right end is centred in what lies right of the cup (the end `end` u or more inside the frame), and what it
   * holds (the post's top to the sleds' feet) is centred between the bar and the frame's foot.
   */
  const teaPose = (w: number): Shot => tea2 ? { ...shotPose('TEA'), ...readingPose(teaL.layer, w) } : memo(`TEA|${w}`, () => {
    const a = base('MAIN')
    if (!tea || !desk.boxes) return a
    const p = (TEA_POSE.pitch * Math.PI) / 180
    const [fwd, right, up]: V3[] = [[0, -Math.sin(p), -Math.cos(p)], [1, 0, 0], [0, Math.cos(p), -Math.sin(p)]]
    const f = 540 / Math.tan((a.fov * Math.PI) / 360)
    const pot: V3 = [(tea.pot.min[0] + tea.pot.max[0]) / 2, tea.pot.min[1] + 30 * 1.55, (tea.pot.min[2] + tea.pot.max[2]) / 2]
    const slab = desk.boxes.slab
    const held = [...(lantern ? corners(lantern.all) : []), ...corners(gourd.box), ...corners(tea.tray), ...corners(tea.all), ...corners({ min: [slab.max[0] - 300, FLOOR_Y, slab.min[2]], max: slab.max })]
    const r0 = TEA_VIEW.at[0] + TEA_VIEW.r + 40
    // as near as holds it all: the kettle from `kettle[1]` u across down to `kettle[0]`
    let [c, dist]: [V3, number] = [pot, 1]
    for (let size = TEA_POSE.kettle[1]; size >= TEA_POSE.kettle[0]; size -= 5) {
      dist = (f * 2 * tea.built.potR) / size
      c = add(pot, fwd, -dist)
      let fits = false
      for (let i = 0; i < 8; i++) {
        const at = (q: V3) => { const r = add(q, c, -1); const z = dot3(r, fwd); return [w / 2 + (f * dot3(r, right)) / z, 540 - (f * dot3(r, up)) / z] }
        const post = lantern ? Math.min(...corners(lantern.all).map((q) => at(q)[0])) : r0
        const end = Math.max(...corners({ min: [slab.max[0] - 1, slab.min[1], slab.min[2]], max: slab.max }).map((q) => at(q)[0]))
        const ys = held.map((q) => at(q)[1])
        // (a shift of the lens moves a point on the frame by f / its depth: the kettle's depth is taken for all, and the loop closes the rest)
        const dx = Math.max((post + end) / 2 - (r0 + w) / 2, end - (w - TEA_POSE.end))
        const dy = (Math.min(...ys) + Math.max(...ys)) / 2 - (TEA_POSE.top + TEA_POSE.foot) / 2
        fits = Math.max(...ys) - Math.min(...ys) <= TEA_POSE.foot - TEA_POSE.top && post - dx >= r0 + 36
        c = add(add(c, right, (dx * dist) / f), up, (-dy * dist) / f)
      }
      if (fits) break
    }
    return { ...a, c, t: add(c, fwd, dist), zone: zoneOf('TEA'), rect: zoneOf('TEA') }
  })
  /**
   * Amendment 07 §2 (run 7): the tea view's far water, laid from the frame the lens comes to rest on (u from its left and top) onto the water: the
   * lantern's column of dashes behind its post (its far end 250u from the top), the crown's node 70u inside the right edge at 385u reaching left (under the wall's foot, which no line marks), a leaf
   * right of the lantern and one left of its post (each 150u or more from every object and from the lip).
   */
  type TeaWater = { path: [number, number]; crown: [number, number, number, number]; leaves: [number[], number[]] }
  const teaWaters = new Map<number, TeaWater>()
  const teaWater = (w: number): TeaWater => teaWaters.get(w) ?? teaWaters.set(w, (() => {
    const q = teaPose(w)
    const p = (TEA_POSE.pitch * Math.PI) / 180
    const [fwd, right, up]: V3[] = [[0, -Math.sin(p), -Math.cos(p)], [1, 0, 0], [0, Math.cos(p), -Math.sin(p)]]
    const f = 540 / Math.tan((q.fov * Math.PI) / 360)
    const on = (x: number, y: number): V3 => { const d = add(add(add([0, 0, 0], fwd, f), right, x - w / 2), up, 540 - y); return add(q.c, d, (FLOOR_Y - q.c[1]) / d[1]) }
    const r = add(lantern ? lantern.centre() : [0, 0, 0], q.c, -1)
    const [lx, ly] = [w / 2 + (f * dot3(r, right)) / dot3(r, fwd), 540 - (f * dot3(r, up)) / dot3(r, fwd)]
    // the wall's foot is no line under this lens, so nothing on the water may end at it: the crown stands 180u or more under it (a wider frame meets it lower)
    const yaw = (SCREEN.yawDeg * Math.PI) / 180
    let foot = 0
    while (foot < 700) { const g = on(w - 70, foot + 10); if (g[1] <= FLOOR_Y + 1 && (FLOOR_Y - q.c[1]) / (g[1] - q.c[1]) > 0 && Math.cos(yaw) * g[2] - Math.sin(yaw) * g[0] > SCREEN.z) break; foot += 10 }
    const [far, node, a, b] = [on(lx, 250), on(w - 70, Math.max(385, foot + 180)), on(lx + 250, ly - 185), on(lx - 166, ly - 335)]
    return { path: [far[0], far[2]], crown: [node[0], node[2], -1, 0], leaves: [[a[0], a[2], 0.6], [b[0], b[2], 2.5]] } as TeaWater
  })()).get(w)!
  /** the lens's pitch below level, degrees (`info().tea.pitch`) */
  const pitchNow = () => { const q = poseNow(); const d = unit3(add(q.t, q.c, -1)); return (Math.asin(-d[1]) * 180) / Math.PI }
  /** the tray's cup on the frame now, u: its lip's middle and its radius */
  const cupU = (): [number, number, number] => {
    const b = tea!.cup
    const [mx, mz, r] = [(b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2, (b.max[0] - b.min[0]) / 2]
    const [c, e] = [toCss(mx, b.max[1], mz), camera.matrixWorld.elements]
    const edge = toCss(mx + e[0] * r, b.max[1] + e[1] * r, mz + e[2] * r)
    return [c.x / size.u, c.y / size.u, Math.max(4, Math.hypot(edge.x - c.x, edge.y - c.y) / size.u)]
  }
  /** the cup as `tv` has it: before the lens, in flight, or on its tray (amendment 06 §5: no leader: the round is the cup) */
  const layTea = () => {
    if (!size.u || !tea) return
    teaView.place(tv.grow, cupU(), frameW())
    for (const m of tea.cupParts) m.visible = !teaView.shown && !neighboursOut.tea
    tea.ring.visible = teaView.shown && !neighboursOut.tea
    if (shot === 'TEA' || teaView.shown) sleeveView.lead(null, null, frameW())
  }
  /** the cup's lift (0 on its tray .. 1 before the lens); what it comes to cover goes as it covers it */
  const setGrow = (k: number) => {
    const was = tv.grow
    tv.grow = k
    // (run 5: and once the round has passed over them they are not drawn at all, so their shadows leave the top with them: a soft bar of the plinth's stayed beside the cup)
    if ((was >= 1) !== (k >= 1) || (was >= WIPE_BY) !== (k >= WIPE_BY)) layout(true)
    layTea()
    // the round that covers the player and the crate as the cup arrives (and uncovers them as it leaves), on the aux target:
    // only what will not be drawn once the cup has landed (a frame wide enough to hold one whole beside the cup keeps it)
    const ids = (on: boolean, ms: THREE.Mesh[]): [number, number] => { const n = on ? ms.map((m) => Math.abs(m.userData.id as number)).filter((v) => v > 0) : []; return n.length ? [Math.min(...n), Math.max(...n)] : [-1, -1] }
    const under = (b: { min: V3; max: V3 }) => boxCss(b.min, b.max).left < (TEA_VIEW.at[0] + TEA_VIEW.r + 16) * size.u
    const open = 0 // (r26, the owner's direction 13, point 7: the round no longer covers the player and the crate: they stay drawn beside the cup; what follows stands at rest)
    const px = size.u * size.dpr * SS
    const now = { deck: open > 0 && under(deck.box), crate: open > 0 && under(crate.box) }
    if (open > 0) kit.uWipeIds.value.set(...ids(now.deck, neighbours.deck), ...ids(now.crate, pickable.filter((m) => m.userData.object === 'crate' || String(m.userData.object).startsWith('sleeve-'))))
    // the round's reach, u: from the lip out to the farthest corner of what it covers, and 24u on
    const [cx, cy] = teaView.boxU.at
    const reach = Math.max(teaView.boxU.r, ...[now.deck ? deck.box : null, now.crate ? crate.box : null].flatMap((b) => { if (!b) return []; const c = boxCss(b.min, b.max); return [c.left, c.right].flatMap((x) => [c.top, c.bottom].map((y) => Math.hypot(x / size.u - cx, y / size.u - cy) + 24)) }))
    kit.uWipe.value.set(cx * px, (size.h / size.u - cy) * px, open > 0 ? (teaView.boxU.r + (reach - teaView.boxU.r) * open * open) * px : 0, 0)
    if (now.deck !== wiping.deck || now.crate !== wiping.crate) { wiping = now; invalidate(true) }
  }
  /** the sleeve that is out of the row (null: none): its own place is not drawn, and the ring stands the next one in front */
  const setOut = (k: number | null, instant = false) => {
    sleeveOut = k
    crate.sleeves.forEach((s, i) => s.setAtLens(i === k))
    if (k !== null) vinyl.setDrawn(k, instant)
  }
  /**
   * Capture tooling (amendment 05 §4): the cover's face of every sleeve a disc has to do with now (the picked one, in the
   * crate or at the lens; the one a disc is going home to), CSS px: top left, top right, bottom right, bottom left. The
   * mouth is its right edge.
   */
  const sleeveQuads = () => {
    const S = SLEEVE.size
    const quad = (g: THREE.Object3D, y0: number, z: number) => [[-S / 2, y0 + S], [S / 2, y0 + S], [S / 2, y0], [-S / 2, y0]].map(([x, y]) => { const p = g.localToWorld(new THREE.Vector3(x, y, z)); const c = toCss(p.x, p.y, p.z); return [c.x, c.y] })
    return [state.record, vinyl.homing].flatMap((k) => {
      if (k === null || !crate.sleeves[k]) return []
      if (k === sleeveOut) return sleeveView.shown ? [{ k, at: 'lens', pts: quad(sleeveView.group, -S / 2, 0) }] : []
      return [{ k, at: 'crate', pts: quad(crate.sleeves[k].group, 0, SLEEVE.thick / 2) }]
    })
  }
  /** the rig as `sv` has it, and the leader from the open emblem to the stylus, behind the crate */
  const laySleeve = () => {
    if (!size.u) return
    sleeveView.place(sv.fly, sv.theta, sv.back, frameW())
    const on = shot === 'SLEEVE' && leaderFrom && sv.home
    const tip = stylusAt()
    sleeveView.lead(on ? [leaderFrom!.x / size.u, leaderFrom!.y / size.u] : null, tip, frameW())
    layTea()
    layCard()
  }
  /** the sleeve view at rest, or none of it, at once (an instant cut, a rebuild) */
  const applySleeve = (resetTea = true) => {
    const k = shot === 'SLEEVE' ? state.record : null
    armHold = false
    if (k !== null && sleeveView.select(k)) { sv.fly = 1; sv.theta = SLEEVE_VIEW.rest; sv.back = 0; sv.home = true; setOut(k, true); arc = ((band ?? 2) - 2) * ARC_DEG }
    else { sv.fly = sv.theta = sv.back = 0; sv.home = false; arc = 0; if (sleeveOut !== null) { vinyl.setDrawn(null, true); setOut(null) } }
    if (!resetTea) return
    tv.grow = shot === 'TEA' && !tea2 ? 1 : 0
    if (tea2) {
      const inTea = shot === 'TEA'
      reading?.settle(inTea ? teaL.layer : 3)
      teaL.panes = inTea ? 3 - teaL.layer : 3
      fillTea(0, teaL.panes / 3)
    } else fillTea(0, 0)
    setTea(teaL.panes)
  }
  /**
   * Direction 03 §5 "The pull-back": the shot's rain pose, used while the awning is up (MAIN-R, CRATE-R): shots.ts's
   * own, then held to §5's tests for the frame and the lettering as they stand: the whole awning, posts and feet 40u
   * inside the frame (44 asked: its lines have width) and over the foot band; right of the name block or the record
   * title, 16u clear; its solid parts (edge, posts) 16u under the top band's lettering. The lettering is the stage's
   * (`setKeepOut`); until it has said, the shot's text zone and a top band filled to y 100u. Solved from the points
   * (shots.ts `fitPose`): the pose stands as written when it already holds. An overhead shot and a track shot draw no
   * awning and keep their pose.
   */
  const fitted = (name: ShotName): Shot => {
    const a = base(name)
    // (run 3: CRATE keeps its square pose in rain: the cover faces the viewer at 440u)
    // (r27: so does every view: the pull-back is MAIN's alone. A view keeps its subject's size and place whatever the weather, and the awning, a long thing,
    // stays drawn and leaves the frame by its sides or its top (amendment 09 §7 (b)). Until now the sleeve view, the tea view, ASK and CONTACT opened in rain
    // drawn back to hold the whole awning: CONTACT showed the whole table and no card slot)
    // (R41, r41-design.md section 3.2: ASK draws back too, on its own axis: in its dry pose the roof would lie behind the bar's words)
    if (weather && name === 'ASK' && size.u) return memo(`ASK|rain|${frameW()}`, () => askPose(shotPose(name), gourd.mouth, FIGURE.h, frameW(), ASK_VIEW.rainTop))
    if (!weather || awningIn(name) !== 'object' || name !== 'MAIN' || !size.u) return a
    const [w, foot] = [frameW(), footRows()]
    const zone = zoneOf(name, narrow())
    const said = (keepOut ?? []).map((r) => [r.left / size.u, r.top / size.u, r.right / size.u, r.bottom / size.u])
    // the name block or the title: the stage's rects that stand in the shot's text zone, under the top band
    const text = said.filter((r) => (r[1] + r[3]) / 2 > 100 && (r[0] + r[2]) / 2 < zone[2] && (r[1] + r[3]) / 2 < zone[3])
    // (R41, r41-design.md section 3.2: nor may a pillar stand within 48c of the signature, which stands on the waterline now, under the shot's old text zone: the stage's rects
    // that begin left of 448c, or 420c until it has said; at 1024 by 768 the left pillar stood 19 px inside the name)
    const cu = Math.min(1, 1 / size.u)
    const sig = said.filter((r) => (r[1] + r[3]) / 2 > 100 && r[0] < 448 * cu)
    const pinned = Math.max(Math.ceil(keepOut ? Math.max(0, ...text.map((r) => r[2])) : zone[2]) + NAME_CLEAR + 4, Math.ceil((sig.length ? Math.max(...sig.map((r) => r[2])) : 420 * cu) + 48 * cu))
    // R42 (SHORE_LANE), the narrow frame: the bar's second row stands lower than 100u there, so its words ("PROJECTS", which begins left of 448c) were counted with the
    // signature and held the left pillar 48u right of them, 139 px off the name at 768 wide. The signature is what stands under the band: a pillar keeps `gap` from that
    const lane = laneK()
    const under = lane ? said.filter((r) => r[1] > safeTop() && r[0] < 448 * cu) : []
    const left = lane ? Math.round(pinned + (Math.ceil((under.length ? Math.max(...under.map((r) => r[2])) : 420 * cu) + SHORE_LANE.gap) - pinned) * lane) : pinned
    const band = said.filter((r) => r[1] < 100)
    const top = Math.max(safeTop(), Math.ceil(keepOut && band.length ? Math.max(...band.map((r) => r[3])) : narrow() ? 150 : 100) + 16)
    const from = (!narrow() && RAIN_POSES[name]) || a
    return memo(`${name}|rain|${w}|${foot}|${left}|${top}|${lane.toFixed(4)}`, () => {
      const solid = [...weather.roofPoints.eave, ...weather.roofPoints.post]
      const bottom = Math.max(44, 80 - foot)
      // (R42, the lane: each pillar from its foot to over half its height, which is where the right one crosses the label and its reflection (its head and the canopy's
      // corner stand over them and keep 44u), and the table with what stands on it. A margin of the right side only: the left pillar is not held by it)
      const right = lane ? [...weather.roofPoints.post.flatMap((p, i, all) => (i % 2 ? [] : [p, add(p, add(all[i + 1], p, -1), 0.55)])).map((p) => ({ p, m: 44 + (SHORE_LANE.right - 44) * lane, left, top, bottom })), ...things().flatMap(corners).map((p) => ({ p, m: 8 + (SHORE_LANE.right - 8) * lane, left: 8, top: 8, bottom: 8 }))] : []
      return fitPose(from, [...weather.outline.map((p) => ({ p, m: 44, left, top, bottom })), ...solid.map((p) => ({ p, m: 44, left, top, bottom })), ...things().flatMap(corners).map((p) => ({ p, m: 8 })), ...right], w, FLOOR_Y + 60)
    })
  }
  /** the pose a shot rests in as the awning stands: its own, its rain pose, or (while the awning arrives or goes) between the two */
  const rest = (name: ShotName): Shot => {
    const a = base(name)
    if (!fitK) return a
    const b = fitted(name)
    const mix = (p: V3, q: V3): V3 => [p[0] + (q[0] - p[0]) * fitK, p[1] + (q[1] - p[1]) * fitK, p[2] + (q[2] - p[2]) * fitK]
    return b === a ? a : fitK >= 1 ? b : { ...a, c: mix(a.c, b.c), t: mix(a.t, b.t), fov: a.fov + (b.fov - a.fov) * fitK }
  }
  /** the resting pose last laid out (`setKeepOut` asks whether the name block moved it) */
  let lastRest: Shot | null = null
  const poseNow = () => trial ?? whip ?? (lastRest = rest(shot))
  let platterRect: { x: number; y: number; w: number; h: number } | null = null
  /** which neighbours this frame does not draw (`layout`) */
  let neighboursOut = { deck: false, gourd: false, tea: false }
  /** (r27, the owner's direction 13, point 7, as ruled: the awning and its poles stay drawn as they stand when a view opens; a long thing may leave the frame by a side. Run 3's rule, not drawn once a view's lens had landed, is withdrawn) */
  const awnNow = (): 'object' | 'plan' | 'none' => awningIn(shot)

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

  const haloCss = (): [number, number, number, number] => {
    if (!lantern?.shown) return [0, 0, 0, 0]
    const b = boxOf(corners(lantern.glow))
    // direction 04: the shade's own half sizes (the print pass makes body and halo from them)
    if (passes.d04) return [(b.left + b.right) / 2, (b.top + b.bottom) / 2, (b.right - b.left) / 2, (b.bottom - b.top) / 2]
    const max = discShape().major * size.u * 0.29
    return [(b.left + b.right) / 2, (b.top + b.bottom) / 2, Math.min(max, (b.right - b.left) * 0.72), Math.min(max, (b.bottom - b.top) * 0.72)]
  }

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

  /**
   * Amendment 08 §1(e), §2: the bone strokes, one per mass (slab, plinth, crate, kettle, the two legs), world mm.
   * By day ink, on the edge away from the wall's light (the foot of a front face, a leg's shade edge), begun at the end
   * nearer the wall's light. By night `glass`, on the edge toward the lantern's plumb line, laid on a side face that
   * stands in shade (`topShade`: 3:1 under `glass`), 3 mm or more outside the slab top; narrower, and shorter on the slab
   * and the plinth (their summed area stays under two fifths of the disc's).
   */
  const boneList = (): Bone[] => {
    if (!look || !desk.boxes || !tea) return []
    if (passes.d04) {
      // direction 04 §1 with amendment 01 §5: six strokes in the whole scene, ink, still, each 12 to 20u at its widest, landed
      // blunt, its last third dry: (1) the lantern's post and arm, one bent stroke; (2) under the player, along the plinth's
      // near foot; (3) under the crate, its near foot; (4) in the table's shadow gap under the top's near edge, landing at
      // the left, dry by 70%; (5) down the gourd's flank away from the lantern, from the cord at its waist to its foot;
      // (6) the kettle's handle: one arc from lug to lug, landing at the near lug
      const [s, p, c] = [desk.boxes.slab, deck.box, crate.box]
      const run = (x0: number, x1: number, y: number, z: number, share: number): V3[] => [[x0, y, z], [x0 + (x1 - x0) * share, y, z]]
      // (run 4: the plinth's stroke goes with the plinth: in the tea view at rest it lay on the bare top as a black line)
      const six: Bone[] = [
        ...(neighboursOut.deck || wiping.deck ? [] : [{ name: 'plinth', group: 0, pts: run(p.min[0], p.max[0], TOP_Y + 4, p.max[2] + 1, 0.62), wide: 9, peak: 0.3, tail: 4, seed: 2.9 } as Bone]),
        { name: 'slab', group: 0, pts: run(s.min[0] + TABLE.r + 110, s.max[0], s.min[1] - TABLE.gap / 2, s.max[2] - TABLE.gapIn + 1, 0.58), wide: 6, peak: 0.25, tail: 4, seed: 1.3 },
      ]
      if (lantern?.shown) six.push({ name: 'post', group: 0, pts: lantern.path, wide: 14, peak: 0.3, tail: 4, seed: 6.1, knuckle: 1 })
      if (!wiping.crate && pickable.some((m) => m.userData.object === 'crate' && m.visible)) six.push({ name: 'crate', group: 0, pts: run(c.min[0], c.max[0], TOP_Y + 4, c.max[2] + 1, 0.78), wide: 15, peak: 0.3, tail: 4, seed: 8.4 })
      // (run 22, owner direction 18, answer 1C: stroke (5), down the gourd's flank, is out: under a lantern hanging over it, it read as a wrong shadow. Five strokes stand)
      if (tea.bail) six.push({ name: 'kettle', group: 0, pts: tea.bail, wide: 12, peak: 0.25, tail: 4, seed: 7.7 })
      return six
    }
    const dark = look.theme === 'dark'
    const [s, L, R, p, c, k] = [desk.boxes.slab, desk.boxes.supportL, desk.boxes.supportR, deck.box, crate.box, tea.pot]
    const out: Bone[] = []
    // amendment 10 §2: ink in both themes, day's count, weights and anatomy, a taper at every end. By night a stroke lies
    // on a lit face inside its mass: the slab's moves from under its front face (topShade) onto its top, along the front edge
    out.push(dark
      ? { name: 'slab', group: 1, pts: [[s.max[0] - 14, s.max[1] + 0.5, s.max[2] - 12], [s.min[0] + 12, s.max[1] + 0.5, s.max[2] - 12]], wide: 10, peak: 0.55, tail: 0, seed: 1.3 }
      : { name: 'slab', group: 1, pts: [[s.min[0] + 12, s.min[1] + 7, s.max[2]], [s.max[0] - 14, s.min[1] + 7, s.max[2]]], wide: 11, peak: 0.55, tail: 0, seed: 1.3 })
    // the plinth's front, at its foot. (10 §2, one line: it stood 16 mm up, 6u over the ink of the plinth's inset base and its
    // cast shadow: two dark lines side by side along the table front in both themes. It lies on the foot itself now.)
    out.push({ name: 'plinth', group: 1, pts: [[p.min[0] + 10, TOP_Y + 5, p.max[2]], [p.max[0] - 10, TOP_Y + 5, p.max[2]]], wide: 12, peak: 0.55, tail: 0, seed: 2.9 })
    // the legs: down the front face's right edge (by night that face is lit: top, row at its foot)
    for (const [b, name, seed] of [[L, 'legL', 4.1], [R, 'legR', 5.7]] as const)
      out.push({ name, group: 1, pts: [[b.max[0] - 8, b.max[1] - 8, b.max[2]], [b.max[0] - 8, b.min[1] + 8, b.max[2]]], wide: 10, peak: 0.55, tail: 0, seed })
    // (the tray is 12 mm high: no stroke of 8u lies on it; it has none)
    // the kettle: one curved stroke round its belly, on the half the lens sees: by day under it (away from the wall's light), by night on its shoulder
    const [kx, kz, kr] = [(k.min[0] + k.max[0]) / 2, (k.min[2] + k.max[2]) / 2, (k.max[0] - k.min[0]) / 2]
    const [a0, a1, ky, rr] = dark ? [0.3, 3.4, k.min[1] + 62, 0.95] : [-0.3, 3.3, k.min[1] + 24, 0.97]
    out.push({ name: 'kettle', group: 2, pts: Array.from({ length: 13 }, (_, i): V3 => { const a = a0 + ((a1 - a0) * i) / 12; return [kx + rr * kr * Math.cos(a), ky, kz + rr * kr * Math.sin(a)] }), wide: 9, peak: 0.55, tail: 0, seed: 7.7 })
    // the crate: its front's foot
    if (pickable.some((m) => m.userData.object === 'crate' && m.visible))
      out.push({ name: 'crate', group: 3, pts: [[c.min[0] + 8, c.min[1] + 8, c.max[2]], [c.max[0] - 8, c.min[1] + 8, c.max[2]]], wide: 11, peak: 0.55, tail: 0, seed: 8.4 })
    return out
  }
  const layChains = (): Chain[] => {
    if (!pose) return []
    kit.scene.updateMatrixWorld()
    const w = new THREE.Vector3()
    return bonesOf(boneList(), {
      proj: (q) => {
        const d = -w.copy(q).applyMatrix4(camera.matrixWorldInverse).z
        if (d < camera.near) return null
        w.copy(q).project(camera)
        return { x: ((w.x + 1) / 2) * size.w, y: ((1 - w.y) / 2) * size.h, d: d / 1000 }
      },
      u: size.u,
    })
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
  // amendment 01 §A3: the transition devices' marks (ink look only): two draw calls in the aux pass
  const marks = look ? createMarks(kit.scene) : null
  const centreOf = (b: { min: V3; max: V3 }): V3 => [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2]
  const devices =
    look && lantern && tea
      ? createDevices({
          pal: look.pal,
          crate,
          P: () => [deck.platter.position.x, PLATTER.top + RECORD.h, deck.platter.position.z],
          tip: () => stylusAt().toArray(),
          pivot: () => deck.arm.position.toArray(),
          disc: () => vinyl.disc,
          shade: () => centreOf(lantern.glow),
          steam: tea.sources,
        })
      : null
  // amendment 01 §A5: the weather (ink look only). Rain, landings, drips and the awning's lines: one draw call in the aux pass.
  const weather =
    look && screen && tea
      ? createWeather({
          scene: kit.scene,
          pal: look.pal,
          reduced,
          // the desk's footprint: the tea table's parts, the crate and the deck (x0, x1, z0, z1)
          foot: [...Object.values(desk.boxes ?? {}), crate.box, deck.box, tea.tray].map((b) => [b.min[0], b.max[0], b.min[2], b.max[2]]),
          roofFoot: desk.boxes ? [desk.boxes.slab].map((b) => [b.min[0], b.max[0], b.min[2], b.max[2]]) : undefined,
          emit: (state, held) => options.onEvent({ type: 'weather', state, held }),
          kit,
          lamp: () => (lantern.shown && lampOn ? lantern.centre() : null),
          waves: passes.d04,
        })
      : null
  /** a mesh's own box corners, in the world */
  const cornersOf = (m: THREE.Object3D) => {
    const mesh = m as THREE.Mesh
    if (!mesh.isMesh) return []
    mesh.updateWorldMatrix(true, false)
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    const { min, max } = mesh.geometry.boundingBox!
    return [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z): V3 => new THREE.Vector3(x, y, z).applyMatrix4(mesh.matrixWorld).toArray())))
  }
  /** an object's box corners from its own meshes as they stand, not from one loose world box */
  const parts = (own: (name: string) => boolean) => pickable.filter((m) => own(m.userData.object as string) && m.visible && m.parent?.visible).flatMap(cornersOf)
  /** the frame's edges and a point of the world, in block points: what the marks are drawn in */
  const frameU = () => ({ x0: BLOCK.w / 2 - size.w / size.u / 2, x1: BLOCK.w / 2 + size.w / size.u / 2, h: size.h / size.u })
  const projU = (p: V3): P2 => {
    const c = toCss(p[0], p[1], p[2])
    return [(c.x - size.w / 2) / size.u + BLOCK.w / 2, c.y / size.u]
  }
  /** amendment 09 section 8 "Back": the six sleeves dealt onto the list's cover boxes (`dealToList`): where each stood, where it lands, its box; null: none */
  let dealing: { g: THREE.Group; box: AnchorBox; p0: THREE.Vector3; q0: THREE.Quaternion; s0: THREE.Vector3; p1: THREE.Vector3; q1: THREE.Quaternion; s1: THREE.Vector3 }[] | null = null
  /** each dealt cover's worst corner against its box, CSS px (the mesh's own corners through the lens) */
  const dealError = () => (dealing ?? []).map((f) => { f.g.updateWorldMatrix(true, false); return Math.max(...([[-1, 1, f.box.left, f.box.top], [1, 1, f.box.right, f.box.top], [1, 0, f.box.right, f.box.bottom], [-1, 0, f.box.left, f.box.bottom]] as const).map(([x, y, bx, by]) => { const c = f.g.localToWorld(new THREE.Vector3((x * SLEEVE.size) / 2, y * SLEEVE.size, SLEEVE.thick / 2)); const at = toCss(c.x, c.y, c.z); return Math.hypot(at.x - bx, at.y - by) })) })
  /** a change begins: the marks of the one before leave the frame, and `info().frameMs.change` starts again */
  const begin = (kind: string, back = false) => {
    marks?.clear()
    weather?.cutRoof() // §A5, amendment 02 §B2: a change that starts while the roof moves cuts it to its end pose
    device = { kind, back }
    frames.change = { cost: [], gap: [] }
  }
  /** amendment 02 §B7: the stage's lettering, CSS px of the canvas (`setKeepOut`); null until its first call */
  let keepOut: AnchorBox[] | null = null
  /** a lens looks down steeply enough to stand over the lantern */
  const steep = (p: Shot) => (p.c[1] - p.t[1]) / Math.hypot(p.t[0] - p.c[0], p.t[1] - p.c[1], p.t[2] - p.c[2]) >= STEEP
  const over = (name: ShotName) => deckShot(name) || steep(shotPose(name))
  /**
   * Round 4c: how a shot shows the awning. An overhead lens: its plan on the floor. A track shot (壹 to 伍): not at all:
   * the lens stands under its edge there (z 375 of 430), so its underside would hang across the frame's top, behind
   * the text column. Otherwise the object.
   */
  // (the orchestrator's ruling on run 10: not in the tea view: its lens looks down from under the roof, and with the roof drawn the lantern and the gourd are hidden, against his point 7)
  const awningIn = (name: ShotName): 'object' | 'plan' | 'none' => (over(name) ? 'plan' : /^T\d$/.test(name) || name === 'TEA' ? 'none' : 'object')
  /**
   * What the weather needs of the frame (§A5): the lens, and in block points the boxes no rain mark may enter (slab,
   * shelf and foot, deck, crate with its sleeves as they stand, tea tray; 4u let out), the plinth's and the disc's.
   */
  const weatherView = (): WeatherView => {
    const e = camera.matrixWorld.elements
    const frame = frameU()
    const left = size.w / 2 - (BLOCK.w / 2) * size.u
    // round 3d: a box that the lens cuts (壹: the deck under it) is the box of its faces clipped to the lens
    const boxU = (points: V3[], pad: number): Box => {
      const b = seenBox(points)
      return b ? [(b.left - left) / size.u - pad, b.top / size.u - pad, (b.right - left) / size.u + pad, b.bottom / size.u + pad] : [0, 0, 0, 0]
    }
    const at = deck.platter.position
    const top = PLATTER.top + RECORD.h
    return {
      cam: camera.position.toArray(),
      fwd: [-e[8], -e[9], -e[10]],
      right: [e[0], e[1], e[2]],
      up: [e[4], e[5], e[6]],
      f: pose?.f ?? 1,
      near: camera.near,
      frame,
      proj: projU,
      ray: (x, y) => {
        raycaster.setFromCamera(ndc.set(((x - BLOCK.w / 2) * size.u * 2) / size.w, 1 - (2 * y * size.u) / size.h), camera)
        return raycaster.ray.direction.toArray()
      },
      keep: [
        boxU(things().flatMap(corners), 60),
        ...Object.values(desk.boxes ?? {}).map((b) => boxU(corners(b as { min: V3; max: V3 }), 4)),
        boxU(parts((name) => name === 'deck'), 4),
        boxU(parts((name) => name === 'crate' || name.startsWith('sleeve-')), 4),
        // round 5: the tea set as one box, as `solids` gives it (three boxes left the air over the cup open to rain)
        ...(tea ? [boxU([tea.tray, tea.pot, tea.cup].flatMap(corners), 4)] : []),
        // round 4c: the lantern stands on the table, too
        boxU(parts((name) => name === 'lamp'), 4),
        ...(single ? [boxU(corners(single.box), 4)] : []),
      ],
      // round 4a (amendment 02 §B7): where the stage has said its lettering stands; until it has, the shot's text zone
      zones: keepOut ? keepOut.map((r): Box => [(r.left - left) / size.u, r.top / size.u, (r.right - left) / size.u, r.bottom / size.u]) : [zoneBlock(zoneOf(shot, narrow()))],
      awn: awnNow(),
      quiet: quietBoxes(boxU),
      shore: shoreWater(),
      px: size.u * size.dpr,
      clear: fld.open > 0 && shot === 'ASK' ? [fieldBox(fld.state === 'answer' ? 'answer' : 'questions', 16)].filter((b): b is AnchorBox => !!b).map((b): Box => [(b.left - left) / size.u, b.top / size.u, (b.right - left) / size.u, b.bottom / size.u]) : [],
      plinth: boxU(corners({ min: [deck.box.min[0], TOP_Y, deck.box.min[2]], max: [deck.box.max[0], PLATTER.top - PLATTER.h, deck.box.max[2]] }), 0),
      disc: boxU([-1, 1].flatMap((i) => [-1, 1].map((j): V3 => [at.x + i * RECORD.r, top, at.z + j * RECORD.r])), 0),
    }
  }
  /** The wall's light (screen.ts `light`): how far it has come on (3: as it stands), and whether its core is at mid (ASK). */
  const lightWall = (level: number, ask = false) => {
    screen?.light(level, ask)
    passes.setWall(level >= 3)
  }
  /** What a shot asks of the desk at rest, at once: no lantern under an overhead lens (direction 03 §3 DECK), the wall's core at mid in ASK. */
  const applyShot = () => {
    lantern?.show(!over(shot) && shot !== 'T1' && shot !== 'T2')
    lightWall(3, shot === 'ASK')
    screen?.bar(0, 0)
    still = false
  }
  /** The arm's yaw now due: parked, over the band's middle, or (§5 bars) 14/n mm further in per bar of n. */
  const yawDue = () => ask ? 0 : (band === null ? 0 : armYaw(BANDS[band] + (bar[1] > 1 ? ARM.band / 2 - ((bar[0] + 0.5) * ARM.band) / bar[1] : 0)))
  /** Ink look: the arm over the band (or parked) and that band lit, at once. In a track the stylus rests on the record. */
  const applyBand = () => {
    if (!look) return
    deck.arm.rotation.order = 'YXZ'
    deck.arm.rotation.y = yawDue()
    deck.arm.rotation.x = ask ? -.025 : band !== null && (isTrack(shot) || shot === 'SLEEVE') ? DIP : 0
    deck.arm.updateMatrixWorld(true)
    deck.setBand(playedBand())
    single?.question(question, questionCount(), answerProgress)
  }
  const syncBusy = () => {
    const on = timeline.active('cut')
    if (on === busy) return
    busy = on
    options.onEvent({ type: 'busy', busy })
  }
  /**
   * §4, amendment 01 §A3 arm cursor: the arm goes where it is due in three steps of 40 ms; the band lights when the
   * change ends (`relight`: it went out on the first step). The band sweep is the device: a mark that lights the band
   * from the stylus point round the ring on the same three steps (60, 180, 360 degrees), then narrows into the lit band.
   */
  const stepArm = (relight: boolean) => {
    if (reduced || !ready || landing) {
      applyBand()
      return invalidate(true)
    }
    const [from, to, lit] = [deck.arm.rotation.y, yawDue(), playedBand()]
    if (relight) deck.setBand(null)
    const run = (k: number) => {
      deck.arm.rotation.y = from + ((to - from) * (k >= 1 ? 3 : Math.floor(k * 3) + 1)) / 3
      deck.arm.updateMatrixWorld(true)
      if (k >= 1) deck.setBand(lit)
    }
    const t0 = performance.now()
    timeline.add(t0, [{ at: 0, dur: ARM.ms, key: 'arm', group: 'cut', cast: true, run }])
    if (relight) begin(lit === null ? 'park' : 'sweep')
    if (relight && lit !== null && devices) {
      const at = deck.arm.position
      marks?.add(devices.sweep(t0, BANDS[lit], [at.x + Math.sin(to) * deck.stylus[2], at.y + deck.stylus[1], at.z + Math.cos(to) * deck.stylus[2]]))
    }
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
    size = { w, h, u, dpr }
    // travel lays the lens out every frame: the buffer is not reallocated (and cleared) while its size stands
    if (!moving || canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      renderer.setPixelRatio(1)
      renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false)
    }

    // J on a whole device row; the sheet exactly as wide as the DOM sheet and where it is
    const width = sheet.width > 0 ? sheet.width : SHEET_U * u
    const left = sheet.left >= 0 ? sheet.left : (w - width) / 2
    // ink look: the pose is the shot's (the same mm at every viewport) and the lens is not shifted
    const cut = poseNow()
    pose = { pos: cut.c, d: Math.hypot(cut.t[0] - cut.c[0], cut.t[1] - cut.c[1], cut.t[2] - cut.c[2]), f: FRAME_U / 2 / Math.tan((cut.fov * Math.PI) / 360) }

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
    if (look) {
      // direction 04 §3 (changes amendment 05 §5): the crate stands on the table, so DECK draws it (the table's end is in
      // frame). A neighbour is whole or wholly out: T1 to T3 close on the disc and would cut it under their lettering, and
      // ASK's frame, once the lens has landed, cuts it at its left edge under the interface: there it is not drawn.
      // (r26, the owner's direction 13, point 7: "None of the objects should be deleted when the user clicks on the vinyl crate, or the gourd, etc.": every
      // object stays drawn where it stands in CRATE, the sleeve view, the tea view, ASK and CONTACT, and may run off the frame's edge; the rules that did not
      // draw a neighbour the frame would cut, and the tea view's wipe of the player and the crate, are withdrawn. T1 to T3 are shots the site no longer reaches.)
      const show = !(shot === 'T1' || shot === 'T2' || shot === 'T3')
      // amendment 06 §3 (the Fallback): what the cup at the lens would leave as a sliver beside it (the player, the crate:
      // each stands partly under it in a frame narrower than 32:9) is not drawn once the cup has all but landed; the three
      // real stems, which a high lens turns to bars at the frame's edge, are not drawn in the tea view at rest
      // (run 4: they are covered by the round that opens from the cup's lip (setGrow); run 5: and are not drawn from the moment it has passed over them, on the way in and on the way back)
      for (const m of pickable) if (m.userData.object === 'crate' || String(m.userData.object).startsWith('sleeve-')) m.visible = show
      if (crate.caster) crate.caster.visible = show
      // amendment 01 §6 Neighbours: CRATE's lens closes on the crate: once it has landed, player, gourd, tea and lantern are
      // each drawn only where the frame holds it whole (the table runs off the right edge). §11: T1 and T2 close on the disc
      // and cut gourd and lantern: neither is drawn there (as the crate in T1 to T3). Their light still falls.
      const t12 = shot === 'T1' || shot === 'T2'
      const hide = { deck: false, gourd: t12, tea: false }
      for (const name of ['deck', 'gourd', 'tea'] as const) for (const m of neighbours[name]) m.visible = !hide[name]
      if (tea && teaView.shown) for (const m of tea.cupParts) m.visible = false // (amendment 06 §1: its place on the tray stays empty)
      if (tea2) tea?.noDisc()
      if (tea) tea.steamLean(0.96 * Math.min(1, Math.max(0, (-camera.rotation.x * 180 / Math.PI - 34) / 37))) // (run 4: upright for MAIN's lens, 55 degrees over for the tea view's)
      neighboursOut = hide
      // DECK and ASK (amendment 01 E's pose): the wall's foot crosses over the lettering's top edge; the ribbed panel's
      // corner would stand in the text column and the reflection's source is out of frame, so neither is drawn
      // (amendment 08 §5: the band reflects nothing: the reflection stays hidden)
      if (screen) { screen.ribbed.visible = !deckShot(shot); screen.reflection.visible = false }
    }
    kit.uD0.value = cut ? 0 : pose.d - 1000

    if (!moving) crate.repaint(1024)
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
      // amendment 04 §4: mm per device px where the slab stands (the dry breaks' streaks are sized in px on the frame)
      const slab = desk.boxes!.slab
      const mm = -v.set((slab.min[0] + slab.max[0]) / 2, slab.max[1], (slab.min[2] + slab.max[2]) / 2).applyMatrix4(camera.matrixWorldInverse).z / (pose.f * k)
      screen.setScale(mm)
      // the light on the frame: by night the lantern, by day the wall (from over the frame's top)
      const lit = toCss(LANTERN.x, LANTERN.y, LANTERN.z)
      const [cx, cy] = [canvas.width / 2, canvas.height - (FRAME_U / 2) * k]
      const e = camera.matrixWorld.elements
      const [right, up, fwd]: V3[] = [[e[0], e[1], e[2]], [e[4], e[5], e[6]], [-e[8], -e[9], -e[10]]]
      passes.setInk({
        u: k,
        // the floor wash is found on the plane y = 0 of this point: the lens, measured from the floor
        cam: [pose.pos[0], pose.pos[1] - FLOOR_Y, pose.pos[2]],
        focal: pose.f * k,
        ray0: add(add(add([0, 0, 0], fwd, pose.f * k), right, -cx), up, -cy),
        rayX: right,
        rayY: up,
        halo: haloCss().map((n, i) => (i === 1 ? size.h - n : n) * dpr) as [number, number, number, number],
        haloD: lantern ? (() => { const c = lantern.centre(), e = camera.matrixWorld.elements; return -((c[0] - camera.position.x) * e[8] + (c[1] - camera.position.y) * e[9] + (c[2] - camera.position.z) * e[10]) * 0.001 })() : 0,
        vp: new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).toArray(),
        key: look.theme === 'dark' ? [lit.x * dpr, (size.h - lit.y) * dpr] : [canvas.width / 2, canvas.height * 40],
        mm: [mm, -fwd[1]],
        d0: kit.uD0.value,
      })
    }
    layBreaks()
    // Amendment 07 Hold: the steam stands 12u clear of the lantern in every shot. Where its column would come nearer under
    // this lens (CRATE), the stroke is cut short of the tassel's foot; under half of it left, it is not drawn.
    steamShare = 1
    if (tea && lantern?.shown) {
      // on the frame: the stroke's column (12u about its foot's plumb line) against the lantern's (its shade's radius about its axis), down to the tassel's foot
      const [sb, lb, e] = [tea.steamBox, lantern.box, camera.matrixWorld.elements]
      const mid = (b2: { min: V3; max: V3 }, y: number): V3 => [(b2.min[0] + b2.max[0]) / 2, y, (b2.min[2] + b2.max[2]) / 2]
      const [foot, tip, axis, low] = [toCss(...mid(sb, sb.min[1])), toCss(...mid(sb, sb.max[1])), toCss(...mid(lb, lb.max[1])), toCss(...mid(lb, lb.min[1]))]
      const rim = toCss(...add(mid(lb, lb.max[1]), [e[0], e[1], e[2]], LANTERN.r))
      const clear = 14 * u
      if (Math.abs(foot.x - axis.x) < Math.abs(rim.x - axis.x) + 12 * u + clear && tip.y < low.y + clear) {
        const share = (foot.y - (low.y + clear)) / (foot.y - tip.y)
        steamShare = share < 0.5 ? 0 : Math.min(1, share)
      }
    }
    if (!arriving) tea?.reveal(tea2 && shot === 'TEA' ? 0 : steamShare)
    weather?.stale() // the marks face the lens anew
    laySleeve()
    dirty = bake = true
    return true
  }

  /**
   * Amendment 07 §1(c): the floor's strokes, mm. By night the pool is two strokes laid end to end along its long axis
   * (about the lantern's axis), by day the table's shadow is two laid end to end and the crate's two laid side by side;
   * each on its own bearing a few degrees off the axis. Where two lie over each other the tone is a step deeper: under
   * the slab between the legs, and in the crate's shadow half its depth from the crate.
   */
  type Stroke = { name: string; at: [number, number]; dir: [number, number]; half: [number, number]; wash: number; group: number; seed: number }
  const strokeList = (): Stroke[] => {
    const turn = (deg: number): [number, number] => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
    // amendment 10 §1(b), (h): a floor wash is one stroke that lands under its object and lifts at its far end. By night the
    // pool is two, landing on one line under the lantern's side of the table (they lap 20 mm there) and lifting to the pool's two ends.
    if (look.theme === 'dark')
      return [
        { name: 'pool-1', at: [-237.5, 0], dir: turn(183), half: [587.5, 500], wash: 0, group: 1, seed: 37 },
        { name: 'pool-2', at: [577.5, 20], dir: turn(-6), half: [247.5, 470], wash: 0, group: 1, seed: 53 },
      ]
    // by day a cast shadow lands at the back of its object's foot and lifts toward the lens, where the light throws it
    const out: Stroke[] = [{ name: 'table-1', at: [195, 165], dir: turn(88), half: [340, 470], wash: 1, group: 1, seed: 11 }]
    if (pickable.some((m) => m.userData.object === 'crate' && m.visible)) {
      // the crate's shadow: from its foot to where its top is thrown (0.5 and 0.75 mm a mm of height, toward +X and the lens)
      const b = crate.box
      const h = b.max[1] - FLOOR_Y
      // (the sleeves lean back: the shadow seen before the crate is 0.36 of the box's height deep, not the 0.75 a plumb front would throw)
      const [x0, x1, z1, deep] = [b.min[0] - 30, b.max[0] + 0.5 * h - 10, b.max[2], 0.36 * h]
      out.push({ name: 'crate-1', at: [(x0 + x1) / 2, z1 + 0.375 * deep], dir: turn(92), half: [0.675 * deep, (x1 - x0) / 2], wash: 1, group: 3, seed: 23 })
    }
    return out
  }
  /** Amendment 10 §1(e): no dry tail is laid (two a shot at most are allowed, on floor washes only; a lift's end has no edge to slit). `breaks` stays for the report. */
  type Break = { name: string; stroke: number; quad: [number, number][]; css?: { x: number; y: number }[]; slits: { at: [number, number]; dir: [number, number]; half: [number, number]; thin: number }[] }
  const breaks: Break[] = []
  let strokes: Stroke[] = []
  const layBreaks = () => {
    strokes = []
    if (!look || !desk.boxes) return
    strokes = strokeList()
    passes.setStrokes(strokes)
    passes.setBreaks([])
    passes.setDry([])
  }

  /** Round 4b: the lens follows the roof (a step of its travel, or a cut): laid out anew, so `anchors()` moves with it. A change of shot in flight reads `rest` itself. */
  const syncFit = (moving = false) => {
    if (!weather || weather.fit === fitK) return
    fitK = weather.fit
    if (!whip && !trial) layout(moving && fitK > 0 && fitK < 1)
  }
  /** direction 04 §4: the light as it stands this frame: the lantern where it hangs, its level, the disc, the figure, the name block */
  let lampLevel = 1
  /** amendment 09 §6: the focus pass's strength: 0 but in contact, where the room goes soft behind the gourd as the lens arrives (400 to 1,000 ms) and comes back as it leaves */
  let focus = 0
  /** the sharp ellipse about the gourd, in its height on the frame: its middle over the foot, its radii */
  const FOCUS_AT = { mid: 0.44, rx: 0.36, ry: 0.62 }
  /** captures (amendment 09 §6's edge test): the focus pass held at a strength (null: its own) */
  let focusHeld: number | null = null
  /**
   * R44 third run (amendment 16b section 3): in the tea view the room, the table and the water behind the tea set go soft by the same pass at the same
   * setting, about the tray's own depth; the tea set is the reading's drawing, laid over the frame after the pass, and stays sharp. null: as the view
   * stands (whole in the tea view, none out of it); a number while a flight to or from MAIN drives it.
   */
  let teaFocus: number | null = null
  /** amendment 01 §9: the figure's two halos on the frame (centre and radius, device px from the bottom-left; level): 0.9 H round the head, 0.3 H at the waist */
  const figureHalo = (): [number[], number[]] => {
    const level = gourd.at > 0 ? gourd.halo() : 0
    if (level <= 0) return [[0, 0, 1, 0], [0, 0, 1, 0]]
    const e = camera.matrixWorld.elements
    const ring = (at: V3, r: number) => {
      const [c, edge] = [toCss(...at), toCss(at[0] + e[0] * r, at[1] + e[1] * r, at[2] + e[2] * r)]
      return [c.x * size.dpr, (size.h - c.y) * size.dpr, Math.max(1, Math.hypot(edge.x - c.x, edge.y - c.y) * size.dpr), 0.4 * level]
    }
    const h = gourd.head
    const w = gourd.waist
    // (amendment 09 §3: one soft halo 0.3 H beyond the marks at 0.2 of the core: a round about the head's six and one about the body's strokes.
    // By day nothing glows: the first round is where the wall's leaf shadows thin, and it is the whole figure's)
    if (look?.theme !== 'dark') return [ring([w[0] - 0.35 * gourd.H, w[1] - 0.25 * gourd.H, w[2]], 1.9 * gourd.H), [0, 0, 1, 0]]
    // (R41 item 3, the owner: "Remove solid fills, backing silhouettes": by night no halo is laid behind the head or the chest: the figure is its particles alone, on the screen as it stands)
    void h
    return [[0, 0, 1, 0], [0, 0, 1, 0]]
  }
  let subject: [number, number, number] | null = null
  /** captures (amendment 07 §3's mask tests): the figure's thrown light held at a level (null: its own) */
  let figLight: number | null = null
  const lightNow = () => {
    if (!passes.d04 || !lantern) return
    const k = size.u * size.dpr
    const named = shot === 'MAIN' || shot === 'PLATE' || shot === 'PLATE-P'
    const disc = deck.records.some((r) => r.group.visible)
    // In MAIN carry the direct-wall clearing above the scene and through the right grove.
    if (bake || !subject) {
      const o = anchors().objects
      const side = (shot === 'MAIN' ? 120 : 48) * size.u
      subject = o.crateMin && o.crateMax && o.deckMin && o.deckMax ? [
        (Math.min(o.crateMin.x, o.deckMin.x) - side) * size.dpr,
        (shot === 'MAIN' ? size.w : Math.max(o.crateMax.x, o.deckMax.x) + side) * size.dpr,
        (shot === 'MAIN' ? size.h : size.h - Math.min(o.crateMin.y, o.deckMin.y) + side) * size.dpr,
      ] : [0, -1, 0]
    }
    // amendment 07 §2 (run 7): the tea view's far water comes with the round's last third (it is laid for the frame the lens rests on)
    passes.setTea(tea && tv.grow > 0.66 ? { level: Math.min(1, (tv.grow - 0.66) / 0.34), ...teaWater(frameW()) } : { level: 0 })
    // (r27 run 5: sharp only on the gourd, its stand and the patch of table under it: an ellipse about it on the frame, FOCUS_AT of its height each way; the player and the pole share its depth and go soft)
    const [gTop, gFoot] = [toCss(GOURD.x, TOP_Y + GOURD.h, GOURD.z), toCss(GOURD.x, TOP_Y, GOURD.z)]
    const gH = Math.max(1, gFoot.y - gTop.y)
    // (amendment 11 section 1: and the surface within 40u of the cartridge's heel, once it is set down: a second patch, sharp at any depth)
    const heel = stay && card.shown && cd.fly >= 1 ? card.probes().heel.slice(0, 2).map((q) => toCss(...q)) : null
    const teaSoft = tea2 && shot !== 'CONTACT' ? teaFocus ?? (shot === 'TEA' ? 1 : 0) : 0
    if (teaSoft > 0) passes.setFocus(focusHeld ?? teaSoft, -v.set(...((tea?.tray.max ?? [0, 0, 0]).map((m, i) => (m + (tea?.tray.min[i] ?? 0)) / 2) as V3)).applyMatrix4(camera.matrixWorldInverse).z / 1000)
    else passes.setFocus(focusHeld ?? focus, -v.set(GOURD.x, TOP_Y + GOURD.h / 2, GOURD.z).applyMatrix4(camera.matrixWorldInverse).z / 1000, card.id,
      [gFoot.x / size.w, 1 - (gFoot.y - FOCUS_AT.mid * gH) / size.h, (FOCUS_AT.rx * gH) / size.w, (FOCUS_AT.ry * gH) / size.h],
      heel && [(heel[0].x + heel[1].x) / 2 / size.w, 1 - (heel[0].y + heel[1].y) / 2 / size.h, (0.725 * Math.abs(heel[1].x - heel[0].x) + 40 * size.u) / size.w, (0.725 * Math.abs(heel[1].y - heel[0].y) + 40 * size.u) / size.h]) // (0.725: the heel's line slants on the frame; an upright ellipse holds both its ends at 1.45 of its half spans)
    // R41: the day water's tint (every view), and the field of light in ASK as it stands this frame
    passes.setTint(1)
    const fm = fieldMap()
    // (R42 ambient: the pass is drawn from the rise's start, not from the switch: the light's two sources, the lattice and the sprig, stand unlit on the ambient wall
    // while the figure forms. They come as the lantern dims (FIGURE.dim) and go with the drain; the light itself is `open`, 0 or 1. Outside ASK the rise is at 0: nothing)
    passes.setField({ a: fm?.a, b: fm?.b, open: fld.open, answer: easeInOut(fld.ans), clock: reduced ? 0 : waterClock(), level: fm ? Math.max(fld.open, Math.min(1, Math.max(0, gourd.at / FIGURE.dim))) : 0, slot: [fld.slot[0], fld.slot[1], fld.on], fig: { ...gourd.shade, level: Math.min(1, Math.max(0, gourd.at / FIGURE.ready)) } })
    // R42: the shore's ink where the stage has it now, in the frame's device px from the bottom left (the same canvas again is no upload: passes.ts)
    shoreInk.forEach((s, k) => passes.setShoreInk(k, s?.ink ?? null, s ? [s.box.left * size.dpr, (size.h - s.box.bottom) * size.dpr, s.box.right * size.dpr, (size.h - s.box.top) * size.dpr] : undefined))
    lantern.level(look?.theme === 'dark' && lampOn ? LANTERN_NIGHT * (lantern.shown || !over(shot) ? lampLevel : 0.6 * lampLevel) : 0)
    passes.setLight({
      subject,
      at: lantern.centre(),
      axis: lantern.axis(),
      arm: [deck.arm.localToWorld(v.set(0, 8, 10)).toArray(), deck.arm.localToWorld(v.set(0, 8, 190)).toArray()],
      halo: figureHalo(),
      // run 2: a lens that looks steeply down (DECK) would cut the screen's foot and the free panes with its top edge as
      // slabs: the screen's light falls to nothing as the lens rises from 45 to 58 degrees, and the field round the table is the floor's one hex
      // amendment 01 §9, the field: in ASK the wall's light falls to 25% as the lantern falls to 40%
      screen: (1 - Math.min(1, Math.max(0, (-camera.getWorldDirection(v).y - 0.707) / 0.141))) * (1 - 0.75 * Math.min(1, (1 - lampLevel) / 0.6)),
      level: LANTERN_NIGHT * (lantern.shown || !over(shot) ? lampLevel : 0.6 * lampLevel), // (a lantern not drawn in CRATE, T1 or T2 still lights: amendment 01 §6, §11; amendment 17: `lampLevel` is a fraction of the night's level)
      clock: reduced ? 0 : waterClock(),
      disc: [deck.platter.position.x, PLATTER.top + RECORD.h, deck.platter.position.z, disc ? RECORD.r : 0],
      spin: vinyl.disc?.rotation.y ?? 0,
      fig: figLight === null ? gourd.light() : [...gourd.light().slice(0, 3), figLight] as [number, number, number, number],
      // the name block: L+48 to L+420, 84u to 320u from the top (shots.ts NAME_BLOCK)
      // (r27 run 5: the summary's plate (PLATE, 3840 by 560) has its name ground left of the table, x 1040 to 1740, y 20 to 380 of that frame: the short groves a wide wall carries stood in it)
      keep: shot === 'PLATE' ? [1040, 180, 1740, 540].map((n) => (n * canvas.width) / 3840) as [number, number, number, number] : named ? [48 * k, canvas.height - 320 * k, 420 * k, canvas.height - 84 * k] : null,
      rig: dealing ? DEAL_MM / 1000 + 0.2 : sleeveView.shown || teaView.shown ? sleeveView.depth + 0.2 : card.shown && cd.fly > 0.5 && !stay ? 0.6 : 0, // (amendment 11: set down, the cartridge is the scene's object, not the lens's)
    })
  }
  /** the kettle's handle on the frame as its brush stroke was last laid (lines.ts `Chain.pts`; null: no such stroke stands) */
  let bailRun: readonly number[] | null = null
  const print = (byTick = false) => {
    // run 8: the first frame waits for the print pass's two programs frame by frame, the page left free (a fresh browser takes seconds to link them, and
    // held the page for all of it: what stands under the canvas, the plate on `/`, stays meanwhile). After 20 s the print waits for them itself, as before.
    // (r27 run 3: the wait is free time on the page's side: the sleeves' inside strips are painted in it, one a frame)
    // (R43: and the other theme is made ready in it, a piece a frame: `ahead`)
    // (briefs/r43-drawing.md: nor is the first frame printed before the other theme's own parts are made (`prep` under 4: the second kit, its table, its
    // programs sent): where this theme links at once, a returning visitor's case, that work fell on the desk as it first stood and turned, and on a first
    // change of theme. It is done under the plate instead, 12 ms of it a frame once this theme has linked (a piece a frame until then, as before); a link
    // is still never waited for on the other theme's account. `byTick`: only the frames' own print holds for it: a scene built anew over a canvas that
    // already shows one (`createFeedScene` rebuild) prints at once, as it did)
    // (briefs/r43-first-use.md: the desk is not said ready before the other theme is whole: made, linked, uploaded, its own first frame drawn once under
    // the plate and the GPU through with it (`prep.first`, `prep.whole`). Until then no caller's print is the first frame, a synchronous one's neither:
    // `resize` printed it with the other theme a stage or two made, and that theme's first use then fell on the desk as it stood, or inside a first
    // change of theme. Nothing is waited on but the work itself: the pieces, the GPU's own word, and now the other theme's links too, a frame at a time
    // with the page left free (the first desk comes that much later: the rule above no longer holds for a first build). `again`: a scene built anew over
    // a canvas that shows one keeps the rule above, and makes the rest by its idle turns)
    const linked = ready || passes.linked()
    const held = !ready && (!linked || !teaFaces.settled || (again ? byTick && prep.stage >= 0 && prep.stage < 4 : !prep.whole()))
    if (held && performance.now() - made < 20000) {
      dirty = true
      if (linked && !again && prep.first()) return schedule()
      const until = performance.now() + (linked ? 12 : 0)
      const piece = ahead()
      while (piece && performance.now() < until && ahead()) { /* a piece more */ }
      if (!piece) passes.warm()
      return schedule()
    }
    paint()
    if (ready) return
    ready = true
    stamps.ready = performance.now()
    options.onEvent({ type: 'ready' })
    later(idle)
  }
  /** a frame, printed as the scene stands; `print` is this and the first frame's wait */
  const paint = () => {
    stamps.linked ??= performance.now()
    // round 5: a caster moved (a sleeve rose): no rain mark is left standing over it
    if (bake) weather?.redraw()
    // amendment 07 §1: the disc is 5 mm thick where it lies on the platter; in the air and in its sleeve it is the 3 mm the pockets were cut for
    for (const r of deck.records) r.group.scale.y = Math.abs(r.group.position.y - PLATTER.top) < 0.5 && Math.abs(r.group.quaternion.x) + Math.abs(r.group.quaternion.z) < 0.01 ? 1 : RECORD.thin / RECORD.h
    // round 5: the lantern's light falls on what stands under it, where it hangs now (its rod swings clear of an overhead lens)
    lightNow()
    if (sleeveView.shown || teaView.shown) laySleeve() // the leader follows the stylus; the round its cup
    if (lantern && look?.theme === 'dark') passes.setPool((lantern.glow.min[0] + lantern.glow.max[0]) / 2, (lantern.glow.min[2] + lantern.glow.max[2]) / 2, POOL, lantern.glow.min[1] - FLOOR_Y)
    // round 4c: a part of the awning came or went: the shadow mask and the glow are baked with it
    if (weather?.draw(weatherView)) bake = true
    passes.setPanes(weather?.panes?.geometry ?? null, weather?.panes?.tau ?? 0) // R41: the awning's glass, as the frame just laid out has it
    if (weather) passes.setRings(weather.waves.drops, weather.waves.poles) // run 20: the rain's rings are waves of the water's own surface
    // amendment 07 §1(a): the brush line is laid anew when the lens or a part moved
    if (bake) {
      const chains = layChains()
      // (the kettle's handle is this stroke and no part: a change of theme's drawing has it from the stroke's own chain, `drawWire`)
      bailRun = (tea?.bail && chains.find((c) => c.name === 'kettle')?.pts) || null
      passes.lines.set(chains, size.w, size.h, size.u, size.dpr)
    }
    renderer.info.reset() // `info().calls` is the whole frame's draw calls, not the last pass's
    passes.render(canvas.width, canvas.height, size.dpr, bake)
    if (tea2 && (shot === 'MAIN' || shot === 'TEA')) reading?.draw(renderer, camera)
    if (change) drawWire()
    prints++
    draws++
    dirty = bake = false
  }
  /**
   * r27 run 3, speed (the owner: "the website currently runs laggy"): after `ready`, while nothing moves, what a view would otherwise make in its move's
   * first frame is made one piece a turn: a sleeve's inside strip not yet painted, then a program not yet compiled.
   */
  const later = (fn: () => void) => void (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(fn, { timeout: 600 }) : window.setTimeout(fn, 200))
  /**
   * R43 (briefs/r43-cold-switch.md): the other theme is made ready by the same turns, and before `ready` by the frames that wait for this theme's link: a
   * first change of theme at `ready` found none of it made. A piece a call, in this order: the other theme's passes to the compiler (a theme's long link:
   * it runs beside this theme's own), this theme's strips, the rest of the other theme (`prep`), then its strips. True where a piece was made.
   */
  const ahead = () => (prep.stage === 0 && prep.step()) || sleeveView.warm(true) || prep.step() || sleeveView.warm()
  const idle = () => {
    if (disposed) return
    // (nothing is made while a change of theme is shown: its frames are the page's; a reading made after the other theme was is given its twin here)
    // (`prep.first`: only where the desk was shown before the other theme was whole: a scene built anew, a context restored, the 20 s)
    if (busy || change || timeline.active('cut') || timeline.active('move') ? true : card.warm() || ahead() || prep.first() || passes.warm() || (prep.ready && !!reading?.lone && (reading.twin(), true)) || prep.pending) later(idle)
  }

  /** §4: the last push (when, which way), and a held angle (captures: `info`'s harness only) */
  const pushed = { t0: -1e9, dir: 1 }
  let swayHeld: number | null = null
  /** r26 (speed): the angle the lantern was last drawn at: it is drawn again when it has swung a twelfth of its rest swing on (0.125 degrees, under half a px in MAIN): seven to eleven whole frames a second where its sway asked sixty */
  let swung = Infinity
  /** amendment 09 §10: the last tick the tea view was not at rest (its stillness begins 4 s on) */
  let teaStir = 0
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
    // amendment 09 §10 (the owner: "the website currently runs laggy"): what may move at rest is listed by view, and in two views it is nothing: the tea
    // view 4 s after the cup has landed, and CONTACT once the card is handed over. There the steam, the wall's drift, the lantern's sway, the tea's ring
    // and the platter all hold, and no frame is drawn until an input (`frames()` stands still)
    // (run 29, the tile's road: no wisps are drawn there, so the 4 s they were given is not waited: the view is at rest as soon as its last clip has
    // ended: the leaves' turn, the dabs' border, the tide line)
    if (shot !== 'TEA' || (tea2 ? reading?.moving : tv.grow < 1) || whip || timeline.active(tea2 ? undefined : 'cut')) teaStir = now
    const quiet = (shot === 'TEA' && now - teaStir > (tea2 ? 0 : 4000)) || (shot === 'CONTACT' && handed && !timeline.active('cut') && !timeline.active('move'))
    // amendment 09 §2: wisps for 4 s after the pour and after each sip, then none (one last frame without them); none over the empty cup
    // (run 24: none on the tile's road: those wisps are the lens cup's)
    const wisps = !tea2 && !quiet && teaL.layer < 3
    if (shot === 'TEA' && (quiet !== teaQuiet || teaView.steamOn !== wisps)) { teaQuiet = quiet; teaView.steam(wisps); dirty = true }
    // §A3: the marks step 24 times a second, after the lens has moved
    const marked = !!marks?.live
    if (marks?.step(now, frameU(), projU)) dirty = true
    // ink look: steam at six steps a second, the leaf shadow at four; both are flat shapes and cast nothing
    if (tea && !reduced && !arriving && !quiet && Math.floor(now / (1000 / 6)) !== steamStep) {
      steamStep = Math.floor(now / (1000 / 6))
      tea.steam(steamStep % 8)
      dirty = true
    }
    // §A5: the weather's clock stands while a change is in flight; its rain and landings keep stepping
    // amendment 07 (review 17): and outside MAIN, so the visitor comes back to the weather he left
    // (R41, decision D6: a held state's passage plays in ASK as in MAIN: the awning is built or taken down before the visitor there; the cycle itself advances in MAIN only)
    if (weather?.tick(now, weatherClock(shot, ready, busy, dt) || (shot === 'ASK' && ready && !busy && weather.passing ? dt : 0), dt)) dirty = true
    if (fieldTick(dt)) dirty = true
    syncFit(true)
    const sway = weather?.sway ?? { mm: undefined, ms: 250 }
    if (screen && !reduced && !arriving && !quiet && (!ask || answering) && Math.abs(now - driftAt) >= (answering ? 125 : sway.ms)) {
      driftAt = now
      driftStep = (driftStep + 1) % 24
      screen.drift(driftStep, sway.mm)
      dirty = true
    }
    // direction 04 §4: the lantern sways on its hook (1.5 degrees, 7 s) and answers a push (7 degrees, damped over 5 s);
    // pool, highlight and shadows follow every frame. Reduced motion: it hangs still.
    if (passes.d04 && lantern && !reduced && !quiet) {
      const since = now - pushed.t0
      const push = since < SWAY.damp ? pushed.dir * SWAY.push * Math.exp((-3.2 * since) / SWAY.damp) * Math.cos((2 * Math.PI * since) / SWAY.swing) * (1 - since / SWAY.damp) : 0
      const due = (swayHeld ?? SWAY.rest * Math.sin((2 * Math.PI * now) / SWAY.period)) + push
      if (swayHeld !== null ? due !== swung : Math.abs(due - swung) >= SWAY.rest / 12) {
        lantern.swing((swung = due))
        if (lantern.shown) dirty = bake = true
      }
    }
    // §8: the figure held: its shards drift (the rise and the drain are clips)
    // (r27 run 4: held back only by its own rise or close: under any other cut, an answer's bar, the first 400 ms of a shake were never drawn)
    if (ask && gourd.at >= FIGURE.ready && !askClip) {
      gourd.place(FIGURE.ready, reduced && !gourd.shaking ? null : now)
      if (!reduced || gourd.shaking) dirty = true
    }
    // amendment 03 §2: one ring on the tea every 7.5 s (its life 2.4 s), twelve steps a second; none under reduced motion
    if (teaView.shown && !quiet) {
      const age = reduced || tv.grow < 1 ? -1 : ((now / 1000) % TEA_VIEW.ring) / 2.4
      const step = age > 1 ? -1 : Math.floor(age * 29) / 29
      if (step !== ringStep) { ringStep = step; teaView.ring(step); dirty = true }
      // (amendment 06 §2: the two wisps waver, eight steps a second)
      const tick = reduced ? 0 : Math.floor(now / 125)
      if (tick !== teaTick) { teaTick = tick; teaView.clock(tick / 8); dirty = true }
    }
    spun = still || quiet ? 0 : spun + dt
    const priorAngle = deck.platter.rotation.y
    const turned = !still && !quiet && (dirty || spun >= SPIN_MS) && vinyl.spin(spun)
    if (turned && deck.platter.rotation.y > priorAngle) turns++
    if (turned) spun = 0
    // R43: a change of theme in flight is drawn over whole frames (its veil lies on the canvas: a part's print would lay it twice)
    if (change) stepChange(now)
    if (disposed) return // (no table could be made and the scene was built anew: this one is gone)
    // (briefs/r43-quiet-entry.md, `!ready`: `prep.first` paints, and a paint clears `dirty`: on a shot at rest (TEA entered by its own link) nothing set it
    // again, so no tick asked `print` whether the GPU was through (`prep.whole`), the desk was never said ready and the 20 s were never reached. Until
    // `ready` every tick prints: `print` holds, schedules the next and ends the wait itself)
    if (dirty || !ready) print(true)
    // (`!change`: the frame the drawing stands alone in was printed whole by `commitChange`: the platter's box printed again over it would stand bare in the drawing)
    else if (turned && platterRect && !change) {
      renderer.info.reset()
      passes.setClock(reduced ? 0 : waterClock()) // (owner direction 17: the water moves with the platter's own draws)
      passes.render(canvas.width, canvas.height, size.dpr, false, platterRect)
      draws++
    }
    frames.cost.push(performance.now() - began)
    // the frames of the change in flight and of its marks, apart: `info().frameMs.change`
    if (busy || marked) {
      frames.change.cost.push(frames.cost[frames.cost.length - 1])
      if (frames.gap.length) frames.change.gap.push(frames.gap[frames.gap.length - 1])
    }
    for (const list of [frames.cost, frames.gap]) if (list.length > FRAMES) list.splice(0, list.length - FRAMES)
    if (timeline.active() || (!reduced && visible)) schedule()
    else last = 0
  }

  // -- hover and pick ---------------------------------------------------------
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  /** the object the last ray struck, whatever the view lets answer (amendment 09 §7: a click on one that is not the view's own is told as `inert`) */
  let struck: string | undefined
  /** What is under a client point. Hover and pick both ask this, on the same state. */
  const under = (clientX: number, clientY: number): { target: SceneTarget; index?: number } => {
    const r = canvas.getBoundingClientRect()
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2)
    raycaster.setFromCamera(ndc, camera)
    const hits = raycaster.intersectObjects(pickable, false).filter((h) => h.object.visible && h.object.parent?.visible)
    const named = (h?: THREE.Intersection) => h?.object.userData.object as string | undefined
    struck = named(hits[0])
    // amendment 03 §1: the sleeve and its insert at the lens cover what stands behind them: nothing there answers
    if (sleeveView.shown) {
      const [x, y] = [(clientX - r.left) / size.u, (clientY - r.top) / size.u]
      if ([sleeveView.boxU.insert].some((b) => x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[2])) return { target: null }
    }
    if (teaView.shown && Math.hypot((clientX - r.left) / size.u - teaView.boxU.at[0], (clientY - r.top) / size.u - teaView.boxU.at[1]) <= teaView.boxU.r) return { target: null }
    // amendment 04 §1, §7: one gourd, two targets: the collar's box grown to 56c x 44c takes the pointer before the gourd does (not in ASK: inert; not in CONTACT: the whole gourd closes)
    if (named(hits[0]) === 'gourd' && !ask && !contact && shot !== 'CONTACT') {
      const b = slotBox()
      const [c, mx, my] = [Math.min(size.u, 1), clientX - r.left, clientY - r.top]
      const [gx, gy] = [Math.max(0, 56 * c - (b.right - b.left)) / 2, Math.max(0, 44 * c - (b.bottom - b.top)) / 2]
      if (mx >= b.left - gx && mx <= b.right + gx && my >= b.top - gy && my <= b.bottom + gy) return { target: 'slot' }
    }
    // amendment 03 §2: the cup and the kettle answer in MAIN alone (About)
    if (named(hits[0]) === 'tea' && shot !== 'MAIN') return { target: null }
    if (ask && single?.progress === 1 && named(hits[0]) === 'single') {
      const { origin, direction } = raycaster.ray
      const t = (single.group.position.y + SINGLE.h / 2 - origin.y) / direction.y
      const r = Math.hypot(origin.x + direction.x * t - single.group.position.x, origin.z + direction.z * t - single.group.position.z)
      const k = (SINGLE.r - 9 - r) / ((SINGLE.r - 45) / questionCount())
      if (t > 0 && k >= 0 && k < questionCount()) return { target: 'band', index: Math.floor(k) }
      if (t > 0 && r >= 32 && r < 45) return { target: 'band', index: questionCount() }
    }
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
    // amendment 01 §6: the order is a ring: the seats front to back as they stand
    const row = crate.sleeves.map((_, k) => k).sort((a, b) => crate.sleeves[a].slot - crate.sleeves[b].slot)
    const visibleRow = row.slice(0, FAN_CAPACITY)
    const seats = visibleRow.map((k) => face(crate.sleeves[k].base, vinyl.seat(k)))
    const lit = vinyl.highlight
    const out = lit === null || !visibleRow.includes(lit) ? null : { index: visibleRow.indexOf(lit), face: face(crate.sleeves[lit].base, vinyl.target(lit)) }
    const sleeve = pickSleeve(origin.toArray(), direction.toArray(), seats, out, SLEEVE.size)
    if (sleeve && !(other && other.distance < sleeve.distance - 1)) return { target: 'sleeve', index: row[sleeve.index] }
    return { target: (named(other) as SceneTarget) ?? null }
  }
  /** r26, the owner's direction 13, point 7: in a view the other objects stay drawn and are "unclickable unless the user presses ESC, or navigates from the top bar": only the view's own subject answers the pointer (no hover line, no pick) */
  // (run 19: the crate is the sleeve view's own too. DESIGN.md section 9: "The crate there, Escape or `BACK TO THE CRATE` closes"; it was left out in run 9)
  const OWN: Partial<Record<ShotName, SceneTarget[]>> = { CRATE: ['crate', 'sleeve'], SLEEVE: ['deck', 'band', 'crate'], TEA: [], ASK: ['gourd', 'single', 'band', 'ask'], CONTACT: ['gourd', 'slot'] }
  const own = (hit: { target: SceneTarget; index?: number }): { target: SceneTarget; index?: number } => ((OWN[shot]?.includes(hit.target) ?? true) ? hit : { target: null })
  const none: [number, number] = [-1, -1]
  /** the collar's box on the frame, CSS px */
  const slotBox = () => boxOf(gourd.slot.corners)
  /**
   * Amendment 04 §1 (the owner: "highlight it differently"): the slot's hover is not a line. The card answers for itself: it
   * stands 0.10 W out of the slot in 160 ms and its grip edge turns from `jade` to `rain`; off it, it seats in 120 ms.
   */
  let slotHot = false
  const hoverSlot = (on: boolean) => {
    if (on === slotHot || contact) return
    slotHot = on
    const [from, to] = [cd.out, on ? 0.1 * gourd.slot.W : 0]
    const run = (k: number) => {
      cd.out = from + (to - from) * easeInOut(k)
      const outNow = cd.out > 0.01
      card.show(outNow); card.pale(outNow); gourd.slot.seated(!outNow)
      card.place(cd.out, 0, null, size.w, size.h)
    }
    timeline.drop('slot')
    if (reduced || !ready) { run(1); return invalidate() }
    timeline.add(performance.now(), [{ at: 0, dur: on ? CARD_MS.hover : 120, key: 'slot', group: 'fx', run }])
    schedule()
  }
  /** The hovered object's outline prints jade (the lamp's chain and bead instead, §A7); the sheet's edge is the DOM's and stays ink. */
  const applyHover = () => {
    const { target, index } = hover
    lamp.setHot(target === 'tassel')
    hoverSlot(target === 'slot')
    const sleeve = target === 'sleeve' && index !== undefined ? crate.sleeves[index] : undefined
    const lit = vinyl.highlight === null ? undefined : crate.sleeves[vinyl.highlight]
    passes.setHot(target === 'crate' ? crateIds : target === 'tea' ? teaIds : target === 'deck' ? deckIds : target === 'gourd' ? gourd.ids : target === 'lantern' ? lantern.ids : sleeve ? [sleeve.id, sleeve.id] : none, lit ? [lit.id, lit.id] : none)
    invalidate()
  }
  /** where the pointer last was over the canvas (client px), or null */
  let at: { x: number; y: number } | null = null
  /** Report what the pointer is on, if that changed. Also run when the fan turns: the same point then means a sleeve, or the crate. */
  const point = () => {
    if (cutting) return pointer
    const next = own(at ? under(at.x, at.y) : { target: null })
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
  /** §4: a click on the lantern pushes it (away from the side clicked) */
  const pushLantern = (dir: -1 | 1 = 1) => {
    if (reduced) return
    pushed.t0 = performance.now()
    pushed.dir = dir
    schedule()
  }
  const onClick = (e: MouseEvent) => {
    if (cutting) return
    // A click's coordinates are whole px and a pointermove's are not: on a band's edge the same pointer named two
    // sleeves (hover 01 at y 191.6, pick 02 at y 191). The pick is asked at the pointer's own last position when
    // the click is that pointer; a touch has no hover and is asked where it landed. Either way the click reports
    // its hover first, on the state as it is now, so the pick is always what the hover says.
    if (!at || Math.abs(at.x - e.clientX) > 1 || Math.abs(at.y - e.clientY) > 1) at = { x: e.clientX, y: e.clientY }
    const picked = point()
    if (picked.target === 'lantern') pushLantern(at.x < canvas.getBoundingClientRect().left + anchors().objects.lantern.x ? 1 : -1)
    if (picked.target) options.onEvent({ type: 'pick', ...picked })
    else if (struck && OWN[shot]) options.onEvent({ type: 'inert', target: (struck.startsWith('sleeve-') ? 'crate' : struck) as SceneTarget })
  }
  // The context is back (three.js has rebuilt its GL state on this same event, registered before this one):
  // nothing of the old frame exists, so print a whole one, tape and shadows included.
  const onRestored = () => {
    prep.cool() // (R43: the other theme's programs went with the context)
    if (ready) later(idle) // (and are made again by the idle turns)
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
  /**
   * Round 3d: the CSS-px box of boxes given by their corners (eight each, x then y then z, as `cornersOf` writes them),
   * as far as the lens sees them: a box the lens cuts is clipped face by face. Null when none of it is in the frame.
   */
  const FACES = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]
  const seenBox = (points: V3[]): AnchorBox | null => {
    let b: AnchorBox & { cut?: boolean } = boxOf(points)
    if (b.cut) {
      const seen: { x: number; y: number }[] = []
      for (let i = 0; i + 8 <= points.length; i += 8) for (const f of FACES) seen.push(...clipFace(f.map((k) => points[i + k])))
      if (!seen.length) return null
      b = { left: Math.min(...seen.map((q) => q.x)), top: Math.min(...seen.map((q) => q.y)), right: Math.max(...seen.map((q) => q.x)), bottom: Math.max(...seen.map((q) => q.y)) }
    }
    const box = { left: Math.max(0, b.left), top: Math.max(0, b.top), right: Math.min(size.w, b.right), bottom: Math.min(size.h, b.bottom) }
    return box.right - box.left >= 2 && box.bottom - box.top >= 2 ? box : null
  }
  /** Block points to CSS px. */
  const zoneCss = ([x0, y0, x1, y1]: Zone): AnchorBox => {
    const left = size.w / 2 - (BLOCK.w / 2) * size.u
    return { left: left + x0 * size.u, top: y0 * size.u, right: left + x1 * size.u, bottom: y1 * size.u }
  }
  /** Direction 03: a zone in u from the viewport's left edge (L+), as block points, and as CSS px. */
  const zoneBlock = ([x0, y0, x1, y1]: Zone): Zone => [x0 - (frameW() - BLOCK.w) / 2, y0, x1 - (frameW() - BLOCK.w) / 2, y1]
  const textZone = () => zoneBlock(zoneOf(shot, narrow()))
  /** Amendment 01 §A7: the ribbed panel's visible face (four points) and the named zones, CSS px. */
  const wallAnchors = (glass: NonNullable<typeof screen>): Pick<Anchors, 'silk' | 'zones' | 'solids'> => {
    const face = clipFace(wallFace(glass.panel.min[0], glass.panel.max[0], glass.panel.min[1], glass.panel.max[1], glass.panel.max[2]))
    // a face cut by the frame's corner has five or six points: the bluntest is dropped until four are left
    const area = (i: number) => {
      const [a, b, c] = [face[(i + face.length - 1) % face.length], face[i], face[(i + 1) % face.length]]
      return Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y))
    }
    while (face.length > 4) face.splice(face.reduce((least, _, i) => (area(i) < area(least) ? i : least), 0), 1)
    const core = clipFace(wallFace(glass.core.min[0], glass.core.max[0], glass.core.min[1], glass.core.max[1], glass.core.max[2]))
    const box = core.length < 3 ? null : { left: Math.min(...core.map((p) => p.x)), top: Math.min(...core.map((p) => p.y)), right: Math.max(...core.map((p) => p.x)), bottom: Math.max(...core.map((p) => p.y)) }
    return { silk: face.length === 4 ? [face] : [], zones: { z1: zoneCss(ZONES.z1), z2: zoneCss(ZONES.z2), core: box, text: zoneCss(textZone()) }, solids: solids() }
  }
  /** Round 3d: the solid things in the frame as CSS-px boxes, cut to the canvas; one out of the frame is left out. */
  const solids = (): NonNullable<Anchors['solids']> => {
    const things: [string, V3[]][] = [
      ['lantern', parts((name) => name === 'lantern' || name === 'tassel')],
      ['crate', parts((name) => name === 'crate' || name.startsWith('sleeve-'))],
      ['deck', parts((name) => name === 'deck')],
      ['tea', tea ? [...corners(tea.tray), ...corners(tea.pot), ...corners(tea.cup)] : []],
      // round 5: the arm's headshell and stylus head, where the arm stands (the track shot's legend keeps off it)
      ['cartridge', deck.cartridge.flatMap(cornersOf)],
      ['gourd', corners(gourd.box)],
      ['figure', shot === 'ASK' ? corners(gourd.figure) : []],
    ]
    const out: NonNullable<Anchors['solids']> = []
    for (const [name, points] of things) {
      const box = points.length ? seenBox(points) : null
      if (box) out.push({ name, ...box })
    }
    // amendment 02 §B7: the roof's solid parts while it is up (an overhead lens draws none of them): a box per eave
    // side, per lit slab and per post, each clipped to the lens
    const roof = awnNow() === 'object' ? weather?.roofSolids : null
    const seen = (name: string, points: V3[], faces: number[][]) => {
      const qs = faces.flatMap((f) => clipFace(f.map((k) => points[k])))
      const box = { left: Math.max(0, Math.min(...qs.map((q) => q.x))), top: Math.max(0, Math.min(...qs.map((q) => q.y))), right: Math.min(size.w, Math.max(...qs.map((q) => q.x))), bottom: Math.min(size.h, Math.max(...qs.map((q) => q.y))) }
      if (qs.length && box.right - box.left >= 1 && box.bottom - box.top >= 1) out.push({ name, ...box })
    }
    // (run 3: each box is sent under its old name and as 'awning': the stage may read either)
    for (const name of ['roof-eave', 'awning']) for (const e of roof?.eave ?? []) {
      const faces = Array.from({ length: e.length / 2 - 1 }, (_, i) => [i, i + 1, e.length - 2 - i, e.length - 1 - i])
      seen(name, e, faces)
    }
    for (const name of ['roof-post', 'awning']) for (const p of roof?.post ?? []) seen(name, p, [[0, 1, 1, 0]])
    return out
  }

  const anchors = (): Anchors => {
    const mid = (b: { min: V3; max: V3 }) => toCss((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2)
    const objects: Anchors['objects'] = {
      crate: toCss(...crate.anchor),
      deck: toCss(...deck.anchor),
      lamp: mid(lamp.box),
      // the middle of the carriage's top face (its head stands 46 high on the bridge), where it is now
      carriage: toCss(desk.carriage.position.x, desk.carriage.position.y + 46, desk.carriage.position.z),
    }
    if (look) {
      // direction 02 §5, §6: the stylus tip (the leader's foot) and P, the platter's centre on the record's top
      const tip = stylusAt()
      objects.stylus = toCss(tip.x, tip.y, tip.z)
      objects.platter = toCss(deck.platter.position.x, PLATTER.top + RECORD.h, deck.platter.position.z)
    }
    if (shot === 'MAIN' && size.w) {
      const angle = THREE.MathUtils.degToRad(SCREEN.yawDeg)
      const wallFoot = (x: number) => toCss(Math.cos(angle) * x - Math.sin(angle) * SCREEN.z, FLOOR_Y, Math.sin(angle) * x + Math.cos(angle) * SCREEN.z)
      const a = wallFoot(-1400), b = wallFoot(1400), x = 96 * size.u
      const footAt = (at: number) => ({ x: at, y: a.y + (b.y - a.y) * (at - a.x) / (b.x - a.x || 1) })
      objects.waterline = footAt(x)
      // R41 (r41-design.md section 7): the same line under the signature's two ends, x 48c and 420c (c: the DOM's unit, min(u, 1px))
      const c = Math.min(size.u, 1)
      objects.waterlineA = footAt(48 * c)
      objects.waterlineB = footAt(420 * c)
    }
    // each object's projected box as two more points (top-left, bottom-right), for the stage's DOM targets
    // direction 04 §8: the gourd, its mouth and the figure's box as it stands formed; `single` and `lamp` stay as aliases
    objects.gourd = objects.single = mid(gourd.box)
    objects.gourdMouth = toCss(...gourd.mouth)
    objects.lantern = objects.lamp
    const s = desk.boxes?.slab
    if (s) { objects.tableL = toCss(s.min[0], s.max[1], s.max[2]); objects.tableR = toCss(s.max[0], s.max[1], s.max[2]) }
    // direction 04 §3's ratios are read off these: the plinth's near edge, the front sleeve's foot, the gourd's and the kettle's plumb lines
    objects.plinthL = toCss(deck.box.min[0], TOP_Y, deck.box.max[2]); objects.plinthR = toCss(deck.box.max[0], TOP_Y, deck.box.max[2])
    objects.sleeveL = toCss(crate.box.max[0] - 17.5 - SLEEVE.size, TOP_Y, crate.box.max[2]); objects.sleeveR = toCss(crate.box.max[0] - 17.5, TOP_Y, crate.box.max[2])
    objects.gourdFoot = toCss(GOURD.x, TOP_Y, GOURD.z); objects.gourdTop = toCss(GOURD.x, TOP_Y + GOURD.h, GOURD.z)
    if (tea) { const m = (tea.pot.min[0] + tea.pot.max[0]) / 2, z = (tea.pot.min[2] + tea.pot.max[2]) / 2; objects.kettleFoot = toCss(m, tea.pot.min[1], z); objects.kettleTop = toCss(m, tea.all.max[1], z) }
    for (const [name, b] of [['lamp', lamp.box], ['lantern', lamp.box], ['crate', crate.box], ['deck', deck.box], ['single', gourd.box], ['gourd', gourd.box], ['figure', gourd.figure], ['figureHead', gourd.head], ...(tea ? [['kettle', tea.all] as const, ['tea', { min: tea.tray.min, max: tea.all.max }] as const] : [])] as const) {
      const css = boxCss(b.min, b.max)
      objects[`${name}Min`] = { x: css.left, y: css.top }
      objects[`${name}Max`] = { x: css.right, y: css.bottom }
    }
    // R41 (contract.ts): in ASK the two reading rectangles of the projected field as the lens stands (its rain pose included)
    if (shot === 'ASK') for (const [name, which] of [['askText', 'questions'], ['askAnswer', 'answer']] as const) {
      const b = fieldBox(which)
      if (b) { objects[`${name}Min`] = { x: b.left, y: b.top }; objects[`${name}Max`] = { x: b.right, y: b.bottom } }
    }
    // amendment 01 §8: the awning as it stands (roof, valance and poles): its box; absent while none stands or the shot draws none
    if (weather && weather.info.awning > 0 && awnNow() === 'object') {
      const q = weather.outline.map((p) => toCss(...p))
      objects.awningMin = { x: Math.min(...q.map((c) => c.x)), y: Math.min(...q.map((c) => c.y)) }
      objects.awningMax = { x: Math.max(...q.map((c) => c.x)), y: Math.max(...q.map((c) => c.y)) }
    }
    // Sleeves, where they are going (never half way through a move). `sleeveTop-k`: the middle of its top edge,
    // drawn out if it is the highlighted one. `sleeve-k`: the middle of its spine label's row at its seat, which
    // is inside its hit region whatever is highlighted.
    // amendment 01 §6: the chosen (front) sleeve's cover in CRATE, as it stands squared to the lens: its four corners and its box
    if (shot === 'CRATE' && vinyl.fan) {
      const f = face(crate.sleeves[vinyl.front].base, vinyl.target(vinyl.front))
      const at = (x: number, y: number) => toCss(...add(add(f.o, f.up, y), [1, 0, 0], (x * SLEEVE.size) / 2))
      const [tl, tr, br, bl] = [at(-1, SLEEVE.size), at(1, SLEEVE.size), at(1, 0), at(-1, 0)]
      Object.assign(objects, { coverTL: tl, coverTR: tr, coverBR: br, coverBL: bl, coverMin: { x: Math.min(tl.x, bl.x), y: Math.min(tl.y, tr.y) }, coverMax: { x: Math.max(tr.x, br.x), y: Math.max(bl.y, br.y) } })
    }
    // amendment 03 §1: the sleeve view's two squares at rest (they ride the lens: u on the frame at every width)
    if (shot === 'SLEEVE') {
      const [h, i, a, b, u] = [SLEEVE_VIEW.home, SLEEVE_VIEW.sheet, SLEEVE_VIEW.side, SLEEVE_VIEW.insert, size.u]
      const at = (x: number, y: number) => ({ x: x * u, y: y * u })
      Object.assign(objects, { sleeveTL: at(h[0], h[1]), sleeveTR: at(h[0] + a, h[1]), sleeveBR: at(h[0] + a, h[1] + a), sleeveBL: at(h[0], h[1] + a), sleeveMin: at(h[0], h[1]), sleeveMax: at(h[0] + a, h[1] + a), insertMin: at(i[0], i[1]), insertMax: at(i[0] + b, i[1] + b) })
    }
    // amendment 04 §1, §2: the slot (the collar's box, not grown); and the mesh card while it is shown in flight
    { const b = slotBox(); Object.assign(objects, { slot: toCss(...gourd.slot.at), slotMin: { x: b.left, y: b.top }, slotMax: { x: b.right, y: b.bottom } }) }
    if (card.shown && contact) {
      const q = card.corners().map((p) => toCss(...p))
      Object.assign(objects, { cardTL: q[0], cardTR: q[1], cardBR: q[2], cardBL: q[3], card: { x: (q[0].x + q[2].x) / 2, y: (q[0].y + q[2].y) / 2 }, cardMin: { x: Math.min(...q.map((c) => c.x)), y: Math.min(...q.map((c) => c.y)) }, cardMax: { x: Math.max(...q.map((c) => c.x)), y: Math.max(...q.map((c) => c.y)) } })
      // amendment 11 section 4: each face words stand on, as its flat top's four corners (the face is turned and leaned: the stage lays its words by one matrix3d from these); `Min`/`Max`: the box round the four
      if (stay) for (const [name, pts] of Object.entries(card.faces())) {
        const q4 = pts.map((p) => toCss(...p))
        ;['TL', 'TR', 'BR', 'BL'].forEach((c, i) => { objects[`${name}${c}`] = q4[i] })
        objects[`${name}Min`] = { x: Math.min(...q4.map((c) => c.x)), y: Math.min(...q4.map((c) => c.y)) }
        objects[`${name}Max`] = { x: Math.max(...q4.map((c) => c.x)), y: Math.max(...q4.map((c) => c.y)) }
      }
    }
    objects.figureReachMin = objects.figureMin; objects.figureReachMax = objects.figureMax // (amendment 04 §6: `figure` is the room now: fixed, every pose inside it)
    // amendment 03 §2: the round at rest (it rides the lens), the real cup's rim and the steam's top
    if (shot === 'TEA' && tea2) {
      const [cx, cy, r] = cupU()
      Object.assign(objects, { roundCentre: { x: cx * size.u, y: cy * size.u }, roundRadius: { x: r * size.u, y: r * size.u } })
    } else
    if (shot === 'TEA') Object.assign(objects, { roundCentre: { x: TEA_VIEW.at[0] * size.u, y: TEA_VIEW.at[1] * size.u }, roundRadius: { x: TEA_VIEW.tea * size.u, y: TEA_VIEW.r * size.u }, fieldRadius: { x: TEA_VIEW.field * size.u, y: TEA_VIEW.field * size.u } })
    if (tea) {
      const [b, sb] = [tea.cup, tea.steamBox]
      const rim = boxCss([b.min[0], b.max[1] - 1, b.min[2]], b.max)
      // (amendment 06 §5: the cup where it is: before the lens or in flight, the lens cup's own circle)
      const [ca, cr] = [teaView.boxU.at, teaView.boxU.r]
      if (teaView.shown) Object.assign(objects, { cupRim: { x: ca[0] * size.u, y: ca[1] * size.u }, cupRimMin: { x: (ca[0] - cr) * size.u, y: (ca[1] - cr) * size.u }, cupRimMax: { x: (ca[0] + cr) * size.u, y: (ca[1] + cr) * size.u } })
      else Object.assign(objects, { cupRim: toCss((b.min[0] + b.max[0]) / 2, b.max[1], (b.min[2] + b.max[2]) / 2), cupRimMin: { x: rim.left, y: rim.top }, cupRimMax: { x: rim.right, y: rim.bottom } })
      Object.assign(objects, { steamTop: toCss((sb.min[0] + sb.max[0]) / 2, sb.max[1], (sb.min[2] + sb.max[2]) / 2) })
    }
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
    return { cover: sleeveTurn.amount > 0 ? boxOf(cornersOf(sleeveTurn.cover)) : null, foldY: 0, sheetLeft: 0, sheetRight: 0, objects, plate, rows: { H: 0, F: 0 }, ...(screen ? wallAnchors(screen) : {}) }
  }

  /**
   * Direction 03 §3 zone test, on the printed frame: the share of a zone's pixels within 0.04 of the zone's median
   * relative luminance, and that median.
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
    const lum = new Float32Array(w * h)
    const hist = new Uint32Array(1001) // 0.001 a bin
    for (let i = 0; i < lum.length; i++) {
      lum[i] = 0.2126 * LIN[px[i * 4]] + 0.7152 * LIN[px[i * 4 + 1]] + 0.0722 * LIN[px[i * 4 + 2]]
      hist[Math.min(1000, Math.floor(lum[i] * 1000))]++
    }
    let [seen, bin] = [0, 0]
    while (bin < 1000 && (seen += hist[bin]) < lum.length / 2) bin++
    const median = (bin + 0.5) / 1000
    let inside = 0
    for (let i = 0; i < lum.length; i++) if (Math.abs(lum[i] - median) <= 0.04) inside++
    return { share: inside / lum.length, median }
  }

  /**
   * `info().wall` and the zones are read back from the frame. Round 3b: never while a change or its marks are in
   * flight (the last reading stands), and once per printed frame, so `info()` can be asked every frame of a change.
   */
  type Lit = { share: number; lum: number }
  type Measured = { at: number; wall: ReturnType<typeof passes.measureWall>; zones: Record<'text' | 'z1' | 'z2', { share: number; median: number }>; lit: { disc: Lit; lantern: Lit & { shade: number; halo: number }; crate: Lit } }
  /** The printed frame's bytes (device px, the bottom row first). */
  const framePx = () => {
    const px = new Uint8Array(canvas.width * canvas.height * 4)
    renderer.setRenderTarget(null)
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, px)
    return px
  }
  /** The pixels of `px` inside the convex outline of points (CSS px) that pass `test`: their share of the frame and their median relative luminance. */
  const within = (px: Uint8Array, points: { x: number; y: number }[], test?: (i: number, x: number, y: number) => boolean): Lit => {
    const h = hull(points.map((p): P2 => [p.x * size.dpr, p.y * size.dpr]))
    if (h.length < 3) return { share: 0, lum: 0 }
    const [x0, x1] = [Math.max(0, Math.floor(Math.min(...h.map((q) => q[0])))), Math.min(canvas.width - 1, Math.ceil(Math.max(...h.map((q) => q[0]))))]
    const [y0, y1] = [Math.max(0, Math.floor(Math.min(...h.map((q) => q[1])))), Math.min(canvas.height - 1, Math.ceil(Math.max(...h.map((q) => q[1]))))]
    const hist = new Uint32Array(1001)
    let n = 0
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = ((canvas.height - 1 - y) * canvas.width + x) * 4
      if (!inHull([x + 0.5, y + 0.5], h) || (test && !test(i, x, y))) continue
      hist[Math.min(1000, Math.floor((0.2126 * LIN[px[i]] + 0.7152 * LIN[px[i + 1]] + 0.0722 * LIN[px[i + 2]]) * 1000))]++
      n++
    }
    let [seen, bin] = [0, 0]
    while (bin < 1000 && (seen += hist[bin]) < n / 2) bin++
    return { share: n / (canvas.width * canvas.height), lum: n ? (bin + 0.5) / 1000 : 0 }
  }
  /** a circle of radius `r` about the platter's axis at height `y`, CSS px */
  const ringCss = (r: number, y: number) => Array.from({ length: 48 }, (_, i) => toCss(deck.platter.position.x + r * Math.cos((i * Math.PI) / 24), y, deck.platter.position.z + r * Math.sin((i * Math.PI) / 24)))
  /**
   * Direction 03 §2 "who is brightest", read from the frame: the disc on the platter (the platter's top, or the record
   * on it), the lantern (its shade, and with it the halo: the pixels about the shade, to its shorter side out, that the
   * lamp changes; two more prints, lamp off and on again) and the crate with its sleeves (its box): each one's share
   * of the frame and median relative luminance.
   */
  const litParts = (): Measured['lit'] => {
    const px = framePx()
    const disc = within(px, vinyl.loaded !== null ? ringCss(RECORD.r, PLATTER.top + RECORD.h) : ringCss(PLATTER.r, PLATTER.top))
    const cb = boxOf(parts((name) => name === 'crate' || name.startsWith('sleeve-')))
    const crateLit = cb.cut ? { share: 0, lum: 0 } : within(px, [{ x: cb.left, y: cb.top }, { x: cb.right, y: cb.top }, { x: cb.right, y: cb.bottom }, { x: cb.left, y: cb.bottom }])
    if (!lantern?.shown) return { disc, lantern: { share: 0, lum: 0, shade: 0, halo: 0 }, crate: crateLit }
    const sb = boxOf(corners(lantern.glow))
    const shade = within(px, [{ x: sb.left, y: sb.top }, { x: sb.right, y: sb.top }, { x: sb.right, y: sb.bottom }, { x: sb.left, y: sb.bottom }])
    const out = Math.min(sb.right - sb.left, sb.bottom - sb.top)
    passes.setLamp(false)
    print()
    const off = framePx()
    passes.setLamp(lampOn)
    print()
    const inShade = (x: number, y: number) => x >= sb.left * size.dpr && x < sb.right * size.dpr && y >= sb.top * size.dpr && y < sb.bottom * size.dpr
    const halo = within(px, [{ x: sb.left - out, y: sb.top - out }, { x: sb.right + out, y: sb.top - out }, { x: sb.right + out, y: sb.bottom + out }, { x: sb.left - out, y: sb.bottom + out }], (i, x, y) => !inShade(x, y) && Math.abs(px[i] - off[i]) + Math.abs(px[i + 1] - off[i + 1]) + Math.abs(px[i + 2] - off[i + 2]) > 12)
    return { disc, lantern: { share: shade.share + halo.share, lum: shade.lum, shade: shade.share, halo: halo.share }, crate: crateLit }
  }
  let measured: Measured | null = null
  const measure = (): Measured => {
    if (measured && (timeline.active('cut') || marks?.live || measured.at === prints)) return measured
    const zones = { text: zoneShare(textZone()), z1: zoneShare(ZONES.z1), z2: zoneShare(ZONES.z2) }
    const wall = passes.measureWall()
    const lit = litParts()
    measured = { at: prints, wall, zones, lit }
    return measured
  }
  /**
   * Amendment 01 §A6, fix 4: each leaf layer's edge (10-90%) in u where the wall stands nearest in the frame, by the
   * rule the wall's fragment follows (WALL_BODY); null when the lens does not see the wall. Computed, not read back.
   */
  const wallBlur = () => {
    let best = 0
    for (const gx of [-1, -0.5, 0, 0.5, 1]) for (const gy of [-1, 0, 1]) {
      raycaster.setFromCamera(ndc.set(gx, gy), camera)
      const { origin: o, direction: dir } = raycaster.ray
      const t = (WALL.z - o.z) / dir.z
      if (!(t > 0) || !Number.isFinite(t)) continue
      const hit: V3 = [o.x + dir.x * t, o.y + dir.y * t, WALL.z]
      if (hit[1] < WALL.y[0] || hit[1] > WALL.y[1]) continue
      const [a, b, c] = [projU(hit), projU([hit[0] + 10, hit[1], hit[2]]), projU([hit[0], hit[1] + 10, hit[2]])]
      best = Math.max(best, Math.hypot(b[0] - a[0], b[1] - a[1]) / 10, Math.hypot(c[0] - a[0], c[1] - a[1]) / 10)
    }
    if (!best) return null
    const [soft, sharp] = [BLUR.far * 2.56, BLUR.sharp * 2.56]
    const share = Math.min(1, Math.max(0, (1.6 * (soft - 22 / best)) / (soft - sharp)))
    // the 10-90% width of the two bakes mixed: where the mixed edge reaches 0.9, by bisection (mm from its middle)
    const phi = (z: number) => 0.5 * (1 + Math.sign(z) * Math.sqrt(1 - Math.exp((-2 * z * z) / Math.PI))) // within 0.3% of the normal distribution
    /** the 10-90% width, mm, of an edge that is `share` of sigma `b` in sigma `a`, steepened `gain` times about its middle */
    const width = (a: number, b: number, share: number, gain: number) => {
      let [lo, hi] = [0, 3 * a]
      for (let i = 0; i < 40; i++) {
        const x = (lo + hi) / 2
        if (0.5 + gain * ((1 - share) * phi(x / a) + share * phi(x / b) - 0.5) < 0.9) lo = x
        else hi = x
      }
      return 2 * hi
    }
    const gain = (sigma: number) => Math.max(1, sigma * 2.56 * best / 22)
    return {
      uPerMm: best,
      near: BLUR.near * 2.56 * best,
      mid: width(BLUR.mid, BLUR.mid, 0, gain(BLUR.mid)) * best,
      far: width(BLUR.far, BLUR.sharp, share, gain(BLUR.sharp)) * best,
      farSharpShare: share,
    }
  }

  /**
   * Direction 03 §14 `info().boxes`: the slab, the plinth and every object as they stand on the frame, u from the
   * viewport's left edge and top. `whole`: wholly in the frame, 8u inside its edges; `absent`: wholly out of it; neither:
   * the frame cuts it (§3 "whole or absent"). The lantern is left out where an overhead lens does not draw it, the
   * awning unless it stands as an object.
   */
  const boxesU = () => {
    const { u } = size
    const [W, H] = [size.w / u, size.h / u]
    const out: Record<string, { left: number; top: number; right: number; bottom: number; whole: boolean; absent: boolean; visible: boolean }> = {}
    const put = (name: string, points: V3[]) => {
      if (!points.length) { out[name] = { left: 0, top: 0, right: 0, bottom: 0, whole: false, absent: true, visible: false }; return }
      const b = boxOf(points)
      const r = { left: b.left / u, top: b.top / u, right: b.right / u, bottom: b.bottom / u }
      out[name] = { ...r, visible: true, whole: !b.cut && r.left >= 8 && r.top >= 8 && r.right <= W - 8 && r.bottom <= H - 8, absent: !b.cut && (r.right <= 0 || r.left >= W || r.bottom <= 0 || r.top >= H) }
    }
    for (const [name, b] of Object.entries(desk.boxes ?? {})) put(name, corners(b as { min: V3; max: V3 }))
    const at = deck.platter.position
    for (const [name, radius, y, depth] of [['disc', vinyl.loaded !== null ? RECORD.r : PLATTER.r, PLATTER.top + (vinyl.loaded !== null ? RECORD.h : 0), vinyl.loaded !== null ? RECORD.h : PLATTER.h], ['platter', PLATTER.r, PLATTER.top, PLATTER.h]] as const) {
      put(name, [y, y - depth].flatMap(level => Array.from({ length: 96 }, (_, i): V3 => [at.x + radius * Math.cos(i * Math.PI / 48), level, at.z + radius * Math.sin(i * Math.PI / 48)])))
    }
    put('plinth', corners({ min: [deck.box.min[0], TOP_Y, deck.box.min[2]], max: [deck.box.max[0], PLATTER.top - PLATTER.h, deck.box.max[2]] }))
    put('deck', parts((name) => name === 'deck'))
    put('arm', deck.arm.children.flatMap(cornersOf))
    put('cartridge', deck.cartridge.flatMap(cornersOf))
    put('label', Array.from({ length: 96 }, (_, i): V3 => [at.x + RECORD.label * Math.cos(i * Math.PI / 48), PLATTER.top + RECORD.h + .6, at.z + RECORD.label * Math.sin(i * Math.PI / 48)]))
    put('counterweight', cornersOf(deck.weight))
    put('crate', parts((name) => name === 'crate' || name.startsWith('sleeve-')))
    if (lantern?.shown) put('lantern', parts((name) => name === 'lamp'))
    // the tea set to the top of the pot's bail (tea.ts: 119 x 1.6 over the tray's top)
    if (tea) {
      put('tea', [tea.tray, tea.all, tea.cup].flatMap(corners))
      for (const [name, b] of Object.entries({ tray: tea.tray, pot: tea.all, cup: tea.cup, steam: tea.steamBox })) put(name, corners(b))
    }
    if (single) put('single', corners(single.box))
    if (weather && weather.info.awning > 0 && awnNow() === 'object') put('awning', weather.outline)
    return out
  }
  /** Amendment 09 §7: the eight objects as they stand: box (CSS px of the canvas, not clipped to it), drawn, and whether the view lets it answer. The lifted cup is the round. */
  const sceneObjects = (): SceneObject[] => {
    const box = (b: { min: V3; max: V3 } | undefined | null): AnchorBox => { if (!b) return { left: 0, top: 0, right: 0, bottom: 0 }; const c = boxCss(b.min, b.max); return { left: c.left, top: c.top, right: c.right, bottom: c.bottom } }
    const answers = (t: SceneTarget) => (OWN[shot] ? OWN[shot]!.includes(t) : true)
    const [at, r] = [teaView.boxU.at, teaView.boxU.r]
    const cup = teaView.shown ? { left: (at[0] - r) * size.u, top: (at[1] - r) * size.u, right: (at[0] + r) * size.u, bottom: (at[1] + r) * size.u } : box(tea?.cup)
    const teaOn = !!tea && !neighboursOut.tea
    return [
      { name: 'crate', drawn: crate.caster?.visible ?? true, own: answers('crate'), box: box(crate.box) },
      { name: 'player', drawn: !neighboursOut.deck, own: answers('deck'), box: box(deck.box) },
      { name: 'lantern', drawn: !!lantern?.shown, own: answers('lantern'), box: box(lantern?.all) },
      { name: 'gourd', drawn: !neighboursOut.gourd, own: answers('gourd'), box: box(gourd.box) },
      { name: 'tray', drawn: teaOn, own: shot === 'MAIN', box: box(tea?.tray) },
      { name: 'kettle', drawn: teaOn, own: shot === 'MAIN', box: box(tea?.all) },
      { name: 'cup', drawn: teaOn, own: shot === 'MAIN', box: cup },
      { name: 'table', drawn: true, own: false, box: box(desk.boxes?.slab as { min: V3; max: V3 } | undefined) },
    ]
  }
  /** Direction 03 §3: the disc's size on the frame, u: the record's long axis (the platter's mat where no record lies). */
  const discShape = () => {
    const pts = vinyl.loaded !== null ? ringCss(RECORD.r, PLATTER.top + RECORD.h) : ringCss(PLATTER.r, PLATTER.top)
    const major = Math.max(...pts.flatMap((p, i) => pts.slice(i + 1).map((q) => Math.hypot(p.x - q.x, p.y - q.y)))) / size.u
    const area = Math.abs(pts.reduce((sum, p, i) => { const q = pts[(i + 1) % pts.length]; return sum + p.x * q.y - p.y * q.x }, 0)) / (2 * size.u ** 2)
    return { major, minor: 4 * area / (Math.PI * major), area }
  }
  /** What a pose fit asks besides the boxes: the platter's mat, the front sleeve's cover as it stands, the awning's solid parts, the wall's core (clipped to the frame), u from the left edge. */
  const fitInfo = (glass: NonNullable<typeof screen>) => {
    const u = size.u
    const span = (pts: { x: number; y: number }[]) => (pts.length ? { left: Math.min(...pts.map((p) => p.x)) / u, top: Math.min(...pts.map((p) => p.y)) / u, right: Math.max(...pts.map((p) => p.x)) / u, bottom: Math.max(...pts.map((p) => p.y)) / u } : null)
    const lit = vinyl.highlight ?? 0
    const f = face(crate.sleeves[lit].base, vinyl.target(lit))
    const cover = [0, SLEEVE.size].flatMap((y) => [-1, 1].map((x) => toCss(...add(add(f.o, f.up, y), [1, 0, 0], (x * SLEEVE.size) / 2))))
    return {
      boxes: boxesU(),
      platter: span(ringCss(PLATTER.r, PLATTER.top)),
      cover: span(cover),
      core: span(clipFace(wallFace(glass.core.min[0], glass.core.max[0], glass.core.min[1], glass.core.max[1], glass.core.max[2]))),
      awningSolid: weather ? span([...weather.roofPoints.eave, ...weather.roofPoints.post].map((p) => toCss(...p))) : null,
      awningAll: weather ? span(weather.outline.map((p) => toCss(...p))) : null,
      frame: { w: size.w / u, h: size.h / u },
    }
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
    const f = face(crate.sleeves[0].base, crate.sleeves[0].pose)
    const cover = [0, SLEEVE.size].flatMap((y) => [-1, 1].map((x): V3 => add(add(f.o, f.up, y), [1, 0, 0], (x * SLEEVE.size) / 2)))
    const stats = (list: number[]) => {
      const sorted = [...list].sort((a, b) => a - b)
      return { mean: sorted.length ? sorted.reduce((sum, v) => sum + v, 0) / sorted.length : 0, p95: sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 0 }
    }
    // (r27 run 5: the frame is read back (three reads and two prints of the whole frame: 105 ms) only when one of its seven readings is asked for: the
    // stage asks `info().shot` as contact opens, and that was MAIN to CONTACT's long task)
    const sprigs = SPRIG_AT.filter(([x, y]) => x > PANEL.x[1] && v.set(x, y, WALL.z).applyMatrix4(camera.matrixWorldInverse).z < -camera.near && ((p) => p.x > 0 && p.x < size.w && p.y > 0 && p.y < size.h)(toCss(x, y, WALL.z))).length
    const d = Math.hypot(cut.c[0] - cut.t[0], cut.c[1] - cut.t[1], cut.c[2] - cut.t[2])
    /** the wall's base line (and the panel's) where it stands in the frame, block points left to right */
    const base = (z: number, x0: number, x1: number) => clipFace([[x0, WALL.y[0], z], [x1, WALL.y[0], z]]).map(block)
    // (the seven readings of the frame, each read when asked for; in a literal of their own: a literal with a spread in it is copied by the build's helper, which runs every getter)
    const lazy = {
      get disc() { return measure().lit.disc },
      get lantern() { return measure().lit.lantern },
      get crate() { return measure().lit.crate },
      get glass() { const { wall } = measure(); return { share: wall?.core ?? 0, lum: wall?.coreLum ?? 0, mid: wall?.mid ?? 0, sprigs } },
      get wall() { return measure().wall },
      get zone() { return measure().zones.text.share },
      get zones() { return measure().zones },
    }
    return lazyUnder(lazy, {
      shot,
      sleeveTurn: { index: sleeveTurn.index, amount: sleeveTurn.amount, target: coverTarget, id: sleeveTurn.cover.userData.id },
      ask: { on: ask, over: askOver, question, answering, progress: answerProgress, blankBand, flight: single?.progress ?? 0, sourceBand: playedBand() },
      /**
       * Direction 03 §14: the disc on the platter, the lantern (shade and halo), the crate and the wall's glass: each
       * one's share of the frame and median relative luminance (`glass`: its core; `mid`: the fall's share; `sprigs`:
       * leaf sprigs whose middle stands in the frame, right of the ribbed panel).
       */
      haloCssPx: haloCss(),
      /** direction 03 §14: the slab, the plinth and every object on the frame (u from the left edge), whole, absent or cut */
      boxes: boxesU(),
      /** direction 03 §3: the disc's size on the frame, u */
      discU: discShape().major,
      discShape: discShape(),
      /** amendment 06 §2: the single's rim on the frame where it lies now: its area, u squared, and its share of the platter disc's (40% at most at rest) */
      singleShape: single ? (() => {
        const pts = Array.from({ length: 96 }, (_, i) => toCss(...single.group.localToWorld(new THREE.Vector3(SINGLE.r * Math.cos((i * Math.PI) / 48), SINGLE.h / 2, SINGLE.r * Math.sin((i * Math.PI) / 48))).toArray()))
        const area = Math.abs(pts.reduce((sum, p, i) => { const q = pts[(i + 1) % pts.length]; return sum + p.x * q.y - p.y * q.x }, 0)) / (2 * size.u ** 2)
        return { area, ofTheDisc: area / discShape().area, tiltDeg: (Math.acos(Math.min(1, new THREE.Vector3(0, 1, 0).applyQuaternion(single.group.quaternion).y)) * 180) / Math.PI }
      })() : null,
      partIds: {
        plinth: [deckIds[0], deckIds[0] + 1], disc: deck.records.map(r => r.label.userData.id as number),
        wall: glass.ids[0], panel: glass.ids[1], reflection: Math.abs(glass.reflection.userData.id as number),
        /** round 6: the player's whole range of ids (plinth, platter, records, arm), for amendment 06 §2's margin */
        deck: deckIds,
        objects: {
          slab: [desk.slabId], supportL: [desk.slabId + 1], supportR: [desk.slabId + 2], base: [desk.slabId + 3],
          plinth: [deckIds[0], deckIds[0] + 1],
          disc: vinyl.loaded !== null ? deck.records.map(r => r.label.userData.id as number) : deck.platter.children.map(m => m.userData.id as number),
          arm: deck.arm.children.map(m => m.userData.id as number), counterweight: [deck.weight.userData.id as number],
          crate: Array.from({ length: crateIds[1] - crateIds[0] + 1 }, (_, i) => crateIds[0] + i),
          lantern: pickable.filter(m => m.userData.object === 'lamp').map(m => m.userData.id as number),
          single: Array.from({ length: singleIds[1] - singleIds[0] + 1 }, (_, i) => singleIds[0] + i),
          ...tea?.partIds,
        },
      },
      brushFront: Array.from({ length: 20 }, (_, i) => toCss(-247.5 + 750 * (i + 0.5) / 20, TOP_Y - 24, 270)),
      corePolygon: clipFace(wallFace(glass.core.min[0], glass.core.max[0], glass.core.min[1], glass.core.max[1], glass.core.max[2])),
      geometry: { slab: desk.boxes?.slab, plinth: deck.box, recordDiameter: 2 * RECORD.r, tray: tea?.tray, single: single?.box, mast: lantern?.all, fitBounds: things(shot) },
      room: { wallFoot: WALL.x.map(x => toCss(x, FLOOR_Y, WALL.z)), panelFoot: PANEL.x.map(x => toCss(x, FLOOR_Y, PANEL.z)) },
      crateCandidateCssPx: report(boxOf(pickable.filter(m => m.userData.object === 'crate' || String(m.userData.object).startsWith('sleeve-')).flatMap(cornersOf))).px,
      floor: {
        pool: { centre: [470, 106], radii: [825, 525], shown: look!.theme === 'dark' && lampOn },
        /** amendment 06 §1: the dry breaks (two at most): each one's band on the frame, CSS px: its far edge left and right, then its near edge right and left */
        breaks: breaks.filter((b) => b.stroke >= 0).map((b) => ({ name: b.name, slits: b.slits.length, quad: b.quad.map(([x, z]) => toCss(x, FLOOR_Y, z)) })),
        /** amendment 07 §1(d): every dry pass, on the floor and on objects: its band on the frame, CSS px (the end edge's two ends, then the pass's start) */
        passes: breaks.map((b) => ({ name: b.name, slits: b.slits.length, quad: b.css ?? b.quad.map(([x, z]) => toCss(x, FLOOR_Y, z)) })),
        /** amendment 07 §1(c): the floor's strokes in the `strokes` mask's order, and the wash each belongs to */
        strokes: strokes.map((s) => ({ name: s.name, wash: s.name.replace(/-\d$/, '') })),
        feet: Object.fromEntries(Object.entries({ ...(desk.boxes ? { supportL: desk.boxes.supportL, supportR: desk.boxes.supportR, base: desk.boxes.base } : {}), ...(pickable.some((m) => m.userData.object === 'crate' && m.visible) ? { crate: crate.box } : {}) }).map(([name, b]) => [name, report(boxCss([b.min[0], FLOOR_Y, b.min[2]], [b.max[0], FLOOR_Y + 2, b.max[2]])).px])),
        /** amendment 05 §4, by day: where the one light throws the top of each caster, from the middle of its foot: both on the frame, CSS px */
        dayThrow: Object.fromEntries(Object.entries({ ...(desk.boxes ? { supportL: desk.boxes.supportL, supportR: desk.boxes.supportR } : {}), ...(pickable.some((m) => m.userData.object === 'crate' && m.visible) ? { crate: crate.box } : {}) }).map(([name, b]) => {
          const [x, z, rise] = [(b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2, (b.max[1] - FLOOR_Y) / KEY_WALL.y]
          return [name, { foot: toCss(x, FLOOR_Y, z), end: toCss(x - KEY_WALL.x * rise, FLOOR_Y, z - KEY_WALL.z * rise) }]
        })),
      },
      /** direction 03: the layout the frame is in, and the pose's fit numbers (shots.ts) */
      narrow: narrow(),
      fit: fitInfo(glass),
      /** direction-02.md §4: a change (of shot, of band, the opening) is in flight */
      busy,
      band,
      bar,
      /** amendment 01 §A7: the wall's zones as shares of the frame (what stands before the wall is not counted) and the core's median luminance (a fraction of jade's) */
      /** round 5: `ready` and the first `arrive()`, ms on the page's clock, and the time between them (null until both) */
      /** r27 run 3, speed: the programs three holds now, by material type and whether each is linked (a move that adds one compiled it on the move) */
      programs: (renderer.info.programs ?? []).map((p) => `${p.name}${(p as unknown as { isReady?: () => boolean }).isReady?.() === false ? '?' : ''}`),
      arrive: { /** r27 run 3: when the scene began to be made, when the print pass's programs were found linked (the first frame's print begins), ms of the page's clock */ madeAt: made, linkedAt: stamps.linked ?? null, readyAt: stamps.ready, calledAt: stamps.arrive, delayMs: stamps.ready !== null && stamps.arrive !== null ? stamps.arrive - stamps.ready : null },
      /** amendment 01 §A7: loose marks on the frame now (256 at most) */
      particles: marks?.dots ?? 0,
      /** amendment 01 §A3: the device last played and its marks as they stand; `calls`: the draw calls they cost in this frame (2 at most) */
      fx: { ...device, shown: marks?.shown ?? false, live: !!marks?.live, quads: marks?.quads ?? 0, calls: marks?.calls ?? 0, least: marks?.least ?? null },
      /** draw calls of the last whole frame printed */
      calls: renderer.info.render.calls,
      /** amendment 01 §A5, §A7: the weather as it stands (state, awning 0..1, held, lines, ripples; `calls`: its draw calls in this frame) */
      weather: weather?.info ?? null,
      /** round 4c: how this shot shows the awning */
      awning: weather ? awnNow() : null,
      /** amendment 12 section 3 (run 27): the awning's cloth: its lines (22 on the roof, 3 on the valance) and its sag, mm (`awning` above is a word, so these stand beside it) */
      awningCloth: null,
      /**
       * round 5, for the capture script: while the awning stands, its canopy's points and its planes' points on the
       * canvas, CSS px (their hulls are its outline and the outline of its planes; null in a shot that does not show
       * it as an object), and, under an overhead lens, the points of what it keeps dry (their hull)
       */
      awningShape: weather && weather.info.awning > 0
        ? {
            canopy: awnNow() === 'object' ? weather.shape.canopy.map((p) => toCss(...p)) : null,
            /** run 5: canopy and poles: the hull of these is the outline no rain mark stands inside */
            outline: awnNow() === 'object' ? weather.outline.map((p) => toCss(...p)) : null,
            top: awnNow() === 'object' ? weather.shape.top.map((p) => toCss(...p)) : null,
            plan: awningIn(shot) === 'plan' ? weather.shape.dry(camera.position.y - 100).map((p) => toCss(...p)) : null,
          }
        : null,
      /** round 4b: the roof's whole reach on the canvas, CSS px (not clipped; `cut`: a point stands behind the lens), and the fitted pose of this shot */
      roofFit: weather ? { box: boxOf(weather.bounds), pose: fitted(shot) } : null,
      /** amendment 01 §A6: the leaf shadows' edges in this shot, u (ceiling 22) */
      blur: wallBlur(),
      /** amendment 01 §A7: the share of the present text zone's pixels within 0.04 lum of its median */
      /** the same for MAIN's two zones, with each median (lum as a fraction of jade's) */
      /** amendment 01 §A7: the last frames, ms: what a frame cost this thread (script and GL calls), and the time between frames */
      // `change`: the frames of the change last played and of its marks alone
      frameMs: { ...stats(frames.cost), interval: stats(frames.gap), frames: frames.cost.length, change: { ...stats(frames.change.cost), interval: stats(frames.change.gap), frames: frames.change.cost.length } },
      /** the stylus tip's distance from P, mm */
      stylusR: Math.hypot(tip.x - at.x, tip.z - at.z),
      look: {
        theme: look!.theme,
        /** the jade bake-off's candidate this scene was made with (jade.ts; `b` is the site's since run 19, `0` the stone before it) */
        jade: look!.jade,
        shot,
        /** the pose the frame is drawn from, mm and degrees (贰, 肆, 伍 report 壹's this round) */
        pose: { c: cut.c, t: cut.t, up: cut.up ?? [0, 1, 0], fovDeg: cut.fov, focalU: pose?.f },
        /** the lens: degrees down, and degrees about Y (negative: it stands to the left and looks right) */
        pitchDeg: (Math.asin((cut.c[1] - cut.t[1]) / d) * 180) / Math.PI,
        yawDeg: (-Math.atan2(cut.t[0] - cut.c[0], cut.c[2] - cut.t[2]) * 180) / Math.PI,
        rect: cut.rect,
        zone: zoneOf(shot, narrow()),
        zones: ZONES,
        // direction 03 §3 DECK: an overhead lens draws no lantern
        lanternShown: lit.shown,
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
    })
  }

  /** `b` over `a` as a spread would lay them, but `a`'s getters stay getters (a spread runs each: `info()`'s frame read-back) */
  const lazyUnder = <A extends object, B extends object>(a: A, b: B) => Object.defineProperties(b, Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(a)).filter(([k]) => !(k in b)))) as Omit<A, keyof B> & B
  /** Solved numbers for the harness and the capture script; u = CSS px / u unless named otherwise. */
  const info = () => {
    const a = anchors()
    const inkPart: Partial<ReturnType<typeof inkInfo>> = look && lantern && tea && screen ? inkInfo(lantern, tea, screen) : {}
    return lazyUnder(inkPart, {
      renderer: rendererString,
      turn: turn(),
      canvas: size,
      camera: { fovDeg, pitchDeg, yawDeg, position: pose?.pos, joinDepthMm: pose?.d, focalU: pose?.f },
      rows: a.rows,
      // Each sleeve as it stands, in CSS px, for the capture script's M3 (§B10): its top face (front edge `left`,
      // `right`; back edge `backLeft`, `backRight`), its cover's bottom right corner, and the spine label's cap
      // line and baseline at the label's left end (0.022 and 0.022 + 0.06 x 0.698 of the cover under the top edge).
      fan: { riseMm: vinyl.rise, slideMm: FAN.slide, drawMm: FAN.draw, liftCapsMm: [...vinyl.caps] },
      sleeves: crate.sleeves.map((s, k) => {
        const [left, right, backLeft, backRight] = sleeveTop(k, s.pose)
        const f = face(s.base, s.pose)
        const on = (x: number, down: number) => toCss(...add(add(f.o, f.up, SLEEVE.size * (1 - down)), [1, 0, 0], SLEEVE.size * (x - 0.5)))
        return { ...s.pose, slot: s.slot, visible: s.visible, packed: shot === 'CRATE' && s.slot >= FAN_CAPACITY, left, right, backLeft, backRight, bottomRight: on(1, 1), capTop: on(0.035, 0.022), capBase: on(0.035, 0.022 + 0.06 * 0.698) }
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
      anchors: a,
      /**
       * Amendment 07 §1, for the capture script's tests: every stroke of the brush line under this lens (its object, 0
       * silhouette or 1 crease, -1 lit / 0 / 1 shade, its points in CSS px, whether its ends stand at corners, its
       * runs in u and whether each is drawn), and the objects: their part ids, and whether they are protected.
       */
      // amendment 08 §5, for the capture script: the band's box (CSS px) and tokens, the leaves' tokens, the halo's and the shade's widths (CSS px)
      band: screen ? { box: boxOf(corners(screen.core)), ...screen.tones } : null,
      halo: lantern ? { width: 2 * haloCss()[2], body: (() => { const b = boxOf(corners(lantern.glow)); return b.right - b.left })() } : null,
      brush: {
        runs: passes.lines.runs,
        // (the shape the r7 harness read: one stroke, one run)
        chains: layChains().map((c) => ({ o: c.name, k: 0, c: 1, closed: false, corner: [false, false], cap: c.wide, p: c.pts.filter((_, i) => i % 3 < 2).map((n) => Math.round(n * 10) / 10), runs: [[0, c.length, 1]], lengthU: Math.round(c.length), wideU: c.wide })),
        // amendment 08 §1: each mass (a face of a brushed box that looks at the lens): its polygon, CSS px, in the order of its own uv; its ink; its strokes
        faces: kit.faces.filter((f) => f.mesh.visible && f.mesh.parent?.visible).flatMap((f) => {
          const w = f.corners.map((c) => f.mesh.localToWorld(new THREE.Vector3(...c)))
          const n = new THREE.Vector3(...f.normal).transformDirection(f.mesh.matrixWorld)
          if (n.dot(v.copy(camera.position).sub(w[0])) <= 0 || w.some((c) => v.copy(c).applyMatrix4(camera.matrixWorldInverse).z > -camera.near)) return []
          const hex = f.ink.col.map((c) => Math.round(c * 255))
          return [{ o: f.name, face: f.face, id: f.mesh.userData.id as number, hex: (hex[0] << 16) | (hex[1] << 8) | hex[2], mm: f.size, strokes: f.strokes, plain: f.plain, p: w.map((c) => { const q = toCss(c.x, c.y, c.z); return [Math.round(q.x * 10) / 10, Math.round(q.y * 10) / 10] }) }]
        }),
        objects: Object.fromEntries([...new Set(brushed.map((m) => (m.userData.brush as { name: string }).name))].map((name) => {
          const of = brushed.filter((m) => (m.userData.brush as { name: string }).name === name)
          return [name, { ids: [...new Set(of.map((m) => m.userData.id as number))], protect: !!(of[0].userData.brush as { protect?: boolean }).protect, line: (of[0].userData.brush as { line?: boolean }).line !== false }]
        })),
      },
      // CSS px of flat, unshadowed spots, for the capture script's hex check
      probes: {
        top: toCss(-880, TOP_Y, 150),
        light: toCss(430, TOP_Y + 1, -150),
        jade: toCss(deck.platter.position.x - 120, PLATTER.top, deck.platter.position.z + 30),
        ink: toCss(-860, 18, 300),
      },
    })
  }

  /**
   * Amendment 08 §3 Arrive: the opening `t` ms in (null: MAIN at rest). Frame 0 is MAIN whole in its body tones: floor,
   * wall, by day the band and the cast shadows, every stroke with its paper and tail; left out, and nothing else: laps
   * and loads, bone strokes, halo, pool and steam; the disc is `jadeDeep` and still, the Arm raised. Then: the tassel
   * swings; by night halo and pool enter in two steps; the deck at 0.3 s, single and tea set at 0.6, the crate at 0.9
   * take their laps and loads in one step, then their bone strokes along their own paths in four; steam from 1.5 s, foot
   * to tip; from 1.75 s the Arm lowers in four steps; at 2.0 s the disc is `jade` and turns. Returns the state's key.
   */
  const openingAt = (t: number | null) => {
    const done = t === null
    const at = t ?? 1e9
    const stages: [number, number, number, number] = [2, at >= GROUP_AT[1] ? 2 : 1, at >= GROUP_AT[2] ? 2 : 1, at >= GROUP_AT[3] ? 2 : 1]
    const halo = at >= 2 * STEP_MS ? 2 : at >= STEP_MS ? 1 : 0
    const steam = done ? 1 : Math.min(4, Math.max(0, Math.floor((at - ARRIVE.steam) / STEP_MS) + 1)) / 4
    const arm = done ? 1 : Math.min(4, Math.max(0, Math.floor((at - ARRIVE.arm) / STEP_MS) + 1)) / 4
    const step = done ? -1 : Math.floor(at / STEP_MS)
    // the tassel swings off plumb and settles, on the same steps
    const swing = done ? 0 : 0.2 * Math.cos((2 * Math.PI * step * STEP_MS) / 900) * (1 - (step * STEP_MS) / ARRIVE_MS)
    arriving = !done
    passes.lines.clock(done ? null : at)
    passes.setStage(stages, halo)
    lightWall(3, ask)
    still = !done
    tea?.reveal(steam * steamShare)
    lamp.chain.rotation.z = swing
    applyBand()
    if (!done) {
      // the Arm stands raised until it lowers; the disc in its shade until the stylus lands
      deck.arm.rotation.x = -TIP * (1 - arm)
      deck.arm.updateMatrixWorld(true)
      deck.setBand(9)
    }
    return [stages, halo, steam, arm, step].join()
  }
  /** The change has landed: the lens in its shot. */
  const endCut = () => {
    cutting = false
    whip = null
    repoint = true
  }
  /**
   * R44 (amendment 16 section 3): the flight under way. The lens, the tea's level, the leaves and every fleck are a function of `k` alone (0: the passage
   * it left .. 1: the one it flies to), so the opposite input turns it where it is: `k` runs on to a stop inside 200 ms and goes back the way it came.
   * `from`: undefined where it did not leave a passage or MAIN (the sleeve view): such a flight is not turned. `v`: `k` a ms, as last driven.
   */
  let teaFlight: { from: ReadingLayer | null | undefined; to: ReadingLayer | null; k: number; aim: 0 | 1; v: number; at: number; ms: number; step(k: number, landed: boolean): void } | null = null
  /** A single replaceable clip owns the lens, liquid height, and flecks. */
  function turnReading(layer: ReadingLayer | null, instant: boolean) {
    if (!reading) return
    const flown = teaFlight
    const drive = (f: NonNullable<typeof teaFlight>, k: number, landed: boolean) => {
      const now = performance.now()
      if (now > f.at) f.v = Math.max(-1 / 300, Math.min(1 / 300, (k - f.k) / (now - f.at)))
      f.at = now; f.k = k
      if (landed) teaFlight = null
      f.step(k, landed)
    }
    if (flown && !instant && layer === (flown.aim ? flown.from : flown.to)) {
      // the opposite input in flight: nothing is cut. It runs on for 200 ms, its speed falling to nothing, and flies back for the share it had flown
      // (300 ms at least); the same input again turns it once more
      const f = flown, aim = f.aim ? 0 : 1, [k0, v0] = [f.k, f.v]
      const peak = Math.min(.999, Math.max(.001, k0 + v0 * 100))
      const back = Math.max(300, Math.abs(aim - peak) * f.ms)
      timeline.drop('reading')
      f.aim = aim
      shot = layer === null ? 'MAIN' : 'TEA'; trial = null; teaL.wordsAt = 0; teaL.layer = layer ?? 0
      focus = 0; tv.grow = 0; applyShot()
      timeline.add(performance.now(), [{ at: 0, dur: 200 + back, group: 'cut', key: 'reading', cast: true, run: (e) => {
        const t = e * (200 + back)
        drive(f, e >= 1 ? aim : t < 200 ? Math.min(.999, Math.max(.001, k0 + v0 * (t - (t * t) / 400))) : peak + (aim - peak) * easeInOut((t - 200) / back), e >= 1)
      } }])
      syncBusy(); schedule()
      return
    }
    // any other input lands the change
    if (flown) { timeline.drop('reading'); drive(flown, flown.aim, true) }
    const from: ReadingLayer | null = shot === 'TEA' ? teaL.layer : null
    const opening = from === null && layer !== null
    const leavingSleeve = shot === 'SLEEVE'
    const origin = poseNow(), panes = teaL.panes
    const destination = layer === null ? 'MAIN' : 'TEA'
    const nextPanes = layer === null ? 3 : 3 - layer
    timeline.drop('reading')
    shot = destination; trial = null; teaL.wordsAt = 0; teaL.layer = layer ?? 0
    if (leavingSleeve) applySleeve(false)
    const target = rest(destination), fly = reading.flight(from ?? 3, layer ?? 3)
    const pile = opening ? { ...target, ...readingPose('pile') } : null
    // the drain empties the cup first (600 ms), then the in-draught; the opening goes by the pile, and its gust is a sip's drawn out
    const drain = layer === 3 && from !== null && from < 3
    const sip = !opening && layer !== null && from !== null && layer > from, previous = layer !== null && from !== null && layer < from
    const delay = opening ? 680 : drain ? 600 : 0
    const duration = opening ? delay + Math.round(fly.ms * 1.28) : layer === null ? fly.ms + 80 : delay + fly.ms
    const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
    const travel = (a: Shot, b: Shot, t: number): Shot => ({ ...b, c: lerp3(a.c, b.c, t), t: lerp3(a.t, b.t, t), fov: a.fov + (b.fov - a.fov) * t })
    const k01 = (x: number) => Math.min(1, Math.max(0, x))
    focus = 0; tv.grow = 0; applyShot()
    const step = (k: number, landed: boolean) => {
      const ms = k * duration
      if (landed) whip = null
      else if (pile && ms < 540) whip = travel(origin, pile, easeInOut(ms / 540))
      else if (pile && ms < 630) whip = pile
      // (the opening: the lens keeps pushing toward the cup while the lifted leaves fly, and lands 200 ms before the last word)
      else if (pile) whip = travel(pile, target, easeInOut(k01((ms - 630) / (duration - 930))))
      // (to MAIN: the lens alone, as built)
      else if (layer === null) whip = travel(origin, target, easeInOut(k01(ms / 970)))
      // (a passage to a passage: the lens leaves 300 ms into the gust, travels with its head and lands 200 ms before the last word)
      else whip = travel(origin, target, easeInOut(k01((ms - delay - 300) / (duration - delay - 600))))
      fly.move(landed ? k : Math.min(.9999, Math.max(1e-4, (ms - delay) / (duration - delay))))
      // (16b section 3: the room goes soft as the lens comes to the tea set, 630 to 1,230, and sharp again in the return's first 600)
      teaFocus = landed ? null : opening ? easeInOut(k01((ms - 630) / 600)) : layer === null ? 1 - easeInOut(k01(ms / 600)) : 1
      // the tea: a sip falls a third from 500 to 1,100; PREVIOUS pours a third back as the kettle nods; the drain empties the cup first
      const poured = sip && !drain ? k01((ms - 500) / 600) : previous ? k01((ms - 300) / 600) : drain ? k01(ms / 600) : k01(ms / (duration * .74))
      teaL.panes = panes + (nextPanes - panes) * easeInOut(poured)
      fillTea(0, teaL.panes / 3)
      if (previous) tea?.nod(landed ? 0 : Math.sin(Math.PI * k01((ms - 450) / 500)) ** 2)
      layout(true)
      if (landed) endCut()
    }
    const f: NonNullable<typeof teaFlight> = { from: leavingSleeve ? undefined : from, to: layer, k: 0, aim: 1, v: 1 / duration, at: performance.now(), ms: duration, step }
    if (instant) { step(1, true); dirty = bake = true; print(); syncBusy(); return }
    teaFlight = f
    cutting = true; step(0, false)
    timeline.add(performance.now(), [{ at: 0, dur: duration, group: 'cut', key: 'reading', cast: true, run: (e) => drive(f, e, e >= 1) }])
    syncBusy(); schedule()
  }
  /** Jump whatever is in flight to its end (a skip, an instant cut). */
  const land = (group?: Clip['group']) => {
    landing = true
    const hit = timeline.finish(group)
    landing = false
    // (a deal the route did not follow: the six sleeves go back to the crate as they stood)
    if (dealing) { dealing.forEach((f,i) => { f.g.position.copy(f.p0); f.g.quaternion.copy(f.q0); f.g.scale.copy(f.s0); crate.sleeves[i].setDealing(false) }); dealing = null; dirty = bake = true }
    if (marks?.clear()) dirty = true
    if (hit || cutting) endCut()
    return hit
  }
  /**
   * Leave `shot` for `to` (amendment 01 §A3). C, T and up go from where the lens stands to the new shot's in mm on
   * easeOut, and the change's device plays on top: the parts it moves are clips here, its marks are devices.ts's.
   * Every clip is in the 'cut' group; `busy` is their span. `yawWas`: the arm's yaw before this change's band was set.
   */
  const startCut = (to: ShotName, yawWas: number) => {
    const plan = cutFor(shot, to)
    const was = shot
    const t0 = performance.now()
    begin(plan.kind, plan.back)
    lightWall(3, to === 'ASK') // Ask: the wall's core drops to mid; any other shot: the wall as it stands
    screen?.bar(0, 0)
    still = false
    const a = poseNow()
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
    } else if (to === 'SLEEVE') {
      // amendment 05 §1, §3: the arm stays parked while a disc is in the air; it lifts, crosses and lowers on its band from
      // 1,100 to 1,680 ms (after the way home of a record that was on the platter), so the needle drops as the cover falls open
      deck.setBand(null)
      deck.arm.rotation.set(0, 0, 0)
      deck.arm.updateMatrixWorld(true)
      armHold = true
      clips.push(armClip(was === 'CONTACT' ? 0 : vinyl.plan.p + DRAW_MS, 580, 0))
    } else if (was === 'SLEEVE') {
      // amendment 05 §1 "Closing": the arm lifts and parks while the cover turns shut
      deck.setBand(null)
      clips.push(armClip(0, 300, yawWas))
    } else applyBand()
    // amendment 03 §1: the sleeve view's own cubic (0.65, 0, 0.35, 1), near enough: ease in and out
    const sleeveCut = to === 'SLEEVE' || was === 'SLEEVE' || to === 'TEA' || was === 'TEA' || to === 'CONTACT' || was === 'CONTACT'
    // amendment 06 §1: the tea view's crane. The lens goes on one arc by the cubic (0.65, 0, 0.35, 1), 4% past its height
    // and back in the last 150 ms; its pitch runs later (150 to 900), so the rise is felt before the look down. `busy`
    // lasts to 1,400 (the cup's lift); the lens rests from 900. Back: the lens from 150 to 800.
    const crane = to === 'TEA' || was === 'TEA'
    const cubic = bezier(0.65, 0, 0.35, 1)
    const k01 = (x: number) => Math.min(1, Math.max(0, x))
    // (the lens's height by `kc`; its place over the ground and the point it looks at by `kp`, which starts later: it rises
    // first, then goes over the table and looks down. The height never falls and the ground distance never grows, so the
    // pitch never falls; `over`: lens and point lifted together by that share of the rise, so the overshoot turns nothing)
    const swing = (b: Shot, kc: number, kp: number, over: number): Shot => {
      const lift: V3 = [0, over * (b.c[1] - a.c[1]), 0]
      const [g, h] = [mix(a.c, b.c, kp), mix(a.c, b.c, kc)]
      return { ...b, c: add([g[0], h[1], g[2]], lift), t: add(mix(a.t, b.t, kp), lift), up: undefined, fov: a.fov + (b.fov - a.fov) * kc }
    }
    let craned = false
    clips.push({ at: 0, dur: plan.ms, group: 'cut', cast: true, run: (k) => {
      if (crane) {
        const ms = k * plan.ms
        const done = to === 'TEA' ? ms >= VIEW_MS.teaCrane : k >= 1
        if (done) { if (!craned) { craned = true; whip = null; layout() } return }
        const b = rest(to)
        whip = to === 'TEA'
          // (amendment 09 §2: it trucks to the tea set from 0, so the pour is seen large, and rises and looks down from 700 to 1,500)
          ? swing(b, cubic(k01((ms - 700) / (VIEW_MS.teaCrane - 700))), cubic(k01(ms / 1000)), 0.04 * Math.sin(Math.PI * k01((ms - 1200) / 300)))
          : swing(b, cubic(k01((ms - VIEW_MS.teaLens) / (plan.ms - VIEW_MS.teaLens))), cubic(k01((ms - VIEW_MS.teaLens) / (plan.ms - VIEW_MS.teaLens))), 0)
        layout(true)
        return
      }
      const e = sleeveCut ? easeInOut(k) : easeOut(k)
      const b = rest(to) // round 4b: the destination's pose for the roof as it stands
      let t = mix(a.t, b.t, e)
      if (plan.kind === 'flight' && !plan.back && !sleeveCut) {
        // Choose: T rides the flying disc: its offset from the disc goes from what it is in the shot that leaves to
        // what it is in the one that comes, so the disc lands as the lens does
        const disc = deck.records.find((r) => r.group.visible)?.group.position.toArray() ?? end
        first ??= disc
        t = add(disc, mix([a.t[0] - first[0], a.t[1] - first[1], a.t[2] - first[2]], [b.t[0] - end[0], b.t[1] - end[1], b.t[2] - end[2]], e), 1)
      }
      // amendment 04 §2: in contact the lantern falls to 70% over the first 600 ms (the wall follows it to about 60%), and comes back with the lens
      if (to === 'CONTACT') { lampLevel = 1 - 0.3 * Math.min(1, (k * plan.ms) / 600); focus = k >= 1 ? 1 : easeInOut(Math.min(1, Math.max(0, (k * plan.ms - 400) / 600))) }
      else if (was === 'CONTACT') { lampLevel = 0.7 + 0.3 * Math.min(1, Math.max(0, (k * plan.ms - 250) / 650)); focus = k >= 1 ? 0 : Math.min(focus, 1 - easeInOut(Math.min(1, (k * plan.ms) / 600))) }
      whip = k < 1 ? { ...b, c: mix(a.c, b.c, e), t, up: mix(a.up ?? [0, 1, 0], b.up ?? [0, 1, 0], e), fov: a.fov + (b.fov - a.fov) * e } : null
      layout(k < 1)
    } })
    // direction 03 §3 DECK: an overhead lens draws no lantern: it goes as the travel starts and is back when one from overhead ends
    // (amendment 01 §11: nor do T1 and T2, which would cut it)
    if (lantern) {
      const want = !over(to) && to !== 'T1' && to !== 'T2'
      if (!want) lantern.show(false)
      else if (!lantern.shown) clips.push({ at: plan.ms, dur: 0, group: 'cut', cast: true, run: () => { lantern.show(true); layout() } })
    }
    // run 3: back from contact the sleeve view is restored, not opened again: its record lies on the platter, so the sleeve
    // comes straight to the lens and falls open with no hold (at rest by 1,020 ms)
    if (to === 'SLEEVE' && was === 'CONTACT') clips.push(...sleeveOpen(0, [400, 0]))
    else if (to === 'SLEEVE') clips.push(...sleeveOpen(vinyl.plan.p + DRAW.up + DRAW.out))
    else if (was === 'SLEEVE') clips.push(...sleeveShut(plan.ms))
    // (amendment 06 §1: the cup's lift, 700 to 1,400; home again in the return's first 500)
    // (amendment 09 §2: before it the pour: the kettle lifts and tips over 200 ms, the tea rises in the cup from 200 to 900 under the stream, the kettle
    // rights and sets down by 1,100; the cup's lift from 1,300 to 2,000; `busy` to 2,300, while the stage shows layer 壹's words)
    if (to === 'TEA') {
      if (tea2) {
        reading?.settle(teaL.layer); setTea(3 - teaL.layer)
      } else {
        Object.assign(teaL, { layer: 0, wordsAt: 0 }); setTea(3)
        clips.push({ at: 0, dur: 1700, group: 'cut', cast: true, run(k) {
          const ms = k * 1700
          const tip = k >= 1 ? 0 : ms < 600 ? ms / 600 : ms < 1300 ? 1 : ms < 1450 ? 1 - .25 * (ms - 1300) / 150 : .75 * (1 - (ms - 1450) / 250)
          fillTea(tip, ms < 1300 ? Math.min(1, Math.max(0, (ms - 600) / 700)) : 0)
        } }, { at: VIEW_MS.teaLiftAt, dur: VIEW_MS.teaLift, group: 'cut', run: setGrow })
      }
    } else if (was === 'TEA') {
      if (tea2) { reading?.settle(3); fillTea(0, 1) }
      else {
        const [g, p] = [tv.grow, teaL.panes]
        Object.assign(teaL, { layer: 0, wordsAt: 0 })
        clips.push({ at: 0, dur: 300, group: 'cut', run: k => setTea(p * (1 - k)) })
        clips.push({ at: 0, dur: VIEW_MS.teaHome, group: 'cut', run: k => setGrow(g * (1 - k)) })
      }
    }
    const fx: Fx[] = []
    if (plan.kind === 'slip') {
      // groove slip: the stylus hops (up over the old band, over the new one, down on it) and the record turns once in five steps
      const [y0, y1] = [yawWas, yawDue()]
      clips.push({ at: 0, dur: 3 * STEP_MS, group: 'cut', cast: true, run: (k) => {
        const step = k >= 1 ? 2 : Math.floor(k * 3)
        deck.arm.rotation.y = step < 1 ? y0 : y1
        deck.arm.rotation.x = step < 2 ? -3 * DIP : DIP
        deck.arm.updateMatrixWorld(true)
      } })
      clips.push({ at: 96, dur: 5 * STEP_MS, steps: 5, group: 'cut', run: (k) => vinyl.turn(k >= 1 ? 0 : k * Math.PI * 2) })
      if (devices) fx.push(...devices.slip(t0, y1 > y0))
    }
    if (plan.kind === 'riffle') {
      // sleeve riffle: the six sleeves tip forward one a step (front first; back first on the way back), two steps each
      // (amendment 01 §6: in the ink look the sleeves tip to the lens's pitch as the crate opens: vinyl.ts `leanTo`)
      if (!look) crate.sleeves.forEach((sleeve, k) => {
        const run = (v: number) => void (sleeve.group.rotation.x = (-SLEEVE.lean * Math.PI) / 180 + (v < 1 ? TIP : 0))
        clips.push({ at: (plan.back ? catalogue.length - 1 - k : k) * sleeveStagger(STEP_MS, catalogue.length), dur: 2 * STEP_MS, group: 'cut', cast: true, run })
      })
      if (devices) fx.push(...devices.riffle(t0, plan.back))
    }
    if (devices && plan.kind === 'drop') fx.push(...devices.drop(t0, plan.back))
    // the disc is in the air from 200 to 600 ms of Choose (vinyl.ts: out 200, over 400); on the way back it is home by 250 ms
    // (amendment 05 §3: nothing is emitted when a disc flies or lands in the sleeve view: no echo, ring or speck)
    if (devices && plan.kind === 'flight' && !sleeveCut) fx.push(...devices.flight(t0, plan.ms, plan.back ? 250 : 400, plan.back))
    // Ask's moving single supplies its own patch; no screen-wide leaf wipe.
    marks?.add(fx)
    clips.push({ at: plan.ms, dur: 0, group: 'cut', run: endCut })
    timeline.add(t0, clips)
    syncBusy()
    schedule()
  }

  /** the arm lifts, crosses from `from` to where it is due and lowers there (`at`, `dur` ms); the band lights as it lands */
  // (`park`: it goes to its rest and stays up there, whatever band is set: a disc is about to move)
  const armClip = (at: number, dur: number, from: number, park = false): Clip => ({ at, dur, group: 'cut', cast: true, run: (k) => {
    deck.arm.rotation.y = from + ((park ? 0 : yawDue()) - from) * easeInOut(Math.min(1, Math.max(0, (k - 0.2) / 0.6)))
    deck.arm.rotation.x = -TIP * Math.sin(Math.PI * Math.min(1, k))
    deck.arm.updateMatrixWorld(true)
    if (k >= 1 && !park) { armHold = false; applyBand() }
  } })
  /**
   * Amendment 05 §1, the sleeve view's own clips (all in 'cut': `busy` until the cover rests open). Open, from `t` (the
   * disc is 20 mm clear of the mouth): the emptied sleeve leaves the crate for the lens and lands closed and square on the
   * page's box (`fly`); the cover alone (`hold`); the lift: its fore edge comes up to 12 degrees (160); the swing to 156,
   * quickening as it falls past upright (340); the settle back to 150 (120). The whole gatefold draws back from the lens
   * as the cover rises (300 from the lift's start) and comes forward as it falls (280).
   */
  const sleeveOpen = (t: number, [fly, hold] = [440, 500]): Clip[] => {
    const k = state.record
    if (k === null || !sleeveView.select(k)) return []
    const run = (fn: (v: number) => void) => (v: number) => { fn(v); laySleeve() }
    const [T, t1] = [SLEEVE_VIEW, t + fly + hold]
    return [
      { at: t, dur: fly, group: 'cut', run: run((v) => { if (sleeveOut !== k) setOut(k); sv.fly = v; sv.theta = sv.back = 0; sv.home = false }) },
      { at: t1, dur: 160, group: 'cut', ease: bezier(0.2, 0, 0, 1), run: run((v) => { sv.theta = T.lift * v }) },
      { at: t1 + 160, dur: 340, group: 'cut', ease: bezier(0.5, 0, 0.2, 1), run: run((v) => { sv.theta = T.lift + (T.past - T.lift) * v }) },
      { at: t1 + 500, dur: 120, group: 'cut', ease: easeOut, run: run((v) => { sv.theta = T.past + (T.rest - T.past) * v; if (v >= 1) sv.home = true }) },
      { at: t1, dur: 300, group: 'cut', ease: easeInOut, run: (v) => { sv.back = T.back * v } },
      { at: t1 + 300, dur: 280, group: 'cut', ease: easeInOut, run: (v) => { sv.back = T.back * (1 - v) } },
    ]
  }
  /** Shut, in `ms`: the cover turns shut (300; the gatefold draws back as it passes upright), the closed sleeve goes home to its place in the row as the row stands then. */
  // (`stay`, a record change: the row is not turned for it: it goes back where it stood and its disc is slid into it there)
  const sleeveShut = (ms: number, then?: () => void, stay = false): Clip[] => {
    if (sleeveOut === null) return []
    const from = sv.theta
    sv.home = false
    if (!stay) vinyl.setDrawn(null) // the row turns its place to where it belongs (the front, or as the stage's ring has it)
    return [
      { at: 0, dur: 300, group: 'cut', ease: easeInOut, run: (v) => { sv.theta = from * (1 - v); sv.back = SLEEVE_VIEW.back * Math.sin(Math.PI * v); laySleeve() } },
      { at: 300, dur: ms - 300, group: 'cut', run: (v) => { sv.fly = 1 - easeInOut(v); sv.theta = sv.back = 0; laySleeve(); if (v >= 1) { setOut(null); then?.() } } },
    ]
  }
  /**
   * Amendment 04 §2: open or close contact. Open: a push latch (the card sinks 0.01 W, 0 to 200 ms), the lens's dolly to
   * the slot (to 1,000), the pop (850 to 1,100: out by 55% of its depth, 6% past and back), the flight (1,100 to 1,700:
   * it tips up about its grip edge and crosses to the DOM card's box, at its true size), the handoff at 1,700 (`contact`
   * events). Close: the mesh on the box, back and seated (120 to 620), the lens and the light back (to 900).
   */
  const contactEvent = (phase: 'open' | 'handoff' | 'closed') => options.onEvent({ type: 'contact', phase })
  const cardAt = (out: number, fly: number, shown = true) => {
    cd.out = out; cd.fly = fly
    card.show(shown); card.pale(false); gourd.slot.seated(!shown && !handed)
    layCard()
  }
  /** amendment 10 §2, §4: the keys (all five to one height, k), the slider home, no pip lit */
  const cartKeys = (k: number) => { for (let i = 0; i < 5; i++) { card.key(i, k); card.pip(i, false) } card.slide(0) }
  const cartEvent = (home: boolean) => options.onEvent({ type: 'cartridge', home })
  /** `home`: it stands at rest on its box and answers `setCartridgeKey` */
  const cartHome = () => stay && contact && handed && shot === 'CONTACT'
  /** §4: a key's or the slider's state. A press is its own clip ('fx': the room stays still under it) and prints only while it runs */
  const setCartridgeKey = (n: 1 | 2 | 3 | 4 | 5 | 'eject', state: 'rest' | 'hover' | 'down') => {
    if (!cartHome()) return
    const keyHeight = state === 'down' ? CART.keyDown : state === 'hover' ? CART.keyUp - (CART.keyUp - CART.keyDown) / 4 : CART.keyUp
    const [from, to, part] = n === 'eject' ? [card.state.slide, state === 'down' ? CART.slide : 0, 'slide'] : [card.state.keys[n - 1], keyHeight, `key${n}`]
    if (n !== 'eject') card.pip(n - 1, state !== 'rest')
    const set = (v: number) => (n === 'eject' ? card.slide(v) : card.key(n - 1, v))
    const dur = reduced || Math.abs(from - to) < 0.01 || (n === 'eject' && state !== 'down') ? 0 : n === 'eject' ? CART_MS.slide : state === 'down' ? CART_MS.down : CART_MS.up
    // (amendment 11 section 2: `cast`: the key's shadow on the bed goes down with it: the shadow target is redrawn in the press's own frames)
    timeline.add(performance.now(), [{ at: 0, dur, key: `cart-${part}`, group: 'fx', ease: easeOut, cast: true, run: (k) => set(from + (to - from) * k) }])
    schedule()
  }
  const setContact = (on: boolean, opts?: { card?: AnchorBox; instant?: boolean }) => {
    if (opts?.card && Object.values(opts.card).every(Number.isFinite) && opts.card.right > opts.card.left) cardBox = { ...opts.card }
    // amendment 10: without `card` the cartridge is the scene's own from the slot to rest and back (said at the open; the close follows it)
    if (on && on !== contact) {
      stay = !opts?.card
      // (the road as built hands over to the stage's DOM card, whose faces are `topShade` by night and `sheet` by day: the mesh keeps those until the stage has switched)
      layRung()
    }
    // (no box said: the amendment's own, 1,000c x 680c in the frame's left 60%)
    cardBox ??= (() => { const c = Math.min(size.u, 1); const [l, t] = [Math.max(40 * c, 0.3 * size.w - 500 * c), Math.max(160 * c, 0.5 * size.h - 300 * c)]; return { left: l, top: t, right: l + 1000 * c, bottom: t + 680 * c } })()
    if (on === contact) {
      // run 3: the same state asked again at once (a key during the card's flight, or its way back): what is in flight lands
      // now (the handoff's and the close's own clips send their events), and the frame is printed in this task
      if (opts?.instant && timeline.active('cut')) { land(); if (layout()) print(); syncBusy() }
      return
    }
    const deep = card.size.deep
    timeline.drop('slot'); slotHot = false
    const cut = opts?.instant || reduced || !ready
    if (on) {
      contact = true
      contactFrom = shot === 'CONTACT' ? 'MAIN' : shot
      contactEvent('open')
      if (cut) {
        land()
        shot = 'CONTACT'; trial = null; handed = true; lampLevel = 0.7; focus = 1
        if (stay) cartKeys(CART.keyUp)
        cardAt(stay ? 0.55 * deep : 0, 1, stay)
        applySleeve(); applyBand(); applyShot()
        if (layout()) print()
        syncBusy()
        contactEvent('handoff')
        return stay ? cartEvent(true) : undefined
      }
      const yawWas = deck.arm.rotation.y
      land('cut')
      handed = false
      cartKeys(0)
      startCut('CONTACT', yawWas)
      const from = cd.out
      timeline.add(performance.now(), [
        { at: 0, dur: CARD_MS.latch, group: 'cut', run: (k) => { const o = from * (1 - k) - 0.01 * gourd.slot.W * Math.sin(Math.PI * k); cardAt(o, 0, o > 0.01) } },
        { at: CARD_MS.pop[0], dur: CARD_MS.pop[1] - CARD_MS.pop[0], group: 'cut', run: (k) => cardAt(0.55 * deep * (k < 0.7 ? 1.06 * easeOut(k / 0.7) : 1.06 - 0.06 * easeInOut((k - 0.7) / 0.3)), 0) },
        // (amendment 11 section 1: on the new road it throws a shadow from the crossing on: `cast`)
        { at: CARD_MS.flight[0], dur: CARD_MS.flight[1] - CARD_MS.flight[0], group: 'cut', cast: stay, run: (k) => cardAt(0.55 * deep, k) },
        { at: CARD_MS.flight[1], dur: 0, group: 'cut', cast: stay, run: () => { handed = true; cardAt(stay ? 0.55 * deep : 0, 1, stay); contactEvent('handoff'); if (stay) cartEvent(true) } },
        // amendment 10 §2: it has landed with its keys flush: they rise one after another, each with one settle of 2k
        ...(stay ? [0, 1, 2, 3, 4].map((i): Clip => ({ at: CARD_MS.flight[1] + i * CART_MS.gap, dur: CART_MS.rise, group: 'cut', cast: true, run: (k) => card.key(i, k >= 1 ? CART.keyUp : CART.keyUp * (k < 0.75 ? 1.055 * easeOut(k / 0.75) : 1.055 - 0.055 * easeInOut((k - 0.75) / 0.25))) })) : []),
      ])
      syncBusy(); schedule()
      return
    }
    const wasHome = cartHome()
    contact = false
    if (stay) cartEvent(false)
    const back = isShot(contactFrom) ? contactFrom : 'MAIN'
    if (cut) {
      land()
      shot = back; trial = null; handed = false; lampLevel = 1; focus = 0
      cartKeys(0)
      cardAt(0, 0, false)
      applySleeve(); applyBand(); applyShot()
      if (layout()) print()
      syncBusy()
      return contactEvent('closed')
    }
    land('cut')
    for (const part of ['slide', 'key1', 'key2', 'key3', 'key4', 'key5']) timeline.drop(`cart-${part}`) // (a press in flight stops where it is: the keys drop from there)
    handed = false
    const [keysWas, slideWas] = [[...card.state.keys], card.state.slide]
    cardAt(0.55 * deep, 1)
    startCut(back, deck.arm.rotation.y)
    timeline.add(performance.now(), [
      // amendment 10 §2: the slider runs its track and the keys drop flush (0 to 120), then the way back as built
      ...(stay && wasHome ? [{ at: 0, dur: CARD_MS.back[0], group: 'cut', cast: true, run: (k) => { keysWas.forEach((h, i) => { card.key(i, h * (1 - k)); card.pip(i, false) }); card.slide(slideWas + (CART.slide - slideWas) * k) } } as Clip] : []),
      { at: CARD_MS.back[1], dur: 0, group: 'cut', run: () => cartKeys(0) },
      { at: CARD_MS.back[0], dur: CARD_MS.back[1] - CARD_MS.back[0] - 120, group: 'cut', cast: stay, run: (k) => cardAt(0.55 * deep, 1 - k) },
      { at: CARD_MS.back[1] - 120, dur: 120, group: 'cut', run: (k) => cardAt(0.55 * deep * (1 - k) - 0.01 * gourd.slot.W * Math.sin(Math.PI * k), 0, k < 1) },
      { at: CARD_MS.close, dur: 0, group: 'cut', run: () => contactEvent('closed') },
    ])
    syncBusy(); schedule()
  }
  /** the lens to the arc's stop for the open part (420 ms; not `busy`) */
  const arcTo = (deg: number) => {
    timeline.drop('arc')
    const from = arc
    const run = (v: number) => { arc = from + (deg - from) * easeInOut(v); if (!cutting) layout(true) }
    if (reduced || !ready || landing) { arc = deg; if (!cutting && size.u) layout(); return invalidate(true) }
    timeline.add(performance.now(), [{ at: 0, dur: ARC_MS, key: 'arc', group: 'fx', cast: true, run }])
    schedule()
  }

  /** direction 04 §8: the figure stands formed (the rise ended or was cut) */
  let askFormed = false
  const askEvent = (phase: 'rise' | 'ready' | 'closed' | 'lit') => options.onEvent({ type: 'ask', phase })

  // -- R41 item 4: the field of light on the screen in ASK (cast.ts fieldPassFrag; contract.ts setAskField) -------------------------------
  /**
   * The field as it stands. `state`: what the stage asked for; `open`, `ans`: how far the light has opened and taken the answer's shape (0..1, linear: eased
   * where they are drawn); the slot beside the active row: `slot` its top and foot in the field's plane now, `to` where it is going (null: no row), `vel`
   * its speed, `on` how far it stands open; `told`: `lit` has been sent for this opening.
   */
  // (R42: `open` is a switch, 0 or 1 and never between; `wait`: ms the light has been due since the figure stood)
  const fld = { state: 'closed' as 'closed' | 'questions' | 'answer', open: 0, ans: 0, slot: [0, 0] as [number, number], to: null as [number, number] | null, vel: 0, on: 0, told: true, wait: 0 }
  /** R42 (contract.ts setShoreInk): the shore's three inscriptions as the stage gave them (shore.ts SHORE_SLOTS' order): each one's canvas and its box, CSS px of the canvas; null: none */
  const shoreInk: ({ ink: HTMLCanvasElement; box: AnchorBox } | null)[] = [null, null, null]
  /**
   * R42 (briefs/r42-ring-origin.md: "rain falls in the eligible part of the right-hand shore independently of which letters happen to be displayed or whether
   * anyone hovers"): the right shore's water is one place whichever word stands there, or none. The stage lays every label to one shared edge, so the box of all
   * the labels given since the frame was last sized is kept, and the rain is given that (`shoreWater`). `w`, `h`: the frame it was measured on.
   */
  let labelWater: { w: number; h: number; box: AnchorBox } | null = null
  const [wallCos, wallSin] = [Math.cos((SCREEN.yawDeg * Math.PI) / 180), Math.sin((SCREEN.yawDeg * Math.PI) / 180)]
  const wallOf = (p: V3): V3 => [wallCos * p[0] + wallSin * p[2], p[1], wallCos * p[2] - wallSin * p[0]]
  let fieldFor = -1
  let fieldLaid: { a: [number, number, number]; b: [number, number, number]; toWall(f: readonly number[]): [number, number] } | null = null
  /**
   * The field's own plane (cast.ts ASK_FIELD: u on the frame of the dry ASK pose, the gourd's mouth at `mouth`) laid on the wall, for this frame's width:
   * three of its points are carried along the dry pose's rays to the wall; the plane is the affine map through them (the lens stands square to the wall
   * but for its 3 degrees of pitch). `a`, `b`: a place of the wall to the plane (the pass's uFA, uFB); `toWall`: a point of the plane to the wall.
   */
  const fieldMap = () => {
    if (!look || !size.u) return null
    const w = frameW()
    if (fieldFor === w) return fieldLaid
    fieldFor = w
    const pose = base('ASK')
    const fwd = unit(add(pose.t, pose.c, -1))
    const right = unit(cross(fwd, pose.up ?? [0, 1, 0]))
    const up = cross(right, fwd)
    const f = 540 / Math.tan((pose.fov * Math.PI) / 360)
    const m = add(gourd.mouth, pose.c, -1)
    const mouthU = [w / 2 + (f * dot(m, right)) / dot(m, fwd), 540 - (f * dot(m, up)) / dot(m, fwd)]
    const hit = ([fx, fy]: readonly number[]): [number, number] => {
      const d = add(add(add([0, 0, 0], fwd, f), right, mouthU[0] + fx - ASK_FIELD.mouth[0] - w / 2), up, 540 - (mouthU[1] + fy - ASK_FIELD.mouth[1]))
      const [cw, dw] = [wallOf(pose.c), wallOf(d)]
      const t = (SCREEN.z - cw[2]) / dw[2]
      return [cw[0] + t * dw[0], cw[1] + t * dw[1]]
    }
    const [O, X, Y] = [[246, 178], [906, 178], [246, 874]]
    const [o, x, y] = [hit(O), hit(X), hit(Y)]
    const M = [(x[0] - o[0]) / (X[0] - O[0]), (y[0] - o[0]) / (Y[1] - O[1]), (x[1] - o[1]) / (X[0] - O[0]), (y[1] - o[1]) / (Y[1] - O[1])]
    const det = M[0] * M[3] - M[1] * M[2]
    const I = [M[3] / det, -M[1] / det, -M[2] / det, M[0] / det]
    fieldLaid = {
      a: [I[0], I[1], O[0] - I[0] * o[0] - I[1] * o[1]],
      b: [I[2], I[3], O[1] - I[2] * o[0] - I[3] * o[1]],
      toWall: ([fx, fy]) => [o[0] + M[0] * (fx - O[0]) + M[1] * (fy - O[1]), o[1] + M[2] * (fx - O[0]) + M[3] * (fy - O[1])],
    }
    return fieldLaid
  }
  /** a point of the field's plane on the frame as the lens stands now, CSS px */
  const fieldCss = (f: readonly number[]) => {
    const [wx, wy] = fieldMap()!.toWall(f)
    return toCss(wallCos * wx - wallSin * SCREEN.z, wy, wallSin * wx + wallCos * SCREEN.z)
  }
  /** a CSS point of the canvas in the field's plane (along the lens's ray to the wall) */
  const fieldAt = (x: number, y: number): [number, number] | null => {
    const fm = fieldMap()
    if (!fm || !size.w) return null
    raycaster.setFromCamera(ndc.set((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera)
    const [cw, dw] = [wallOf(raycaster.ray.origin.toArray()), wallOf(raycaster.ray.direction.toArray())]
    if (dw[2] > -1e-6) return null
    const t = (SCREEN.z - cw[2]) / dw[2]
    const [wx, wy] = [cw[0] + t * dw[0], cw[1] + t * dw[1]]
    return [fm.a[0] * wx + fm.a[1] * wy + fm.a[2], fm.b[0] * wx + fm.b[1] * wy + fm.b[2]]
  }
  /**
   * The level rectangle inside a state's quiet core as the lens stands now, CSS px (contract.ts `askTextMin`/`Max`, `askAnswerMin`/`Max`): the text's
   * rectangle of the field's plane, let out by `grow` u, on the frame; always finite and inside the canvas.
   */
  const fieldBox = (which: 'questions' | 'answer', grow = 0): AnchorBox | null => {
    if (!fieldMap()) return null
    const [l, t, r, b] = ASK_FIELD[which].text
    const [tl, tr, br, bl] = [[l - grow, t - grow], [r + grow, t - grow], [r + grow, b + grow], [l - grow, b + grow]].map(fieldCss)
    const within = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo)
    const left = within(grow ? Math.min(tl.x, bl.x) : Math.max(tl.x, bl.x), 8, size.w - 24)
    const top = within(grow ? Math.min(tl.y, tr.y) : Math.max(tl.y, tr.y), 8, size.h - 24)
    return { left, top, right: within(grow ? Math.max(tr.x, br.x) : Math.min(tr.x, br.x), left + 16, size.w - 8), bottom: within(grow ? Math.max(bl.y, br.y) : Math.min(bl.y, br.y), top + 16, size.h - 8) }
  }
  /** R41 item 5: where the night rain stays quiet (weather.ts `quiet`), block points: in MAIN the signature with its reflections on the waterline; in ASK the figure's head */
  const quietBoxes = (boxU: (points: V3[], pad: number) => Box): Box[] => {
    const left = size.w / 2 - (BLOCK.w / 2) * size.u
    const out: Box[] = []
    if (shot === 'MAIN') {
      // (r41-design.md section 6: from 48c left of the signature's origin to 400c right of it, 100c over the waterline to 170c under it)
      const [W, c] = [toCss(-wallSin * SCREEN.z, FLOOR_Y, wallCos * SCREEN.z).y, Math.min(size.u, 1)]
      out.push([-left / size.u, (W - 100 * c) / size.u, (448 * c - left) / size.u, (W + 170 * c) / size.u])
    }
    if (shot === 'ASK' && gourd.at > 0) out.push(boxU(corners(gourd.head), 48))
    return out
  }
  /**
   * R42 (briefs/r42-rain-contact.md): the water the shore's inscriptions are mirrored in, for the rain (weather.ts `shore`): the left shore's (熊, the name), then
   * the right's (the label); a shore with none is left out. Each is its ink's own box on the frame (`setShoreInk`: its top is the shore), 12c wider at each
   * side and from a quarter to 0.85 of its depth, carried along the lens's rays to the water: a quad in the world, mm.
   */
  const shoreWater = (): V3[][][] => {
    const c = Math.min(size.u, 1)
    const onWater = (x: number, y: number): V3 | null => {
      raycaster.setFromCamera(ndc.set((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera)
      const { origin, direction } = raycaster.ray
      return direction.y < -1e-6 ? [origin.x + ((FLOOR_Y - origin.y) / direction.y) * direction.x, FLOOR_Y, origin.z + ((FLOOR_Y - origin.y) / direction.y) * direction.z] : null
    }
    const quad = (s: { box: AnchorBox } | null) => {
      if (!s || !size.w) return null
      const [x0, x1, y0, y1] = [s.box.left - 12 * c, s.box.right + 12 * c, s.box.top + 0.25 * (s.box.bottom - s.box.top), s.box.top + 0.85 * (s.box.bottom - s.box.top)]
      const points = [onWater(x0, y0), onWater(x1, y0), onWater(x1, y1), onWater(x0, y1)]
      return points.every((p) => p) ? (points as V3[]) : null
    }
    // (the right's: the kept box of every label, while any inscription stands: the stage takes all three away outside MAIN and behind the contact card)
    const label = labelWater && labelWater.w === size.w && labelWater.h === size.h && shoreInk.some((s) => s) ? labelWater : shoreInk[2]
    return [[shoreInk[0], shoreInk[1]], [label]].map((shore) => shore.map(quad).filter((q): q is V3[] => !!q)).filter((shore) => shore.length)
  }
  /** the field's own clock, once a frame: true while it moves (the frame is printed again) */
  const fieldTick = (dt: number) => {
    // R42 (the owner: "Ordinary ambient wall while panda settles, then a directional shaped beam and all shadows appear fully formed on the SAME single rendered
    // frame. Eliminate entrance fade/aperture."): the wall is its ordinary self until the figure stands and has settled (ASK_FIELD.ms.settle); then the light is
    // switched on: `open` goes from 0 to 1 in this one tick, and the frame this tick prints carries the whole beam and every shadow. It is switched off the same way.
    const [openTo, ansTo, onTo] = [fld.state === 'closed' || !askFormed ? 0 : 1, fld.state === 'answer' ? 1 : 0, fld.to && fld.state !== 'closed' ? 1 : 0]
    const sliding = !!fld.to && (Math.abs(fld.to[0] - fld.slot[0]) > 0.05 || Math.abs(fld.vel) > 0.5)
    fld.wait = openTo && !fld.open ? fld.wait + dt : 0
    if (fld.open === openTo && fld.ans === ansTo && fld.on === onTo && !sliding) return false
    const step = (v: number, to: number, ms: number) => (to > v ? Math.min(to, v + dt / ms) : Math.max(to, v - dt / ms))
    if (!fld.open) {
      // (dark: what it will show is made ready at once, so the lit frame is the finished one: the answer's shape, the slot on its row)
      fld.ans = ansTo
      fld.on = onTo
      if (fld.to) { fld.slot = [...fld.to]; fld.vel = 0 }
    }
    if (fld.open !== openTo && (!openTo || fld.wait >= ASK_FIELD.ms.settle)) fld.open = openTo
    fld.ans = step(fld.ans, ansTo, ASK_FIELD.ms.answer)
    fld.on = step(fld.on, onTo, ASK_FIELD.ms.slot)
    if (fld.to) {
      // the slot goes to the active row on a critically damped spring (settled in about 240 ms): it keeps its speed from row to row. Steps of 4 ms: the same path at any frame rate
      const omega = 19
      for (let left = dt; left > 0; left -= 4) {
        const h = Math.min(4, left) / 1000
        fld.vel += (omega * omega * (fld.to[0] - fld.slot[0]) - 2 * omega * fld.vel) * h
        fld.slot[0] += fld.vel * h
      }
      if (!(Math.abs(fld.to[0] - fld.slot[0]) > 0.05 || Math.abs(fld.vel) > 0.5)) { fld.slot[0] = fld.to[0]; fld.vel = 0 }
      fld.slot[1] = fld.slot[0] + fld.to[1] - fld.to[0]
    }
    if (fld.open >= 1 && !fld.told) { fld.told = true; askEvent('lit') }
    return true
  }
  const setField = (next: 'closed' | 'questions' | 'answer', opts?: { active?: AnchorBox | null; instant?: boolean }) => {
    if (next !== 'closed' && next !== 'questions' && next !== 'answer') return
    if (next !== 'closed' && fld.open < 1) fld.told = false
    fld.state = next
    if (opts && 'active' in opts) {
      const r = opts.active
      const [a, b] = r && [r.left, r.top, r.right, r.bottom].every(Number.isFinite) ? [fieldAt(r.left, r.top), fieldAt(r.left, r.bottom)] : [null, null]
      if (a && b && b[1] > a[1]) {
        // (a slot that was shut opens on its row: it slides only from a row to a row)
        if (!fld.to || fld.on <= 0) { fld.slot = [a[1], b[1]]; fld.vel = 0 }
        fld.to = [a[1], b[1]]
      } else fld.to = null
    }
    if (reduced || opts?.instant || !ready) {
      // one cut: the field, its shape and the slot as asked
      fld.open = next === 'closed' ? 0 : 1
      fld.ans = next === 'answer' ? 1 : 0
      fld.on = fld.to && next !== 'closed' ? 1 : 0
      if (fld.to) { fld.slot = [...fld.to]; fld.vel = 0 }
      if (fld.open >= 1 && !fld.told) { fld.told = true; askEvent('lit') }
    }
    invalidate()
  }
  /**
   * Direction 04 §8: open or close the gourd. Open: the stopper lifts (0 to 250 ms), the lantern dims to 40% (0 to 600),
   * the fragments leave the mouth (300 to 900) and take their places from the bottom up (900 to 1,900): `ready`. An
   * instant call, a skip or reduced motion cuts to ready. Close: the same run backward in 600 ms: `closed`. The
   * camera's one move is the change of shot (`setShot('ASK')`, 1,350 ms).
   */
  /** the figure's rise or close is in flight */
  let askClip = false
  const setAsk = (on: boolean, opts?: { over: number | null; instant?: boolean }) => {
    askOver = opts ? opts.over : state.record
    const changed = on !== ask
    if (!changed && !(opts?.instant && on && !askFormed)) return
    ask = on
    if (changed) {
      answering = false
      answerProgress = 0
      question = 0
    }
    timeline.drop('ask')
    const from = gourd.at
    const lay = (ms: number) => {
      // (r27 run 4: the figure throws no shadow; only the stopper does, in its 250 ms: the rest of the rise bakes nothing)
      if (Math.min(ms, gourd.at) <= FIGURE.stopper) bake = true
      gourd.place(ms, null)
      lampLevel = 1 - 0.6 * Math.min(1, ms / FIGURE.dim)
    }
    const run = on
      ? (k: number) => { lay(from + (FIGURE.ready - from) * k); if (k === 1) askClip = false; if (k === 1 && !askFormed) { askFormed = true; askEvent('ready') } }
      : (k: number) => { lay(from * (1 - k)); if (k === 1) { askClip = false; askEvent('closed') } }
    if (on && changed) askEvent('rise')
    if (!on) askFormed = false
    if (!on) setField('closed', { instant: reduced || !!opts?.instant || !ready })
    if (reduced || opts?.instant || !ready) { run(1); invalidate(true); return }
    device = { kind: 'gourd', back: !on }
    askClip = true
    timeline.add(performance.now(), [{ at: 0, dur: on ? Math.max(1, FIGURE.ready - from) : FIGURE.drain, key: 'ask', group: 'cut', run }])
    syncBusy(); schedule()
  }
  const setQuestion = (next: number | null) => {
    question = next !== null && Number.isInteger(next) && next >= 0 && next <= questionCount() ? next : null
    answerProgress = 0
    stepArm(false)
    // direction 04 §8: a third of the shards scatter and re-form in 500 ms
    if (ask && askFormed && next !== null) gourd.shake('scatter', performance.now())
    invalidate(true)
  }

  // ---- R43 (briefs/r43-scene.md): a change of theme, in place ----------------------------------------------------------------------------------
  // The scene stands: its parts, its lens, its clocks and every state. A theme is a table laid over it (tone.ts): each material's source and tokens, the
  // passes' programs and light (passes.ts `retone`), and what a part sets by the theme as it runs (its own `retone`, and the few calls said again below).
  // The other theme's table is made ahead, from the scene's first waiting frame on (`prep`): its passes go to the compiler at once; a second kit runs the
  // same builders for its palette, a piece a turn, and is dropped once read; then its programs go to the compiler (nothing waits on them) and each is read
  // as it links, its textures are uploaded one a turn, and its first frame is drawn once unseen before the desk is first shown (this theme's frame is
  // printed over it in the same task: `prep.first`). A change after that builds, links and uploads nothing, and draws nothing for the first time.
  const was = pristine(kit)
  kit.seal() // (what the scene makes as it runs is not the build's; the cartridge opens the list for itself: card.ts)
  let tone: Tone | null = null
  /** what a part reports of its own tones (the stage reads them): per theme, taken as the table is made */
  const said: Partial<Record<InkTheme, { fieldHexes: readonly string[]; paneHexes: readonly string[]; sheetHex: string }>> = { [look.theme]: { fieldHexes: teaView.fieldHexes, paneHexes: teaView.paneHexes, sheetHex: sleeveView.sheetHex } }
  const saidNow = () => said[look.theme] ?? said.dark ?? said.light!
  /** the wall's light as last set (`lightWall`): its tokens are the theme's */
  const retone = (next: InkTheme) => {
    look.theme = next
    Object.assign(look.pal, next === 'light' ? INK_LIGHT : INK_DARK)
    kit.retone()
    tone?.apply(next)
    passes.retone()
    // (the crate before what reads its covers: the sleeve view, the discs' labels)
    for (const part of [tea, screen, deck, crate, sleeveView, vinyl, devices, weather, reading] as ({ retone?(): void } | null)[]) part?.retone?.()
    // (the turned sleeve wears the crate's own print of its cover: the theme's, taken again)
    if (sleeveTurn.index !== null) sleeveTurn.select(sleeveTurn.index)
    weather?.stale()
    // what the scene sets by the theme where it sets it, said again as it stands
    lamp.setLit(lampOn)
    lamp.setHot(hover.target === 'tassel')
    if (rungLaid) layRung()
    subject = null
    // the frame laid out again as it stands (the lens does not move, the buffer is not touched): the light's place on the frame is the theme's, and a rig
    // before the lens is stood again by its own numbers
    if (size.w) layout(true)
    dirty = bake = true
  }
  // (briefs/r43-cold-switch.md: it begins with the scene, not at `ready`, in pieces of a few ms each, a piece a call: `ahead` drives it by the frames that
  // wait for this theme's link and by the idle turns after; a change that finds it unfinished drives it by its own frames: `stepChange`)
  const prep = (() => {
    /**
     * 0 not begun; 1 the other theme's passes are with the compiler and the second kit is made, a piece a call (a builder, its rigs, a cover, the table
     * read); 3 its programs sent; 4 each program is read as it links; 5 its textures, one a call; 7 ready; -1 no table can be made
     */
    let stage = 0
    /** the other theme's first frame (`first`): 0 not drawn; 1 drawn, the GPU not yet through it (`fence`); 2 done */
    let used = 0
    let fence: WebGLSync | null = null
    let home: InkTheme = look.theme
    let run: Generator<undefined, void, undefined> | null = null
    /** every program the context holds, until it has linked and been read once (three reads a program's uniforms at its first use: a round trip to the GPU's process a program, fifty in a theme's first frame) */
    let programs: { isReady(): boolean; getUniforms(): unknown }[] = []
    let upload = 0
    let inside = false
    const away = (): InkTheme => (home === 'dark' ? 'light' : 'dark')
    /**
     * The second kit, built by the scene's own calls in the scene's own order for the other palette, then read against the live one (tone.ts) and dropped.
     * It stops after every piece. What holds no token of a theme is not made twice: the figure's seats (gourd.ts `figureLaid`), the wall's leaves
     * (screen.ts `leafBaked`); its covers are painted one a piece (crate.ts `warm`), not six in the crate's builder.
     */
    function* second() {
      const o = createKit({ ...look, theme: away(), pal: { ...(away() === 'light' ? INK_LIGHT : INK_DARK) } })
      const t = yield* tableParts(o, catalogue, renderer.capabilities.getMaxAnisotropy(), debug.fanVariant, true)
      yield
      const rig = rigParts(o, t, camera, () => {}, () => SLEEVE_VIEW.side * size.u * size.dpr)
      yield
      if (t.tea) createWeather({ scene: o.scene, pal: o.look!.pal, reduced: true, foot: [...Object.values(t.desk.boxes ?? {}), t.crate.box, t.deck.box, t.tea.tray].map((b) => [b.min[0], b.max[0], b.min[2], b.max[2]]), roofFoot: t.desk.boxes ? [t.desk.boxes.slab].map((b) => [b.min[0], b.max[0], b.min[2], b.max[2]]) : undefined, emit() {}, kit: o, lamp: () => null, waves: passes.d04 })
      yield
      // (the cartridge is made after the build: both are made before the two kits are read)
      while (card.warm()) { /* made */ }
      yield
      while (rig.card.warm()) { /* made */ }
      yield
      if (reading?.lone) { reading.twin(); yield }
      while (t.crate.warm()) yield
      pristine(kit, was)
      tone = harvest(kit, o, was, home)
      // (never silently: a change of theme then builds the scene anew, which is the defect this table exists to end)
      if (!tone) console.error('[needle-drop] theme table: the two kits do not answer one another', { meshes: [kit.meshes.length, o.meshes.length], calls: [kit.calls.length, o.calls.length], pristine: was.meshes.length })
      said[away()] = { fieldHexes: rig.teaView.fieldHexes, paneHexes: rig.teaView.paneHexes, sheetHex: rig.sleeveView.sheetHex }
    }
    /** one piece of the work (`now`: a change is waiting on it: nothing is waited for); true where a piece was made (false: none is left, or the next waits on a link) */
    const step = (now = false): boolean => {
      if (stage < 0 || stage >= 7 || inside) return false
      inside = true
      // (anything that goes wrong in here leaves the scene in the theme it stands in and the change of theme to the rebuild, as before R43)
      try { return work(now) } catch (error) {
        console.error('[needle-drop] theme table', error)
        try { if (look.theme !== home) retone(home) } catch { /* the rebuild makes it whole */ }
        stage = -1
        run = null
        return false
      } finally { inside = false }
    }
    const work = (now: boolean): boolean => {
      if (stage === 0) {
        home = look.theme
        // the long link first: it runs in the compiler's own threads beside everything below
        passes.ahead()
        run = second()
        stage = 1
      } else if (stage === 1) {
        if (run!.next().done) { run = null; stage = tone ? 3 : -1 }
      } else if (stage === 3) {
        // the other theme's programs to the compiler: the table laid, nothing drawn, the table taken off again
        retone(away())
        passes.compileAll(true)
        retone(home)
        programs = [...(renderer.info.programs ?? [])] as unknown as typeof programs
        stage = 4
      } else if (stage === 4) {
        // no program is waited for: one that has linked is read, a few ms of them a call; the frames go on meanwhile (`now`: none is read: its first use does)
        if (!now) {
          const until = performance.now() + 4
          let read = false
          for (let i = programs.length - 1; i >= 0 && performance.now() < until; i--) {
            if (!programs[i].isReady()) continue
            programs[i].getUniforms()
            programs.splice(i, 1)
            read = true
          }
          if (programs.length) return read
        }
        // (`now`: the list is kept: `first` draws none of them before it has linked)
        stage = 5
      } else if (stage === 5) {
        const t = tone!.textures[upload++]
        if (t) renderer.initTexture(t)
        // (the table is whole: a change can be made in place. The other theme's first frame is `first`, by the frames or the idle turns, never by a change)
        if (upload >= tone!.textures.length) stage = 7
      }
      return true
    }
    /**
     * briefs/r43-first-use.md: the other theme's first use. Its programs have linked and its textures are up, and its first frame still costs the GPU a
     * fifth of a second: each program's first draw, the other reading's own parts, its light's shadow map, the bamboo's target. That frame was an idle
     * turn's after `ready`, one piece behind every other: a change of theme 1.6 s after `ready` found it not drawn and paid it inside its own motion
     * (captures/r43/release-night: 244 ms to the other theme, then no frame for 200). It is drawn before the desk is first shown instead (`print`): the
     * other theme's frame whole, what that frame does not show (passes.ts `warm`), the drawing's program (wire.ts: used once, nothing of it drawn), then
     * this theme's frame over it in the same task, so the canvas never shows the other. `fence` is laid after both: the GPU's own word that it is
     * through with them, asked a frame at a time and never waited on (`whole`). Neither frame counts as a draw. After `ready` (a scene built anew, a
     * context restored, the 20 s) it is an idle turn's on the desk as it stands, as it was, and no fence is asked. True where it was drawn.
     */
    const first = () => {
      if (stage < 7 || used || inside || change || !size.w) return false
      // (a change that could not wait read no program (`step`, `now`): three would hold the page for a link at its first draw, so the frame waits for it)
      if (programs.some((p) => !p.isReady())) return false
      programs = []
      inside = true
      const [d, p] = [draws, prints]
      try {
        retone(away())
        paint()
        passes.warm(true)
        drawWire(0)
        retone(home)
        paint()
        const g = gl as WebGL2RenderingContext
        if (!ready && typeof g.fenceSync === 'function') { fence = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush() }
        used = fence ? 1 : 2
      } catch (error) {
        // (as `step`: the scene is left in the theme it stands in and a change of theme to the rebuild)
        console.error('[needle-drop] theme table', error)
        try { if (look.theme !== home) retone(home) } catch { /* the rebuild makes it whole */ }
        stage = -1
      } finally {
        inside = false
        draws = d
        prints = p
      }
      return true
    }
    return {
      step,
      get ready() { return stage >= 7 },
      get failed() { return stage < 0 },
      get stage() { return stage },
      /** work is left (a piece, a link to wait for, or the first frame) */
      get pending() { return stage >= 0 && (stage < 7 || !used) },
      first,
      /** nothing of the other theme is left to make, to draw for the first time or to wait on the GPU for (or no table can be made). The fence is asked, not waited on: anything but "not yet" ends it, a lost context's answer too */
      whole() {
        if (stage < 0) return true
        const g = gl as WebGL2RenderingContext
        if (used === 1 && (!fence || g.clientWaitSync(fence, 0, 0) !== g.TIMEOUT_EXPIRED)) { if (fence) g.deleteSync(fence); fence = null; used = 2 }
        return used === 2
      },
      get used() { return used },
      /** the theme changed for good: the table's other side is the one made ahead now (on a desk already shown both themes have then been drawn: a change that did not wait for `first` was its first frame) */
      turned() { if (stage >= 3) home = look.theme; if (ready && stage >= 7 && !used) used = 2 },
      /** the context was lost: the programs and uploads are to be made again, and the first use with them (the fence went with the context) */
      cool() { if (stage > 3) { stage = 3; upload = 0; programs = [] } used = 0; fence = null },
    }
  })()

  // The change as it is seen (briefs/r43-drawing.md), in one number: `v`, how far the frame has gone into its own drawing (0 the scene alone, 1 the
  // drawing alone). From the next frame after the word the scene that stands is lifted off into its ground and its lines come (wire.ts: the edges the print
  // holds of this very frame, through the lens as it is), by the clock (`WIRE.lift`). Where the drawing stands alone the scene is re-toned under it, its
  // first frame printed and the caller told in that one task (`onReady`: the stage's palette goes with it); the other theme then comes up out of the same
  // drawing (`WIRE.rise`), and the last frame is the scene alone. The ground's tone runs from this theme's to the middle of the two as `v` nears 1 and
  // on to the other's as it leaves: the frame's brightness never steps, and the other theme is not seen before the drawing has stood alone.
  // A newer word turns `v` round where it stands (the theme under the drawing says which way it runs): nothing is cut, and a theme taken back before the
  // drawing stood alone was never shown. No clock is waited on: `v` rests at 1 only while the other theme is not yet made (`prep`: an early press).
  const wire = createWire(renderer)
  /** `to`: the theme asked for last; `v`: how far into the drawing (0..1); `last`: when `v` was last moved */
  let change: { to: InkTheme; v: number; last: number; onReady?: () => void; rebuild?: () => void } | null = null
  /**
   * The ground where the drawing stands alone, the same from either theme. Its exposure is the middle of the two themes' beds, so the frame's brightness
   * runs evenly from cream to ink; its hue is the palette's jade of that exposure, the night wall's `glass`, taken `WIRE.jade` of the way from the grey
   * the two beds make of themselves (briefs/r43-tea-drawing.md: that grey read as dead).
   */
  const MID = rgb(INK_DARK.bed).map((n, i) => { const grey = (n + rgb(INK_LIGHT.bed)[i]) / 2; return grey + (rgb(INK_DARK.glass)[i] - grey) * WIRE.jade })
  const drawWire = (v = change?.v ?? 0) => {
    if (!size.w) return
    const k = Math.min(1, v / WIRE.whole)
    const g = Math.max(0, (v - WIRE.ground) / (1 - WIRE.ground)) ** 2
    const cover = k * k * (3 - 2 * k)
    // (cream by night, ink by day: the lines turn with the scene under them, where the ground stands midway between the two)
    const ink = rgb(look.theme === 'dark' ? look.pal.sheet : look.pal.ink)
    wire.draw({
      nd: passes.nd,
      ss: SS,
      w: canvas.width,
      h: canvas.height,
      dpr: size.dpr,
      line: WIRE.line * size.dpr,
      cover,
      alpha: Math.min(1, v * WIRE.quick),
      ink,
      jade: rgb(look.pal.jade),
      ground: rgb(look.pal.bed).map((n, i) => n + (MID[i] - n) * g) as unknown as Rgb,
      figure: gourd.figureId,
      shade: lantern.shadeId,
      flat: screen?.ids,
      handle: bailRun,
    })
    // the reading's words stand in the drawing too: the ground has just covered them with the frame (`print` drew the reading under it), and they are
    // laid again over it in the lines' own ink, which turns with the lines where the other theme goes under (tea-reading.ts `letters`)
    if (cover > 0 && tea2 && (shot === 'MAIN' || shot === 'TEA')) reading?.letters(renderer, camera, ink, look.theme !== 'dark', cover)
  }
  /** the drawing stands alone: the other theme goes under it. The table laid, its first frame printed under the drawing, the caller told: one task */
  const commitChange = () => {
    const c = change
    if (!c) return
    try { retone(c.to); prep.turned() } catch (error) { console.error('[needle-drop] theme', error); change = null; return void c.rebuild?.() }
    print()
    const told = c.onReady
    c.onReady = undefined
    told?.()
    // (it comes up from the end of this frame, not from its start: where the frame is a long one, a first change's, the rise is still seen whole)
    c.last = performance.now()
    schedule()
  }
  /** a frame of the change: `v` moved by the time that has passed, toward the drawing while the theme asked for is not the one under it, out of it after */
  const stepChange = (now: number) => {
    const c = change
    if (!c) return
    dirty = true
    const dt = Math.max(0, now - c.last)
    c.last = Math.max(c.last, now)
    if (look.theme === c.to) {
      // (the frame that reaches 0 is the scene alone)
      c.v = Math.max(0, c.v - dt / WIRE.rise)
      if (c.v <= 0) change = null
      return
    }
    c.v = Math.min(1, c.v + dt / WIRE.lift)
    // (an early press, the other theme not yet made: a piece or two of it a frame, beside the drawing)
    const until = performance.now() + 6
    while (!prep.ready && !prep.failed && performance.now() < until && prep.step()) { /* a piece */ }
    if (prep.failed) { change = null; return void c.rebuild?.() }
    if (c.v >= 1 && prep.ready) commitChange()
  }
  /** `setTheme` (contract.ts). `rebuild`: what to do where no table can be made (createFeedScene builds the scene anew, as it did before R43). */
  const setTheme = (next: InkTheme, opts?: { instant?: boolean; onReady?: () => void; rebuild?: () => void }) => {
    if (!change && next === look.theme) return void opts?.onReady?.() // (it stands)
    if (prep.failed) { change = null; return void opts?.rebuild?.() }
    if (opts?.instant || reduced || !ready || !size.w) {
      // one cut: reduced motion, the stage's own instant cases, a scene not yet printed
      while (!prep.ready && !prep.failed && prep.step(true)) { /* made now */ }
      if (prep.failed) { change = null; return void opts?.rebuild?.() }
      change = null
      try { retone(next) } catch (error) { console.error('[needle-drop] theme', error); return void opts?.rebuild?.() }
      prep.turned()
      if (size.w) print()
      else invalidate(true)
      return void opts?.onReady?.()
    }
    if (change) {
      // a newer word while a change is shown: it goes on from the frame it stands in (`stepChange` reads the way from the theme under the drawing). The
      // word it replaces is never answered; one for the theme that stands under the drawing is answered at once: there is nothing left to wait for
      change.to = next
      change.rebuild = opts?.rebuild
      change.onReady = next === look.theme ? undefined : opts?.onReady
      if (next === look.theme) opts?.onReady?.()
      return invalidate()
    }
    // (a frame's head start: the first frame shown after the word already holds the lines, whenever in the frame the word fell)
    change = { to: next, v: 0, last: performance.now() - 1000 / 60, onReady: opts?.onReady, rebuild: opts?.rebuild }
    // (briefs/r43-first-use.md: where the desk stands as printed, its lines go to the GPU with the word itself: over the frame the canvas holds, from the
    // print that frame left (tND, the depth), at the strength the head start gives. The next frame is printed whole over them, so the ground is never
    // laid twice; a newer word draws nothing here (above); and nothing before the drawing's program has been used once (`prep.whole`): no first use
    // falls in the visitor's own task. The theme is not touched)
    if (!dirty && prep.whole()) drawWire(1000 / 60 / WIRE.lift)
    invalidate()
  }

  passes.compileAll()
  layout()
  schedule()

  return {
    setTheme,
    /** R43, captures: the theme that stands, how far the other theme is made ready (`prep`: 7 ready, -1 none can be made), the change in flight and what the table holds */
    // (development only: a capture's reading, compiled out of the site's build)
    ...(process.env.NODE_ENV !== 'production' ? { themeInfo: () => ({ theme: look.theme, prep: prep.stage, used: prep.used, change: change ? { to: change.to, shown: look.theme === change.to } : null, table: tone?.report ?? null, kit: { meshes: kit.meshes.length, calls: kit.calls.length } }) } : null),
    setAsk,
    askReady: () => askFormed,
    pushLantern,
    turnSleeve(index, opts) {
      if (index !== null && !sleeveTurn.select(index)) return
      if (index === null && sleeveTurn.index === null) return
      if (opts?.cover && Object.values(opts.cover).every(Number.isFinite) && opts.cover.right > opts.cover.left && opts.cover.bottom > opts.cover.top) coverTarget = { ...opts.cover }
      coverTarget ??= { left: 120 * size.u, top: 180 * size.u, right: 520 * size.u, bottom: 580 * size.u }
      timeline.drop('sleeve-turn')
      const from = sleeveTurn.amount
      const run = (k: number) => sleeveTurn.place(from + ((index === null ? 0 : 1) - from) * k, coverTarget!, size.w, size.h)
      // (review 18: at the notes handoff the sleeve's backing showed for a frame: an instant turn is printed here, not on the next tick)
      if (opts?.instant || reduced || !ready) { run(1); dirty = bake = true; if (ready && size.w && visible) print(); else schedule(); return }
      begin('sleeve-turn', index === null)
      timeline.add(performance.now(), [{ at: 0, dur: index === null ? 400 : 500, key: 'sleeve-turn', group: 'cut', steps: 4, cast: true, run }])
      syncBusy(); schedule()
    },
    setQuestion,
    /** amendment 01 §9: a question row is hovered: the figure's head turns to 35 degrees toward the questions in 400 ms (null: its slow turn again) */
    setAskHover(row: number | null) {
      // (run 22: the row itself is passed: the head turns down or up to it; the rows are 0 to questionCount())
      gourd.hover(row !== null, row === null || questionCount() < 1 ? 0 : (2 * row) / questionCount() - 1)
      invalidate()
    },
    /** R41 (contract.ts): the field of light behind the questions: closed, over the list, or opened for an answer; `active`: the hovered or focused row's rect */
    setAskField: setField,
    /**
     * R42 (contract.ts): an inscription's mirror image for the water (shore.ts). The same canvas again only moves its box; another canvas is uploaded in its place;
     * null (or a box or canvas with no area) removes it at once. One frame is asked for; no loop is started: the water's own clock moves it from there.
     */
    setShoreInk(slot, ink, box) {
      const k = SHORE_SLOTS.indexOf(slot)
      if (k < 0) return
      const ok = !!ink && ink.width > 0 && ink.height > 0 && !!box && [box.left, box.top, box.right, box.bottom].every(Number.isFinite) && box.right > box.left && box.bottom > box.top
      shoreInk[k] = ok ? { ink: ink!, box: { ...box } } : null
      if (k === 2 && ok) {
        // (begun again when the shared edge itself has moved: the stage laid the labels out anew, round a pole that came or went)
        const old = labelWater && labelWater.w === size.w && labelWater.h === size.h && Math.abs(labelWater.box.right - box.right) <= 2 ? labelWater.box : box
        labelWater = { w: size.w, h: size.h, box: { left: Math.min(old.left, box.left), top: Math.min(old.top, box.top), right: Math.max(old.right, box.right), bottom: Math.max(old.bottom, box.bottom) } }
      }
      invalidate()
    },
    /** R41 (contract.ts): the point the figure attends, CSS px of the canvas: the head's spring takes a new target and keeps its speed; null: back to rest */
    setAskLook(at: { x: number; y: number } | null) {
      if (!at || !Number.isFinite(at.x) || !Number.isFinite(at.y)) { gourd.look(null); return invalidate() }
      const h = gourd.head
      const mid: V3 = [(h.min[0] + h.max[0]) / 2, (h.min[1] + h.max[1]) / 2, (h.min[2] + h.max[2]) / 2]
      const [c, up] = [toCss(...mid), toCss(mid[0], mid[1] + gourd.H, mid[2])]
      const H = Math.max(1, Math.abs(up.y - c.y))
      // how far it turns toward the point (whole from two head heights aside), and down or up to it (-1 the list's top, 1 its foot: 2.2 head heights)
      gourd.look({ turn: Math.min(1, Math.max(0, Math.abs(c.x - at.x) / (2 * H))), row: Math.min(1, Math.max(-1, (at.y - c.y) / (2.2 * H))) })
      invalidate()
    },
    /** amendment 01 §9: the answer is being written in: a wave of light climbs the figure every 900 ms */
    setAskWriting(on: boolean) {
      gourd.writing(on)
      invalidate()
    },
    setAnswering(on) {
      // direction 04 §8, the unavailable row: the figure breaks to a loose cloud for 600 ms and re-forms
      if (on && ask && askFormed) gourd.shake('cloud', performance.now())
      answering = on
      timeline.drop('answer')
      const run = (k: number) => { answerProgress = k * (bar[0] + 1) / bar[1]; applyBand(); if (k === 1) answering = false }
      if (!on || reduced) { run(1); invalidate(true); return }
      device = { kind: 'answer', back: false }
      timeline.add(performance.now(), [{ at: 0, dur: 400, key: 'answer', group: 'cut', steps: 4, cast: true, run }])
      syncBusy(); schedule()
    },
    setBlankBand(next) {
      blankBand = next
      single?.blank(next === 'cut')
      if (next !== 'uncut' || !ask) { invalidate(true); return }
      question = questionCount()
      const run = (k: number) => { question = k < 1 ? questionCount() : 0; answerProgress = k; applyBand() }
      if (reduced) { run(1); invalidate(true); return }
      timeline.add(performance.now(), [{ at: 0, dur: 120, key: 'answer', group: 'fx', steps: 3, cast: true, run }]); schedule()
    },
    setMark(index) { vinyl.setMark(index); invalidate(true) },
    setPlayed(index) { vinyl.setPlayed(index); crate.repaint(1024); invalidate(true) },
    setState(next, opts) {
      const prior = state.record
      state = next
      const instant = !!opts?.instant || reduced || !ready
      // amendment 05 §1, §3, next and previous record in the sleeve view: the cover shuts and the arm parks, the sleeve goes
      // home, its disc goes home into it, the next disc is drawn and set down, the next sleeve comes to the lens and opens
      const change = look && shot === 'SLEEVE' && next.record !== null && next.record !== prior && sleeveOut !== next.record
      // (the record first, the mark after: marking an empty platter would relabel the disc that lies on it before it has gone home)
      vinyl.setRecord(next.record, instant, change ? CHANGE.park : 0)
      if (next.record !== null) vinyl.setMark(next.record)
      if (!change) return
      land('cut')
      if (instant) { applySleeve(); if (layout()) print(); return }
      begin('sleeve-change')
      const yawWas = deck.arm.rotation.y
      deck.setBand(null)
      armHold = true
      const out = vinyl.plan.p + DRAW.up + DRAW.out
      timeline.add(performance.now(), [
        armClip(0, CHANGE.park, yawWas, true),
        ...sleeveShut(CHANGE.home, () => timeline.add(performance.now(), sleeveOpen(out - CHANGE.home, [440, 300])), true),
        armClip(vinyl.plan.p + DRAW_MS, 580, 0),
        { at: out + 440 + 300 + 620, dur: 0, group: 'cut', run: () => {} },
      ])
      syncBusy(); schedule()
    },
    insertHome: () => shot === 'SLEEVE' && sv.home,
    /** amendment 09 §8: the closed sleeve's cover and its disc at the sleeve view's first beat (cover-box.ts; the same for every record; no draw) */
    coverBox: () => coverBoxAt(size.w, size.h),
    discBox: (out) => discBoxAt(size.w, size.h, out),
    /**
     * Amendment 09 §8: the scene stands in the sleeve view's first beat for record `index`, at once and printed before this returns: the lens in the
     * view's pose, the sleeve closed on `coverBox()`, its disc behind it `out` of its diameter past the mouth, turned `angle` rad clockwise and turning
     * on at the platter's rate. It holds 200 ms (the rig's faces are flat tokens as long as the cover is shut), then the disc is drawn clear (to 480),
     * turns level and is carried over the mat (to 980) and lowered (1,120); the arm crosses and drops (to 1,700) while the cover falls open (1,100 to
     * 1,720: `insertHome()`). `busy` from the call to 1,720. Reduced motion: the sleeve view at rest, one cut.
     */
    startSleeve(index, opts) {
      if (!look || !ready || !crate.sleeves[index] || !size.w) return
      land()
      state = { view: 'desk', record: index }
      vinyl.setRecord(index, true)
      vinyl.setMark(index)
      band ??= 0
      setAsk(false, { over: index, instant: true })
      shot = 'SLEEVE'
      trial = null
      applySleeve(); applyBand(); applyShot()
      if (reduced) { if (layout()) print(); syncBusy(); return }
      const [out, a0] = [opts?.out ?? 0.18, opts?.angle ?? 0]
      Object.assign(sv, { fly: 1, theta: 0, back: 0, home: false })
      deck.setBand(null)
      deck.arm.rotation.set(0, 0, 0)
      deck.arm.updateMatrixWorld(true)
      armHold = true
      layout()
      laySleeve()
      // the disc's way: in the rig's plane behind the gatefold (mm from the page's middle), then to the spindle; its own turn all the way
      const g = vinyl.hand(true)
      const D = COVER_BOX.disc
      const [x0, x1, z] = [SLEEVE.size / 2 - RECORD.r + out * 2 * RECORD.r, SLEEVE.size / 2 + DRAW.clear + RECORD.r, -(COVER_BOX.panel + D.gap + D.thin)]
      const rig = sleeveView.group
      const [qa, qb, spin, up] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0)]
      const [p1, p2] = [new THREE.Vector3(), new THREE.Vector3(deck.platter.position.x, PLATTER.top + DRAW.hover, deck.platter.position.z)]
      const [t1, t2, t3, t4] = [200, 200 + DRAW.out, 200 + DRAW.out + DRAW.flat + DRAW.carry, 200 + DRAW_MS - DRAW.up]
      const t0 = performance.now()
      // (the handover: the disc opens as the bar's own record form, flat, and is the lit stone 300 ms after the hold: shaders.ts RECORD_BODY, uP.y)
      const form = deck.records.find((r) => r.group === g)?.band
      const fly = (k: number) => {
        const ms = k * t4
        if (form) form.y = k >= 1 ? 0 : Math.min(1, Math.max(0, 1 - (ms - t1) / HANDOVER_MS))
        if (k >= 1) { const e = v.set(1, 0, 0).applyQuaternion(qb); vinyl.hand(false, Math.atan2(-e.z, e.x) - a0 - (t4 / TURN.loaded) * 2 * Math.PI); return }
        if (ms <= t2) {
          // (the rig rides the lens, which a part set meanwhile turns: where the disc leaves it, and how it faces, are read until it has left)
          rig.updateWorldMatrix(true, false)
          qa.setFromAxisAngle(v.set(1, 0, 0), Math.PI / 2).premultiply(rig.quaternion)
          qb.setFromUnitVectors(v.set(0, 1, 0).applyQuaternion(qa), up).multiply(qa)
          rig.localToWorld(p1.set(x1, 0, z))
          g.position.copy(rig.localToWorld(v.set(x0 + (x1 - x0) * easeInOut(Math.max(0, (ms - t1) / (t2 - t1))), 0, z)))
        }
        const e = easeInOut(Math.min(1, Math.max(0, (ms - t2) / (t3 - t2))))
        if (ms > t2) { g.position.copy(p1).lerp(p2, e); if (ms > t3) g.position.y -= DRAW.hover * easeOut((ms - t3) / (t4 - t3)) }
        g.quaternion.copy(qa).slerp(qb, e).multiply(spin.setFromAxisAngle(up, -(a0 + (ms / TURN.loaded) * 2 * Math.PI)))
      }
      fly(0)
      begin('sleeve-start')
      timeline.add(t0, [
        { at: 0, dur: t4, group: 'cut', cast: true, run: fly },
        armClip(t4, 580, 0),
        ...sleeveOpen(0, [0, t4 - 20]),
      ])
      dirty = bake = true
      print()
      syncBusy(); schedule()
    },
    /**
     * Amendment 09 section 8 "Back" (07 section 7's deal), the plainest that lands true: the six sleeves leave the crate 80 ms apart, 300 ms each, and
     * stand facing the lens `DEAL_MM` before it (nearer than every object and the sleeve view's rig; the lantern does not reach there: flat tokens), each scaled so its cover prints on its box; the `deal` event in the frame the last has landed (700 ms).
     * The lens stays where it is. shortcut: no lens move to the crate and a straight eased path, upgrade when the stage has bound it and it is seen.
     */
    dealToList(boxes, opts) {
      const count = crate.sleeves.length
      const firstRow = opts?.firstRow && count > FAN_CAPACITY && count <= 9
      const targets = firstRow ? FAN_CAPACITY : count
      if (!look || !ready || reduced || !size.w || boxes.length < targets || (firstRow && boxes.length !== targets)) return false
      land()
      begin('deal')
      camera.updateMatrixWorld()
      const px = (size.h / 2) * camera.projectionMatrix.elements[5] // px at 1 mm before the lens, a mm
      const dist = DEAL_MM
      const fl = (dealing = crate.sleeves.slice(0, targets).map((s, i) => {
        const [g, b] = [s.group, boxes[i]]
        const s1 = new THREE.Vector3(((b.right - b.left) * dist) / px / SLEEVE.size, ((b.bottom - b.top) * dist) / px / SLEEVE.size, ((b.right - b.left) * dist) / px / SLEEVE.size)
        // its face's middle on its box's middle; the group's own origin is the sleeve's foot, half its thickness behind
        const p1 = new THREE.Vector3((((b.left + b.right) / 2 - size.w / 2) / px) * dist, (((camera.projectionMatrix.elements[9] * size.h) / 2 + size.h / 2 - (b.top + b.bottom) / 2) / px) * dist, -dist).applyMatrix4(camera.matrixWorld)
        p1.add(v.set(0, (-SLEEVE.size / 2) * s1.y, (-SLEEVE.thick / 2) * s1.z).applyQuaternion(camera.quaternion))
        const f = { g, box: { ...b }, p0: g.position.clone(), q0: g.quaternion.clone(), s0: g.scale.clone(), p1, q1: camera.quaternion.clone(), s1 }
        s.setDealing(true)
        return f
      }))
      const landed = () => options.onEvent({ type: 'deal', phase: 'landed' })
      const fly = (i: number) => (e: number) => { const f = fl[i]; f.g.position.copy(f.p0).lerp(f.p1, e); f.g.quaternion.copy(f.q0).slerp(f.q1, e); f.g.scale.copy(f.s0).lerp(f.s1, e); f.g.updateMatrixWorld(true) }
      if (opts?.instant) { fl.forEach((_, i) => fly(i)(1)); dirty = bake = true; layout(); print(); landed(); return true }
      timeline.add(performance.now(), fl.map((_, i): Clip => ({ at: dealGap(fl.length) * i, dur: 300, group: 'cut', cast: true, ease: easeInOut, run: (e) => { fly(i)(e); if (e >= 1 && i === fl.length - 1) landed() } })))
      dirty = bake = true
      syncBusy(); schedule()
      return true
    },
    roundHome: () => shot === 'TEA' && !whip && (tea2 ? !reading?.moving : tv.grow >= 1 && performance.now() >= teaL.wordsAt),
    setTeaTile(on) {
      if (!tea || !!on === tea2) return
      land()
      if (on && !reading) { reading = readingPair(tea.potGroup); if (ready) later(idle) } // (R43: its twin for the other theme is made in an idle turn)
      tea2 = !!on
      configureSmallParts()
      applySleeve(); applyShot()
      dirty = bake = true
      if (layout()) print()
      invalidate(true)
    },
    teaTile: () => ({ up: false, home: shot === 'TEA' && tea2 && !reading?.moving && !whip, turn: 0, lean: 0, light: 0, rung: 0, dabs: 0, phase: 'spray' }),
    lanternAngle: () => (reduced ? 0 : swung),
    setTeaLayer(layer, opts) {
      if (shot !== 'TEA' || ![0, 1, 2, 3].includes(layer)) return
      if (layer === teaL.layer && !(tea2 && opts?.instant && reading?.moving)) return
      if (tea2) return turnReading(layer, !!opts?.instant || reduced)
      land('cut')
      const [from, p0, p1] = [teaL.layer, 3 - teaL.layer, 3 - layer]
      teaL.layer = layer
      timeline.drop('tea-tide')
      teaStir = performance.now()
      if (opts?.instant || reduced || Math.abs(layer - from) !== 1) { teaL.wordsAt = 0; setTea(p1); invalidate(); return }
      const now = performance.now()
      const sm = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
      if (layer > from) {
        // the sip, 1,100 ms: the tea slides toward six o'clock from 100 to 500 (a crescent of wall bared at twelve), the level falls one pane from 500 to
        // 800, the cup levels from 700 to 1,000; the tide line stays where the tea stood for 2 s; the next words from 950
        teaL.wordsAt = now + 950
        const tide = TEA_VIEW.field + TEA_VIEW.pane * p0 - 2
        timeline.add(now, [
          { at: 0, dur: 1100, group: 'cut', run: (k) => { const ms = k * 1100; setTea(p0 + (p1 - p0) * sm((ms - 500) / 300), k >= 1 ? 0 : sm((ms - 100) / 400) * (1 - sm((ms - 700) / 300)), ms >= 500 ? tide : 0) } },
          { at: 2500, dur: 0, group: 'fx', key: 'tea-tide', run: () => setTea(teaL.panes, teaL.slide, 0) },
        ])
      } else {
        // a layer poured back, 600 ms, no tip; the words from 450
        teaL.wordsAt = now + 450
        timeline.add(now, [{ at: 0, dur: 600, group: 'cut', run: (k) => setTea(p0 + (p1 - p0) * sm((k * 600) / 450)) }])
      }
      syncBusy(); schedule()
    },
    tea: () => ({ layer: shot === 'TEA' ? teaL.layer : 0, level: shot === 'TEA' ? Math.round((0.85 * teaL.panes / 3) * 1000) / 1000 : 0, bands: shot === 'TEA' ? Math.ceil(teaL.panes - 1e-6) : 0, fieldHex: saidNow().fieldHexes[shot === 'TEA' ? teaL.layer : 0], fieldHexes: teaView.fieldHexes, fieldRadius: TEA_VIEW.field * size.u, landings: teaLandings() }),
    setContact,
    setCartridgeKey,
    cartridge: () => {
      // amendment 11 section 3, section 4: `turn` as seen (between its face's normal and the ray from its middle to the lens, across; its left wall seen: positive), `light` the cosine of the lantern's incidence at its face's middle (the pass's own vector), `place`
      const f = card.facing()
      const ray = v.set(...f.at).sub(camera.position).negate().normalize()
      const [across, out] = [ray.x * f.right[0] + ray.y * f.right[1] + ray.z * f.right[2], ray.x * f.n[0] + ray.y * f.n[1] + ray.z * f.n[2]]
      const L = lantern ? v.set(...lantern.centre()).sub(new THREE.Vector3(...f.at)).normalize() : null
      const r2 = (n: number) => Math.round(n * 100) / 100
      const table = stay && card.shown && cd.fly > 0
      return { home: cartHome(), keys: card.state.keys.map(r2), lean: stay ? -restNow().lean : 0, rung: Math.max(card.state.rung, card.state.rungKeys), rungs: { label: card.state.rung, keys: card.state.rungKeys }, turn: table ? r2((Math.atan2(-across, out) * 180) / Math.PI) : 0, light: table && L ? r2(L.x * f.n[0] + L.y * f.n[1] + L.z * f.n[2]) : 0, place: (stay ? 'table' : 'lens') as 'table' | 'lens', ...card.counts }
    },
    part: () => band,
    setLeader(from) {
      leaderFrom = from && Number.isFinite(from.x) && Number.isFinite(from.y) ? { x: from.x, y: from.y } : null
      invalidate()
    },
    /**
     * Direction 02 §3, amendment 01 §A3, ink look: take the lens to a shot by camera travel (`cutFor`). `instant`
     * (a skip), reduced motion, or a scene not yet printed: whatever is in flight lands and the shot is cut to at once.
     */
    setShot(next, opts) {
      if (!look || !isShot(next)) return
      if ((deckShot(next) || next === 'SLEEVE') && band === null) band = 0
      if (next === 'CONTACT') return // (amendment 04 §2: entered by `setContact`)
      if (contact && shot === 'CONTACT') { contactFrom = next; return setContact(false, opts) } // (another choice closes contact, then goes there)
      if (tea2 && (next === 'TEA' || (next === 'MAIN' && shot === 'TEA'))) {
        if (shot === next && !(opts?.instant && reading?.moving)) return
        if (shot !== 'TEA' && !reading?.moving) land('cut')
        return turnReading(next === 'TEA' ? (shot === 'TEA' ? teaL.layer : 0) : null, !!opts?.instant || reduced || !ready)
      }
      if (opts?.instant || reduced || !ready) {
        const landed = land()
        setAsk(next === 'ASK', { over: state.record, instant: true })
        if (next !== shot || trial || landed) {
          shot = next
          trial = null
          applySleeve()
          applyBand()
          applyShot()
          if (layout()) print() // synchronous, as `resize` is: the next frame read is the new shot
        }
        syncBusy()
        repoint = false
        point()
        return
      }
      if (next === shot && !trial) return
      const yawWas = deck.arm.rotation.y // a band set just before this (the stage does) has not moved the arm yet
      land('cut') // `busy` is not reported between the two: the arm's step and the cut it leads into are one span
      startCut(next, yawWas)
      setAsk(next === 'ASK', { over: state.record })
    },
    /** Direction 02 §5, ink look: 0..4 stands the arm over that band (in three steps, §4) and lights it flat jade; null parks the arm. */
    setBand(next) {
      if (ask) { setQuestion(next); return }
      const to = next !== null && next >= 0 && next < BANDS.length ? Math.floor(next) : null
      if (!look || to === band) return
      band = to
      bar = [0, 1]
      if (armHold) { if (shot === 'SLEEVE') arcTo(((to ?? 2) - 2) * ARC_DEG); return } // (amendment 05 §3: the arm's own clip takes the band up once the disc is down)
      stepArm(true)
      if (shot === 'SLEEVE') arcTo(((to ?? 2) - 2) * ARC_DEG)
    },
    /** Direction 02 §5 bars, ink look: per bar the stylus steps 14/n mm inward across its band. */
    setBar(at, of, opts) {
      const n = Math.max(1, Math.floor(of) || 1)
      const k = Math.min(n - 1, Math.max(0, Math.floor(at) || 0))
      if (!look || (k === bar[0] && n === bar[1])) return
      bar = [k, n]
      if (ask) answerProgress = (k + 1) / n
      if (!ask && band === null) return
      if (!opts?.instant) return stepArm(false)
      // a correction (the lettering has counted its bars), not a move: the arm is stood there
      timeline.drop('arm')
      applyBand()
      syncBusy()
      invalidate(true)
    },
    /**
     * Direction 02 §4, amendment 01 §A3 Arrive, ink look: the light up. The scene is `busy` for the opening's length
     * (2.0 s on MAIN). Only the lantern is lit; the wall comes on in three flat steps (the core, then its fall and the
     * leaf shadows as the platter starts, then the flank, the ribs and the reflection); from 0.6 s a bar of light
     * crosses the flank from the frame's left edge to the core in ten steps. Motes and steam ribbons: devices.ts.
     */
    arrive() {
      stamps.arrive ??= performance.now()
      if (!look || reduced || timeline.active('cut')) return
      weather?.restart() // §A5: the weather's clock starts when Arrive ends
      const t0 = performance.now()
      if (shot !== 'MAIN' || !screen) {
        timeline.add(t0, [{ at: ARRIVE_SHORT, dur: 0, group: 'cut', run: () => {} }])
        syncBusy()
        return schedule()
      }
      begin('light')
      let was = ''
      const run = (k: number) => {
        const key = openingAt(k >= 1 ? null : k * ARRIVE_MS)
        if (key === was) return
        was = key
        bake = true
      }
      run(0)
      timeline.add(t0, [{ at: 0, dur: ARRIVE_MS, group: 'cut', run }])
      syncBusy()
      // round 5: the opening's first frame is printed at once: called in `ready`'s frame, MAIN whole is never shown before it
      if (size.w) print()
      schedule()
    },
    /** Amendment 08 §3, for the plates (make-plate.cjs): hold MAIN at frame 0 of the opening (false: MAIN at rest). No clock runs. */
    frame0(on) {
      openingAt(on ? 0 : null)
      bake = true
      if (size.w) print()
    },
    /** Amendment 01 §A3 Choose ("10 at the 渝 stamp"), ink look: `count` paper specks thrown from a point of the canvas (CSS px). */
    burst(at, count = 10) {
      if (!devices || reduced || !size.w) return
      marks?.add(devices.burst(performance.now(), [(at.x - size.w / 2) / size.u + BLOCK.w / 2, at.y / size.u], Math.max(0, Math.floor(count))))
      schedule()
    },
    busy: () => busy,
    /**
     * Amendment 01 §A5, ink look: `auto` runs the cycle (CLEAR, RAIN COMING, RAIN, CLEARING); a named state holds:
     * the way there plays (the roof is built before RAIN and taken down after it), or `instant` cuts to it. Under reduced
     * motion there is no cycle and every call cuts to a still. The `weather` event follows every change of state or hold.
     */
    setWeather(state, opts) {
      if (!weather || !['auto', 'clear', 'rain'].includes(state)) return
      weather.set(state, !!opts?.instant)
      syncFit()
      invalidate()
    },
    /** Amendment 02 §B3, §B7, ink look: no rain mark within 4u of these rects (CSS px of the canvas; round 5: was 16u). */
    setKeepOut(rects, options) {
      const nextTop = options && Number.isFinite(options.topInset) ? Math.max(0, options.topInset) : topInset
      const changedTop = nextTop !== topInset
      topInset = nextTop
      keepOut = rects.filter((r) => [r.left, r.top, r.right, r.bottom].every(Number.isFinite) && r.right > r.left && r.bottom > r.top).map((r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom }))
      weather?.stale()
      if ((changedTop || fitK > 0) && !whip && !trial && rest(shot) !== lastRest && layout()) return print()
      invalidate()
    },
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
    crateFront: () => vinyl.front,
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
    // Compatibility only: the old stage can call these, but no paper or bridge exists.
    reprint() {},
    carriage() {},
    carriageAt() {},
    resize(widthPx, leftPx) {
      const next = { width: widthPx, left: leftPx ?? -1 }
      const same = next.width === sheet.width && next.left === sheet.left
      if (same && canvas.clientWidth === size.w && canvas.clientHeight === size.h && window.devicePixelRatio === size.dpr) return
      sheet = next
      if (layout()) print() // synchronous: resizing the buffer clears it
    },
    anchors,
    info: () => lazyUnder(info(), { /** amendment 09 section 8 "Back": the deal as it stands: each cover's worst corner against its box, CSS px (empty: none dealt) */ deal: dealError(), /** amendment 09 §5: the bamboo's shadows: the tall culms, the short groves (`wide`: in the field a wider frame adds; heights mm), the short culms and their sprays, their tone, and how often the bamboo's target has been printed */ bamboo: { tall: CULMS.length, groves: GROVES, short: SHORT.length, shortInV16: GROVES.filter((g) => !g.wide).reduce((n, g) => n + g.heights.length, 0), sprays: TWIGS.filter((t) => t.short).length, tone: SHORT_TONE, prints: passes.bamPrints() }, /** amendment 07 §1, captures: the disc's top on the frame (its centre, the ends of its world x and z radii, the end of the radius toward the lantern: CSS px) and the gourd's axis toward the lantern */ jade: (() => { const [c, y, L] = [deck.platter.position, PLATTER.top + RECORD.h, lantern.centre()]; const d = Math.hypot(L[0] - c.x, L[2] - c.z) || 1; const g = Math.hypot(L[0] - GOURD.x, L[2] - GOURD.z) || 1; return { centre: toCss(c.x, y, c.z), x: toCss(c.x + RECORD.r, y, c.z), z: toCss(c.x, y, c.z + RECORD.r), lantern: toCss(c.x + (RECORD.r * (L[0] - c.x)) / d, y, c.z + (RECORD.r * (L[2] - c.z)) / d), mat: PLATTER.r / RECORD.r, label: RECORD.label / RECORD.r, gourdAxis: [toCss(GOURD.x, TOP_Y + 20, GOURD.z), toCss(GOURD.x, TOP_Y + GOURD.h, GOURD.z)], gourdLantern: toCss(GOURD.x + (60 * (L[0] - GOURD.x)) / g, TOP_Y + 70, GOURD.z + (60 * (L[2] - GOURD.z)) / g), gourdMid: toCss(GOURD.x, TOP_Y + 70, GOURD.z), gourdBody: gourd.ids[0] + 1 } })(), /** amendment 07 §4, captures: the far lamps (their middle and the end of their radius on the frame, their level), the waterline under each, the two leaves afloat, the stems' lit leaves: CSS px */ field: (() => { const [cs, sn] = [Math.cos((SCREEN.yawDeg * Math.PI) / 180), Math.sin((SCREEN.yawDeg * Math.PI) / 180)]; const wall = (x: number, h: number) => toCss(cs * x - sn * SCREEN.z, FLOOR_Y + h, sn * x + cs * SCREEN.z); return { lamps: FAR_LAMPS.map(([x, h, r, k]) => ({ at: wall(x, h), edge: wall(x + r, h), foot: wall(x, 0), level: k })), leaves: AFLOAT.map(([x, z]) => toCss(x, FLOOR_Y, z)), stemsLit: [] as { x: number; y: number }[], wall: [-3000, -2000, -1000, 0, 1000, 2000, 3000].map((x) => ({ x, foot: wall(x, 0), up: wall(x, 500) })) } })(), /** R41: the field of light in ASK as it stands: its state, how far it has opened and taken the answer's shape, the slot (how far open; its row in the field's plane) */ askField: { state: fld.state, open: fld.open, answer: fld.ans, slot: fld.on, row: fld.to, lit: fld.told && fld.open >= 1 }, figure: { halo: figureHalo(), /** R41 item 3: nothing hides a particle but what stands nearer the lens in the room: no unseen solid, no depth written by the figure; `open`: the share of the face's ellipse and of the figure's hull that carries no particle */ occluders: 0, depthWrite: false, open: gourd.open, attention: gourd.attention, /** R42 traced flecks: each one's seat, mark and kind, its seat's place and its own place now, CSS px of the canvas */ traced: gourd.traced().map((t) => ({ ...t, rest: toCss(...t.rest), at: toCss(...t.at) })), count: gourd.count, ...gourd.counts, at: gourd.at, formed: askFormed, pose: gourd.pose, clock: gourd.clock, tones: look?.theme === 'dark' ? ['rain', 'jade'] : ['ink'], /** amendment 09 §3: the ten marks as they lie now, CSS px of the canvas */ marks: gourd.marks().map((m) => { const [c, a, b] = [toCss(...m.at), toCss(...m.min), toCss(...m.max)]; return { name: m.name, x: c.x, y: c.y, left: Math.min(a.x, b.x), top: Math.min(a.y, b.y), right: Math.max(a.x, b.x), bottom: Math.max(a.y, b.y), particles: m.particles, cuts: m.cuts.map(([p, q]) => { const [u, w] = [toCss(...p), toCss(...q)]; return [u.x, u.y, w.x, w.y] }) } }) }, lantern: { level: lampLevel, at: lantern.centre() }, crateDrawn: crate.caster?.visible ?? true, hidden: [...(['deck', 'gourd', 'tea'] as const).filter((k) => neighboursOut[k]), ...(lantern.shown ? [] : ['lantern'])], crateFront: vinyl.front, part: band, sleeve: { phase: shot !== 'SLEEVE' ? (sv.fly > 0 ? 'back' : 'none') : sv.fly < 1 ? 'fly' : sv.theta <= 0 ? 'cover' : !sv.home ? 'slide' : 'home', record: sleeveOut, insertHome: shot === 'SLEEVE' && sv.home, theta: sv.theta, back: sv.back, lead: vinyl.plan.p, quads: sleeveQuads(), /** amendment 09 §8: the cover's printed face at the lens, CSS px (top left, top right, bottom right, bottom left); null while it is not shown */ cover: sleeveView.shown ? sleeveView.corners().map((c) => toCss(c[0], c[1], c[2])) : null, /** the disc's top face where it is now: its middle and a point of its rim, CSS px */ disc: (() => { const g = vinyl.disc; if (!g) return null; g.updateWorldMatrix(true, false); const [c, e] = [g.localToWorld(new THREE.Vector3(0, RECORD.h, 0)), g.localToWorld(new THREE.Vector3(RECORD.r, RECORD.h, 0))]; return { centre: toCss(c.x, c.y, c.z), edge: toCss(e.x, e.y, e.z) } })(), marks: marks ? marks.dots + marks.quads : 0, discs: deck.records.filter((r) => r.group.visible).length, discIds: deck.records.map((r) => r.label.userData.id as number), armIds: [...deck.cartridge, deck.weight].map((m) => m.userData.id as number), platterIds: deck.platter.children.map((m) => m.userData.id as number), arc, boxU: { sleeve: [...sleeveView.boxU.sleeve], insert: [...sleeveView.boxU.insert] }, sheetHex: saidNow().sheetHex, ids: sleeveView.ids }, /** owner direction 17 (run 18): the water is its own pass over the printed frame (`pass`). Tone W by night as measured in MAIN at V16 (along the far waterline, at the frame's foot; null by day), what makes rings as waves of the surface (two sleds, two leaves; no pole, no drop yet), no dash drawn for the lantern (its light is a path made by the ripples), the far lamps mirrored, no fade with depth */ water: { pass: true as const, W: look?.theme === 'dark' ? { far: '#13211C', foot: '#0F1915' } : null, rings: 4, lantern: 0, farLamps: FAR_LAMPS.length, fade: false as const }, tea: { /** run 23 (amendment 12 section 1): the pour's clearances, mm */ pour: tea?.pourInfo() ?? null, /** run 24: the tile's road: on or not, what was built (mm; the band's and the heap's dabs), the tile's rise (0..1), the lines kept a layer */ tile: null, carrier: tea2 && shot === 'TEA' ? ['cup', 'tray', 'pot', 'pile'][teaL.layer] : null, /** run 5: what the round is passing over, or has (its stroke is not drawn) */ wiping, phase: shot === 'TEA' ? (tv.grow >= 1 ? 'home' : 'grow') : tv.grow > 0 ? 'sink' : 'none', roundHome: shot === 'TEA' && (tea2 ? !reading?.moving : tv.grow >= 1) && !whip, boxU: { at: [...teaView.boxU.at], r: teaView.boxU.r }, fieldHex: saidNow().fieldHexes[shot === 'TEA' ? teaL.layer : 0], /** amendment 09 §2 */ layer: shot === 'TEA' ? teaL.layer : 0, level: shot === 'TEA' ? Math.round((0.85 * teaL.panes / 3) * 1000) / 1000 : 0, bands: shot === 'TEA' ? Math.ceil(teaL.panes - 1e-6) : 0, panes: saidNow().paneHexes, steam: teaView.steamOn, id: teaView.id, pitch: Math.round(pitchNow() * 100) / 100 }, contact: { on: contact, phase: !contact ? (card.shown && cd.fly > 0 ? 'return' : 'seated') : handed ? 'handed' : cd.fly > 0 ? 'flight' : cd.out > 1 ? 'pop' : shot === 'CONTACT' && !card.shown ? 'move' : 'latch', from: contactFrom, box: restBox(), stay, cart: CART, segments: { radial: gourd.built.radial, profile: gourd.built.profile }, glyphCell: gourd.built.glyphCell, cardId: card.id, /** run 21: the cheeks, the strut and the shade are drawn (from the touch-down) */ feet: card.state.strut } }),
    /** amendment 01 §3, measurement only: draw the mirror image under the water or not, at once */
    mirror(on: boolean) {
      passes.setMirror(on)
      dirty = bake = true
      print()
    },
    edge(v: [number, number, number, number] | null) {
      passes.setEdge(v ? (v.map((n) => n * size.dpr) as [number, number, number, number]) : null)
      dirty = true
      print()
    },
    /** amendment 04 §6, captures: hold the figure's clock at `sec` into the hold (2: the form; 6: slumped; 16: on one arm; 25: looking up; 35: rolled); null: it runs */
    holdFigure(sec: number | null) { gourd.hold(sec); invalidate() },
    holdFigureLight(level: number | null) { figLight = level; invalidate() },
    /** amendment 09 §6, captures: the focus pass held at a strength (0: off; null: its own), printed at once */
    holdFocus(level: number | null) { focusHeld = level; dirty = bake = true; print() },
    holdCard(on: boolean) { cardAt(0.55 * card.size.deep, 1, on); dirty = bake = true; print() },
    /** amendment 10 §3, captures: the paper's Fallback rung (0 lit, 1 flat `sheet`, 2 `topShade`), printed at once */
    holdCartRung(rung: number, keys?: number) { card.rung(rung, keys ?? rung); dirty = bake = true; print() },
    holdCartPips(on: boolean) { card.pips(on); dirty = bake = true; print() },
    holdLampLevel(level: number) { lampLevel = level; dirty = bake = true; print() },
    holdCartPose(at: Partial<CartRest> | null) { restHeld = at; layCard(); dirty = bake = true; print() },
    /** amendment 10 §1, captures: the places its ratios are read at, each four points in CSS px of the canvas */
    cartProbes: () => Object.fromEntries(Object.entries(card.probes()).map(([name, pts]) => [name, pts.map((q) => toCss(...q))])),
    cartClips: () => Object.fromEntries(Object.entries(card.clips()).map(([name, pts]) => [name, pts.map((q) => toCss(...q))])),
    idMask: (ids: number[], any?: boolean, share?: boolean) => passes.idMask(ids, any, share),
    holdCartShade(on: boolean) { card.shade(on); dirty = bake = true; print() },
    holdLantern(deg) {
      swayHeld = deg === null ? null : (deg * Math.PI) / 180
      pushed.t0 = -1e9
      if (reduced) lantern.swing(swayHeld ?? 0)
      invalidate(true)
    },
    turn,
    frames: () => draws,
    objects: sceneObjects,
    /** Ink look, measurement only: stand the lens at another C and T (mm; and FOV, and up) in the current shot, until the next `setShot`. */
    tryPose(c, t, fov, up) {
      if (!look) return
      land('cut')
      trial = { ...shotPose(shot), c, t, ...(fov ? { fov } : {}), ...(up ? { up } : {}) }
      if (layout()) print()
    },
    /** Ink look, pose fitting only: the fit numbers with the lens at another pose (as `tryPose`), nothing printed. */
    boxesAt(c, t, fov, up) {
      if (!look || !screen) return {}
      trial = { ...shotPose(shot), c, t, ...(fov ? { fov } : {}), ...(up ? { up } : {}) }
      layout()
      return fitInfo(screen)
    },
    /** Ink look, the harness's `?fx=0`: the devices play without their marks (lens and parts move as they do). At once. */
    roofAt(ms, back) {
      weather?.roofAt(ms, back)
      syncFit()
      invalidate()
    },
    fx(on) {
      marks?.setShown(on)
      weather?.plain(!on) // round 4b: no roof arrival and no lens travel: both cut
      syncFit()
      if (!on) screen?.bar(0, 0)
      if (size.w) print()
    },
    /** Ink look, measurement only: the wall with or without its leaf shadows, at once. */
    leaves(on) {
      screen?.leaves(on)
      print()
    },
    /** Ink look, measurement only: print the desk-top mask (white), the glass wall's ('wall') or the bare field's ('field') instead of the picture, at once. */
    mask(on) {
      passes.setOnly(on, desk.slabId)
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
      reading?.dispose()
      change = null
      wire.dispose()
      tone?.dispose()
      passes.dispose()
      crate.dispose()
      sleeveView.dispose()
      deck.dispose()
      screen?.dispose()
      gourd.dispose()
      weather?.dispose()
      kit.scene.traverse((o) => {
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        m.geometry.dispose()
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat.dispose()
      })
      renderer.resetState() // the canvas's context outlives this renderer (`setTheme` builds the next on it)
      renderer.dispose()
    },
  }
}

/** What a rebuilt scene is told again, in this order (`setTheme`): the last call of each. */
const REPLAY = ['setTeaTile', 'setTeaLines', 'setState', 'setFan', 'setHighlight', 'setBand', 'setBar', 'setShot', 'setContact', 'setLeader', 'setAsk', 'setAskField', 'setQuestion', 'setAnswering', 'setBlankBand', 'setMark', 'setPlayed', 'turnSleeve', 'setKeepOut', 'setHover'] as const

/**
 * The scene (direction.md §14). Ink look, direction 03 §12 `setTheme`: the same room by day or by night, re-toned
 * token by token. Every tone is built into the parts' materials, textures and shaders from the theme's palette, so the
 * scene is built again from the other palette on the same canvas and context and told its state again: one cut, the
 * same geometry and poses by construction.
 * R43: that is `setReducedMotion` now, and the way out where a theme's table cannot be made. A change of theme re-tones the scene that stands
 * (buildFeedScene `setTheme`): nothing is built, linked or told again.
 */
export function createFeedScene(canvas: HTMLCanvasElement, options: FeedSceneOptions, debug: FeedSceneDebug = {}): FeedSceneWithInfo {
  type Call = (...args: unknown[]) => unknown
  let theme = options.look?.theme ?? 'dark'
  let reducedMotion = options.reducedMotion
  let ready = false
  let fx = true
  let sheet: unknown[] | null = null
  /** the last `busy` the stage was told, and whether a rebuild is under way (its events are held: one is sent at its end) */
  let toldBusy = false
  let building = false
  const told = new Map<string, unknown[]>()
  /** R42: the shore's ink, the last call for each slot: a rebuilt scene is given all three again */
  const shoreTold = new Map<unknown, unknown[]>()
  const make = (again = false) =>
    buildFeedScene(canvas, { ...options, reducedMotion, look: { ...options.look, name: 'ink', theme }, onEvent: (e) => {
      // the stage hears `ready` once: a rebuilt scene is the same scene to it
      if (e.type === 'ready' && ready) return
      if (e.type === 'ready') ready = true
      if (e.type === 'busy') {
        if (building || e.busy === toldBusy) return
        toldBusy = e.busy
      }
      options.onEvent(e)
    } }, debug, again)
  let inner = make()
  const call = (name: string, args: unknown[]) => (inner as unknown as Record<string, Call>)[name](...args)
  const api: Record<string, Call> = {}
  for (const name of Object.keys(inner)) {
    api[name] = (...args) => {
      if ((REPLAY as readonly string[]).includes(name)) told.set(name, args)
      if (name === 'setShot') told.delete('setContact') // (a change of shot closes contact: an old `setContact(true)` is not told again)
      if (name === 'resize') sheet = args
      if (name === 'setShoreInk') shoreTold.set(args[0], args)
      if (name === 'fx') fx = !!args[0]
      return call(name, args)
    }
  }
  /** `frames()` only grows: what the scenes before this one drew */
  let drawn = 0
  const rebuild = () => {
    const was = (inner.info().weather ?? null) as { state: string; held: boolean } | null
    const readingLayer = inner.tea?.().layer ?? 0
    building = true
    drawn += inner.frames?.() ?? 0
    inner.dispose()
    inner = make(true)
    if (sheet) call('resize', sheet)
    for (const name of REPLAY) {
      const args = told.get(name)
      if (!args) continue
      // a scene not yet printed takes every state at once
      // (run 3: contact too: the card open stays open and at rest across a change of theme; no flight is played again)
      call(name, name === 'setContact' ? [args[0], { ...(args[1] as object | undefined), instant: true }] : name === 'setState' || name === 'setShot' || name === 'setBar' ? [args[0], name === 'setBar' ? args[1] : { instant: true }, { instant: true }] : args)
    }
    if (readingLayer) inner.setTeaLayer?.(readingLayer, { instant: true })
    for (const args of shoreTold.values()) call('setShoreInk', args)
    if (!fx) inner.fx?.(false)
    const raining = was && (was.state === 'RAIN' || was.state === 'RAIN COMING')
    if (was && (was.held || raining)) inner.setWeather?.(raining ? 'rain' : 'clear', { instant: true })
    if (was && !was.held) inner.setWeather?.('auto')
    inner.mask?.(false) // prints the frame now: the canvas never shows a cleared buffer
    building = false
    // B4 run 3: a rebuild during Arrive (or any busy travel) finishes it: the new scene stands at rest and starts
    // not busy, so its own `syncBusy` would never say so: the stage is told the state the scene is in now
    const now = !!inner.busy?.()
    if (now !== toldBusy) { toldBusy = now; options.onEvent({ type: 'busy', busy: now }) }
  }
  api.frames = () => drawn + (inner.frames?.() ?? 0)
  /** R43: the caller of the change not yet shown: told when it is, by the scene that stands or, where the scene had to be built anew, after that */
  let waiting: (() => void) | null = null
  api.setTheme = (next, options) => {
    if (next !== 'dark' && next !== 'light') return
    const opts = options as { instant?: boolean; onReady?: () => void } | undefined
    theme = next
    const told = () => { if (waiting === told) waiting = null; opts?.onReady?.() }
    waiting = told
    // in place (buildFeedScene `setTheme`); `rebuild` only where the two themes' parts do not answer one another (tone.ts `harvest`)
    inner.setTheme?.(next, { instant: opts?.instant, onReady: told, rebuild: () => { rebuild(); const w = waiting; waiting = null; w?.() } } as { instant?: boolean })
  }
  api.setReducedMotion = (next) => {
    if (typeof next !== 'boolean' || next === reducedMotion) return
    reducedMotion = next; rebuild()
    const w = waiting; waiting = null; w?.()
  }
  return api as unknown as FeedSceneWithInfo
}
