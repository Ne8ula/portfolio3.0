# Redesign v4 — direction amendment 03: the desk offline, punched interiors

Author: design specialist (Fable 5.2). Answers `reviews/06-round-2.md`
(overall 6; H2 and H5 both turn on the print/document layer). Nothing here is
built or scored. `px` = fixed CSS px; `u` = `--u`; `V16` = 1920×1080 (u = 1);
`V32` = 3840×1080 (u = 1); `720` = 1280×720 (u = 0.667); `V21` = 3440×1440
(u = 1.333). x is measured from the sheet's left cut edge unless a viewport is
named. *check* = engineer verifies and reports the value.

## C0. Scope, what stays, what this supersedes

- **Findings → sections:** 1 → C1 · 2, 8 → C2 · 3, 7 → C3 · 4, 5, 6 → C4.
- **Stays:** scene geometry, camera, lamp, vinyl road, bail, tabs, `.sheet-edge`
  geometry, nine tokens, Archivo + Plex Mono at two scales, every fact as
  unmodified DOM text, one `h1`, reduced motion instant. No new type size.
- **One new part, used everywhere below — the punch:** a Ø8u (min 6 px)
  `--bed` disc, no outline, centred on a dashed perforation. Built as a
  hard-stop radial gradient. It is the hole column's hole, moved inside.
- **Supersedes:** DESIGN.md §5 sheet widths (summary becomes 760u), §9 "Title
  again in Display" for covers on heads; amendment 02 B3 direct-head row
  (cover, title size), B4 I6 (Tencent head band is allowed, see C4), B7 sizes.
  `summary-head > .form-perf` no longer extends into the bed.

## C1. Offline view and `/summary`: the desk stands on the bed, the sheet beside it

One idea: the desk has printed this sheet and torn it off. The plate is the
subject, held in the bed; the sheet scrolls past it.

| Part | Spec |
|---|---|
| Plate | static PNG of the scene harness, `position: fixed`, **no keyline, no box**: it stands free on the bed. Its ground must be `--bed` exactly (`#E9E5D6`) to every edge |
| State shown | S0 before the name feeds out: lamp lit, six sleeves in the crate, platter empty, carriage parked right, **blank paper** hanging from the bridge to the plate's bottom edge. No name, role or record on the fall: the name is the DOM `h1` on the sheet, once |
| Size | 800u wide at V16, V32, V21; 720u wide at 720. Height ≈ 0.74 × width (*check*; same crop rule as today: bottom edge = harness canvas bottom, 12 px × scale margins) |
| PNG files (native px, never scaled by CSS) | 1×: `plate-desk-400`, `-480`, `-800`, `-1067`. 2×: `-800`, `-960`, `-1600`, `-2134`. Chosen by media query: 480 default; 800 at `min-width: 1900px and min-height: 1000px`; 1067 at `min-width: 2540px and min-height: 1340px`; 400 under 560 px wide |
| Harness | `/v4-scene?v=1&tape=blank` (flag on the harness page only; the scene is untouched). `make-plate.cjs` loops the four widths and also writes `public/v4/plate-desk.json`: per width `h`, `paper: [left, right]` (first and last non-bed px of the bottom row), `carriage: [x, y]` (from `info.anchors`), and asserts the four corner pixels equal `--bed` |
| Tear-off foot | the paper's end is finished in DOM: a 1.5 px `--ink` line across `paper` on the plate's last row, with a Ø12u `--bed` half-notch centred on each end. The paper ends at a torn form perforation, not at an image edge |
| Feed line | 4 px ink dot on `carriage`; 1 px `--ink` horizontal leader from it to the sheet's left cut edge; 4 px ink dot where it meets the edge. Fixed with the plate. It must cross no printed part (*check*; raise the dot ≤ 8u if it does) |
| Caption | `figcaption`, a `.stub.stub-plain` label `PLATE — THE DESK`, left edge on the plate's left, top 16 px under the plate. `alt`: "The record desk: crate, turntable and jade lamp, with a blank sheet falling from its print bridge." |
| Sheet | **760u** (was 1120u), `Tabs` on its right edge as today. Order unchanged: `00 SUMMARY` perforation · `h1` name, Display 120u · role label · summary, lead, 672u measure · capabilities, data · contact stubs · cue · `01 PROJECTS` · listing (C2, 760u cells) · `END OF SHEET` |
| Group | plate + 40u gap + sheet + tab block (264 px; 216 px compact) is centred in the viewport as one group. Plate is centred vertically between the bail foot and the viewport bottom |
| Narrow | under 1200 px wide or 600 px high the plate is not fixed: first block in `main`, centred above the sheet, no feed line |

| Viewport | Plate box x × y (px) | Sheet x | Tabs x | Page height |
|---|---|---|---|---|
| V16 | 28–828 × 268–860 (800 × 592) | 868–1628 | 1628–1892 | ≤ 1.5 screens |
| V32 | 988–1788 × 268–860 | 1828–2588 | 2588–2852 | as V16 |
| 720 | 25–505 × 206–561 (480 × 355) | 532–1039 | 1039–1255 | ≤ 2 screens (*check*) |

Because the plate is fixed, the scrolled frame shows the same plate box as the
first frame at every size. `/summary` with WebGL available is identical, plus
the bail's `OPEN THE DESK` return cell.

## C2. Listing row: a ticket strip, punched across its whole width

One component (`ListingTable`), two widths. Used on `/projects` (1120u), on the
summary and in the home sheet's lip (760u). Alternating `--row` bands are
deleted. Markup stays one `a.listing-row` per `li`; cells are its children.

| Part | Construction |
|---|---|
| Row boundary | 1 px `--rule`, dash 6 / gap 4, from the left tear perforation to the right one (x 28u to W − 28u). Every row draws its top boundary; the last row also its bottom. No solid hairline anywhere in the table |
| Cell divider | vertical 1 px `--rule` dash 6/4, boundary to boundary |
| Punch | one on every boundary at every divider, plus one at the midpoint of any cell wider than 240u. Adjacent rows share them, so punches form a lattice down the table. Pitch never exceeds 228u |
| Row height | `min-height: 132u`, height auto: a row grows with its text and never clips |
| Cover cell | `CoverPlate` (lettered, poster mode) in its keyline with ticks, centred: 108u on 1120u, 72u on 760u |
| Title cell | `NN / 06` label 12 px, 12u from the cell's top left; `h2` title, Display 40u, one line; on 760u the tagline (body) sits under it |
| Tagline cell (1120u only) | tagline, body, vertically centred, 12u padding |
| Role cell | `ROLE` label 11 px + `role`, data; under it `category · date · status`, data. 12u padding |
| Stub cell | the row's tear-off end: a `.stub` (`span`, `aria-hidden`, 32 px high) whose dashed side lies on the cell's divider, vertically centred. `OPEN` + arrow at ≥ 1400 px wide on 1120u; arrow only otherwise |
| Hover, focus | row ground `--row`; the `NN / 06` label becomes a `--jade` block with ink text; the stub fills `--ink`. Focus ring on the row, offset −3 px |

| Cell (x in u) | 1120u sheet | 760u sheet | 720, 1120u (px wide) | 720, 760u (px wide) |
|---|---|---|---|---|
| Cover | 28–172 (144) | 28–124 (96) | 96 | 64 |
| Title | 172–496 (324) | 124–448 (324, with tagline) | 216 | 216 |
| Tagline | 496–784 (288) | — | 192 | — |
| Role | 784–988 (204) | 448–676 (228) | 168 (cell 784–1036) | 149 |
| Stub | 988–1092 (104) | 676–732 (56, min 40 px) | 40 (cell 56u, min 40 px) | 40 |
| Punch x | 172, 334, 496, 640, 784, 988 | 124, 286, 448, 676 | same in u | same in u |

- Widest title at 40u is about 286u (`PROCGEN DUNGEON`); the title cell's
  inner width is 300u. If one wraps, report it; do not shrink the type.
- **Crop statement.** At u = 1 a 400 × 300 px crop is wider than the widest
  cell (324u) and taller than two rows. So any crop inside the table contains
  at least: two dashed row perforations; two punches, one above the other;
  one dashed vertical divider passing through a punch. Most also contain a
  keylined cover, a Display title or the notched stub. No crop is text on a
  tint. At 720 a crop spans more (600u × 450u), never less.

## C3. Project forms 02–07: the same punched grammar inside every form

CSS only where possible (`project-forms.css`, `documents.css`, `print.css`).
Measure = 672u (sheet x 44–716). Type sizes are untouched: lead 20u, body 16u,
data 12 px, labels 11–12 px. B4's grids for forms 02–04 stay as built.

| Rule | Statement |
|---|---|
| G1 Perforated boundaries | every 1 px solid `--rule` line inside forms 02–07 becomes 1 px `--rule` dash 6/4. B4's 1.5 px ink rules, 1 px ink axes and the jade rule stay solid |
| G2 Punch pitch | every dashed boundary carries a punch every 168u from its own row box's left edge (a full-measure row: 168, 336, 504), and one at every column divider. A stepped or inset row carries them with it |
| G3 Form perforations | every DOM `.form-perf` on a document sheet gains punches at sheet x 212, 380, 548 (760u) or every 168u from 212 (1120u). Label knock-out and edge notches unchanged. The 3D tape is not edited |
| G4 Column dividers | 1 px `--rule` dash 6/4, vertical, full row height, a punch at each end |
| G5 Tint | no alternate banding in forms 05–07. `--row` only where B4 names it (Song outcomes, NYU bands, ProcGen outcome tile) |
| G6 Rows fit their content | no `min-height` above content + padding; no blank cell; no fixed empty half or inset column; columns of one form differ by at most one row, else the form is one column. Text in a split cell is vertically centred |
| G7 Unperforated run | no stretch of forms 02–07 taller than 200u without a dashed, punched boundary (*check* the `problem` blocks at V16) |

| Form | Construction (all projects) |
|---|---|
| 05 Tools · Skills | two bands, `TOOLS` then `SKILLS`. Band = label cell 112u (label 11 px) + value cells in a wrapping row: `flex: 1 1 140u`, min-height 40u, 12u padding, data 12 px. Dashed dividers between cells, a perforated boundary between cell rows and between the bands, punched at every divider. The last row's cells stretch to the measure. 1.5 px ink above and below the form block |
| 06 Constraints · Team | full measure. `dt` cell 112u (label 11 px) · divider · `dd` (body; `team` in data). Perforated boundary between rows |
| 07 Links | link stubs as today. `PREV` and `NEXT` are joined by a perforation at stub mid-height running between them, punched every 168u. `BACK TO THE DESK` under it, left |

| Project | 05 and 06 keep the cover idea |
|---|---|
| 01 Song of Maka | each band's label is a full-width centred row over its cells; cells centred on the 336u axis; a punch on the axis at every boundary. 06: `dt` right-aligned left of the axis, `dd` left-aligned right of it. The 64u insets go |
| 02 Chu Yu Hong | bands in the 584u column; the label cell moves to the 64u register, vertical, as built; jade rule at 584u |
| 03 Tencent Games | label cell 168u; cells share the other 504u equally (2 tools → 2 cells, 4 skills → 4). 06: `dt` 168u, `dd` 504u; `margin-left: 50%` is deleted. Outcomes: `min-height` removed, both halves centred |
| 04 NYU Welcome 2022 | label cell 168u; 1.5 px ink between the two bands; cells are band segments |
| 05 Shanghai Noir | `TOOLS` is a 68% block at 0, `SKILLS` a 68% block at 32%, form 06 a block at 16%; each under its 1.5 px ink top rule with its label on the rule |
| 06 ProcGen Dungeon | each band is one tile (1 px ink, 20u padding) with dashed dividers inside; every tile on the page gains a punch on each corner |

**Crop statement.** Rows in forms are 40–130u tall and punches are 168u apart,
so at u = 1 any 400 × 300 px crop inside forms 02–07 that contains UI contains
at least two dashed boundaries (a row boundary or a form perforation) and two
punches on each. At V21 (300u × 225u) it contains at least one of each.

## C4. Project head: the title is set once

**Decision.** Wherever a cover has its title set beside it in Display, the
cover is painted **unlettered** (`lettering: false` in the one painter): spine
band, grounds and artwork stay, the Display title is omitted. That is the
direct head (240u), the fall's head panel and its twin (264u) and the held
head (72u). Sleeves, record labels, listing covers and the proof plate stand
alone and stay lettered.

| Part (direct head, y from the head's top) | Spec |
|---|---|
| Height | 336u; **384u when the viewport is under 850 px high** (16 rows) |
| Cover | 240u unlettered, x 44–284, y 24–264. Song's circle and ProcGen's tiles centre in the area under the spine band; other covers keep their geometry |
| Number row, y 24 | `NN / 06` label at x 308, on the cover's spine band row; the `SCROLL TO READ` cue right-aligned at x 716 on the same row (its own paragraph under the head is removed) |
| `h1` | x 308–716, top y 58 (the cover's spine rule). **One line**, the largest of 72 / 64 / 56u that fits 408u: expect Song, Chu 72u; Tencent, Shanghai 64u; NYU, ProcGen 56u (*check*) |
| Tagline, link | lead, 8u under the `h1`, two lines at most; `links[0]` stub 8u under it |
| Meta strip | full measure, bottom-aligned to the head. A C2 ticket row: dashed top and bottom boundaries, dashed dividers, punches. Each cell: field label 11 px (`CATEGORY`, `DATE`, `STATUS`, `ROLE`) over its value in data 12 px. No `--row` ground |
| Strip cells, 850 px high and up | one tier, y 276–336: 180u · 132u · 120u · 240u |
| Strip cells at 720 | two tiers, y 276–372: tier 1 `CATEGORY` 40% · `DATE` 30% · `STATUS` 30% (label over value); tier 2 `ROLE` full width, label and value on one line. No value wraps (*check* all six) |
| Tencent Games | the unlettered cover's ink block (y 58–156) continues as a `--ink` band from x 284 to 716; the `h1` sits in it in `--sheet`, vertically centred; tagline and stub sit beside the cover's sheet block. This band is the cover continued and does not count against B4 I6 |
| Fall and twin | unlettered 264u cover; number and title as today. Tencent: the same ink band from the cover's ink block to the right tear perforation, title line 1 `--sheet` in it, line 2 ink under it |
| Held head | unlettered 72u cover, title 64u as B3. No band |

## C5. Acceptance

**E9 frames** (first and scrolled, at V16, V32 and 720; `/` with WebGL off).

| Frame | Must be visible |
|---|---|
| First | the whole plate (crate, deck, lamp, bridge, both supports, feet, ground shadow, blank fall, tear-off foot), free on the bed with no box; feed line and caption; bail; sheet with `00 SUMMARY`, the name, role, summary, capabilities, four contact stubs; tabs |
| Scrolled | the same whole plate at the same box; feed line meeting the sheet edge; at least four listing rows with their punch lattice; tabs |

| # | Measure (each viewport, both frames) | Pass |
|---|---|---|
| M4 | plate `getBoundingClientRect()` | left ≥ 0, right ≤ viewport width, top ≥ 48 px + 16 px, bottom ≤ viewport height − 16 px; identical in both frames; no element overlaps it except the feed line and foot |
| M5 | plate width ÷ viewport height | ≥ 0.66 (V16, V32: 0.74; 720: 0.67) |
| M6 | PNG natural width = rendered CSS width; corner pixels | equal; `#E9E5D6` |
| M7 | count of `h1`; Display glyphs spelling the name | 1; once (none in the plate) |
| M8 | document height ÷ viewport height | ≤ 2.0 |

**Probe crops** (400 × 300 px, added to `capture-v4.cjs`; attributable with the
name covered).

| Crop | Region | Must contain |
|---|---|---|
| `crop-E9-3` listing, the failed region | `E9-1-first` V16, x 1000–1400, y 600–900 | ≥ 2 row perforations, ≥ 4 punches in a lattice, the 448u divider, part of a Display title and of a role cell |
| `crop-E7-1` listing interior, 1120u | `E7-listing` V16, x 900–1300, y 400–700 | ≥ 2 row perforations, ≥ 4 punches, the 784u divider, tagline and role cells; no tinted band |
| `crop-E6-3` Tencent forms 03–04 | `E6-tencentgames-2-scrolled` V16, x 760–1160, centred on the 03 / 04 boundary | punched form perforation, ≥ 2 punched row boundaries, part of the ink outcome block |
| `crop-E6-4` Song form 05 | `E6-songofmaka` scrolled to form 05, V16, x 760–1160 | the ink axis with punches on it, ≥ 2 perforated cell rows, dashed cell dividers, a centred band label |
| `crop-E9-4` offline, away from the bail | `E9-1-first` V16, x 628–1028, y 230–530 | the plate's lamp and carriage, the feed line with both dots, the sheet's cut edge, holes and tear perforation, the summary text and the first contact stub |

Owner decisions: none required. Next role: engineering builds C1–C4 and
regenerates the plates, then a fresh independent review scores round 3. This
document claims no QA result. *End of amendment 03.*
