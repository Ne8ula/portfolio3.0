// Redesign v4 — FEED TABLE shared contract (direction.md §14).
// Owner: Engineer C. FROZEN after build stage 1: report a needed change, do not edit.
// Stage 1b (frame recomposition) added, without changing anything that existed:
// FeedVariant, Anchors.plate, FeedSceneOptions.variant / .printed, and the
// optional second argument of FeedScene.resize.
// No runtime code and no imports: types only, safe to import from scene, print and app.

/** URL-derived stage state (§7). `record` is an index in catalogue order (0–5), or null. */
export type FeedState = { view: 'desk' | 'crate'; record: number | null };

export type SceneTarget = 'crate' | 'sleeve' | 'deck' | 'lamp' | 'sheet' | null;

/** Scene → stage. `index` is a catalogue-order record index where the target carries one. */
export type SceneEvent =
  | { type: 'ready' }
  | { type: 'busy'; busy: boolean }
  | { type: 'hover' | 'pick'; target: SceneTarget; index?: number };

/**
 * Projected geometry, CSS px relative to the canvas element's top-left corner.
 * `foldY` is fold line J; `sheetLeft`/`sheetRight` are the 3D sheet's edges at J.
 * `objects` is keyed by scene object name ('crate', 'deck', 'lamp', 'sleeve-0'…).
 */
export type Anchors = {
  foldY: number;
  sheetLeft: number;
  sheetRight: number;
  objects: Record<string, { x: number; y: number }>;
  /** Bounding box of the desk and what stands on it (not the sheet, not the shadow). */
  plate?: { left: number; top: number; right: number; bottom: number };
};

/**
 * Main-frame variant (stage 1b). 'v1': the name is printed on the hanging 3D sheet and
 * the sheet lands on the floor. 'v2': a short sheet; the name is DOM text on the lip.
 */
export type FeedVariant = 'v1' | 'v2';

/** §11: one canvas-2D painter for all six covers (B exports it, A consumes it). */
export type PaintCover = (
  ctx: CanvasRenderingContext2D,
  slug: string,
  px: number,
  mode: 'screen' | 'poster',
) => void;

export type FeedSceneOptions = {
  paintCover: PaintCover;
  onEvent: (event: SceneEvent) => void;
  reducedMotion: boolean;
  /** Default 'v1'. */
  variant?: FeedVariant;
  /**
   * What the machine has just printed, painted by the stage (ink on --sheet, cropped to
   * the block; the scene never touches the DOM or the fonts). 'v1' sets it on the fall.
   */
  printed?: HTMLCanvasElement | null;
};

/** Handle returned by A's `createFeedScene`. The scene never reads the URL or touches DOM outside its canvas. */
export type FeedScene = {
  setState(state: FeedState, options?: { instant?: boolean }): void;
  setHover(target: SceneTarget, index?: number): void;
  /** Advance the sheet by `steps` feed steps (§8). */
  feed(steps: number): void;
  /** Entry print (§9). */
  printIn(): void;
  /**
   * `sheetWidthPx` is the DOM lip's width in CSS px (760u); the scene fits its sheet to it.
   * `sheetLeftPx` is the lip's left edge relative to the canvas; omitted, the sheet is centred.
   */
  resize(sheetWidthPx: number, sheetLeftPx?: number): void;
  anchors(): Anchors;
  dispose(): void;
};

export type CreateFeedScene = (canvas: HTMLCanvasElement, options: FeedSceneOptions) => FeedScene;
