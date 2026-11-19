# Redesign v4 — direction amendment 02: owned furniture, kept identity

Author: design specialist (Fable 5.2). Answers `reviews/05-round-1.md`
(overall 6; axes 3, 5, 7 held by H5 and by design, not bugs). Nothing here is
built or scored. `px` = fixed CSS px; `u` = `--u`; `V16` = 1920×1080 (u = 1);
`720` = 1280×720 (u = 0.667). *check* = engineer verifies and reports the value.

## B0. Scope, what stays, what this supersedes

- **Round-1 defects → sections:** 1 → B1 · 6 → B2 · 4 → B3 · 9, 10, 11 → B4 ·
  5 → B5 · 3 → B6 · 8 → B7 · role → B8 · 7 → B9. Defects 2 (slip off screen)
  and 12 (busy hatch) are engineering fixes; B1 gives the slip its anchor.
- **Stays:** nine tokens; Archivo + Plex Mono at the two scales; `.sheet-edge`
  geometry and its shader mirror; camera; bail height 48 px; every fact as
  unmodified DOM text; one `h1`; one cue and one literal return per state.
- **No new type size.** Used below: 11 px, 12 px, body 16u, lead 20u, mono 20u, Display 64u.
- **Supersedes:** DESIGN.md §2 Screen row (covers leave it), §5 rows Index
  tabs / Bail / Place marker, §7 Head panel (name) / Floor / Lip S0, §8 Vinyl
  road fan + highlight and Paper timing, §9 spine band and the page-inheritance
  bullet. Amendment 01 §A1 S0 lip rows, §A2 fan / highlight / lift cap (S1
  only), §A3 feed timing and carriage, §A4 the OPEN stop and "Title in S3".

## B1. The bail: a ticket strip of the site's own form paper

The header is a strip of the sheet fed sideways. Fixed px, identical on every
page and on the offline summary. Height stays 48 px; ground `--sheet` (was `--bed`).

| Layer (y from top) | Construction |
|---|---|
| Hole row, y 9 | Ø8 px `--bed` discs, pitch 24 px, first centre x 12, full width, no outline |
| Tear line, y 18 | 1 px `--rule`, dash 6 / gap 4, full width |
| Cell band, y 19–46.5 | cells side by side, no gaps; widths are multiples of 24 px; text 12 px Plex Mono 500 caps, 12 px side padding, centred in the band |
| Cell divider | vertical 1 px `--rule` dash 6/4 from y 18 to 46.5, plus a Ø8 px `--bed` notch centred on y 48: a half-round bite out of the cut edge. No ink box around any cell |
| Cut edge, y 46.5–48 | 1.5 px `--ink`, full width. Bail is `overflow: clip`; focus rings inside it use offset −3 px |

Left group starts with a divider at x 36; nav group ends with a divider 36 px
from the right edge.

| Cell | Content | Width at V16 | States |
|---|---|---|---|
| Identity | `PROFILE.name` · `PROFILE.targetRole`, link to `/`, tracking 0 | 288 | hover / focus: ink fill, sheet text. Omitted in S0 (the fall carries the name) |
| Place | 16 px record glyph (ink disc, `--sheet` label r 3.3, ink notch; turns with scroll) + `SHEET 03 / 06 — TITLE` | 288 | whole cell filled `--jade`, y 19–46.5, ink text. Not a control. The bordered chip is gone |
| Return | one `.stub`, 24 px high (y 21–45), 8 px inside its cell: three ink sides, dashed left side, two notches, back icon | stub + 16 | as §5 stub. Cell absent in S0 and offline |
| Blank cells | nothing | 144–287 each | fill the run between the groups: `repeat(auto-fill, minmax(144px, 1fr))`, dividers and notches only |
| Nav × 4 | `PROJECTS` `ABOUT` `CONTACT` `SUMMARY`, tracking 0.08em | 96, 72, 96, 96 | current (`aria-current`): cell filled `--jade`, ink text. Open (`aria-expanded`, slip out): ink fill, sheet text, ` · OPEN` appended at 11 px, cell grows to 144. Hover / focus: ink fill, sheet text |

- **Contact slip** hangs from the cut edge, its left edge on the `CONTACT`
  cell's left divider, top at y 48, in every state.
- **1280 wide:** identity shows the name only (cell 120); place 288; return;
  one blank cell; nav 360. Below 1200 the identity cell is dropped. Nothing
  shrinks. **3840 wide:** groups keep their 36 px insets; about eleven blank
  cells between them. Below 900: existing two-row wrap, hole row and tear
  line on the top row only.
- **Crop statement.** Every 400 × 300 crop that contains the bail shows
  (a) cut edge + hole row + tear line and (b) at least one perforated, notched
  divider (no cell is 400 px wide). The emptiest stretch shows exactly that:
  16 holes, the dashed line, the ink edge bitten by one or two notches.
  The top-left crop adds (e) the jade place block.

## B2. Index tabs: an index cut in the sheet's own edge

Seven tongues of the sheet, cut as a stair. Position rules unchanged (first
tab top at J + 8u; sticky on documents, see B3).

| Part | Construction |
|---|---|
| Root | the block starts 1.5 px left of the sheet's right cut edge and is `--sheet`, so it covers the ink edge: holes and tear perforation run into the tabs with **no line between**. `.sheet-edge` is not edited |
| Stack | seven tabs, gap 0, each 26u high (min 22 px) |
| Length | `120 + 24k` px for tab k = 0…6: 120, 144, 168, 192, 216, 240, 264. Each tab is 24 px longer than the one above |
| Contour | 1.5 px `--ink` on: the block's top, every tab's right end, every exposed 24 px tread, the block's bottom. Never at the root |
| Divider | between tabs: 1 px `--rule` dash 6/4, from x 12 to the upper tab's end |
| Tear line | vertical 1 px `--rule` dash 6/4 at x 12, full block height; x 0–12 is blank hinge |
| Notches | Ø8 px `--bed`: one centred on each of the six inner stair corners; a half notch on the cut edge at the block's top and bottom |
| Type | Plex Mono 12 px caps, tracking 0. Title 500, left at x 22. Numeral 600, right-aligned 6 px from the tab's end, inside the tread: `00`–`06` descend on a diagonal. DOM order stays numeral, title |
| Compact | 20 px high, lengths `108 + 18k` (108…216), type 11 px, title at x 20. Used when the lip is under 200 px tall or the viewport is under 1400 px wide |

| State | Look |
|---|---|
| Rest | `--sheet`, ink type |
| Current | whole tab `--jade`, ink type |
| Hover, scene highlight | whole tab `--ink`, sheet type |
| Focus | as hover, plus the 6 px ink triangle at x 3 in the hinge and the double-struck ring |
| Active | `rotate(-2deg)` about the tear line (`transform-origin: 12px 50%`), as a stub |

A 400 × 300 crop shows (a) the edge set entering the block and (b) the
stepped, notched, perforated tabs; never a stack of closed rectangles.

## B3. Project arrival: the held head

When the printed head passes under the bail, the bail holds a compact copy
of it and the sheet goes on feeding beneath. It is scroll-driven, not
state-driven, so it never pops.

| Item | Spec |
|---|---|
| Element | `RunHead`: fixed, top 48 px, full width, under the bail (z 49). Ground `--bed`; bottom edge 1.5 px `--ink` full width. `aria-hidden`, no pointer events, not focusable |
| Height | 0, 24, 48, 72 or 96u only (whole rows). Content is anchored to the bottom edge, so it feeds out from under the bail foot first |
| Sheet column | 760u at the sheet's x: `--sheet` with both `.sheet-edge` strips (static) |
| Contents (sheet-u, in the 96u box) | cover: `CoverPlate size=72u mode="poster"` in a keyline with ticks at x 44, y 12. `03 / 06`: label 12 px at x 140, y 12. `title`: Display 64u, one line, x 140, top y 30. Nothing else |
| Rows shown | `clamp(ceil((T − d) / 24u), 0, 4)`; d = J's distance below the bail; T = d at the moment the printed title's top edge meets the bail (V16 ≈ 448u; *check*, from `anchors()`). Same on native scroll in S2; retracts on the way back |
| `OPEN THE SHEET` | scroll ends with **J at 48 px + 96u** (was 48 px): 694 px at V16, 24 steps / 600 ms. The four rows come out on consecutive steps mid-scroll |
| Tabs | sticky top = 48 px + current RunHead height + 8u. `scroll-padding-top: calc(48px + 96 * var(--u))` |
| Reduced motion, skip | scroll is instant; RunHead is 0 or 4 rows by the same threshold |

| First screen when OPEN completes | V16 (y px) | 720 (y px) |
|---|---|---|
| Bail | 0–48 | 0–48 |
| Held head: cover, `03 / 06`, title | 48–144 (cover 72, title 64) | 48–112 (cover 48, title 43) |
| J, then lip rows L0–L7: meta, `ROLE`, tagline, `SCROLL TO READ` mark, `LINK` | 144–336 | 112–240 |
| `01 SUMMARY` perforation, then the form | 336 | 240 |

- **Relation to the print.** Same parts in the same order as the head on the
  fall (cover left; number over title), at 72u / 64u instead of 264u / ≤ 120u.
  While both are on screen the big title is leaving under the bail as the
  small one comes out of it.
- **`h1`.** Unchanged: the twin's `h1` (clipped, in the DOM). The held head
  repeats it visually only. The bail's place cell is unchanged.
- **Direct `/projects/<slug>`.** First screen keeps the 336u DOM head with the
  `h1` (cover 240u, same order of parts). The same `RunHead` feeds out when
  that head's title bottom passes under the bail, so both routes share one
  scrolled state and one component.

## B4. Project interiors, forms 02–04: the words are the event

CSS only (`project-forms.css`, `documents.css`); DOM and catalogue untouched.
Measure = 672u. Lead = `clamp(14px, 20u, 20px)` Archivo 500; body = 16u 400.

| Rule | Statement |
|---|---|
| I1 Largest type is catalogue text | `problem` and every `outcomes` item in lead. `contributions` in lead when the project has ≤ 4, otherwise body |
| I2 Ordinals are labels | `.row-number`: Plex Mono 12 px 500, ink on sheet, every project. No Display numeral, no numeral on a fill, in forms 02–04 |
| I3 Outcomes carry no ornament | no ordinal, no disc; the per-row `OUTCOME` `dt` is visually hidden (kept in the `dl`). The form label already says it |
| I4 Coverage | text spans ≥ 68% of the measure in every form; no fixed empty column; no item min-height above 72u |
| I5 The cover idea is a grid | it sets where the words sit. No disc, slab or frame that holds no catalogue text. The only round shape on a page is the form-01 aperture |
| I6 Weight tools | 1.5 px ink rule; 1 px `--rule` rule; `--row` tint; at most one ink reverse block per page (sheet text); jade only as a 1.5 px rule or an 8u square marker |

| Project: idea → grid | 02 PROBLEM | 03 CONTRIBUTIONS | 04 OUTCOMES |
|---|---|---|---|
| 01 Song of Maka: circle → one centre axis at 336u, mirrored pairs | lead, centred, 544u measure, no rules | 8 items, body: 4 rows of `1fr 72u 1fr`; odd item right-aligned left of the axis, even item left-aligned right of it; the 72u cell holds `01 · 02` on a 1 px ink vertical axis (sheet knock-out); 1 px `--rule` between rows; row min 48u | 6 items, lead: same grid, 3 rows; the centre cell holds one 8u jade square on the axis; rows alternate `--row` |
| 02 Chu Yu Hong: slit → 584u reading column, 1.5 px jade rule, 64u register at the right | lead in the reading column; register blank; the 76u left margin is removed | 7 rows, body, min 48u, 1 px `--rule` between; ordinal right-aligned in the register | 2 rows, lead, min 72u; an 8u jade square in the register per row |
| 03 Tencent Games: type split → two 336u halves, 1 px ink centre rule | lead across both halves between two 1.5 px ink rules, 24u block padding; `margin-left: 50%` removed | 4 items, lead: 2 × 2 cells, 24u padding, ordinal above each text; 1 px `--rule` between the rows | one row, min 120u, 24u padding: left half an ink block with sheet text, right half sheet with ink text (the cover's split, made of the two outcomes) |
| 04 NYU Welcome 2022: band → full-width rows | one band, lead, 24u padding, 1.5 px ink rules above and below | 8 bands of 48u, body at 16u inset, ordinal at the right end; alternate `--row`; 1 px `--rule` between; 1.5 px ink top and bottom | 2 bands of 72u, lead, alternate `--row`, 1.5 px ink bottom |
| 05 Shanghai Noir: diagonal → 457u (68%) blocks stepping 108u (16%) right | lead, block at 0, 1.5 px ink top rule | 3 items, lead: blocks at 0 / 16% / 32%, each under a 1.5 px ink top rule with its ordinal on the rule's left end | 1 item, lead: block at 32% (flush right), 1.5 px ink top rule. The stair runs 0 → 32% across the three forms |
| 06 ProcGen Dungeon: tiles → 6 columns, 12u gutters, 1 px ink cells, 20u padding | one tile spanning 6, lead | 5 items, body: three tiles spanning 2 (216u), then two spanning 3 (330u); min 96u; ordinal top left | one tile spanning 6, `--row` ground, lead |

Checks: tallest glyph in forms 02–04 is 20u; Tencent form 03 ≤ 280u tall (was
about 470u); Song forms 03 + 04 ≤ 560u (was about 880u).

## B5. Crate browsing (S1): a stair of six labelled spines

Headroom, not taste, sets the fan: sleeve 5's top corner has about 150 mm
of rise at V16 and about 100 mm at 720 before it meets the bail. The fan
spends all of it, adds a riffle toward the deck, and the highlight stops
being a lift.

| Part | Spec |
|---|---|
| Fan pose, sleeve k (0 front … 5 back) | rise `R × k` in its own plane; slide `S × k` toward the deck (+X). Sleeve 0 does not move |
| `R` | solved per viewport: the largest value ≤ 30 mm that keeps sleeve 5's top corners ≥ 16 px under the bail (y ≥ 64 px); floor 16 mm. Expect ≈ 29 mm at V16, ≈ 19 mm at 720 (*check*) |
| `S` | 30 mm (sleeve 5 at 150 mm: its +X edge at world x −302; plinth −255, arm pivot −241). Sleeves 2–5 pass over the 30 mm deck-side lip, which their rise clears (2R ≥ 38 mm); sleeve 1 stays inside the tray's 40 mm slack |
| Exposed per sleeve 1–5 | top band across the full sleeve width (≈ 200 px at V16) and a right strip down to the tray. Sleeve 0 shows its whole face above the front wall |
| Targets | V16: band ≥ 22 px (aim 24), strip ≥ 12 px. 720: band ≥ 12 px, strip ≥ 8 px |
| What a band shows | the cover's spine band, reset so it reads here: `NN TITLE` in Plex Mono 600 caps, tracking 0, font size 0.06 × cover, left 0.035, cap top 0.022 under the top edge (text ends by 0.075); jade disc Ø 0.08, right 0.035, centre y 0.07; the 1.5 px rule at 0.14 stays. One painter, so this applies to every cover at every size, DOM and 3D. On screen: 12 px type at V16 (name readable), 8 px at 720 (numeral readable; the tabs carry the names) |
| The read | six labels stepping up and six jade discs stepping up-right, one per record; sleeve top edges keep their cover grounds |
| Highlight (pointer, tab, ↑ ↓, wheel) | no extra rise. The sleeve slides a further 36 mm toward the deck in 120 ms / 3 steps (sleeve 5 ends at x −266); its outline and top edge print `--jade`; its spine band prints `--jade` with ink type. The previous one returns. Entering S1 highlights the loaded record, else 01 |
| Hit regions | each sleeve's band + strip at its seat (seats now include the slide); the highlighted sleeve's extra strip is its own; the existing reach above sleeve 5 stays |
| Disc | leaves from the sleeve's fanned pose; the §A3 arc starts there (*check* it clears the shade) |
| Unchanged | fan timing (120 ms / 3 steps, 30 ms stagger back to front); proof plate; cue; tabs; reduced motion instant. Outside S1 a tab hover still lifts one sleeve to its cap (§A2) |

## B6. The bend above the join: one fold line

| Part | Spec |
|---|---|
| Floor tint | `--row`, flat, from the landing perforation to the fold line. The thinning in device rows (three stages over the roll) is deleted |
| Fold line | where the paper leaves the floor and the roll begins (`uT.z`): 1 px `--rule`, solid, along a constant tape row so it follows the paper's curve, from the left tear perforation to the right one (not across the hole columns). Fixed in space: it does not travel with a feed |
| Last stretch | fold line to J: plain `--sheet`, at least 2 rows (*check*), so both sides of J are `--sheet` and the no-seam rule at J holds |
| Proof | `E3-crop200-3440`: between the landing perforation and J the paper has exactly two tones and one line; no alternating rows anywhere. Lamp off: unchanged (the tint is a plane, not a shadow) |

## B7. DOM covers: poster levels only

| Rule | Spec |
|---|---|
| One mode | every cover, DOM and 3D, at every size, is `poster`: three flat levels (`--sheet`, `--top-shade`, `--ink`). `CoverPlate` defaults to it; the `screen` branch in `printedArtwork` is deleted. The line screen stays on the plate's shaded faces and `.scr-*` only |
| Resolution | threshold at the destination: draw the source into a canvas of exactly `size × dpr` px, then quantise. A painted cover is never scaled by CSS or `drawImage` |
| Small sizes | under 128 px destination, one majority pass (each pixel takes the commonest level of its 3 × 3 neighbours) so levels stay as masses |
| Sizes in use | 72u held head · 96 px listing · 240u / 264u heads · 288 px proof |
| Proof | Song of Maka at 240 px: the round holds flat tones and no horizontal lines; the DOM canvas and the 3D head's cover painted at the same px are byte-identical |

## B8. Role under the name, on the head panel

| Part | Spec |
|---|---|
| Where | printed on the name panel, directly under the name; print and twin identical (`PANEL.roleSize 20`, `PANEL.roleGap 16`). Twin: a `p` after the `h1` |
| Setting | `PROFILE.targetRole`, Plex Mono 500 caps, **20u**, tracking 0.08em, `--ink`, left at 44u (the name's left edge), cap top 16u under the name's baseline. No block, rule or jade |
| Centring | name + 16u + role is centred as one group in the 336u panel (the name rises about 18u). One focal block |
| Lip | the S0 lip's role row is removed (the role is typed once). `PROFILE.summary` starts at L0; the `01 PROJECTS` perforation stays at L8 |
| Result at V16 | role about 280u wide under the 600u name, at about y 650 (was 850) |

## B9. Mid-feed: print, then feed, on clean cuts

| Rule | Spec |
|---|---|
| Clean boundary | a row boundary of the stack that no Display or mono glyph crosses. Cover artwork and keylines may be cut. `tape.ts` returns the list with the stack, from the painter's own line boxes |
| Stepper | the tape only ever rests on clean boundaries. A jump of n rows costs n × 40 ms: hold first, then one jump. Total feed time, the single stepper and the DOM column (same n) are unchanged |
| Expected run, project head (first out → last out) | lip and floor rows one at a time (already on the grid) → cover foot, 2 rows → the title block, about 9 rows in one jump after a 360 ms hold → number row, 2 → top margin, 1. If moving `titleY` by ≤ 8u (print and twin together) puts a boundary between the two title lines, they arrive as two jumps |
| Name head | name + role arrive in one jump; the entry print-in uses the same rule |
| Carriage | crosses only during holds: one crossing per hold of ≥ 160 ms, two for ≥ 320 ms. At every jump it stands at a bridge end, outside the sheet's width (bridge 1520, sheet 1300). Parks right |
| Result | in every intermediate frame no glyph touches the bridge lip, and the carriage is over a clean lip or parked: each frame stands as a still |

## B10. Acceptance

**Chrome crops** (400 × 300, `capture-v4.cjs`). Each must be attributable
with the owner's name covered.

| Crop | Must be visible |
|---|---|
| `crop-E3-1` tabs | holes and tear perforation running into the tab block with no ink line; the stair contour with ≥ 3 corner notches; ≥ 5 numerals on the diagonal; dashed dividers; one jade tab |
| `crop-E3-2` cue at the crate | callout stub, leader and dot; the front sleeve's spine label at the new size, readable |
| `crop-E5c-1` top left | bail strip: ≥ 14 holes, tear line, cut edge with ≥ 2 notches; identity cell; jade place block with the record glyph and `SHEET 03 / 06 — TENCENT GAMES`; no bordered chip |
| `crop-E5c-2` lip, left edge | edge set, `OPEN THE SHEET` stub, `01 SUMMARY` perforation (passes today); at its top the bend shows flat paper, no ruled rows |
| `crop-E6-1` form 01 | passes today: edge set, form perforation with label, Display type. Unchanged |
| `crop-E6-2` sheet foot | passes today: three notched stubs, `END OF SHEET` perforation. Unchanged |
| `crop-E9-1` top left, offline | the same strip as `crop-E5c-1`; place block reads the summary's place text; no return cell; the `00 SUMMARY` perforation under it |
| `crop-E9-2` listing | passes today; covers in poster levels with the larger spine labels |
| Added: bail mid-stretch, x 1000–1400 of E3 | hole row, tear line, cut edge, ≥ 1 notched divider, nothing else |

**The three measurements for B3 and B5.**

| # | Measure | Pass |
|---|---|---|
| M1 (B3) | when OPEN completes, at V16 and 720: bounding boxes of the held head's cover and title; J's y; the `01 SUMMARY` label's y | cover (≥ 72u square) and whole title inside the viewport above J; J = 48 px + 96u ± 1 px; label y ≤ 0.35 × viewport height |
| M2 (B3) | at each of the 24 scroll steps: held-head height; visible share of the printed title; whether the held title is fully out | height ∈ {0, 24, 48, 72, 96}u; on every step either the printed title is ≥ half visible below the bail or the held title is fully out |
| M3 (B5) | in the fanned frame with sleeve 0 highlighted: for sleeves 1–5, band height at mid-width and right-strip width; label cap height; sleeve 5's top corners | V16: band ≥ 22 px, strip ≥ 12 px, all six `NN TITLE` labels unoccluded with caps ≥ 8 px. 720: band ≥ 12 px, strip ≥ 8 px, corners ≥ 16 px under the bail |

Owner decisions: none required. Next role: engineering builds B1–B9, then a
fresh independent review scores round 2. This document claims no QA result.

*End of amendment 02.*
