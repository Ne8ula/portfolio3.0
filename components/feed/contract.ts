// Redesign v4 — FEED TABLE shared contract (direction.md §14, amended by
// direction-amendment-01.md §A8). Owner: Engineer C.
// Stage 3 (amendment A8): the stage owns the tape. Removed `feed`, `printIn`, the
// `paintCover` option and `FeedVariant`; added `setFan`, `setHighlight`, `setLamp`,
// `reprint`, `carriage`, `Anchors.rows` and the `lamp` / `crate` / `sleeveTop-N` objects.
// No runtime code and no imports: types only, safe to import from scene, print and app.

/** URL-derived stage state (§7). `record` is an index in catalogue order (0–5), or null. */
export type FeedState = { view: 'desk' | 'crate'; record: number | null };

export type ShotName = 'MAIN' | 'CRATE' | 'DECK' | 'T1' | 'T2' | 'T3' | 'T4' | 'T5' | 'ASK';

export type SceneTarget = 'crate' | 'sleeve' | 'deck' | 'lamp' | 'sheet' | 'band' | 'ask' | null;

/** Scene → stage. `index` is a catalogue index for sleeves, or 0–4 for band hover/pick. */
export type SceneEvent =
  | { type: 'ready' }
  | { type: 'busy'; busy: boolean }
  | { type: 'hover' | 'pick'; target: SceneTarget; index?: number }
  /** Direction 02 amendment 01 §A5, §A7: the weather's state and whether it is held, on every change. */
  | { type: 'weather'; state: WeatherState | WeatherPhase; held: boolean };

/** Direction 02 amendment 01 §A5: `auto` is the cycle; a named state holds. */
export type WeatherState = 'auto' | 'clear' | 'fog' | 'rain';
/** Round 3c: the five states of §A5's cycle as the scene reports them in the `weather` event (the stage's `WEATHER_STATES`). */
export type WeatherPhase = 'CLEAR' | 'FOG' | 'RAIN COMING' | 'RAIN' | 'CLEARING';
/** Direction 02 amendment 01 §A4: the header variant; `c` draws the name on the wall; `a` and `b` draw nothing there. */
export type HeadVariant = 'a' | 'b' | 'c';
/** A box in CSS px relative to the canvas element's top-left corner. */
export type AnchorBox = { left: number; top: number; right: number; bottom: number };

/**
 * Projected geometry, CSS px relative to the canvas element's top-left corner.
 * `foldY` is fold line J; `sheetLeft`/`sheetRight` are the 3D sheet's edges at J.
 */
export type Anchors = {
  foldY: number;
  sheetLeft: number;
  sheetRight: number;
  /**
   * Keyed by scene object name: 'crate', 'deck', 'lamp' (centre of the shade and chain),
   * 'sleeve-0'…'sleeve-5', and 'sleeveTop-0'…'sleeveTop-5' (the middle of each sleeve's
   * top edge at its current height, index in catalogue order). For 'lamp', 'crate' and
   * 'deck' the scene also gives the projected box as two points, '<name>Min' (left, top)
   * and '<name>Max' (right, bottom), which size the stage's DOM buttons.
   * The ink look also adds 'stylus' (the stylus tip) and 'platter' (its centre).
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
   * 'roof-post' (one per post); its planes are not solids; 'roof-stack' is gone with the lit slabs. Several entries
   * may share a name. A thing out of the frame is left out. Fresh on every call (shot change, each step of the
   * awning, resize).
   */
  solids?: Array<{ name: string; left: number; top: number; right: number; bottom: number }>;
  /**
   * Direction 02 amendment 02 §B4, §B7 (round 4c), ink look: the fog's shapes as they stand at this fog step (12 a
   * second): closed polygons, x,y pairs, CSS px of the canvas, cut to the canvas. Islands (fog 2, CONTOURS: about 48
   * points each) or bars (fog 1, BANDS: four points each). Empty while there is no fog; in rain the fog is at half
   * strength and the shapes are still given. Fresh on every call.
   */
  fog?: Array<{ points: number[] }>;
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
  /** Round 3c (amendment 01 §A4b, variant c): the brush face's CSS font-family, loaded by the caller; without it `setHead('c')` draws no name on the wall. */
  brushFont?: string;
  /** Round 4a (amendment 02 §B5): `token` (default) the lantern's body prints the `warm` token; `lit` its body alone keeps #F0622E. */
  lantern?: 'token' | 'lit';
  /** Round 4c (amendment 02 §B3): the rain's treatment: 1 GLYPH (default), mono punctuation cells; 2 DIAN, flat wedges. */
  rain?: 1 | 2;
  /** Round 4c (amendment 02 §B4): the fog's treatment: 1 BANDS, stacked bars; 2 CONTOURS (default), islands with contours. */
  fog?: 1 | 2;
};

export type FeedSceneOptions = {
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
  /** Needle Drop spike: optional while the existing print stage remains mounted at /. */
  setShot?(shot: ShotName, options?: { instant?: boolean }): void;
  /** 0–4 moves the arm and lights that band; null parks it. */
  setBand?(band: number | null): void;
  /** Direction-02.md §5 Bars: in a track, bar `bar` of `bars` (zero-based): the stylus stands 14/bars mm further in per bar. */
  setBar?(bar: number, bars: number, options?: { instant?: boolean }): void;
  /** Direction-02.md §4 Arrive: the opening (2.0 s on MAIN). The scene is `busy` for its length. */
  arrive?(): void;
  /** Direction-02.md §4: a change is in flight. The scene's clock leads; it also sends `busy` events on every turn of this. */
  busy?(): boolean;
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
  /** Direction 02 amendment 01 §A4: the header variant; `c` draws the name on the wall (in `look.brushFont`); `a` and `b` draw nothing there. */
  setHead?(variant: HeadVariant): void;
  /**
   * Direction 02 amendment 02 §B3, §B7: where the stage's lettering stands, CSS px of the canvas. No rain mark
   * (cell, wedge, landing, drip) is drawn within 16u of any of these, in every shot. Round 4c: rain falls
   * everywhere else, a text zone's empty ground included, and the awning is never cut for them. Until the first
   * call the scene keeps clear of `anchors().zones.text` instead. Each call replaces the rects of the one before.
   */
  setKeepOut?(rects: Array<{ left: number; top: number; right: number; bottom: number }>): void;
  /** Record on the platter, arm, platter speed (§A3 objects). The tape is not the scene's business. */
  setState(state: FeedState, options?: { instant?: boolean }): void;
  setHover(target: SceneTarget, index?: number): void;
  /** §A2: raise (true) or lower (false) the fan of sleeves in the crate. */
  setFan(on: boolean): void;
  /** §A2: lift one sleeve (catalogue index) to the highlight height and print it jade; null clears. */
  setHighlight(index: number | null): void;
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
