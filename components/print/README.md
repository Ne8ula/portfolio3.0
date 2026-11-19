# Print exports

Imports use `@/components/print` or the lowercase module filename. Public facts
come from the catalogue/profile; these components do not own their copy.

## Cover painter

- `CoverMode = 'screen' | 'poster'` — exported type. Both use three flat artwork
  levels. Screen adds a 1-of-4 horizontal line only to mid-tones at >=240 CSS px;
  smaller DOM plates and moving poster textures stay flat. Type is never screened.
- `prepareCovers(): Promise<void>` — browser-only, cached artwork/font
  preparation. Waits for `document.fonts.ready` and the canonical images. An
  image failure rejects; `CoverPlate` keeps its real-text fallback.
- `paintCover(ctx: CanvasRenderingContext2D, slug: string, px: number,
  mode: CoverMode): void` — synchronous after `await prepareCovers()`. `px` is
  the destination backing-store size, rounded to integer pixels. Unknown slugs,
  non-finite sizes and sizes below 1 throw. Does not import three.js.
- `CoverPlate({ slug: string, size: number, mode?: CoverMode, fixed?: boolean })`
  — `mode='screen'`, `fixed=false`. `size` is in u; `fixed` uses CSS px. Paints at
  measured device pixels after fonts/artwork load, and repaints on resize. Canvas
  has the catalogue alt text; SSR has the ground/spine text. Unknown slug: null.

## Paper and furniture

- `Sheet({ children: ReactNode, wide?: boolean, className?: string,
  ...HTMLAttributes<HTMLDivElement> })` — `wide=false`, `className=''`.
  Centred 760u sheet (1120u when wide), holes, cut edges and tear perforations.
  No vertical margins, top border, inset, tabs or bail are supplied implicitly.
  Cut edges are painted 1.5px strips, not layout borders: outer-edge coordinates
  stay independent of device-pixel border rounding. Both hole centres are 14u
  in; both 1px tear-line centres are 28u in. `.sheet-inset` starts at 44u.
  `.sheet-tabs-rail` starts at the sheet's outer right edge.
- `FormPerf({ label: string, id?: string })` — semantic h2 on a notched
  horizontal perforation; `id` belongs to the h2.
- `Keyline({ children?, className?: string, ...HTMLAttributes<HTMLDivElement> })`
  — `className=''`; picture outline and four external 10u corner ticks, all
  authored at 1.5px stroke. Native attributes apply to the enclosing div.
- `Stub({ children: ReactNode, href?, onClick?, disabled?, plain?,
  icon?: 'arrow' | 'back' | 'cross', className?, ... })` — `icon='arrow'`,
  `plain=false`, `className=''`. Anchor with required string `href`, otherwise
  button (`type='button'` by default); accepts the respective native element
  attributes/events. `disabled` uses native button disabling or anchor
  `aria-disabled`, tab exclusion and pointer exclusion. `plain` removes only
  the two notches for margin callouts; it retains the dashed side, SVG icon,
  colours and interaction. The prop is not forwarded to DOM.

## Navigation and contact

- `BailProps` — exported prop type for `Bail` below.
- `Bail({ place: string, returnTo?: string | { href: string; label: string;
  onClick?: MouseEventHandler<HTMLAnchorElement> }, desk?: boolean })` —
  `desk=false`; literal place marker, profile identity, nav and owned contact
  slip. `desk` hides the name/role for S0. Omitted `returnTo` hides the return
  stub; string means BACK TO THE DESK; object supplies its label and optional
  click interception. Record glyph follows scroll except under reduced motion.
- `TabsProps` — exported prop type for `Tabs` below.
- `Tabs({ current?: string | number | null, onPick?: (index: number | null) =>
  void, hrefFor?: (index: number | null) => string, onHover?: (index: number |
  null) => void, highlighted?: number | null, compact?: boolean })`:
  - `current=null`: DESK; otherwise catalogue slug or zero-based record index
    0–5. Sets jade current fill and `aria-current='page'`. `current=''` selects
    no tab on non-project documents; null still means DESK for stage callers.
  - Always seven real anchors in `nav[aria-label='Sheets']`. Default hrefs are
    `/` for DESK and `/projects/<slug>` for the records.
  - `hrefFor` overrides each href; receives null for DESK, otherwise 0–5.
  - `onPick` intercepts an unmodified primary click (including keyboard Enter)
    and receives that same index/null. Modified clicks retain native link
    behaviour. Without `onPick`, navigation is entirely native.
  - `onHover` receives 0–5 on pointer enter/focus, null on pointer leave/blur
    or entry/focus on DESK. It does not change selection.
  - `highlighted=null` means no scene highlight. Index 0–5 applies ink fill
    and sheet text, independently of current/ARIA selection; hover, focus and
    scene highlight visually override jade until cleared.
  - `compact=false` keeps document rendering unchanged. `compact` gives fixed
    20px tabs, 1px gaps and 11px type, retaining the default rail width and all
    link/pick/hover/current behaviour. The caller decides when its lip is small.
  - `--sheet-tabs-offset` on the rail or an ancestor sets the rail's top and
    subtracts the same amount from its height. Default: `calc(24 * var(--u))`.
    Stage: `--sheet-tabs-offset: calc(8 * var(--u))`; the value may be rounded
    with `round(down, calc(8 * var(--u)), 1px)` when pixel alignment requires it.
    Mobile document rails remain inline, as before.
  - Stage integration: pass `hrefFor={i => i === null ? '/' :
    \`/?record=${PROJECTS[i].slug}\`}`, `onPick`, `onHover`, and the scene's
    highlighted index. Remove any parent link interception when using onPick.
- `ContactLinks()` — no props; canonical profile link and résumé stubs, usable
  on server or client. Does not include the separate email data row.
- `ContactSlip({ onClose: () => void })` — required close callback. Native
  modal; Escape and TEAR OFF share the tear animation (instant under reduced
  motion). Closes the native dialog **before** calling `onClose`, allowing
  Bail to remove it and return focus to CONTACT with `preventScroll`.

## Documents

- `ProjectSheet({ project: Project, mode: 'lip' | 'page' })` — both required.
  Legacy lip renders only the shared 336u head; page composes head + cue +
  `ProjectForms`, preserving direct-load page geometry. Neither includes the
  outer sheet, bail or tabs. Head links are real anchors. The stage owns its
  amendment-01 lip rows and mounts `ProjectForms` below them, not this head.
- `ProjectForms({ project: Project })` — required canonical project; no other
  props. All forms from 01 SUMMARY through links, PREV/NEXT, BACK TO THE DESK
  and END OF SHEET, with each project's composition. No head, cue or `h1`;
  no outer sheet, bail or tabs. Its `.project-forms[data-project]` wrapper
  contains first-row margins: the 01 SUMMARY perforation/label is centred at
  12u, and the inset content starts at 24u, identically for all six projects.
  It follows a stage lip without a blank band or collapsed-margin offset.
  Inside `ProjectSheet mode="page"` the wrapper is layout-transparent and the
  original 28u perforation margins remain.
- `ProjectForm({ label: string, children: ReactNode })` — labelled section,
  `FormPerf` and inset content; derives a `form-...` h2 ID from the label.
- `FormRows({ values: readonly string[], numbered?: boolean, data?: boolean })`
  — both flags false by default. Alternating ordered-list rows; `numbered`
  shows two-digit row numbers, `data` uses mono data typography.
- `ListingTable({ compact?: boolean, summary?: boolean })` — both false by
  default, six canonical-order linked rows. Default: 108u covers/132u rows;
  compact: 64u covers/auto rows with 132u minimum; summary: 96u covers/112u
  rows. Use one variant at a time; compact sizing takes precedence if both.
- `SummarySheet({ offline?: boolean })` — `offline=false`. Complete wide
  sheet, bail, tabs and listing. Offline suppresses OPEN THE DESK and changes
  the bail label. The native 400px desk plate has an 800px `srcSet` alternative.
  Regenerate both PNGs with `node docs/redesign-v4/spikes/make-plate.cjs` against
  the existing localhost:3000 server. The script crops, never resizes, the live
  v1 harness render; the continuous sheet ends at the lower crop edge.
- `DocumentFrame({ children: ReactNode, place: string, current?: string | null,
  wide?: boolean, returnTo?: BailProps['returnTo'] })` — `current=''` (no tab),
  `wide=false`, `returnTo='/'`. Document bail, sheet, sticky tabs and route
  reveal. Unlike Bail's optional return, omission here means BACK TO THE DESK.
- `RouteReveal()` — no props; direct import from `./route-reveal` only (not the
  barrel). Nonessential 400ms print overlay; key/pointer input completes it;
  reduced motion skips it. SSR content stays visible without JavaScript.

## CSS and spec adaptations

`--u = min(100vh / 1080, 100vw / 1500)`, nine palette tokens and
`--font-sans`/`--font-mono` come from the root. Stage owns fold J. No global
viewport lock or responsive providers. Because Sheet has no layout border,
stage-owned insets should be `44u`, without subtracting a border width.

- Default tabs keep a **212 CSS px minimum width** below u=1 so fixed-size
  labels fit; height remains at least 22px. At u>=1 they use 212u by 26u.
  Compact tabs keep the same width but use the fixed dimensions above.
- At height <=850px with width >=901px, project heads use 12u top padding,
  zero copy gap and 1.25 lead line-height to retain the 336u head.
- At width <=900px, documents use u=1, fluid sheets, wrapping inline tabs,
  an 80px two-row bail and reflowed heads/listings; profile role/identity and
  nav gaps compress at earlier bail breakpoints. At <=560px, heads and data
  columns stack, listing covers hide and content uses a 36px inset. These are
  document reflows, not independent changes to the 3D scene.
- Page forms carry the cover geometry through `data-project` selectors in
  `project-forms.css`: circular ordinals/paired ledgers, right-hand slit registers,
  equal type splits, full-width bands, stepped diagonal margins and tiled cells.
  `data-form` identifies each form. Long prose stays in body/lead type. Tencent
  still has no image. Other projects retain one full-colour aperture each;
  ProcGen's is a continuous crop of the existing editor viewport, not fragments.
- Chu Yu Hong's cover slit is widened to 42% and its dark artwork uses adjusted
  luminance thresholds. ProcGen's cover uses eight square tiles in two rows,
  with a common scene crop; neither changes the catalogue or source artwork.
- At height <=850px, document listing rows grow with their fixed-size text;
  the 1920×1080 listing and summary geometry is unchanged.
- Contact extends the main sheet's right edge into the bed below the tabs.
  When that margin cannot fit 320px, the document reserves vertical paper for
  the slip; it returns to its previous scroll position on closing. CONTACT OPEN
  uses ink, while the underlying page alone keeps the jade current state.
- Contact's 300ms/12-step entrance is a **clipped reveal**, rather than moving
  its top edge over the fixed bail. The 120ms tear-off translates 40px right;
  the fixed 320px slip uses u=1. Reduced motion skips both.
- Song of Maka's title has a sheet-colour knock-out stroke (2.4% of the cover
  size) before its ink fill, preserving legibility where it meets the artwork.

## Stage migration

- In `Rest`, replace `ProjectSheet mode="page"` with `ProjectForms`. Delete
  stage CSS hiding `.project-head` / `.project-cue` and its project-sheet
  first-perforation override. Keep the separate S0 listing perforation rule.
  The twin remains the only `h1`; there is no hidden second heading.
- Replace stage rail `top` / `height` overrides with `--sheet-tabs-offset`.
  Pass `compact` when the lip is under 200px and delete the stage overrides
  for `.sheet-tabs` gap and `.sheet-tab` height/font-size. Keep stage-owned
  feed clipping and temporary image/canvas visibility rules.

`/v4-print` shows the static furniture/covers; `?covers=1` shows the cover
contact sheet; `?tabs=1` is the interactive Tabs/Stub fixture;
`?tabs=compact` shows the small-lip tabs with an 8u rail offset;
`?forms=1` shows two forms-only sheets below mock 240u lips, and
`?forms=<slug>` shows any one canonical project's forms. `?states=1` shows
focus previews, a disabled stub, the error-sheet link and a paused midpoint of
route print-in. Focus previews are simultaneous specimens, not three active DOM
focus targets. The B capture script checks these APIs, all canonical text,
document heads, edge geometry, contact non-overlap/focus and SSR.

For this extraction, `node docs/redesign-v4/spikes/capture-b1.cjs --before`
captures three full project pages before editing; `--after` compares their
decoded pixels exactly, checks all six forms' shared markup and first-row
coordinates, and captures forms-only and compact-tab specimens. Output goes
to `docs/redesign-v4/captures/stage4/b-*.jpg`; renderer identity is logged.
