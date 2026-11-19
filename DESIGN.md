# DESIGN.md — FEED TABLE

Standing design system for Redesign v4. Replaces the "Editorial Cockpit" guide
in full. Written from `docs/redesign-v4/direction.md`, amendment 01 and the
code as built; where they differ this file states what is built. Units:
`u = min(100vh / 1080, 100vw / 1500)` CSS px (`--u`); world units are mm.
`px` means fixed CSS px.

## 1. The idea

- **Idea:** a record desk printing its work onto the page.
- **Mechanic:** pick a record; while it turns, the desk prints that project's
  sheet, which falls from the front of the desk, lands, and becomes the page
  you read.
- **320 px test:** still readable as a table, one bright sheet falling from it
  to the bottom of the frame, a jade disc and a jade lamp shade, and the name
  as a dark band on the sheet.
- **Never mistaken for:** a first-person room or cockpit, a terminal or boot
  screen, a glass or neon dashboard, a card-grid portfolio template, or a 3D
  toy beside an unrelated website.

## 2. The one-print rule

The plate (3D), the covers (canvas 2D) and the page (DOM) are one print run.

| One | Rule |
|---|---|
| Palette | the nine hexes of §3, byte-identical and unmanaged, in `app/globals.css`, `components/feed/scene/inks.ts` (shader), `components/print/covers.ts` and `components/feed/stage/tape.ts` (canvas). Change one, change all four |
| Screen | horizontal lines, period `round(4 × dpr)` device px, three weights (1, 2, 3 of 4), locked to the pixel grid: the same in the print shader, the cover painter and CSS `.scr-1/2/3` |
| Picture frame | every picture (cover, aperture, proof plate, static desk plate) sits in a 1.5 px ink keyline with four 10u corner ticks |
| Paper | every surface is flat `--bed` or `--sheet`; the 3D sheet and the DOM sheet are one strip, joined at J to ±1 px (§7) |
| Source of words | anything printed on the tape or a cover also exists as real DOM text (§10) |

## 3. Palette

Nine tokens. Nothing else exists, in CSS variables or shader constants.

| Token | Hex | Job |
|---|---|---|
| `--bed` | `#E9E5D6` | field, bail ground, sprocket holes and notches (show-through) |
| `--sheet` | `#FAF8F0` | the sheet (3D and DOM), lit faces, the lamp's light patch |
| `--row` | `#EEF2E6` | alternate-row tint (1.07:1 on sheet); the sheet's floor run |
| `--rule` | `#B9C2B4` | perforations, quiet rules; in 3D the "one tint down" fronts and the ground shadow |
| `--ink` | `#13251E` | type, outlines, solid parts |
| `--top` | `#C3D8C8` | desk top; shadow inside the light patch |
| `--top-shade` | `#9DB8A5` | cast shadow on the top, slab edges, bridge/plinth tops, tray interior, cover mid-tone |
| `--jade` | `#0E9F6E` | the one spot ink: platter, shade, current tab/nav, hover outline, head line |
| `--jade-deep` | `#0A6B4B` | shade end caps and underside; text links on the sheet |

**Banned:** any other hue (no grey, amber, red, project colours in chrome);
opacity or `rgba` tints; soft gradients; shadows; blur; grain; glow; glass.
Hard-stop CSS gradients are construction only (holes, dashes, the line
screen). `box-shadow` exists once, as the inset half of the focus ring.
**Full colour** appears only inside a project's artwork aperture (§9).
Forced-colors remaps the tokens to system colours; nothing else may.

## 4. Type

Two families from `next/font/google`: **Archivo** (variable `wdth`,
`--font-sans`) and **IBM Plex Mono** 400/500/600 (`--font-mono`).

| Role | Setting | Used for |
|---|---|---|
| Display | Archivo `wdth 62`, `wght 900`, caps (CSS), tracking −0.01em, line-height 0.86 | name, project and listing titles, page heads, list ordinals |
| Body / lead | Archivo `wdth 100`, 400, line-height 1.5; lead 500, 1.4 | summaries, prose, taglines |
| Label | Plex Mono 500, caps, tracking 0.08em | bail, form labels, cue, field names; tabs and stubs (tracking 0) |
| Data | Plex Mono 400, sentence case | field values, tools, dates, link text |

| Scale | Sizes |
|---|---|
| Display: 40u and up | name fitted to 600u (≈139u); head title fitted to 384u, cap 120u; 120u, 72u, 64u, 56u, 48u, 40u |
| Text: 20u and down | lead `clamp(14px, 20u, 20px)`; body `clamp(14px, 16u, 17px)`; label 13 px; tabs, stubs, bail, data 12 px; form labels 11 px |

- Nothing is set between 21u and 39u. A new size joins one scale or is cut.
- Display never sets prose: one or two lines, titles and ordinals only.
- Label type is fixed px; it does not scale with `u`.
- Titles are catalogue text; they wrap, never truncate. Nothing is screened,
  outlined, skewed or tracked out. No third family, no dot-matrix or terminal
  face.

## 5. The sheet and its furniture

Every view is **bed** (the field) plus **sheet** (continuous form paper):
760u standard (stage, project, about), 1120u wide (listing, summary). `--radius: 0`;
only holes, notches, dots and one cover's circle (§9) are round. Source: `components/print/`.

| Part | Construction |
|---|---|
| Cut edge | 1.5 px `--ink`, painted strip (not a border), both sides |
| Hole column | Ø10u `--bed` holes, 24u pitch, centred 14u in, no outline |
| Tear perforation | 1 px `--rule`, dash 6 / gap 4 px, centred 28u in; content starts 44u in |
| Form perforation | 1 px dashed `--rule` across the sheet, a Ø12u `--bed` half-round notch on each cut edge, label (`02 PROBLEM`, 11 px, an `h2`) on the line on a sheet knock-out |
| Index tabs | seven on the right cut edge, `00 DESK` + six records: 212u × 26u (min 212 × 22 px), 2u gap, 1.5 px ink, dashed left side. Current: jade fill. Hover, focus, scene highlight: ink fill, sheet text. Sticky at 72 px on documents; first tab at J + 8u on the stage; compact (20 px, 1 px gap, 11 px) when the lip is short |
| Stub (every button and action link) | 32 px high, 12 px label, 1.5 px ink on three sides, dashed left side with two Ø8 px `--bed` notches, 8 px inline-SVG icon. Hover: ink fill. Active: `rotate(-2deg)` about the perforation. Disabled: `--rule` |
| Keyline | 1.5 px ink outline, four 10u corner ticks outside it |
| Bail (header) | fixed, 48 px, `--bed`, 1.5 px ink bottom rule, 40 px insets. Left: name · role (hidden on the desk at rest), place marker, return stub. Right: four nav words 28 px apart; current is a 24 px jade block |
| Place marker | 1.5 px ink box, 26 px high: 16 px record glyph (turns with scroll) and `SHEET 03 / 06 — TITLE` |
| Margin callout | 4 px ink dot on the object, 1 px horizontal ink leader, a stub without notches. One at a time |
| Cursor | bed and plate: 21 px registration cross with a ring. Anything clickable: 18 px jade tear triangle, ink outline. Text: I-beam |
| Focus | `outline: 1.5px solid ink; offset 3px` plus inset 1.5 px ink (double-struck); a focused tab adds a 6 px ink triangle at its left |
| Selection / scrollbar | jade ground, ink text / 14 px, sheet track with `--bed` holes at 12 px pitch and an ink left edge, square ink thumb |

**Crop test.** Any 400 × 300 crop containing UI shows at least two of:
(a) cut edge + hole column + tear perforation; (b) a tab or stub with its
perforated side; (c) a form perforation with its label; (d) a keyline with
ticks; (e) a jade block with ink text. Otherwise it is not done.

## 6. The plate (3D)

**Camera, frozen:** yaw −33°, pitch 31°, vertical FOV 46°, roll 0
(`scene/camera.ts`). Only its position is solved, from the paper: the sheet's
last stretch faces the lens, spans 760u and ends at join J = 838u. The pose in
mm is identical at every viewport. No tween, drag, parallax or second camera.

**Four objects and nothing else** (all faces closed, no coplanar faces):

| Object | As built |
|---|---|
| Feed table | slab 1800 × 44 × 620, **top at Y 570**; two end supports on ink foot rails; supply box under the front; back panel and stretcher; **print bridge 1520 × 70 × 120 on the front edge**, overhanging it so the sheet drops straight; ink carriage, parks right |
| Lamp | ink base and post; jade half-cylinder shade 420 long, r 62, one 12 mm `--sheet` stripe, `--jade-deep` caps; ink chain and bead |
| Deck | plinth 450 × 54 × 360 on an ink base; Ø316 platter with jade mat and sheet notch; all-ink tonearm (pivot cap and headshell top knocked out in sheet). Record: Ø302 ink, jade ring, its cover as the label |
| Crate | 420 × 340 tray; six 315 mm sleeves on edge, leaning back 20°, 44 mm pitch, catalogue order front to back, mouths toward the deck; top edges take the cover's ground |

| Ink family | Prints | Used on |
|---|---|---|
| Flat | one hex, unaffected by shadow | ink parts, jade, lit faces (`--sheet`), fronts one tint down (`--rule`), slab edges, covers |
| Top | `--top`; `--top-shade` under a cast shadow | the desk top only |
| Light | `--sheet`; `--top` under a cast shadow or with the lamp off | the patch under the shade (545 × 250 mm) |
| Screen 1 / 2 / 3 | ink lines over `--sheet` | only faces in the table's own shade: supply-box front (1); far support's inner face, backs, back panel (2); undersides (3) |

| Rule | Binding statement |
|---|---|
| Never screened | tops, the sheet, lamp, deck, crate, sleeves, covers in 3D, the floor, anything that moves, any type. Flat masses first |
| Thin parts | under 16 mm in the visible direction is solid flat ink; no screened cylinder under Ø50 |
| Wedge | no edge of a screened face lies 1–12° from horizontal on screen (built: ≥ 12.5°). Yaw and FOV move together, which is why both are frozen |
| Outline | 1.5 px ink at silhouettes and part boundaries; 1 px at creases over 30°, dropped within 4 px of a silhouette. A hovered object's outline prints jade. The sheet draws its own cut edge and is never outlined |
| Lamp: printed light, no pool | the lamp emits nothing. The patch is unprinted paper, hard-edged, no outline: `--sheet` over `--top` = **1.45:1** by hex; accept 1.2–1.6 measured. No falloff, bloom or highlight on the desk |
| Lamp chain | pulled, the light plate stops printing: patch → `--top`, cast and ground shadows gone, shade → `--sheet` in outline. `sessionStorage['feed:lamp']`; lit on every first visit |
| Shadows | one key light, toward-light `normalize(−0.55, 0.75, 0.37)`; hard-edged and flat: `--top-shade` on the top, `--rule` on the floor. None on screened faces or on the sheet |
| Ultrawide (21:9, 32:9) | `u` is capped by height and the bed extends. Nothing is added, enlarged or repeated; the right field stays empty at rest |

## 7. The tape

One sheet, 1300 mm wide in the world, 760u at J. **Row = 24u = hole pitch =
one feed step**, so blank paper feeds invisibly and only print moves.

| Stretch | Rows | What it is |
|---|---|---|
| Head `H` | 14 (760 × 336u) | the straight fall, bridge lip to landing perforation; the headline surface |
| Floor `F` | 4 | blank; printed `--row`, thinning to nothing as the paper rolls up to J |
| Lip | L0–L7, then L8–L9 | real DOM from J down; L8 is the first form perforation |
| Slack | 1 | feed length `D = H + F + 10 + 1 = 29` rows |

| Part | Rule |
|---|---|
| Head panel | rest: `PROFILE.name`, Display, fitted to 600u, 44u in, centred, nothing else. Record: cover 264u in its keyline at (44u, 36u); `03 / 06` mono 20u and the title (two lines at most, fitted to 384u) from x 332u |
| The one tilted line | head type lies on the fall, about 18° off horizontal as built. Never counter-shear it; all DOM type stays level |
| Twin | the same panel in DOM, holding the page's only `h1`. Exactly one of print and twin is visible: the twin until the stage sets `data-print="live"`, then clipped (never removed); it returns on context loss |
| Lip | S0: `targetRole` label, `summary` as lead. Record: number · `category` · `date` · `status`; `ROLE role`; `tagline` as lead; the `OPEN THE SHEET` stub and `links[0]`. The forms continue down the same sheet |
| **Only feeding changes the hanging sheet** | no hover, preview or highlight alters it. It swaps unfed only when unseen (fall scrolled away, context lost) or under reduced motion |
| The join | no rule is drawn at J. The 3D strip repeats `.sheet-edge` exactly: 1.5 px edge, hole r 5u at 14u in on a 24u pitch (first centre half a pitch from J), 1 px tear line 28u in, dash 6/4 counted from J. **Those numbers also live in `SHEET_BODY` (`scene/shaders.ts`) and `uE`/`uH` (`feed-scene.ts`, `sheet-strip.ts`): change both sides or neither** |

## 8. States and motion

State is the URL plus scroll (`stage/url-state.ts`). One cue per state; every
return control is a stub that names where it goes. Escape is the same return.

| State | URL | The one cue | Return |
|---|---|---|---|
| S0 Rest | `/` | `PICK A RECORD` (callout at the crate) | none |
| S1 Crate | `/?view=crate` (+ `&record=`) | `CHOOSE A SLEEVE · 1–6` | `BACK TO DESK` |
| S2 Deck | `/?record=<slug>` | the `OPEN THE SHEET` stub | `BACK TO RECORDS` |
| S3 Project | `/projects/<slug>` (from the deck: same sheet, scrolled; direct: SSR, no canvas) | `SCROLL TO READ` | `BACK TO THE DESK` |
| S4 Listing | `/projects` | `SIX SHEETS — PICK ONE` | `BACK TO THE DESK` |
| S5 About | `/about` | `SCROLL TO READ` | `BACK TO THE DESK` |
| S6 Contact slip | overlay, any state | `TEAR OFF — ESC` | `TEAR OFF` |
| S7 Summary | `/summary`; `/` without WebGL | `SCROLL FOR THE SIX SHEETS` | `OPEN THE DESK` (absent offline) |

| Motion rule | Statement |
|---|---|
| Camera | never tweens; a view change is a print, not a move |
| What may move | only flat-ink parts: sleeves, disc, arm, carriage, platter, chain bead. Nothing screened moves |
| Paper | moves in whole rows, never eased: 40 ms per row for a feed (29 rows), 50 ms per row for the entry print-in, 24 steps over 600 ms to open or close the sheet |
| One stepper | one JS timer chain (`stage/stepper.ts`) sets the row, blits the 3D tape and moves the DOM column in the same task. No free-running CSS `steps()` across J |
| Vinyl road | fan: sleeves rise 10 + 12k mm; highlight lifts one to 150 mm (min 110) in 120 ms / 3 steps and prints it jade, with its proof plate in the right field. Disc out 200, over 300, drop 100, arm 300 ms. Platter 1.8 s per turn loaded, 6 s empty, printed at 12 fps |
| Entry | zero inputs. First paint is the complete flat page (SSR); a 4 px jade head line prints the plate from 96u down to J, then the name feeds out of the bridge. Repeat visit or direct S1/S2 load: 450 ms |
| Skip | any click, key, wheel or touch jumps a run to its end state. Runs never queue. `h1`, bail, tab and URL change at t = 0 |
| Reduced motion | every move is an instant swap; no head line, no carriage travel, platter still |

## 9. Covers and project pages

| Cover | Ground | Composition (`components/print/covers.ts`, one canvas-2D painter) |
|---|---|---|
| All six | — | square; inks `--sheet`, `--ink`, `--jade`, `--top`, `--top-shade` only. Top 14% is the spine band on `--sheet`: sheet number and `title` in mono, a jade disc at the right, 1.5 px ink rule under it. Title again in Display, broken as `visual.artTitle`. Artwork is the project PNG in three flat levels (sheet, top-shade, ink); the 1-of-4 line screen only on mid-tones at ≥ 240 px. No other words, numbers or symbols |
| 01 Song of Maka | sheet | artwork in a circle (Ø 62%) upper centre; title in two lines at the bottom with a sheet knock-out stroke |
| 02 Chu Yu Hong | ink | artwork in a vertical slit, the right 42%, behind a 1.5 px jade rule; title in sheet, one word per line at the left |
| 03 Tencent Games | ink | no artwork exists: type alone, split in two; first line sheet on ink, second line ink on a sheet block (lower 45%) |
| 04 NYU Welcome 2022 | top | artwork as a full-width band (38%) across the middle; one title line above at the left, one below at the right |
| 05 Shanghai Noir | ink | artwork fills the triangle above the bottom-left to top-right diagonal, edged by a 1.5 px jade rule; title in sheet, bottom right |
| 06 ProcGen Dungeon | sheet | artwork cut into eight square tiles, two rows of four, 3% gutters; title in two lines across the bottom |

- **Each page inherits its cover's composition** through `data-project` in `project-forms.css`: 01 circular ordinals and a round aperture; 02 right-hand slit registers; 03 equal type splits; 04 full-width bands; 05 stepped diagonal margins and a diagonal-cut aperture; 06 tiled cells. Same forms, same furniture; long prose always in body or lead type.
- **Full colour** appears once per project: the artwork aperture on form `01 SUMMARY`, in a keyline with ticks. Tencent Games has none and shows `skills[0]` in Display instead; no picture stands in. Covers in 3D (sleeves, record labels, the head panel) and the proof plate use the same painter in `poster` mode. Project colours never reach chrome.

## 10. Content rules

- Every public fact comes from `lib/projects/catalog.ts` or `lib/portfolio/profile.ts` and is rendered as DOM text, unmodified: never reworded, abbreviated, recalculated or invented. Only two presentational changes exist: caps by CSS, and `status` printing its hyphen as a space. Use `date`, not `visual.dateLabel`.
- No fact lives only in the canvas, a texture, a cover or a hover. Field names (`ROLE`, `LINK`, form labels) and cues are chrome, not facts.
- The only numerals that are not catalogue facts are sheet numbers `00`–`06` (`03 / 06`), form numbers and list ordinals. No decorative metrics, dates, coordinates, serials, versions or rulers.
- Never create, edit or refresh `content/portfolio-approvals.json`. A design change never needs a catalogue or profile change.

## 11. Never

- **Shape and surface:** rounded corners, pills or cards; drop shadows, glows, blur, glass, grain, soft gradients or opacity tints.
- **Colour:** a second hue, a grey, a dark theme, or project colours outside the artwork aperture.
- **Chrome:** floating HUD cards, tags or tooltips over the plate, bracket corners, a nav bar of pills, a modal that is not paper; terminal, boot, typewriter or prompt text; spinners, progress bars, percentages.
- **Camera and scene:** a free, orbiting, tweening or parallax camera; a second camera or a detail window; a fifth object or any decor; a hot lamp, an emitted light, a pool or falloff on the desk; a screen on a top, on the sheet or on anything that moves.
- **Scale:** enlarging, repeating or adding to the desk on ultrawide; type between 21u and 39u; Display type for prose; label type that scales with `u`.
- **Paper:** changing the hanging sheet on hover; eased or sub-row paper movement; a rule, shade band or seam at J; editing `.sheet-edge` without the shader.
