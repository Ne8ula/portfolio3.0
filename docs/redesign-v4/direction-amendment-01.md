# Redesign v4 — direction amendment 01: the turned frame (interaction stage)

Author `portfolio-design`, 2026-11-18. Amends `direction.md` for the frame in
`captures/stage1b/v1-home-*.jpg`. Anything not named in §A8 stays binding.
Nothing here is built or scored. `px@V16` = capture pixels at 1920×1080
(u = 1; stage-u = px − 210). *check* = engineer verifies and reports the value.

## A0. Frame constants and the feed grid

| Constant | Value |
|---|---|
| Camera | yaw −33°, pitch 31°, vertical FOV 46°: **frozen**. Only its position is re-solved (§A6). Never tweens |
| Second camera, detail window, reprint compositor | **not built** (§A2) |
| Row | 24u. Feed step = one row = the sprocket-hole pitch, so blank paper feeding is invisible; only print moves |
| `H` head panel | 14 rows (336u) × 760u: the straight fall, bridge lip to landing perforation |
| `F` floor run | landing perforation to join J: target 4 rows, accept 5; always a whole number of rows; blank |
| `L` lip | 10 rows (240u) + slack to the viewport bottom; J at 834–840u |
| Tape, top to bottom | `[head H][perf][floor F][lip L][1 slack row]`: one record's visible sheet. Feed length `D = H + F + L + 1` rows (30 at F = 5) |

Rules: (1) **the hanging sheet changes only by feeding**; no hover, preview
or highlight ever alters it. (2) Every moving line of type sits on the row
grid, so no row is ever cut by J at a step. (3) One JS stepper per feed sets
the row index, blits the 3D tape and moves the DOM column in the same frame;
no free-running CSS `steps()` on either side of the join.

## A1. What the sheet prints, per state

The head panel is the headline surface. It exists twice with **one layout**
(760 × 336u): the **print** (canvas the stage paints, passed as
`options.printed`) and the **twin** (real DOM, containing the `h1`), and
exactly one is visible at a time.

| Panel | Layout in the 760 × 336u box (same numbers for print and twin) |
|---|---|
| Name (S0, S1 with no record) | `PROFILE.name`, Display caps, fitted width **600u** (was 648u), left at 44u, vertically centred. Nothing else |
| Project (S2, S1 with a record) | cover 264u square at x 44u, y 36u (`paintCover(ctx, slug, px, 'poster')`; twin: `CoverPlate mode="poster"`). Right column x 332–716u (384u): `03 / 06` mono 20u at y 36u; `title` in Display caps from y 76u, at most two lines broken at the space nearest the middle, fitted so the longer line is 384u, size capped at 120u. No meta on the panel |

- **Twin.** A stage-owned block positioned absolutely with its bottom edge
  `F` rows above J (no layout effect on the lip). Its heading is the page's
  only `h1` (name in S0/S1, `title` in S2). Under
  `[data-print="live"]` on the stage root it is clipped to nothing (not
  `display:none`, not `aria-hidden`); the canvas is `aria-hidden`. Without
  the attribute (SSR, no JS, before ready, context lost) the twin is the
  visible flat sheet top. The stage sets `live` only after the scene has
  drawn a frame with the same panel uploaded.
- **Visible real text in every live state:** bail place marker
  (`SHEET 00 — DESK` / `SHEET 03 / 06 — TITLE`), the tab, and the lip rows.
  No fact exists only in the canvas.

**Lip contents** (rows L0–L9 from J; label type fixed 12 px mono caps; lead
`clamp(14px, 20u, 20px)` on the 24u row):

| Row | S0 lip | S2 lip (`ProjectSheet mode="lip"`, cut down) |
|---|---|---|
| L0 | `PROFILE.targetRole` | `03 / 06` · `category` · `date` · `status` |
| L1 | `PROFILE.summary` as lead, L1–L6 (5 lines at V16) | `ROLE` `role` |
| L2–L3 | lead | `tagline` as lead, at most two rows |
| L4 | lead | blank |
| L5–L6 | lead | stubs: `OPEN THE SHEET`, then `links[0].label` if present |
| L7 | blank | blank |
| L8 | `FormPerf` `01 PROJECTS` | `FormPerf` `01 SUMMARY` |
| L9 | first listing row peeks | summary form peeks |

- Lip height is 240u in both states; the S2 lip has no cover and no visible
  title, so nothing overflows. The 336u head (cover 240u, title 72u) remains
  only on `mode="page"` for direct `/projects/<slug>` loads.
- `mode="lip"` now renders the lip rows **followed by all forms**: the
  project page continues down the same sheet below the lip (§A4).
- S1 never changes the panel or the lip: browsing does not touch paper.

## A2. Crate browsing (S1): one camera, a fan and a proof plate

**Decision: no detail window.** From this camera a lifted sleeve shows at
most its top third, cover type is about 6 px, and there is under 80u of
headroom below the bail, so no in-crate move makes a whole cover legible. A
second window would cost a second sheet and a compositor to show the crate
larger. Instead: the sleeve moves in the crate (the physical response), and
the cover is pulled as a **proof plate** in the empty right field (print
furniture, real DOM, native pixels, no skew).

| Part | Behaviour |
|---|---|
| Enter S1 | click the crate (or its DOM button). **Fan:** sleeve k (0 front … 5 back) rises `10 + 12k` mm in its own plane, 120 ms each in 3 steps, staggered 30 ms back to front (270 ms). Top edges keep their cover ground colour |
| Highlight | pointer over a sleeve, hover/focus on a tab, ↑ ↓, or a wheel step (the page does not move). That sleeve rises to **150 mm** absolute in 120 ms / 3 steps; its outline and top edge print `JADE`; the previous one drops to its fan height. Entering S1 highlights the loaded record, else 01 |
| Lift cap | the lifted sleeve's top stays ≥ 72u at V16 and ≥ 12 px below the bail at 1280×720; reduce 150 mm to fit, not below 110 (*check*) |
| Tabs | `highlighted` = that index (ink fill); `onHover` drives the same highlight; `current` stays the loaded record or DESK |
| Proof plate | DOM, right field, shown whenever a sleeve is highlighted, swapped on the next frame (no fade). Left edge = sheet right edge (`anchors().sheetRight`), top 168u: label `SLEEVE 03 / 06` (12 px mono); `Keyline` with ticks around `CoverPlate size=288 mode="poster"`; then `title` in Display 40u (two lines max, 288u measure) and `category` · `date` (12 px mono). The whole plate is one `<a href="/?record=<slug>">`; click plays it. Hidden below 901 px width (tabs suffice) |
| Pick | click a sleeve, the plate or a tab, Enter, or digit 1–6 → §A3 → S2 (replace) |
| Leave | `BACK TO DESK` or Escape: fan lowers in 120 ms, plate removed → S0, or S2 if a record is loaded |
| Cue | callout left of the crate with its leader, one line, never wraps: S0 `PICK A RECORD`; S1 `CHOOSE A SLEEVE · 1–6`. In S2 the cue is the `OPEN THE SHEET` stub and the callout is absent |

- **Outside S1** (S0, S2) a tab hover/focus lifts that one sleeve and shows
  its proof plate without the fan; both clear on leave. This is the E4
  response for the tabs.
- **Six identifiable:** all six by name on the tabs at all times, by ground
  colour on the fanned top edges, and each by its full cover the moment it
  is highlighted. All six covers side by side remains the listing's job.
- No leader joins plate and sleeve (it would cross the lamp); simultaneity,
  the jade sleeve and the inverted tab make the link.
- Reduced motion: fan and lift are instant.

## A3. Record to deck, and the feed

**Objects.** The sleeve mouth faces the deck (+X).

| Move | Time | What happens |
|---|---|---|
| Disc out | 0–200 ms | slides out of the sleeve's +X edge in the sleeve's plane (never upward: no headroom); `INK` disc, `JADE` label |
| Disc over | 200–500 ms | tips flat while arcing over the tray's +X wall to above the spindle; its highest point stays below the lamp shade's underside |
| Drop | 500–600 ms | 10 mm onto the platter; the jade mat becomes the 5 mm jade rim |
| Arm | 600–900 ms | swings 24° in; platter runs at 1.8 s per turn from 600 ms (6 s per turn when empty) |
| Return (to S0, or the old disc on a swap) | 0–400 ms | arm out in 150 ms, then the exact reverse. On a swap the new disc flies 300–900 ms and the arm lands 900–1200 ms |

**Feed.** `D` steps of 40 ms (1.2 s at F = 5), started at t = 0 with the
disc. Before stepping, the stage paints one **stack** canvas, top to bottom:
new tape (`head, perf, floor, lip rows, slack`) above the old tape's
`head, perf, floor`. At step i the 3D sheet shows the `H + F` rows starting
at stack row `D − i`; the scene only re-uploads the texture.

| Steps (F = 5) | At the bridge and on the fall | Across J, in the DOM lip |
|---|---|---|
| 1–11 | the slack row, then the new lip rows emerge, last row first (small type); the old head travels down the fall | old lip rows step down toward the viewport bottom |
| 12–16 | blank floor rows and the landing perforation emerge; the old head is off the fall by step 14 | the old head crosses J during steps 6–19 |
| 17–30 | the new head prints, bottom of the cover first, top of the title last; the disc has landed (640 ms), so the head prints while the record turns | new lip rows cross J during steps 20–30; the old head leaves the viewport by step 30 |

- **Carriage:** one crossing of the bridge per four steps, alternating,
  for the whole feed; parks at the right end at the last step.
- **DOM side: one column, one transform.** Inside the lip (clipped at J)
  the stage mounts `[new lip rows][slack row][old head as a flat <canvas>,
  aria-hidden, blitted from the stack][F blank rows][old lip and old page]`
  and moves it `translateY(−D rows → 0)` one row per step from the same
  stepper. At the last step the column is replaced by the final DOM in the
  same position. The `h1`, bail, tab and URL change at t = 0, so assistive
  technology never waits for the animation.
- **Agreement at J:** 3D and DOM are the same stack at the same row index;
  tolerance ±1 px at J on every step, checked on steps 6, 12 and 24.
- **Lip rows on the 3D tape** are painted with `fillText` at their DOM x and
  row (mono rows, lead, stub outlines with labels). Fallback if this cannot
  be made to agree in the time available: leave those rows blank on the 3D
  tape and let the DOM rows emerge from J; the head panels are not optional.
- The new page body is abbreviated to the one slack row; forms mount with
  the final DOM.
- **Out of view:** if the fall is scrolled out of the viewport when a
  record is picked, everything swaps instantly with no feed.
- **Skip** (§7 unchanged): any click, key or wheel during a feed jumps
  disc, arm, tape and column to the end state. **Reduced motion:** instant
  swap; no carriage travel; platter still.

## A4. Opening the sheet (S2 → S3) and coming back (E10)

The sheet is the road: the DOM sheet runs unbroken from J through the lip
rows into the forms. Opening is only a scripted scroll plus a URL change.

| Item | Behaviour |
|---|---|
| `OPEN THE SHEET`, or Enter in S2 | push `/projects/<slug>` (§14 fallback `&open=1` unchanged); scroll in 24 steps over 600 ms until J sits at the bail's bottom edge |
| What scrolls | the canvas (absolute in the stage, rigid with the document), cue callout, sheet and forms. The desk leaves by the top; the last thing to pass under the bail is the roll |
| What stays pinned | the bail (place marker `SHEET 03 / 06 — TITLE`, return stub `BACK TO THE DESK`) and the tabs, sticky at 72 px. Nothing else |
| Title in S3 from the deck | the bail's place marker is the running title; the first screen is the lip rows, then `01 SUMMARY` with its aperture. The twin stays clipped (no layout jump) |
| Scene while away | render loop paused once the canvas is out of view; record, arm and tape state kept |
| Native scroll in S2 | reads down the same sheet without `OPEN`; state and URL stay S2 |
| `BACK TO THE DESK`, Escape, browser back | `history.back()`; scroll to 0 in 24 steps over 600 ms |
| **E10 restores exactly** | scroll 0; the same record on the platter and turning; arm on the record; that project's head on the fall; its S2 lip rows; its tab current; no proof plate, no fan; URL `/?record=<slug>` |
| S3 by direct load | unchanged: SSR page with the 336u head, no canvas; return links to `/?record=<slug>`, which loads S2 with the short entry |
| Tab, `PREV`, `NEXT` while in S3 from the deck | the page swaps in place (push) and the deck swaps unseen (§A3 out of view) |

## A5. Entry (E1–E2)

Zero inputs. The first paint is a complete flat page; the desk is then
printed over it and prints the name itself.

| Frame | Content |
|---|---|
| E1 first paint (SSR, no WebGL yet) | bed; bail; tabs; the DOM sheet as a **flat sheet** from `(H + F)` rows above J to the bottom: the name twin (real `h1`), blank floor rows, then the S0 lip rows. Everything is usable. Above the sheet: empty bed with four corner ticks at the plate box (plate bbox from `anchors()`, CSS fallback x 130–1130 stage-u; y 96u → J) |
| E1 ready state | a 4 px `--jade` head line parked on the box's top edge with a 16u × 4 px ink carriage stepping along it while the scene, fonts and covers load. No spinner, bar, percentage or words |
| E2 print-in | the head line descends from 96u to J one row per 50 ms (about 1.55 s). Above it: the canvas, with the fall **blank**. Below it: the flat sheet. One CSS variable clips both. The flat name is erased as the line passes it |
| E2 name | at J the stage sets `data-print="live"`; the platter starts; the name feeds out of the bridge in `H` steps of 40 ms (0.56 s) with four carriage crossings. The lip does not move (blank rows feed invisibly) |
| E2 end | S0 at rest, carriage parked, cue callout drawn in 120 ms |

- About 2.1 s after assets; under 5 s from first paint on the capture
  machine. Nav, tabs and the lip work throughout.
- **Skip:** any key, click or scroll completes it at once. Repeat visit in
  the session (`sessionStorage['feed:seen']`), and any direct load into S1
  or S2: a 450 ms print-in with the panel already on the fall.
- **Reduced motion:** S0 live and static on the first rendered frame.
- **No WebGL:** `/` renders S7 as before. **Context lost later:** remove
  `data-print`; the flat sheet returns.

## A6. Composition targets (V16 unless stated)

Lever: **P** camera position only · **G** scene geometry · **L** DOM layout
· **C** printed canvas. Yaw, pitch and FOV are not levers.

| Fault | Target | Lever |
|---|---|---|
| Banner outweighs the desk | sheet world width 1450 → **1300 mm** (tune 1250–1350); the join stays 760u, so the desk top's long edge grows from about 800 to **≥ 880u, aim 900u** on screen. Knee gaps widen to about 170 mm | G, then P re-solved |
| | name fitted to 600u on the panel; its on-screen ink width ≤ 0.55 × the desk top's on-screen span (now about 0.62) | C |
| 190u of blank paper | fall = exactly `H` (336u of paper; 575 mm at 1300 wide, which is the drop available); floor run `F` = 4 rows (96u), accept 5; the lip's first row starts at J with no top padding. Blank between the perforation and the role ≤ 130u | G, L |
| Name skewed 13° | accepted as the frame's one tilted line; keep the baseline 11–14° from horizontal; never counter-shear the print. All DOM type stays level | none |
| S in the left paper edge | from the landing perforation to J each cut edge is one curve with no inflection (start the plan arc at the bend); deviation from a fitted single arc ≤ 2 px | G |
| Empty right half | **stays an empty field at rest**: no tabs, no cue, no ornament. It is where the proof plate prints (§A2). The ground shadow still tapers out inside it | none |
| 1280×720 margin | plate top (lamp, and a lifted sleeve per §A2) ≥ **104u** at rest so it clears the bail by ≥ 16 px; every stage element ≥ 16 px from the viewport's sides; the cue fits on one line (its shorter text, §A2) with ≥ 16 px left inset | P, L |
| Tabs | stay on the lip's right cut edge; first tab top at **J + 8u** (was 24u). Where the lip is under 200 px tall: 20 px tabs, 1 px gaps, 11 px type. Last tab ends ≥ 10 px above the viewport bottom | L |
| 3840×1080, 3440×1440 | unchanged rule: nothing added, enlarged or repeated; the proof plate keeps its place beside the sheet | none |

After G and P change, re-capture the five home frames and the crop before
any motion work; the 320 px test (§1) must still hold.

## A7. The further response: the lamp chain (kept)

The lamp's light is printed, so the chain switches a printing plate off.

| Item | Behaviour from this camera |
|---|---|
| Target | the shade and chain; a real `<button aria-pressed>` (visually hidden label `LAMP`) sized to their projected box, at least 44 × 44 px, from `anchors().objects.lamp` |
| Hover / focus | chain and bead print `JADE`; callout `LAMP · PULL THE CHAIN` with a leader, drawn in 120 ms (hover tag, not the state cue) |
| Pull | bead dips 12 mm and returns in 120 ms; on the next frame the **light plate** stops printing: the `LIGHT` patch prints `--top`; every cast-shadow tint (on the desk top, under the desk, the ground shadow) drops out; the shade prints `--sheet` with its ink outline. Desk tints, the jade platter, covers, the sheet and all DOM are unchanged |
| Pull again | everything returns on the next frame |
| State | `sessionStorage['feed:lamp']`; not in the URL; lit on every first visit, so E3 is always captured lit (H3, H7). Reduced motion: no bead dip |

It is a different physical response from the vinyl road (a plate removed,
not paper fed) and needs no compositor: one flag in the print pass.

## A8. State table changes, interfaces, what this supersedes

Only these §7 cells change; URLs, return controls and every other row stay.

| State | Change |
|---|---|
| S0 | cue `PICK A RECORD`. Click crate: the sleeves fan → S1 (push). Tab hover: that sleeve lifts and its proof plate shows (no crate reprint) |
| S1 `/?view=crate` | cue `CHOOSE A SLEEVE · 1–6`. No detail plate: fan, lift and proof plate (§A2). Back: fan lowers |
| S2 `/?record=<slug>` | cue is the `OPEN THE SHEET` stub. Head on the fall, 240u lip (§A1). Tab 00 or browser back: record returns, the name feeds → S0 |
| S3 from the deck | reached by scroll on the same sheet; the title runs in the bail (§A4) |

Inputs: crate (1) → sleeve (2): title and cover on the fall; category,
date, status, role, tagline and link on the lip → open (3). Via a tab: 1,
then 2.

**Interfaces (amends §14).**

- Scene (A): `createFeedScene(canvas, { printed, onEvent, reducedMotion })`
  returns `{ setState, setHover, setFan(on), setHighlight(index | null),
  setLamp(on), reprint(), resize(sheetWidthPx), anchors(), dispose() }`.
  `printed` is the `760u × (H + F)` rows canvas; `reprint()` re-uploads it.
  Removed: camera B, the reprint compositor, `feed(steps)`, `printIn()`,
  and `paintCover` in the options (the stage paints covers into `printed`).
- `Anchors` adds `plate: { x0, y0, x1, y1 }`, `rows: { H, F }` and
  `objects.lamp`, `objects.crate`, `objects.sleeveTop[0–5]`.
- Stage (C) owns the tape: panel painter, stack canvas, the single stepper,
  the twin, the proof plate, the entry clip variable and `data-print`.
- Print (B): `ProjectSheet mode="lip"` = the §A1 rows plus all forms, on the
  24u row grid; tabs offset and small-lip variant per §A6. `mode="page"`
  is unchanged.

**Supersedes in `direction.md`:** §2 camera A, the solve, and the table rows
for plate bbox, 3D sheet, lip, name, role, cue and tabs · §3 the fold J
shade band and the tabs' 24u offset · §4 the yaw-0 clause of the edge rule
· §4.1 sheet strip row · §4.4 camera B and "leaning back, fan exposes the
spine band" as the browse mechanic · §7 the cells above · §8 rule (1)'s
reprint, and the rows detail print, sleeve highlight, disc to platter,
record return, feed, and the "cover crossing J" bullet · §9 the frame table
and "zero inputs" timing · §12 the project head row as far as the lip, and
`mode="lip"` · §14 the scene exports and `Anchors`. §4.2's lamp-off
sentence is replaced by §A7. Palette, type, edge construction, the covers,
documents, S4–S7 and the build split are untouched.

*End of amendment 01.*
