// Redesign v4 — FEED TABLE shared contract (direction.md §14, amended by
// direction-amendment-01.md §A8). Owner: Engineer C.
// Stage 3 (amendment A8): the stage owns the tape. Removed `feed`, `printIn`, the
// `paintCover` option and `FeedVariant`; added `setFan`, `setHighlight`, `setLamp`,
// `reprint`, `carriage`, `Anchors.rows` and the `lamp` / `crate` / `sleeveTop-N` objects.
import type { Project } from '@/lib/projects/catalog'

/** URL-derived stage state (§7). `record` is an index in catalogue order (zero-based), or null. */
export type FeedState = { view: 'desk' | 'crate'; record: number | null };

/** Direction 03 §9, §11: `PLATE` and `PLATE-P` are the stills' shots (spikes/make-plate.cjs); no state of the site stands in them. */
/** Direction 04 amendments 03 and 04: `SLEEVE` (one view for a project: the sleeve and its insert at the lens), `TEA` (about: the round of tea) and `CONTACT` (the lens at the gourd's slot; entered by `setContact`, not `setShot`). */
export type ShotName = 'MAIN' | 'CRATE' | 'DECK' | 'T1' | 'T2' | 'T3' | 'T4' | 'T5' | 'ASK' | 'PLATE' | 'PLATE-P' | 'SLEEVE' | 'TEA' | 'CONTACT';

/** Direction 03 §14: `single` is the jade single (it replaces `ask`), `tassel` the lantern's tassel (it will replace `lamp`). */
/** Direction 04 §4, §8: `gourd` is the 问 gourd (it replaces `single`; `single` and `ask` are no longer sent), `lantern` the lantern's body (the scene pushes it itself; `lamp` is no longer sent), `tassel` switches the theme. */
/** Direction 04 amendment 03 §2: `tea` is the cup and the kettle (About). Amendment 04 §1: `slot` is the card slot in the gourd's side (Contact); it takes the pointer before `gourd` does. */
export type SceneTarget = 'crate' | 'sleeve' | 'deck' | 'lamp' | 'sheet' | 'band' | 'ask' | 'single' | 'tassel' | 'gourd' | 'lantern' | 'tea' | 'slot' | null;

/** Scene → stage. `index` is a catalogue index for sleeves, or 0–4 for band hover/pick. */
export type SceneEvent =
  | { type: 'ready' }
  | { type: 'busy'; busy: boolean }
  | { type: 'hover' | 'pick'; target: SceneTarget; index?: number }
  /** Direction 02 amendment 01 §A5, §A7: the weather's state and whether it is held, on every change. */
  | { type: 'weather'; state: WeatherState | WeatherPhase; held: boolean }
  /** Direction 04 §8: the gourd's figure: `rise` when `setAsk(true)` starts it, `ready` when it stands (1,900 ms later, or at once on an instant call), `closed` when it has drained (600 ms after `setAsk(false)`). */
  | { type: 'ask'; phase: 'rise' | 'ready' | 'closed' }
  /** Direction 04 amendment 04 §2: the contact card: `open` at `setContact(true)`, `handoff` in the frame the mesh stands on the DOM card's box with flat faces and is no longer drawn (1,700 ms; at once when instant), `closed` when the card is seated again and the lens is back. */
  | { type: 'contact'; phase: 'open' | 'handoff' | 'closed' }
  /** Direction 04 amendment 09 §7 (the owner's direction 13, point 7): a click on an object that is not the present view's own: `target` is what the click would have picked in MAIN. The scene does nothing else with it; no `hover` and no `pick` is sent. */
  | { type: 'inert'; target: SceneTarget }
  /** Direction 04 amendment 09 §8 "Back" (amendment 07 §7's deal): `landed` in the frame the sleeves stand on the boxes given to `dealToList` (700 ms after the call): the stage changes the route in this event's own task. Sent once a call. */
  | { type: 'deal'; phase: 'landed' }
  /** Direction 04 amendment 10 (owner direction 15): the contact cartridge as a scene object. `home: true` in the frame it stands at rest on its box (1,700 ms; at once when instant), `home: false` at the close's start. Sent only when `setContact` was called without `card` (the scene owns the rest pose and the mesh is never hidden). */
  | { type: 'cartridge'; home: boolean };

/** Direction 04 amendment 09 §7: the eight objects of the table, always in this order. */
export type SceneObjectName = 'crate' | 'player' | 'lantern' | 'gourd' | 'tray' | 'kettle' | 'cup' | 'table';
/** `box`: CSS px of the canvas as the object stands now (it may lie partly or wholly outside the canvas); `drawn`: its mesh is drawn; `own`: a pointer on it answers in the present view. */
export type SceneObject = { name: SceneObjectName; drawn: boolean; own: boolean; box: AnchorBox };

/** Direction 02 amendment 01 §A5: `auto` is the cycle; a named state holds. Round 5 (owner, final direction): fog is removed. */
export type WeatherState = 'auto' | 'clear' | 'rain';
/** The four states of the cycle as the scene reports them in the `weather` event (the stage's `WEATHER_STATES`). */
export type WeatherPhase = 'CLEAR' | 'RAIN COMING' | 'RAIN' | 'CLEARING';
/** A box in CSS px relative to the canvas element's top-left corner. */
export type AnchorBox = { left: number; top: number; right: number; bottom: number };

/**
 * Projected geometry, CSS px relative to the canvas element's top-left corner.
 * `foldY` is fold line J; `sheetLeft`/`sheetRight` are the 3D sheet's edges at J.
 */
export type Anchors = {
  /** Turned sleeve's actual cover bounds, canvas-relative CSS px; null at rest. */
  cover?: AnchorBox | null;
  foldY: number;
  sheetLeft: number;
  sheetRight: number;
  /**
   * Keyed by scene object name: 'crate', 'deck', 'lamp' (centre of the shade and chain),
   * 'sleeve-0'…'sleeve-5', and 'sleeveTop-0'…'sleeveTop-5' (the middle of each sleeve's
   * top edge at its current height, index in catalogue order). For 'lamp', 'crate' and
   * 'deck' the scene also gives the projected box as two points, '<name>Min' (left, top)
   * and '<name>Max' (right, bottom), which size the stage's DOM buttons.
   * The ink look also adds 'stylus' (the stylus tip) and 'platter' (its centre), and (direction 03) 'single' (the jade
   * single's label) with 'singleMin' and 'singleMax'.
   */
  objects: Record<string, { x: number; y: number }>;
  /** Bounding box of the desk and what stands on it (not the sheet, not the shadow). */
  plate?: { left: number; top: number; right: number; bottom: number };
  /**
   * The tape grid in whole 24u rows: `H` = the head panel on the straight fall (14),
   * `F` = the blank floor run from the landing perforation to J (4, or 5).
   * `printed` is `760u × (H + F)` rows.
   */
  rows: { H: number; F: number };
  /**
   * Amendment 02 §B3: the head panel's four corners on the straight fall, projected: the
   * sheet's two cut edges at the bridge lip (tape row 0: `tl`, `tr`) and at the landing
   * perforation (tape row H: `bl`, `br`). The stage maps its own panel layout through them to
   * find where the printed title stands on screen (the held head's threshold T). Optional
   * while the scene lands it.
   */
  head?: { tl: { x: number; y: number }; tr: { x: number; y: number }; bl: { x: number; y: number }; br: { x: number; y: number } };
  /**
   * Direction 02 amendment 01 §A7, ink look: the ribbed panel's visible face as four-point polygons, CSS px
   * (clockwise from the top left). Empty when the panel is not in the frame. The lettering's silk line (§A4d)
   * follows its right edge.
   */
  silk?: { x: number; y: number }[][];
  /**
   * Direction 02 amendment 01 §A7, ink look: `z1` (MAIN's glass flank) and `z2` (MAIN's floor), `core` (the
   * wall's lit core as it stands in the frame, null when it is out of it) and `text` (the present shot's text zone).
   */
  zones?: { z1: AnchorBox; z2: AnchorBox; core: AnchorBox | null; text: AnchorBox };
  /**
   * Round 3d, ink look: the boxes of the solid things in the frame, CSS px of the canvas: 'lantern' (with its mast
   * and arm), 'crate' (with its sleeves), 'deck', 'tea'. Round 4c (owner direction 04, one layer of awning): while
   * the awning is up (from RAIN COMING until it has gone in CLEARING) and the shot shows it as an object (MAIN,
   * CRATE; not the overhead shots, not the track shots) also 'roof-eave' (one box per side of its edge) and
   * 'roof-post' (one per post); its planes are not solids; 'roof-stack' is gone with the lit slabs. Round 5:
   * 'cartridge' (the arm's headshell and stylus head, where the arm stands now), so a legend can keep off it. Several
   * entries may share a name. A thing out of the frame is left out. Fresh on every call (shot change, each step of
   * the awning, resize). Direction 03: also 'single' (the jade single in its cradle).
   */
  solids?: Array<{ name: string; left: number; top: number; right: number; bottom: number }>;
};

/**
 * The print library's cover painter (§11). No longer a scene option: the stage paints covers
 * into `printed`, and the scene imports the painter itself for the crate's sleeves.
 */
export type PaintCover = (
  ctx: CanvasRenderingContext2D,
  slug: string,
  px: number,
  mode: 'screen' | 'poster',
  /** Amendment 03 C4: `lettering: false` omits the Display title (heads set it beside the cover). */
  options?: { lettering?: boolean },
) => void

/**
 * Direction 02 visual spike (docs/redesign-v4/direction-02-spike.md): an optional second look of the scene.
 * Omitted, the scene is the print look, unchanged. `hanFont` is a CSS font-family list for the few Chinese
 * characters the scene draws (loaded by the caller); without it they are left out.
 */
export type FeedLook = {
  name: 'ink'; theme: 'dark' | 'light'; hanFont?: string; grain?: boolean;
  /** Round 4a (amendment 02 §B5): `token` (default) the lantern's body prints the `warm` token; `lit` its body alone keeps #F0622E. */
  lantern?: 'token' | 'lit';
  /** Direction 03 amendment 11 (harness only): a bake-off candidate's ink treatment (A line, C silhouette, D C-prime: C laid as dry strokes against the paper's fibre; B is not built). Omitted or `0`: the picture as built. */
  ink?: '0' | 'a' | 'c' | 'd' | '4';
  /** Direction 04 amendment 08 (harness only): a candidate of the jade's bake-off (scene/jade.ts), its own variant of the print program. Omitted or `0`: the stone as built. */
  jade?: '0' | 'a' | 'b' | 'c';
};

export type FeedSceneOptions = {
  catalogue?: readonly Project[];
  /** Additive, default off: see `FeedLook`. */
  look?: FeedLook;
  /**
   * The `760u × (H + F)` rows canvas the stage paints (ink on --sheet): the part of the
   * tape that is on the 3D sheet right now, head at the top, floor rows below it. The
   * scene never touches the DOM or the fonts; it only uploads this canvas.
   */
  printed: HTMLCanvasElement;
  onEvent: (event: SceneEvent) => void;
  reducedMotion: boolean;
};

/** Handle returned by A's `createFeedScene`. The scene never reads the URL or touches DOM outside its canvas. */
export type FeedScene = {
  /** Rebuild in the current theme when the live OS motion preference changes. */
  setReducedMotion?(on: boolean): void;
  setAsk?(on: boolean, options?: { over: number | null; instant?: boolean }): void;
  setQuestion?(band: number | null): void;
  /** Direction 04 §8: the figure stands formed (the rise has ended or was cut). */
  askReady?(): boolean;
  /** Direction 04 §4: push the lantern (to 7 degrees, damped over 5 s); `dir` -1 left, 1 right (default 1). Nothing under reduced motion. */
  pushLantern?(dir?: -1 | 1): void;
  setAnswering?(on: boolean): void;
  /** Direction 04 amendment 01 §9: a question row is hovered (its index; null: none): the figure's head turns to 35 degrees toward the questions in 400 ms. */
  setAskHover?(row: number | null): void;
  /** Direction 04 amendment 01 §9: true while an answer is being written in: a wave of light climbs the figure every 900 ms. */
  setAskWriting?(on: boolean): void;
  setBlankBand?(state: 'cut' | 'uncut'): void;
  /** Null returns the sleeve; optional destination is the DOM cover's canvas-relative box. */
  turnSleeve?(index: number | null, options?: { cover?: AnchorBox; instant?: boolean }): void;
  setMark?(index: number | null): void;
  /**
   * Direction 03 amendment 08 §6(b): the record last on the deck (catalogue index; null: catalogue order). At rest in
   * MAIN its sleeve stands at the front of the crate, the others behind it in catalogue order, and the platter's label
   * is its cover (a mark set by `setMark` still wins there). It raises no sleeve and sets no `jade` strip.
   */
  setPlayed?(index: number | null): void;
  /**
   * Direction 03 §12: the same room by day or by night, re-toned token by token: same geometry, poses and state.
   * Rollout pass 1: always one cut (`instant` is accepted and changes nothing yet; §4's device comes later).
   */
  setTheme?(theme: 'dark' | 'light', options?: { instant?: boolean }): void;
  /** Needle Drop spike: optional while the existing print stage remains mounted at /. */
  setShot?(shot: ShotName, options?: { instant?: boolean }): void;
  /** Direction 04 amendment 09 §10: how many times the scene has drawn to the canvas since it was made (a whole frame or the platter's own rect: each counts one). Nothing is printed or read back by asking; it only grows, across a change of theme too. Two equal readings: nothing was rendered between them. */
  frames?(): number;
  /** Direction 04 amendment 09 §7: the eight objects as they stand in the present view. Nothing is printed by asking. */
  objects?(): SceneObject[];
  /** 0–4 moves the arm and lights that band; null parks it. */
  setBand?(band: number | null): void;
  /** Direction-02.md §5 Bars: in a track, bar `bar` of `bars` (zero-based): the stylus stands 14/bars mm further in per bar. */
  setBar?(bar: number, bars: number, options?: { instant?: boolean }): void;
  /** Direction-02.md §4 Arrive: the opening (2.0 s on MAIN). The scene is `busy` for its length. */
  arrive?(): void;
  /** Direction-02.md §4: a change is in flight. The scene's clock leads; it also sends `busy` events on every turn of this. */
  busy?(): boolean;
  /** The platter's actual clock; no GPU readback for the stage's now-playing line. */
  turn?(): { count: number; phase: number; angle: number };
  /** Direction-02.md §5: sleeve `index` shakes ±8 mm three times in 240 ms (a record not yet pressed). */
  shake?(index: number): void;
  /**
   * Direction 02 amendment 01 §A3 Choose ("10 at the 渝 stamp"): throw `count` paper specks (10 by default) from a
   * point of the canvas, CSS px from its top-left corner. The stage calls it where and when its stamp lands. No
   * marks under reduced motion.
   */
  burst?(at: { x: number; y: number }, count?: number): void;
  /** Direction 02 amendment 01 §A5: `auto` runs the cycle; a named state holds; `instant` cuts. Built in round 3c (scene/weather.ts); every call is answered with a `weather` event. */
  setWeather?(state: WeatherState, options?: { instant?: boolean }): void;
  /**
   * Direction 02 amendment 02 §B3, §B7: where the stage's lettering stands, CSS px of the canvas: one tight rect per
   * line of text. No rain mark (cell, landing, drip) is drawn within 4u of any of these, in every shot (round 5: was
   * 16u), so rain runs between lines of text. Rain falls everywhere else, and the awning is never cut for them. Until
   * the first call the scene keeps clear of `anchors().zones.text` instead. Each call replaces the rects of the one before.
   * Direction 04 amendment 01 §7 (changes the 4u): the scene grows each rect by 16c itself; no mid or near streak, ring or
   * splash crosses a grown rect, and a far streak beside one is drawn 1.25:1 or less on what is behind it.
   */
  setKeepOut?(rects: Array<{ left: number; top: number; right: number; bottom: number }>, options?: { topInset: number }): void;
  /** Record on the platter, arm, platter speed (§A3 objects). The tape is not the scene's business. */
  setState(state: FeedState, options?: { instant?: boolean }): void;
  setHover(target: SceneTarget, index?: number): void;
  /** §A2: raise (true) or lower (false) the fan of sleeves in the crate. */
  setFan(on: boolean): void;
  /**
   * §A2: lift one sleeve (catalogue index) to the highlight height and print it jade; null clears.
   * Direction 04 amendment 01 §6: in the open crate (`setFan(true)`) the chosen sleeve is always the front one: the order
   * is a ring and this call turns it until `index` stands in front (one place on: Next; one back: Previous; any other: a
   * jump), 580 ms at most; null leaves the ring as it stands.
   */
  setHighlight(index: number | null): void;
  /** Direction 04 amendment 01 §6: the catalogue index of the sleeve that stands in front of the crate now. */
  crateFront?(): number;
  /** Direction 04 amendment 03 §1: in `SLEEVE`, true while the insert rests in its box over the cover (`insertMin` / `insertMax`): the DOM face may be shown. */
  insertHome?(): boolean;
  /**
   * Direction 04 amendment 09 §8: the closed sleeve's cover (the printed face, facing the lens) at the sleeve view's first beat, CSS px of the canvas at
   * its present size; the same for every record; no draw. Before a scene exists the same box comes from `components/feed/scene/cover-box.ts`
   * `coverBoxAt(width, height)` (no three.js in it).
   */
  coverBox?(index: number): AnchorBox;
  /** Direction 04 amendment 09 §8: the box of the disc's circle at that beat, `out` of its diameter (0.18 when omitted) past the sleeve's right edge; `cover-box.ts discBoxAt(width, height, out)` before a scene exists. */
  discBox?(out?: number): AnchorBox;
  /**
   * Direction 04 amendment 09 §8: called once, after `ready` and `resize`, in place of `setState` and `setShot('SLEEVE')` for record `index` (it does
   * nothing before `ready`). The scene stands in the sleeve view's first beat, printed before the call returns: the sleeve closed on `coverBox(index)`,
   * its disc on `discBox(out)` turned `angle` rad clockwise from the label upright and turning on at 1,800 ms a turn. Then the view runs as built: the
   * disc to the platter (landed at 1,120 ms), the cover open and `insertHome()` true at 1,720. `busy` from the call to 1,720 (one true, one false).
   * Reduced motion: the sleeve view at rest in one cut, no `busy`.
   */
  startSleeve?(index: number, options?: { angle?: number; out?: number }): void;
  /**
   * Direction 04 amendment 09 §8 "Back" (amendment 07 §7's deal; the owner: "There should be a clean transition between the project's page to any of
   * the 3D scene"). **Answered since scene run 16 (typed in r27 run 5): call it with `?.` and take the route as built when it is absent or
   * answers false.** `boxes`: one cover box per record of `/projects` as they will stand, CSS px of the canvas, in the catalogue's order. From any view:
   * the lens stays where it is, the sleeves leave the crate in order up to 80 ms apart (300 ms each) and stand facing the lens, each cover's four corners
   * within 1 px of its box; `busy` is true from the call; `{ type: 'deal', phase: 'landed' }` is sent once, 700 ms after the call, in the frame they
   * stand there (the stage changes the route in that task and its own covers take their place). True: the deal has begun. False: nothing was done
   * (before `ready`, under reduced motion, or too few boxes): the route as built. With seven through nine records, `firstRow` deals the first six sleeves
   * to six boxes. Otherwise the deal needs a box for every record. `{ instant: true }`: landed in the call, the event sent in it.
   */
  dealToList?(boxes: AnchorBox[], options?: { instant?: boolean; firstRow?: boolean }): boolean;
  /** Direction 04 amendment 03 §1: the open part (the band the needle is on), 0 to 4; null while the arm is parked. Set by `setBand`. */
  part?(): number | null;
  /** Direction 04 amendment 03 §1: the leader's DOM end (the open emblem's right edge), CSS px of the canvas; the scene draws the jade line from there to the stylus, behind the crate. Null: no leader. */
  setLeader?(from: { x: number; y: number } | null): void;
  /** Direction 04 amendment 03 §2: in `TEA`, true while the round rests at full size (`roundCentre`, `roundRadius`): the DOM text may be shown. */
  roundHome?(): boolean;
  /**
   * Direction 04 amendment 09 §2: the tea's layer in `TEA`: 0 壹, 1 贰, 2 叁, 3 肆 the empty cup. One step down is the sip (1,100 ms: the tea slides
   * toward six o'clock, the level falls one pane, a tide line stays 2 s); one step up pours a layer back (600 ms); any other jump, `instant` or reduced
   * motion is a cut. The scene is `busy` for its length and `roundHome()` is false from the call until the next words may be shown (950 ms into a sip,
   * 450 into a pour back). `setShot('TEA')` always opens at layer 0; leaving the tea view drinks what is left and resets the layer. Ignored outside `TEA`.
   */
  setTeaLayer?(layer: 0 | 1 | 2 | 3, options?: { instant?: boolean }): void;
  /**
   * Direction 04 amendment 09 §2: the tea as it stands. `level`: 0 (empty: MAIN and every other view) to 0.85 (poured), falling a pane a sip; `bands`:
   * the panes drawn (3 at 壹, then 2, 1, 0); `fieldHex`: the one flat hex under the words now; `fieldHexes`: the same by layer (壹 to 叁 the field's, 肆
   * the glazed floor's); `fieldRadius`: CSS px (284u: every rect inside it). No draw by asking.
   */
  tea?(): { layer: 0 | 1 | 2 | 3; level: number; bands: number; fieldHex: string; fieldHexes: [string, string, string, string]; fieldRadius: number };
  /**
   * Direction 04 amendment 12 section 1 (run 24), the opt-in: the tea view on the tile's road. Called once after the scene is made (any view; in `TEA`
   * it re-lays at once). Until `true`: the tea view as built (the cup lifted to the lens, no tile, no `teaTile*` anchors). After: the cup made again and
   * the tile are drawn in every view, `setShot('TEA')` goes to the close lens with the cup on its tray, `roundHome()` is true when the tile stands at
   * rest, `roundCentre` and `roundRadius` are the cup's mouth on the frame, `tea().fieldHex` the tile's face, and `anchors().objects.teaTileTL`, `TR`,
   * `BR`, `BL`, `teaTileMin`, `teaTileMax` (CSS px of the canvas: the face's four corners, 600k by 400k) are present in `TEA` while the tile stands.
   */
  setTeaTile?(on: boolean): void;
  /**
   * Amendment 12 section 1: the tile as it stands. `up`: standing; `home`: standing at rest in `TEA`, the words may show (true with `roundHome()`);
   * `turn`, `lean`: degrees as seen (its right wall seen: positive; back from plumb); `light`: the cosine of the lantern's incidence at its face's
   * middle; `rung`: 0 its face lit by the print pass, 1 printed flat at its token; `dabs`: how many dabs are drawn; `phase`: where they stand.
   */
  teaTile?(): { up: boolean; home: boolean; turn: number; lean: number; light: number; rung: 0 | 1; dabs: number; phase: 'spray' | 'rows' | 'frame' };
  /** Amendment 12 section 1: one layer's lines of words, each a box in k from the face's top left (x 0 to 600, y 0 to 400). Kept; it draws nothing by itself; a later call for a layer replaces the first. */
  setTeaLines?(layer: 0 | 1 | 2 | 3, boxes: AnchorBox[]): void;
  /** Amendment 12 section 2: the angle the lantern hangs at on its hook as last drawn, radians (positive: its foot to the right on the frame; 0 at rest under reduced motion). No draw by asking. */
  lanternAngle?(): number;
  /** Direction 04 amendment 04 §2: open or close contact. Open: the lens goes to the gourd's slot, the card pops, flies to `card` (the DOM card's shell box, CSS px of the canvas) and is handed over (`contact` events). Close: the mesh appears on `card`, flies back and seats; the lens returns to the shot it left. */
  setContact?(on: boolean, options?: { card?: AnchorBox; instant?: boolean }): void;
  /**
   * Direction 04 amendment 10: the cartridge as it stands (no draw by asking). `home`: at rest on its box; `keys`: five heights over the shell's face in k
   * (a thousandth of the shell's width), first key to fifth: 0 flush, 36 at rest, 8 down; `lean`: degrees, its top toward the lens; `rung`: amendment 10 section 3's
   * Fallback rung for the paper under the words (0 lit `sheet`, 1 flat `sheet`, 2 `topShade` under `letter` words); `triangles`, `draws`: the mesh's own (0 until built).
   * Its anchors are in `anchors().objects`: `cartLabelMin`/`Max`, `cartKey1Min`/`Max` to `cartKey5Min`/`Max`, `cartSliderMin`/`Max`, `cartEjectMin`/`Max` (each
   * the largest level rectangle inside that face's printed flat top); the shell keeps `card`, `cardMin`/`cardMax`, `cardTL` to `cardBL`.
   */
  /**
   * Amendment 11 (additions): `lean` keeps its sign (its top toward the lens: positive; set down and leaned back it is negative); `rung` is the higher of
   * `rungs`, the rung a face class (the label's floor, the five legends); `turn`: degrees as seen, between its face's normal and the ray from its middle to the
   * lens (positive: its left wall is seen); `light`: the cosine of the lantern's incidence at its face's middle; `place`: `'table'` set down in the scene,
   * `'lens'` held at the lens. Each word face's four corners are in `anchors().objects` as `cartLabelTL`, `TR`, `BR`, `BL`, `cartKey1TL` to `cartKey5BL`,
   * `cartSliderTL` to `BL`, `cartEjectTL` to `BL` (CSS px of the canvas; `cardTL` to `cardBL` for the shell); each `Min`/`Max` is the box round its four.
   */
  cartridge?(): { home: boolean; keys: number[]; lean: number; rung: number; triangles: number; draws: number; rungs?: { label: number; keys: number }; turn?: number; light?: number; place?: 'table' | 'lens' };
  /** Direction 04 amendment 10 section 4: a key's or the slider's state. `hover`: the key's pip prints `rain`; `down`: the key travels 28k into the body (70 ms) and stays until `hover` or `rest` (up in 110 ms); `'eject'` `down`: the slider runs 72k down its track (120 ms). Nothing outside `home`. */
  setCartridgeKey?(n: 1 | 2 | 3 | 4 | 5 | 'eject', state: 'rest' | 'hover' | 'down'): void;
  /** §A7: print (true) or drop (false) the light plate. */
  setLamp(on: boolean): void;
  /** Re-upload `options.printed` after the stage has repainted it. */
  reprint(): void;
  /**
   * The stage's stepper calls this once per feed step, in the same frame as `reprint()`.
   * `step` counts 1…D within one feed (1…H for the entry name). The scene places the
   * carriage for that step: one crossing of the bridge per four steps, alternating.
   * `carriage(0)` parks it at the right end (the stage calls it after the last step and
   * on skip).
   */
  carriage(step: number): void;
  /**
   * Amendment 02 §B9: place the carriage along the bridge. `t` = 0 is parked at the right
   * end, 1 is the left end, values between are positions along the bridge. No timing of its
   * own: the stage's stepper animates `t` during a hold and leaves it at 0 or 1 at every jump.
   * Optional while the scene lands it; the stage falls back to `carriage(step)`.
   */
  carriageAt?(t: number): void;
  /**
   * `sheetWidthPx` is the DOM lip's width in CSS px (760u); the scene fits its sheet to it.
   * `sheetLeftPx` is the lip's left edge relative to the canvas; omitted, the sheet is centred.
   */
  resize(sheetWidthPx: number, sheetLeftPx?: number): void;
  anchors(): Anchors;
  dispose(): void;
};

export type CreateFeedScene = (canvas: HTMLCanvasElement, options: FeedSceneOptions) => FeedScene;

/** Direction 04 amendment 09 §3: the figure's ten brush marks, in the order `info().figure.marks` gives them (near: the questions' side). Each: `{ name, x, y, left, top, right, bottom }` in CSS px of the canvas, as it lies now. */
export type FigureMark = 'ear-far' | 'ear-near' | 'patch-far' | 'patch-near' | 'nose' | 'mouth' | 'back' | 'arm' | 'haunch' | 'tail';
