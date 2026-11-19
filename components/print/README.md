# Print exports

Imports use `@/components/print` or the lowercase module filename. Facts come
only from the catalogue/profile. Amendment 03 supersedes earlier dimensions.
All existing exports and existing prop meanings remain available.

## Cover painter — C4 (amendment 03)

Additive unlettered calls (existing calls remain lettered):

```tsx
paintCover(ctx, slug, px, 'poster', { lettering: false })
<CoverPlate slug={slug} size={240} mode="poster" lettering={false} />
```

`CoverOptions = { lettering?: boolean }` is exported from `covers.ts`.
Only the Display title is omitted: spine text, grounds and artwork remain.
Song's circle and ProcGen's tiles centre below the spine when unlettered.
Use on direct/held heads and the fall/twin; sleeves, listing and proof stay lettered.

## Amendment 03 — punched documents

- `ListingTable({ compact?, summary? })` retains one anchor per row. Default
  is the 1120u ticket (144/324/288/204/104u cells, 108u cover); either narrow
  variant is the 760u ticket (96/324/228/56u cells, 72u cover). Minimum row
  height is 132u; text grows it. At 720, the 40px minimum stub takes 2.67px
  from the role cell rather than widening the sheet. All titles stay 40u.
- `FormPerf` now includes a decorative punch lattice; sheet edges are untouched.
  Forms 02–07 use punched boundaries, content-height rows and wrapping tools
  and skills bands. Song's final odd row stretches without an empty cell;
  text knocks out its centre axis. ProcGen tiles have punched corners.
- New `PunchedProse({ children, className?, ...HTMLAttributes<HTMLParagraphElement> })`
  preserves the complete text node and overlays decorative perforations in
  every fifth line gap (through line 20). Used on summary, problem and form 01
  copy so a tall text interior keeps the grammar without splitting facts.
- Direct heads use 240u unlettered covers, one-line 72/64/56u titles, cue on
  the number row and a full-measure metadata strip. Under 850px height, the
  head is 384u and metadata has two tiers. The strip ends at 384u (not 372u):
  bottom alignment leaves the fixed 32px link stub clear at 720. Held heads
  use the unlettered 72u cover; their existing controller/API is unchanged.
- `SummarySheet({ offline? })` is now 760u. A fixed native-pixel desk plate,
  40u gap, paper and tab rail are centred as one group. Below 1200px width or
  600px height the plate is in normal flow, above the sheet, without a leader.
  Responsive picture sources and foot/leader geometry use `plate-desk.json`.
  The carriage dot is raised by the allowed 8u to clear most of its ink body.
- `make-plate.cjs` uses `?v=1&tape=blank`, renders native 400/480/800/960/1067/
  1600/2134px files, checks exact bed corners, and publishes height, bottom-row
  paper extent and carriage point. The crop ends at the last printed paper
  row, as before: this harness leaves bed below its join inside the canvas.

## Cover painter — B5 / B7

- `CoverMode = 'screen' | 'poster'`: both now produce the **same poster pixels**.
  `screen` is a compatibility alias, not a separate branch.
- `prepareCovers(): Promise<void>`: cached browser-only artwork/font preparation.
  Image failure rejects; `CoverPlate` retains its real-text fallback.
- `paintCover(ctx: CanvasRenderingContext2D, slug: string, px: number,
  mode: CoverMode): void`: synchronous after preparation. `px` is the rounded
  destination backing-store size. Invalid sizes/unknown slugs still throw.
  Source artwork is drawn at this resolution before three-level quantisation;
  below 128 backing pixels there is one 3×3 majority pass (ties keep the centre).
  The quantised result is copied 1:1, never rescaled. No three.js dependency.
- Spine: Plex Mono 600, 0.06 × cover, caps, no tracking, x=.035, actual cap
  top=.022. Jade disc diameter=.08, centre=(.925,.07); rule stays at .14.
  Every scene consumer receives this through the existing painter call.
- `CoverPlate({ slug, size, mode?, fixed? })`: **default mode is now `poster`**;
  `fixed=false`, size in u (CSS px if fixed). Paints at measured device pixels,
  repaints on resize, keeps canonical alt/spine text. Unknown slug returns null.

## Paper and furniture

- `Sheet({ children, wide?, className?, ...HTMLAttributes<HTMLDivElement> })`:
  760u, or 1120u with `wide`; centred. No implicit bail, tabs, or outer margins.
  **Sheet-edge geometry is unchanged**: 1.5px cut edge, hole centres 14u in,
  hole r=5u and pitch=24u, tear-line centres 28u in, 1px stroke and 6/4 dashes.
  `.sheet-inset` starts at 44u. The tab rail now starts **1.5px inside** the
  outer right edge so its sheet ground covers the cut line, not the hole column.
- `FormPerf({ label, id? })`: notched horizontal perforation with semantic h2.
- `Keyline({ children?, className?, ...HTMLAttributes<HTMLDivElement> })`:
  1.5px outline, four external 10u corner ticks.
- `Stub({ children, href?, onClick?, disabled?, plain?, icon?, className?, ... })`:
  icon `arrow | back | cross` (default arrow); plain=false. A native anchor
  with href, otherwise a button. Native props/events remain supported. Disabled
  anchors are aria-disabled, non-tabbable and non-pickable. Plain removes only
  the two notches. Default height 32px; inside the bail it is 24px.

## Bail and contact — B1

- `BailProps`, `Bail({ place, returnTo?, desk? })`: unchanged API. `desk=false`;
  desk hides identity for S0. Missing returnTo omits the return cell. A string
  supplies BACK TO THE DESK; `{ href, label, onClick? }` allows stage interception.
- Bail is a fixed 48px sheet ticket. Its holes, tear line, perforated cell
  dividers, cut-edge notches and cut edge do not depend on a DocumentFrame.
  Place is a jade cell with the record glyph, not a chip. It precedes identity:
  the 400px crop keeps the whole place title and the start of identity, rather
  than cutting the title after `SHEET`. Both 288px cells remain full size.
  Identity/nav hover and focus reverse; current nav is jade; CONTACT OPEN
  reverses and grows. Notches follow the ink cut contour; divider dashes mix
  60% rule with ink to survive fractional-pixel placement.
- Blank cells are derived from available width using ResizeObserver: ceil of
  width/240, capped by floor(width/144), at least one. This gives eleven equal
  cells at 3840px, three at 1920px and one at 1280px with a project return.
  Identity becomes name-only at <=1600 and disappears below 1200. Below 900
  the existing 80px two-row bail remains, with holes/tear line only on top.
- `ContactSlip({ onClose, anchor? })`: **new optional**
  `anchor: RefObject<HTMLElement | null>`. Bail supplies its CONTACT anchor.
  Standalone use falls back to the bail's dialog trigger. Fixed top is the
  bail bottom (48px on desktop), left is exactly the CONTACT cell divider.
  It never queries `.print-sheet`, reserves document space, or scrolls the host.
  Width is min(320px, remaining viewport width minus 12px), normally 264px
  because the open cell/right-nav geometry leaves only 276px. Internal overflow
  scrolls; height is bounded by the viewport. No host frame is required.
- Escape and TEAR OFF share the 120ms tear; the 300ms entrance is a clipped
  reveal. Reduced motion skips both. Dialog closes before onClose; Bail restores
  trigger focus with preventScroll. `ContactLinks()` remains canonical link and
  résumé stubs, without the separate email data row.

## Tabs — B2

`TabsProps`, `Tabs({ current?, onPick?, hrefFor?, onHover?, highlighted?, compact? })`:

- current=null means DESK; catalogue slug or index 0–5 selects a record;
  current='' selects nothing. Current fill is jade with aria-current=page.
- Seven real anchors, default hrefs `/` and `/projects/<slug>`. `hrefFor` takes
  null for DESK or 0–5. `onPick` intercepts only unmodified primary activation;
  modified clicks retain native behaviour. Keyboard Enter works identically.
- `onHover` receives index on pointer/focus, null on exit/blur or DESK entry.
  `highlighted` is an independent scene highlight; hover/focus/highlight reverse
  ink/sheet and override current visually, not semantically.
- Seven zero-gap tongues: widths 120+24k px, heights max(22px,26u), type 12px.
  Only outside contour is ink; inner dividers/hinge are perforations. The six
  stair corners and top/bottom root are notched. Numerals descend on the right.
- Compact: widths 108+18k px, 20px high, 11px type, zero gap. Caller passes
  compact for a lip under 200px; CSS also makes every tab compact below 1400px.
- `--sheet-tabs-offset` is preserved; default now 8u. It controls the absolute
  rail top and subtracts from rail height, not sticky top. Sticky top is now
  `48px + var(--run-head-height, 0px) + 8u`.
- Stage should remove old tab border/width/gap/top overrides. Keep stage-owned
  clipping while feeding. Do not move or redraw the shared sheet edge.

## Held head — B3

New exports:

- `RunHeadRows = 0 | 1 | 2 | 3 | 4`.
- `getRunHeadRows(distanceBelowBail: number, threshold: number, u: number,
  reducedMotion = false): RunHeadRows`. Pure helper. All arguments are CSS px
  except u (CSS px per sheet unit). Returns clamp(ceil((threshold-d)/(24u)),0,4).
  Reduced motion returns 0 or 4 at the same threshold; invalid/nonfinite inputs
  or nonpositive u return 0.
- `RunHead({ project: Project, rows: RunHeadRows })`: **presentational only**.
  Fixed at y48, z49, full bed field, bottom cut line. A centred 760u sheet has
  both untouched edge strips, a 72u poster cover at (44,12), number at (140,12),
  Display 64u single-line title at (140,30). The 96u content box is bottom-anchored
  inside the row-height clip. aria-hidden, pointer-events:none, no focusables.
- `DocumentRunHead({ project: Project })`: direct-route controller, already
  mounted on `/projects/<slug>`. Measures the 336u head's title bottom against
  the bail, drives the helper, and publishes `--run-head-height` on html for
  tabs. Retracts on reverse scroll and cleans the property on unmount.
- Root `scroll-padding-top` is `48px + 96u`.

### Stage adoption

1. Keep existing Bail props; the slip and ticket strip require no stage work.
2. Pass `showReturn={false}` to ProjectForms (below): the bail is the one return.
3. Import RunHead and getRunHeadRows. Measure `d = J - bailBottom`; measure T
   from the existing printed title/anchors at the threshold, not a fixed 448.
   Drive rows from the stage's same scroll publication. Do not mount
   DocumentRunHead in the stage: it measures the direct DOM head instead.
4. Mount RunHead outside transformed/clipped feed surfaces. Publish
   `--run-head-height: calc(rows * 24 * var(--u))` on the tabs' common ancestor
   (RunHead's own style is local). End OPEN at J=48px+96u and use the same
   helper for retraction/skip/reduced motion. Stage owns the 24-step scroll.
5. Stage must measure M1/M2 against its anchors and M3 against its fan. This
   library does not change the camera, printed head, feed stepper, or join.

## Documents — B4

- `ProjectSheet({ project, mode: 'lip' | 'page' })`: unchanged. Legacy lip is
  just the 336u head; page has head/cue/forms. No outer sheet, bail or tabs.
- `ProjectForms({ project, showReturn = true })`: **new optional showReturn**
  omits only the foot BACK TO THE DESK stub when false. PREV/NEXT, links and
  END OF SHEET remain. No head, cue or h1. First standalone perforation centre
  remains 12u and content starts 24u; direct page margins remain 28u.
- `ProjectForm({ label, children })`, `FormRows({ values, numbered?, data? })`:
  unchanged semantic DOM. The latter still works for About outside project CSS.
- Forms 02–04 now use only body/lead catalogue text and 12px Mono ordinals.
  OUTCOME dt stays in every dl, visually hidden. No ordinal fills or discs.
  Circle → paired centre axis; slit → reading column/right register; split →
  two text halves in outcomes; band → full-width registers; diagonal → 68%
  reading steps; tiles → six-column grid. Tencent contributions use full-measure
  rows with a 24u ordinal register and 4u padding: the specified 2×2/24u grid
  cannot fit the unmodified 20u copy inside the 280u budget. Song uses 16u form
  margins and 6u row padding. I4's 72u item-minimum cap takes precedence over
  the worked Tencent 120u / ProcGen 96u minima; content may grow naturally.
  Form 01 imagery/furniture remains unchanged.
- `ListingTable({ compact?, summary? })`: six canonical punched tickets; the
  amendment 03 dimensions above replace the earlier row sizes.
- `SummarySheet({ offline? })`: 760u sheet, bail, tabs and fixed free-standing
  desk plate; offline omits OPEN THE DESK.
- `DocumentFrame({ children, place, current='', wide=false, returnTo='/' })`:
  unchanged. Omitted returnTo still means BACK TO THE DESK in this wrapper.
- `RouteReveal()` stays direct-import only, nonessential 400ms print overlay;
  input/reduced motion skip it and SSR text remains visible without JS.

## Specimens and checks

`/v4-print`: furniture, all covers in both accepted mode names for pixel
comparison. `?covers=1`: all six at 72, 96, 240, 264, 288 fixed px.
`?tabs=1` / `?tabs=compact`: interactive pick/hover/focus/highlight/current/active.
`?bail=desk`: S0 without identity/return. `?bail=place`: place and return;
CONTACT opens the slip. `?bail=offline`: WebGL-free offline summary.
`?head=0` through `?head=4`: held-head row specimens. State fixture links to a
real current-nav page. `?forms=1` or `?forms=<slug>` and `?states=1` still work.

`node docs/redesign-v4/spikes/capture-b1.cjs` uses the existing localhost:3000
server, repository Chromium/D3D11, DSF1, JPEG80, and closes in finally. It
checks helper boundaries, default/explicit lettering pixel identity, unchanged
spine pixels and distinct unlettered artwork, every catalogue field, held-head
expansion/retraction, and M4–M8 on genuinely WebGL-disabled home pages. It logs
all six direct title fits, metadata widths and problem heights at both sizes.
Captures: `captures/stage6/b-*.jpg`, including eight interior probe crops.
