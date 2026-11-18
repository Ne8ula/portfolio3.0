# Redesign v4 — direction: FEED TABLE (build specification)

Author `portfolio-design`, 2026-11-18. Chosen direction: concept B revised
(`reviews/01-concept-attack.md`), treatment per `reviews/02-treatment-spike.md`.
Nothing here is built, captured or scored. Numbers marked *check* are
estimates the engineer verifies with a debug overlay; the constraints they
derive from are exact.

**Units.** `u = min(vh/1080, vw/1500)` CSS px, exposed as `--u`. Everything
in the stage (plate, sheet lip, display type) is in `u`; the bail (header)
and all label type are fixed px. World units are mm; X right, Y up, +Z
toward the viewer; desk footprint centred on the origin, floor at Y = 0.

## 1. The idea

- **Idea (9 words):** a record desk printing its work onto the page.
- **Mechanic:** pick a record; while it turns, the desk prints that
  project's sheet, which runs off the front of the desk, down to the floor
  and folds up into the page you read.
- **320 px test.** Still readable: (1) a table: slab top on two end
  supports; (2) one bright sheet falling from its front edge and widening
  to the bottom of the frame; (3) a jade disc on the top and a jade lamp
  shade; (4) the name as a dark band on the sheet. No stripe, ruler or
  label may be visible at 320 px.

## 2. Main frame (E3)

**Camera A** (the only full-plate camera): `PerspectiveCamera`, vertical FOV
22°, **yaw 0° exactly** (frontal), **pitch 36° down**, roll 0. Yaw 0 is
load-bearing: every X-parallel edge is exactly horizontal (no wedge
artefacts against the line screen) and the sheet's fold is a horizontal
line the DOM can meet. Do not add yaw; asymmetry comes from the objects.

Solve camera distance and height (pitch fixed) from two constraints:
desk-top front edge (X ±900, Y 680, Z 310) spans **900u, centred at 50% x,
at y = 396u**. Then the **fold line J** is the floor line that projects to
**y = 744u**; the 3D sheet ends there (expected Z ≈ +550, *check*).

| Element (V16, u = 1) | Position / size |
|---|---|
| Bail (header) | fixed, 0–48 px, full width, 40 px side insets |
| Plate bbox (desk, lamp, crate, deck) | x 510–1410; plate top ≈ 100u (lamp, sleeves), feet ground line ≈ 683u (*check*) |
| Record on platter | ≈ 150 × 88u ellipse (pitch 36° gives minor/major 0.59); label ≈ 59 × 35u |
| 3D sheet | leaves the gantry lip, falls over the front edge, lies on the floor to J; ≈ 725u wide at the desk, **760u at J** |
| DOM sheet lip | x centred, **760u wide**, y 744u → bottom (336u); its top edge is J |
| Name (`h1`, `PROFILE.name`) | on the lip, left-aligned at the 44u inner margin, top 40u below J; size ≈ 148u fitted so its width is 648u ± 8 |
| Role (`PROFILE.targetRole`) | 14u mono caps, 16u under the name |
| Cue | one line, 13 px mono caps, lip bottom-left, 28u above the viewport bottom |
| Index tabs | seven, attached to the lip's right edge from 24u below J (§3) |
| Nav | bail right: `PROJECTS  ABOUT  CONTACT  SUMMARY`, 13 px mono caps |
| Bail left | S0: `SHEET 00 — DESK` only (the name is the `h1` below); elsewhere name + role |

**Hierarchy.** Loudest: the plate with its bright sheet. Second: the name
(the only large ink mass in type). Third: jade (platter, lamp shade,
current tab). Quiet, in this order: tabs, cue, bail, sprocket holes. The
bed (field) carries nothing else.

**Scaling.** Plate, lip and name are all functions of `u`, so they cannot
collide at any size. 1280×720: u = 0.667; plate 600 px wide, lip 507 × 224,
name ≈ 99 px; label type stays 12–13 px. Document body type is
`clamp(14px, 16u, 17px)`.

**3440×1440.** u = 1.333: plate 1200 px, lip 1013 px, name ≈ 197 px. Bail
stays 48 px tall with 40 px insets and 13 px type. **3840×1080.** u = 1:
pixel-identical to V16 in the centre 1920 px; the bail's left and right
groups move out to the 40 px insets; the bed extends. Nothing is added,
enlarged or repeated at either width. The ground shadow tapers to nothing
inside x 1410 + 260u, so no edge ends in the frame.

## 3. The sheet

Two paper stocks, one ink, one jade. The **bed** is the field every view
sits on; the **sheet** is the brighter continuous form the desk prints and
every document page is made of.

| Token | Hex | Linear luminance | Use |
|---|---|---|---|
| `--bed` | `#E9E5D6` | 0.778 | field, bail ground, sprocket holes (show-through) |
| `--sheet` | `#FAF8F0` | 0.938 | the sheet, 3D and DOM; 1.19:1 on the bed |
| `--row` | `#EEF2E6` | 0.874 | alternate-row tint; **1.07:1** on the sheet |
| `--rule` | `#B9C2B4` | 0.522 | dashed perforations, quiet rules |
| `--ink` | `#13251E` | 0.016 | type, outlines, solid parts |

- **No wallpaper bars, no ruler.** Green-bar survives only as `--row`
  behind alternate rows of tabular data (listing rows, meta tables). No
  numerals appear as decoration except sheet numbers 00–06 (H6).
- **Edge construction (the signature).** From the outside in, both sides:
  1.5 px `--ink` cut edge; a column of **sprocket holes** Ø10u at 24u
  pitch, centred 14u in, filled `--bed`, no outline; a vertical **tear
  perforation** 28u in: 1 px `--rule`, dash 6 / gap 4; content starts 44u
  in. Radius 0 everywhere except holes and notches.
- **Form perforation.** Between forms: a horizontal 1 px `--rule` dashed
  line across the full sheet with a half-round `--bed` notch Ø12u biting
  each cut edge, and the form label (11 px mono caps, e.g. `02 PROBLEM`)
  sitting on the line at the left margin on a `--sheet` knock-out.
- **Index tabs.** Seven tear-off tabs protrude from the sheet's right cut
  edge: each 212u × 26u (min height 22 px), 2u apart, `--sheet` fill, 1.5
  px ink on top, right and bottom, and the tear perforation continuing
  down its left side. Text: `03 TENCENT GAMES`, 12 px mono caps; tab 00
  reads `00 DESK`. Current: `--jade` fill, ink text. They are `<a>`/
  `<button>` elements in a `<nav aria-label="Sheets">`, sticky at 72 px
  on document pages.
- **Fold J.** Where the 3D sheet meets the DOM sheet: a 1 px `--rule`
  solid line and, above it in the 3D strip, a 10 mm shade band
  (`#E6E9DC`). Sheet edges and hole columns are continuous across J to
  ±1 px (the strip's world width is solved from the DOM sheet's px width
  at each resize).
- **Widths.** Standard sheet 760u (stage lip, project, about). Wide
  carriage 1120u (listing, summary). Text measure never exceeds 68ch.

## 4. Objects

Four objects, nothing else. Sizes W × H × D in mm. **Ink family** per part:
`SCR t` screened at tone t (ink coverage) · `TINT` flat tint (hex in §5) ·
`JADE` spot · `INK` solid · `SHEET` paper with procedural edge marks ·
`COVER` palette texture · `LIGHT` paper knock-out. Rules from the spike,
binding on every part: anything thinner than 16 mm in its visible
direction is `INK` (never screened, never outline-only); no screened
cylinder under Ø50; no crease within 4 px of a silhouette (suppress the
crease line); no edge on a screened face between 1° and 12° from
horizontal on screen (yaw 0 makes X-edges exactly 0°; keep Z-edges long
and steep; no chamfers or radii in plan).

### 4.1 Feed table (the desk)

| Part | Size, position | Family |
|---|---|---|
| Top slab | 1800 × 44 × 620, top at Y 680, square corners | top face `TINT --top`; front and end faces `TINT --top-shade` |
| End supports ×2 | 80 × 636 × 560 at X ±860 (slab ends, floor to top) | front `SCR .30`; face toward +X `SCR .55`; toward −X `SCR .18`; back `SCR .45` |
| Foot rails ×2 | 130 × 36 × 700 under each support, proud 70 front and back | `INK` |
| Supply box (deep front apron) | 1640 × 220 × 240, Y 416–636, Z +40–+280 | front `SCR .45`; underside `SCR .72` |
| Back panel | 1640 × 420 × 18 at Z −271, Y 216–636 | both faces `SCR .45` |
| Back stretcher | 1640 × 60 × 40 at Y 120, Z −260 | `INK` |
| Top underside | — | `SCR .72` |
| Gantry (print bridge) | 1520 × 70 × 120, on the top at Z +170–+290 | top `TINT --top-shade`; front and ends `INK`; rail groove 1440 × 10 on top `INK` |
| Carriage (print head) | 110 × 46 × 150 riding the gantry; parks at X −600 | `INK` with one 60 × 12 `--sheet` stripe on top |
| Sheet strip | one extruded YZ profile: out from under the gantry lip at (Y 686, Z 290) → over the front edge on a 30 radius → straight, leaning forward, to (90, 380) → 90 radius → flat on the floor (Y 1) to J + 40. World width W solved so it projects to 760u at J (expected ≈ 1450; must stay ≤ 1560) | `SHEET`; fold band `#E6E9DC` at the floor radius; 1.5 px ink on both long edges only |

Read in silhouette: Π-shaped table, a low bridge along the front of the
top, and the sheet falling from under it. Knee gaps of ≈ 95 mm stay open on
each side of the sheet, showing the supply box, back panel and floor, so
the desk reads freestanding. All faces above are closed and modelled even
where camera A cannot see them (ends, back, underside).

### 4.2 Lamp (new object; no part of the baseline lamp is reused)

| Part | Size, position | Family |
|---|---|---|
| Base block | 150 × 50 × 110 at X 690, Z −220, on the top | `INK` |
| Post | 24 × 290 × 24, at the base's right end (X 745) | `INK` |
| Shade | half-cylinder trough, axis along X, length 420, radius 62, cantilevered left from the post top (X 325–745, axis Y 960), open side down | `JADE`; end caps `--jade-deep`; one 12 mm `--sheet` highlight stripe along the upper front |
| Pull chain | 5 × 110 × 5 from the shade's left end, bead Ø18 | `INK` |
| Light | decal 1 mm above the top, 560 × 250 under the shade (X 255–815, Z −300–−50) | `LIGHT` |

**Light without a pool (H3).** The lamp emits nothing. Its light is the
`LIGHT` decal: the top tint is simply not printed there, so the patch is
bare `--sheet` with a hard edge and no outline. A = 0.938, B = `--top`
0.649: **A:B = 1.45:1 by construction** (accept 1.2–1.6 measured). The
top is never screened, so no ink line can depress the median. Object
shadows on the top are a second flat tint (`--top-shade`, hard-edged,
from the thresholded shadow map); inside the patch a shadow prints
`--top`. Chain pulled: the decal is removed and the shade prints as
outline only on `--bed`.

### 4.3 Deck

| Part | Size, position | Family |
|---|---|---|
| Plinth | 450 × 54 × 360, X −255–+195, Z −270–+90, on an inset 430 × 8 × 340 base | top `TINT --top-shade`; front `SCR .45`; +X side `SCR .55`; base `INK` |
| Platter and mat | Ø316 × 14, centre X −70, Z −90 | side `INK`; mat (top) `JADE` with one 8 × 44 radial `--sheet` notch |
| Record (when loaded) | Ø302 × 3; label Ø118; spindle Ø8 | disc `INK`; label `JADE` with a 6 × 30 `--sheet` notch; spindle `INK` |
| Tonearm | pivot Ø40 × 46 at X 140, Z −220; arm 9 × 9 × 235; headshell 26 × 8 × 44; counterweight Ø38 × 46 | all `INK` |

At rest the platter is empty and the jade mat is the exposed disc
(≈ 150 × 88u); loaded, it is a black record with a jade label and a
5 mm jade rim. The arm parks pointing +Z, plays 24° inward.

### 4.4 Crate and six sleeves

| Part | Size, position | Family |
|---|---|---|
| Tray | 420 × 340 footprint, X −820–−400, Z −280–+60; walls 12 thick; back wall 250 high, front 120, sides sloping between | outer front `SCR .30`; outer +X side `SCR .55`; inner faces `TINT --top-shade`; wall top rims and 16 base `INK` |
| Sleeves ×6 | 315 × 315 × 5, on edge, cover facing +Z, leaning back 20°, 46 pitch in Z, sleeve 01 in front | front `COVER` (§11); back `--sheet`; edges outline only |

Catalogue order front to back. Each cover's top 14% is its spine band
(§11), which is what the fan exposes for sleeves 02–06.

**Camera B (detail plate).** FOV 22°, yaw 0°, pitch 52°; frames X −850 to
+230 across 960u, rendered into a window 1040u × 560u at stage x-centre,
y 104u–664u, over camera A's frame. Used only for crate browsing.

## 5. Treatment and palette

Base look: the spike's **hybrid** (line screen plus thin outline), changed
from "screen everything" to **flat masses first, screen only for shade**.

| Token | Hex | Lin. lum. | Use |
|---|---|---|---|
| `--top` | `#C3D8C8` | 0.649 | desk top; shadow inside the light patch |
| `--top-shade` | `#9DB8A5` | 0.441 | shadows on the top, gantry and plinth tops, tray interior |
| `--jade` | `#0E9F6E` | 0.260 | spot ink (hue ≈ 158°); ink text on it is 4.7:1 |
| `--jade-deep` | `#0A6B4B` | 0.111 | shade end caps; text links on the sheet (6.1:1) |

Plus the five tokens in §3. These nine are the whole palette, in shader
constants and CSS variables alike. No amber, vermilion, grey or opacity
tints. Full-colour pixels exist only inside the artwork aperture (§11).

- **Screen.** Horizontal lines only, period `P = round(4 × dpr)` device px,
  locked to the canvas pixel grid, backing store = device pixels. Ink
  lines over opaque `--sheet` (objects knock out whatever is behind).
  Three line weights only, 1, 2 and 3 px of 4 (coverage .25 / .50 / .75):
  §4's nominal tones snap .18 and .30 → 1 px, .45 and .55 → 2 px, .72 →
  3 px. Tones are authored per face, not computed from the light; a cast
  shadow on a screened face adds one weight.
- **Screened:** support faces, supply box, back panel, undersides, plinth
  and tray outer faces, ground shadow. **Never screened:** desk top,
  sheet, lamp, platter, record, tonearm, covers in 3D, the bed, any type.
- **Key light** (shadow map only): from upper left front, toward-light
  vector `normalize(−0.55, 0.75, 0.37)`. Shadows fall to +X and −Z, so
  none lands on the sheet.
- **Outline.** `--ink`, 1.5 CSS px at silhouettes and part-id boundaries,
  1 px at creases (normal break over 30°) within a part; crease lines
  within 4 px of a silhouette are dropped. Id/edge buffer supersampled ×2.
- **Ground shadow.** Screened, 2 px weight at the contact, falling to
  nothing over its last 120 mm by shortening and thinning lines (no dots,
  no 45° hatch). Baked or half-resolution.
- **One-print rule.** (1) The nine hexes are written unmanaged and
  identical in shader, canvas 2D and CSS. (2) One screen: the same 4 px
  horizontal period and three weights in the shader, in the cover painter
  and in CSS (`.scr-1/.scr-2/.scr-3`, `repeating-linear-gradient`,
  element-anchored). (3) Every picture (plate detail window, cover,
  artwork aperture, static plate) has the same 1.5 px ink keyline with
  four 10u corner ticks outside it. (4) DOM surfaces are flat `--bed` or
  `--sheet`; no shadows, gradients, blur, grain, glow or transparency.

## 6. Type

Two families, both from `next/font/google`.

| Family | Variable | Load | Fallback stack |
|---|---|---|---|
| Archivo (variable, `axes: ['wdth']`) | `--font-sans` | display, headings, body | `'Arial Narrow', Arial, 'Helvetica Neue', sans-serif` |
| IBM Plex Mono 400/500/600 | `--font-mono` | labels, data, cue, nav, tabs | `ui-monospace, 'Cascadia Mono', Consolas, monospace` |

If the width axis is unavailable at build, load `Archivo_Narrow` 700 for
display and static `Archivo` 400/600 for body; nothing else changes.
Removed: VT323, Cormorant Garamond, JetBrains Mono; no dot-matrix face.

| Role | Setting | Used for |
|---|---|---|
| Display | Archivo `wdth 62`, `wght 900`, caps, tracking −0.01em, line-height 0.86 | name, project titles, listing titles |
| Body | Archivo `wdth 100`, `wght 400`, line-height 1.5; lead paragraphs `wght 500` | summaries, about, lists |
| Label | Plex Mono 500, caps, tracking 0.08em | bail, tabs, stubs, form labels, cue, field names |
| Data | Plex Mono 400, sentence case | field values, tools, link text, dates |

**Two scales.** Display is 40u and up; everything else is 20u and down;
nothing is set between 21u and 39u.

| Viewport | Name | Project title | Listing title | Lead | Body | Label |
|---|---|---|---|---|---|---|
| 1280×720 | 99 | 48 | 27 | 14 | 14 | 12 |
| 1920×1080 | 148 | 72 | 40 | 20 | 16 | 13 |
| 3440×1440 | 197 | 96 | 53 | 20 | 17 | 13 |
| 3840×1080 | 148 | 72 | 40 | 20 | 16 | 13 |

Titles are the catalogue `title` as DOM text (the caps are CSS); they wrap
naturally, never truncate. System CJK fallback covers 楚雨虹 in body text.

## 7. State machine

State is derived from the URL plus scroll position; `record` and `view`
are query parameters on `/`. Labels in quotes are literal.

| State | URL | Cue (literal, one line) | Return control |
|---|---|---|---|
| S0 Rest | `/` | `PICK A RECORD FROM THE CRATE` | none |
| S1 Crate | `/?view=crate` (+ `&record=` if one is loaded) | `CHOOSE A SLEEVE — OR PRESS 1–6` | `BACK TO DESK` |
| S2 Deck, sheet head printed | `/?record=<slug>` | `OPEN THE SHEET` | `BACK TO RECORDS` |
| S3 Project page | `/projects/<slug>` | `SCROLL TO READ` | `BACK TO THE DESK` |
| S4 Listing | `/projects` | `SIX SHEETS — PICK ONE` | `BACK TO THE DESK` |
| S5 About | `/about` | `SCROLL TO READ` | `BACK TO THE DESK` |
| S6 Contact slip | unchanged (overlay in any state) | `TEAR OFF — ESC` | `TEAR OFF` |
| S7 Summary | `/summary`; also `/` when WebGL is unavailable | `SCROLL FOR THE SIX SHEETS` | `OPEN THE DESK` (hidden when WebGL is unavailable) |

| In state | Click crate | Hover / click a sleeve or its tab | Open stub | Scroll | Back control or Escape | Browser back |
|---|---|---|---|---|---|---|
| S0 | detail plate prints → S1 (push) | tabs 01–06: hover inverts the tab and reprints the crate jade; click plays that record in camera A → S2 (push) | — | native: the plate scrolls away and the sheet continues (compact listing form, contact form) | nothing | leaves the site |
| S1 | nothing | hover (pointer, wheel, ↑↓, tab focus): that sleeve lifts 150 mm and its tab inverts; click / Enter / digit: disc to platter, detail un-prints, sheet feeds → S2 (replace) | — | wheel steps the highlighted sleeve; the page does not move | detail un-prints → S0, or S2 if a record is loaded (replace) | → S0 |
| S2 | → S1 (replace), record stays loaded | another tab: records swap, head reprints (replace); tab 00: record returns to its sleeve, name sheet feeds → S0 | `OPEN THE SHEET` or Enter: push `/projects/<slug>`, stepped scroll until J is under the bail → S3 | native: reads down the same sheet; state and URL stay S2 | → S1 | → S0 (record returns, name sheet feeds) |
| S3 (opened from the deck) | — | tab: that sheet prints in place, the deck swaps unseen (push); `PREV` / `NEXT` stubs the same | — | native | `history.back()`: stepped scroll to top → S2 | → S2, scroll 0 |
| S3 (direct load) | — | tab / `PREV` / `NEXT`: route link | — | native | link to `/?record=<slug>` → loads straight into S2 | previous page |
| S4, S5, S7 | — | S4 row or any tab: link to `/projects/<slug>` | — | native | link to `/` (restores the last record from `sessionStorage['feed:last']` → S2, else S0) | previous page |
| S6 | — | — | — | slip scrolls if taller than the view | slip tears off; focus returns to `CONTACT` | closes nothing; normal |

- **Nav, every state.** `PROJECTS` → `/projects`; `ABOUT` → `/about`;
  `CONTACT` → S6; `SUMMARY` → `/summary`; the name → `/`. Each is one
  input from E3 and none needs the scene.
- **Direct loads.** `/?record=<slug>` → S2; `/?view=crate` → S1; an
  unknown slug → S0. `/projects/<slug>`, `/projects`, `/about`, `/summary`
  server-render the sheet with no canvas.
- **Input count.** Rest → crate (1) → sleeve (2): title, tagline, role,
  date and link are on screen. Open (3): full page. Via a tab: 1 and 2.
- **Skipping.** Any click or key during a transition jumps to its end
  state. Transitions never queue.
- **E10 restores exactly:** scroll 0, camera A, the same record on the
  platter and turning, arm on the record, that sheet's head on the lip,
  its tab current, URL `/?record=<slug>`.

## 8. Motion

Four rules keep the screen-locked pattern crisp (motion was not tested in
the spike): (1) **the camera never tweens**; a view change is a reprint,
two static frames split at a moving head line; (2) **only flat-ink parts
move** (sleeves, disc, arm, carriage, platter are `COVER`/`INK`/`JADE`),
so no moving surface slides through the lines; (3) **paper moves in
line-feeds**, 24u per step with CSS `steps()`, never eased; (4) the canvas
is `position: absolute` in the stage and **scrolls rigidly with the
document**, so its pattern travels with the plate.

| Move | Duration | What happens |
|---|---|---|
| Detail print / un-print (S0, S2 ↔ S1) | 450 ms | a 4 px `--jade` head line crosses the detail window top to bottom (un-print: bottom to top) in 24u steps; camera B's frame on one side, camera A's on the other |
| Sleeve highlight | 120 ms | sleeve rises 150 mm in its own plane |
| Disc to platter | 600 ms | out of the sleeve mouth 200, arc to the platter 300, drop 10 mm 100; the arm swings 24° in 300 during the un-print |
| Record return | 400 ms | exact reverse |
| Platter | 1.8 s per turn loaded; 6 s per turn empty | the notch shows it; rendered at 12 fps when nothing else moves |
| **Feed** (new head in S2; name sheet back in S0) | 1.2 s = 24 line-feeds of 50 ms | the carriage crosses the gantry once per four feeds; a form perforation, then the cover block (`COVER` texture on the strip), travel down the 3D sheet one feed at a time; the lip's rows emerge from under J (`translateY(−336u → 0)`, `steps(14)`, clipped at J) as the old form leaves by the bottom edge; the arm tracks 6° inward |
| Open / back to the desk | 600 ms | scroll in 24 steps |
| Contact slip | 300 ms in, 120 ms out | feeds down from under the bail in 12 steps; tears off 40u to the right |
| Route print-in (S3 direct, S4, S5, S7) | 400 ms | the head line reveals the sheet top to bottom; content is in the SSR HTML and visible without JS |
| Object hover | next frame | the part ids flip to `JADE`; the callout leader draws in 120 ms |
| Lamp chain | 120 ms | bead dips 12 mm; patch and shade change on the next frame |

- **Cover crossing J.** The 3D block and the DOM cover must agree to ±2
  px at J. If that cannot be held, the strip carries only the perforation
  and a plain ink block, and the fold band hides it for one feed as the
  DOM cover appears. Decide on real pixels, not in advance.
- The head line is 4 px `--jade`, as wide as what it prints, and appears
  only while printing. No idle wipe, re-ink, parallax or free drag.
- **Reduced motion:** every row above is an instant swap; platter and
  carriage are still; scrolls jump; no head line.

## 9. Entry (E1–E2)

Replaces the boot terminal, the `[ENTER THE ROOM]` prompt and the door/warp.

| Frame | Content |
|---|---|
| E1 first paint (SSR) | bed, bail, tabs, and the lip with name, role and cue already printed and usable; the plate box (x 510–1410u, y 96–700u) empty but for its four corner ticks; the jade head line parked on its top edge |
| E1 ready state | the same, with a 16u × 4 px ink carriage stepping along the parked line while the scene module, fonts and first frame load. No spinner, bar, percentage or words |
| E2 start → middle → end | the head line descends the plate box in 24u steps (1.6 s); the desk is printed above it and the box is blank below; at the end the platter starts, the carriage makes one pass and the sheet advances one feed (0.3 s) |

- **Zero inputs.** About 2 s after assets; under 5 s from first paint on
  the capture machine. Nav and tabs work throughout.
- **Skip:** any key, click or scroll completes it at once. A repeat visit
  in the session (`sessionStorage['feed:seen']`) gets a 450 ms print only.
- **Reduced motion:** S0 is static on the first rendered frame.
- **No WebGL:** `/` renders S7; the bail reads `SUMMARY SHEET — 3D VIEW
  OFFLINE`.
- Nothing types, blinks or prompts: no terminal text, cursor block,
  bracketed button, door or tunnel (H4).

## 10. Chrome crops

One idiom: **tear-off paper furniture**. Every 400 × 300 crop containing UI
must show at least two of these five constructions, or it is not done:
(a) cut edge + hole column + tear perforation; (b) a tab or stub with its
perforated side and notches; (c) a form perforation carrying its label;
(d) a keyline with four corner ticks; (e) a jade block with ink text.

| Component | Construction |
|---|---|
| Bail | fixed, 48 px, `--bed`, 1.5 px ink bottom rule, 40 px insets. Left: name (link to `/`) `·` role, label type. Then the **place marker**: a 1.5 px ink box, 26 px high, holding a 16 px record glyph (ink disc, jade label, sheet notch; rotates with scroll progress) and `SHEET 03 / 06 — TENCENT GAMES`. Then the return stub. Right: the four nav words, 28 px apart; the current one is a 24 px jade block, ink text |
| Stub (every button and action link) | 32 px high, 12 px label caps, 14 px side padding; `--sheet` fill; 1.5 px ink on top, right, bottom; left side is a dashed tear perforation with a Ø8 px half-round notch biting the border at each end. Arrows and crosses are inline SVG, 8 px, not font glyphs. Hover: ink fill, sheet text. Active: `rotate(−2deg)` about the perforation. Disabled: `--rule` border and text |
| Tab | §3. Hover: ink fill, sheet text. Current: jade fill, ink text |
| Margin callout (plate hover only) | 4 px ink dot on the object, a 1 px ink leader running exactly horizontally to the bed left of the plate, ending at x = 486u in a stub without notches: `CRATE — SIX RECORDS`, `DECK`, `LAMP — PULL THE CHAIN`, `SHEET — SCROLL`. One at a time. No floating card, no bracket corners |
| Cursor | bed and plate: 21 px registration cross with a Ø9 ring, 1.5 px ink. Anything clickable, 3D or DOM: 18 px solid jade tear triangle, 1.5 px ink outline, hotspot at the tip. SVG data URIs. Text keeps the I-beam |
| Focus | `outline: 1.5px solid var(--ink); outline-offset: 3px` plus `box-shadow: inset 0 0 0 1.5px var(--ink)` (double-struck); a focused tab also gets a 6 px ink triangle at its left |
| Selection | `::selection` jade ground, ink text |
| Scrollbar | 14 px; track `--sheet` with a 1.5 px ink left edge and Ø6 px `--bed` holes at 12 px pitch (radial-gradient); thumb `--ink`, square. Firefox: `scrollbar-color: var(--ink) var(--sheet)` |
| Ends and errors | last perforation of any sheet carries `END OF SHEET`; unknown route: a standard sheet reading `NO SUCH SHEET` with the tabs |

| Capture | A 400 × 300 crop contains |
|---|---|
| E3, lip right (x 1140–1540, y 760–1060) | the last letters of the name; the cut edge, hole column and tear perforation; tabs 00–06 with `00 DESK` in jade; bare bed beyond |
| E3, top left | bail rule; place marker `SHEET 00 — DESK` with its record glyph; one corner tick of the plate box; bed |
| E5c, lip left (x 580–980, y 744–1044) | fold J where the 3D sheet's edges and holes meet the DOM sheet's; the 240u cover plate in its keyline and ticks; `03 / 06` label; the start of the title |
| E5c, lip right | the title's end; three meta rows on `--row` tint; stubs `OPEN THE SHEET` and `PROJECT PAGE`; tabs with 03 in jade |
| E6 first screen, top | bail with name, place marker `SHEET 03 / 06 — TENCENT GAMES`, stub `BACK TO THE DESK`; the sheet's cut edge and holes running under the bail |
| E6 scrolled | a form perforation with notches and its label (`03 CONTRIBUTIONS`); numbered rows on alternating `--row`; hole column; sticky tabs |
| E9 top right | the static desk plate in keyline and ticks, label `PLATE — THE DESK`; contact stubs; the wide sheet's cut edge and holes |
| E9 table | 96u covers in keylines; sheet numbers; titles in display type; `--row` tint; a form perforation; tabs |

## 11. The six covers

**Shared grammar.** Square plate; inks `--sheet`, `--ink`, `--jade`,
`--top` only. Top 14% is the **spine band**: sheet number and the
catalogue `title` in label type at the left, a jade disc (Ø 9% of the
plate) at the right, 1.5 px ink rule under it. Below, the title again in
Display type, broken as `visual.artTitle`. Artwork regions are the
project's PNG reduced to luminance. `visual.bg` decides light or dark
ground as listed; `visual.accent`, `visual.text`, `dateLabel`, `roleLabel`
and `toolsLabel` are not used. No other words, numbers or symbols.

| # | Project | Ground | Composition (what differs) |
|---|---|---|---|
| 01 | Song of Maka | `--sheet` | artwork in a circle, Ø 62%, upper centre; title in two lines bottom left, 22% of plate height per line |
| 02 | Chu Yu Hong | `--ink` | artwork in a vertical slit, the right 26%, full height below the band; title in `--sheet`, one word per line, left; a 1.5 px jade rule between |
| 03 | Tencent Games | `--ink` | no artwork exists: the title alone, rotated 90°, two lines running bottom to top and bleeding off three edges, letterforms filled with the 2 px line screen in `--sheet` |
| 04 | NYU Welcome 2022 | `--top` | artwork as a full-bleed horizontal band, the middle 38%; `NYU` huge above it at the left, `WELCOME` below it at the right |
| 05 | Shanghai Noir | `--ink` | artwork fills the triangle above the diagonal from bottom left to top right, edged with a 1.5 px jade rule; title in `--sheet`, bottom right |
| 06 | ProcGen Dungeon | `--sheet` | artwork cut into a 4 × 4 grid of tiles with 3% gutters, tiles 2, 7, 12 and 13 left blank; title across the bottom in two lines |

**Production.** One canvas-2D painter, `paintCover(ctx, slug, px, mode)`,
no three.js, draws all six. `mode: 'screen'` (DOM): artwork as the 4 px
line screen in three weights, painted at the element's exact device-pixel
size after `document.fonts.ready`, never scaled by CSS. `mode: 'poster'`
(3D, 512 px `CanvasTexture`): artwork as three flat levels (`--sheet`,
`--top-shade`, `--ink`), because sleeves move. `<CoverPlate slug size>`
is a `<canvas role="img">` labelled with `cover.alt`, over an SSR
fallback of ground colour plus the spine band as real text.

**Full colour** appears once per project: on the project sheet's form 01
in a fixed aperture 672u × 378u (`object-fit: cover`, keyline and ticks),
directly under the head. Tencent Games has no aperture; nothing stands in
for it. Project colours never reach chrome.

## 12. Pages

| Page | Sheet | Content, in order (catalogue field names in code type) |
|---|---|---|
| Project head (the S2 lip and the top of S3: one component, 336u) | 760u | cover 240u left. Right: `03 / 06` label; `h1` `title` (Display, 56u on the lip, 72u when the head is not in the lip); one data row `category` · `date` · `status`; `ROLE` `role`; `tagline` as lead; stubs `OPEN THE SHEET` (S2 only) and `links[0].label` (external) |
| Project forms | 760u | `01 SUMMARY`: artwork aperture, then `summary`. `02 PROBLEM`: `problem`. `03 CONTRIBUTIONS`: numbered rows on alternating `--row`. `04 OUTCOMES`: rows. `05 TOOLS · SKILLS`: two data columns. `06 CONSTRAINTS · TEAM`: only the fields present. `07 LINKS`: one stub per link. Foot: `PREV` and `NEXT` stubs carrying those titles, the return stub, `END OF SHEET` |
| Listing (E7) | 1120u | head 96u: `PROJECTS` in Display 72u. Six rows of 132u: cover 108u, sheet number, `title` (Display 40u), `role`, `category` · `date` · `status`, `tagline`; alternating `--row`; the whole row is one link; hover turns its number block jade. 96 + 792 + 60 foot = 948u: one screen |
| About | 760u | `ABOUT` in Display 72u; `about[0]` as lead; `01`: the remaining `about` paragraphs; `02 CAPABILITIES`: four rows; `03 CONTACT`: the slip's stubs inline |
| Contact slip (S6) | 320 px | hole column on its left edge only. Rows: `EMAIL` with `email` as data text (mailto), one stub per `links[]` label, `RÉSUMÉ (PDF)` → `resumeUrl`, then `TEAR OFF` |
| Summary (E9) | 1120u, about 1200u tall | form 00: `name` (Display 120u), `targetRole`, `summary` as lead, `capabilities` joined with ` · `, the contact stubs; at the right the static desk plate. Form 01: the listing table with 96u covers and 112u rows. `END OF SHEET` |

- The home sheet below the S0 lip is the listing table at 760u (64u
  covers) and the contact stubs; same components.
- **Static desk plate.** Rendered once by the live scene at
  `/?still=400` and `/?still=800` (S0, camera A, canvas sized so the
  plate is natively 400 or 800 device px wide, DOM hidden), saved by the
  capture script to `public/v4/plate-desk-400.png` and `-800.png`, shown
  at a fixed 400 CSS px through `srcset`, never resampled, in a keyline
  with ticks and the label `PLATE — THE DESK`. It needs no WebGL to
  view, shows the whole desk to the floor with its shadow, and carries
  jade (platter, shade).
- Field labels (`ROLE`, `EMAIL`, form names) are chrome, not facts. Every
  fact is DOM text taken from the catalogue or profile unmodified, using
  `date`, never `visual.dateLabel`; `status` only replaces its hyphen
  with a space.

## 13. Removed

Boot terminal, typewriter and `[ENTER THE ROOM]`; door and warp; the
first-person camera and free-look; the room, bamboo wall and listening
room; AX-01, keyboard and ScreenDialog; tablet, coffee, tea, incense,
shaker, plant and all decor; the old lamp and its pool; glass and
transmission materials, micrographic decals, reflections, grain,
vignette, postprocessing; floating tags, wireframe hover, VinylInfoCard,
deck beam and in-scene card; the theme toggle (one theme); the
`ResponsiveStage` pan crop and the accessibility dialog (the
`prefers-reduced-motion` path stays); the `window.__cockpit*` bridge and
test hooks; Cormorant Garamond, JetBrains Mono, VT323; concept B's
wallpaper bars, ruler, dot-matrix lettering and idle re-ink.

## 14. Build split

One owner per file. `three` is imported only under
`components/feed/scene/`; `app/**` never imports it.

| Engineer | Owns | Deliverables, in order |
|---|---|---|
| **A — scene** (sole owner of the render file) | `components/feed/scene/**`: `feed-scene.ts` (renderer, cameras A and B, print pass, reprint compositor, on-demand loop), `desk.ts`, `lamp.ts`, `deck.ts`, `crate.ts`, `sheet-strip.ts` | A1 the S0 still at V16, V21, V32 and 320 px. A2 the vinyl sequence and detail plate. A3 sheet feed, entry print, `?still` |
| **B — print system and documents** | `app/globals.css`, `app/layout.tsx`, `components/print/**` (Sheet, Bail, Tabs, Stub, FormPerf, CoverPlate, `covers.ts`, ContactSlip, ProjectSheet, ListingTable, SummarySheet), `app/projects/**`, `app/about/**`, `app/summary/**`, `app/not-found.tsx`, `app/_components/**`, `lib/site/**`, sitemap and JSON routes | B1 tokens, fonts, edge construction, Bail, Tabs, Stub and the six covers. B2 project page, listing, about, slip. B3 summary with the static plate |
| **C — stage and handoff** | `app/page.tsx`, `components/feed/contract.ts`, `components/feed/stage/**` (`feed-stage.tsx`: WebGL probe, canvas mount, URL and history, state machine, entry, feed timing between scene and lip, callouts, cursor, keys) | C0 `contract.ts`, first, then frozen. C1 the stage shell: lip, name, tabs and bail over A's still (E3). C2 S0–S3 with history and E10. C3 entry, feed sync, fallback to SummarySheet |

**Interfaces.**

- `contract.ts` (C): `FeedState = { view: 'desk' | 'crate'; record: number | null }`
  (index in catalogue order); `SceneEvent = { type: 'ready' } | { type: 'busy'; busy: boolean } | { type: 'hover' | 'pick'; target: 'crate' | 'sleeve' | 'deck' | 'lamp' | 'sheet' | null; index?: number }`;
  `Anchors = { foldY: number; sheetLeft: number; sheetRight: number; objects: Record<string, { x: number; y: number }> }` in CSS px.
- A exports `createFeedScene(canvas, { paintCover, onEvent, reducedMotion })`
  returning `{ setState(state, { instant }), setHover(target, index), feed(steps), printIn(), resize(sheetWidthPx), anchors(), dispose() }`.
  The scene never reads the URL or touches DOM outside its canvas.
- B exports `paintCover`, `<CoverPlate slug size>`,
  `<ProjectSheet project mode="lip" | "page">`, `<ListingTable compact>`,
  `<SummarySheet>`, `<Bail place returnTo>`, `<Tabs current onPick>`.
- CSS variables: `--u` (B defines), `--fold-y` (C sets from `anchors()`),
  the nine colour tokens, `--font-sans`, `--font-mono`.
- URL contract: §7. C verifies that native `history.pushState` to
  `/projects/<slug>` and back keeps the home tree mounted in Next 16; if
  it does not, S3-from-deck uses `/?record=<slug>&open=1` and the
  canonical link points at `/projects/<slug>`.

**Order.** C0 → (A1 ∥ B1 ∥ C1) → capture E3 and the 320 px test, fix
before going on → (B2 ∥ A2 ∥ C2) → (A3 ∥ B3 ∥ C3) → capture the full set.

**Reuse.** Move the print pass out of `app/v4-spike/spike-scene.ts`
(do not rewrite it). Import `components/cockpit/vinyl-motion.ts` as it
is. From `vinyl-crate.ts` and `turntable.ts` port only the sequencing
(sleeve clear → lateral flight → settle → arm; the play / eject / busy /
index contract) and rebuild every mesh: their geometry, frosted
materials, decals and test hooks do not carry over. The WebGL probe in
`cockpit-entry.tsx` is copied into `feed-stage.tsx`.

**Fourth assignment (after the full capture): delete and trim.** Grep for
importers before each deletion. Goes: `e2e/**`; `tests/unit/**` except
the phase-runner and agent-handoff tests; `app/**/layout-contract.ts`;
`app/responsive-preview/**`; `app/v4-spike/**`; `components/cockpit/**`
(after `vinyl-motion.ts` moves to `components/feed/scene/`);
`components/responsive/**`; `lib/responsive/**`; `lib/content/**`;
`lib/random/**` if unused; `scripts/validate-contracts.ts`,
`scripts/e2e-policy.ts`, `scripts/run-e2e.*`, `scripts/perf/**`,
`scripts/capture-baselines.ts`; `tsconfig.contracts.json`; package
scripts `typecheck:contracts`, `validate:contracts`, `test:unit`,
`test:e2e`; dependencies `@pmndrs/vanilla`, `postprocessing`,
`three-mesh-bvh` once unimported; `public/micrographics/**`,
`public/assets/succulent-*`. CI becomes `npm ci`, `npm run lint`,
`npm run build`. Stays untouched: `lib/projects/catalog.ts`,
`lib/portfolio/profile.ts`, `lib/shared/core.ts`,
`content/portfolio-approvals.json`, `scripts/record-approvals.ts`,
`scripts/phase-runner/**`, `scripts/agent-handoff.mjs`, the Phase 8A
trees and evidence, and whatever the v4 capture script imports.

## 15. Acceptance checklist

Builders check these before asking for a review; only the reviewer scores.

| Axis | A capture must show, to earn 9 |
|---|---|
| 1 Impact | E3: one table with one sheet running from it to the bottom edge, name and role on that sheet, nothing else on the bed. E3 at 320 px passes §1. E1–E2: the plate is printed by a head line, then the desk feeds its sheet. V21 and V32 match §2 |
| 2 UI flow | one cue per state as in §7; E4 shows jade reprint, callout and the tear cursor; L1 is crate, sleeve, Open, each with a visible change; bail place marker and jade tab in every capture; a literal return stub in every non-home state; `PROJECTS` and `CONTACT` one input from E3; E10 as §7 |
| 3 UI uniqueness | every UI crop passes the two-of-five test in §10, including E9; no top-nav bar with pills, rounded card, floating tag, glass panel, bracket corner or terminal text anywhere |
| 4 Interaction | ordered frames show four different physical responses: detail plate printing (E5a), sleeve up and disc crossing (E5b), record turning with the sheet fed down the desk into the lip (E5c), the view travelling down the same sheet (E5d); entry is the same print; the lamp chain changes the printed light |
| 5 Projects | E7: six covers, titles, roles, one line each on one screen. Six different compositions. The same cover and title in E5c and on E6's first screen, with role, date, tagline and the link stub. `PREV` / `NEXT` at the foot. Each page has its artwork aperture (Tencent: none) |
| 6 Aesthetics | nine hexes only; jade on platter, shade, current tab; line screen plus outline with flat tops; shadows to the right, nothing clipped; display against label with nothing between; no wedge, ribbing or double line in the E3 100% crop; row tint at 1.07:1 |
| 7 Consistency | one contact sheet: every view is bed plus sheet with the same edge, tabs, stubs, keylines and two families; DOM hexes equal shader hexes; a direct-loaded project page and the summary sit beside E5d without a tier change; bail insets identical at V16, V21, V32 |

| Cap | How the design avoids it |
|---|---|
| H1 | the sequence is the main road; A2 and C2 are captured in a browser before the documents are polished; every sleeve ends on its own slug (index = catalogue order in `contract.ts`) |
| H2 | camera A never changes scale or crops in E3 and E5c: the project head prints in the lip, which is already there; the desk has closed ends, back, underside, feet and a tapered ground shadow; ultrawide adds bed only; E9's plate is the whole desk, natively rendered |
| H3 | new lamp; light is a paper knock-out on a flat tint: 1.45:1 by hex, measured in L2; the top carries no screen |
| H4 | camera (frontal elevated, not first-person), object set (four, new desk), entry (print, no boot or door), chrome (bail, tabs, stubs), material and type (print pass, Archivo and Plex Mono) all change |
| H5 | the summary is a wide sheet with the same edge, tabs, stubs, covers and a desk plate |
| H6 | no ruler or decorative numerals; sheet numbers 00–06 only; all text from the two files; L3 empty |
| H7 | jade is on the platter and shade (E3), the current tab and place glyph (E6), the plate, tab and cover discs (E9) |

Reviewer's required changes are answered in: impact §1–2; flow §7;
chrome §10; interaction §8; projects §11–12; aesthetics §5; consistency
§5 one-print rule and §12 static plate.

**Open risks to settle on real pixels:** the fold J (3D sheet meeting the
DOM sheet, and the cover crossing it); whether a frontal yaw-0 plate has
enough depth, or reads as a diagram.

Next role: `portfolio-engineer` ×3 per §14, then a fresh
`portfolio-reviewer` on real captures.
