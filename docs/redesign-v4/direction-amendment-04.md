# Redesign v4 — direction amendment 04: the cut

Author: design specialist (Fable 5.2). Answers `reviews/07-round-3-spot-check.md`
(H5: seven of eight interior crops fail). Nothing here is built or scored.
Units as amendment 03: `u` = `--u`; `720` u = 0.667, `V16`/`V32` u = 1, `V21`
u = 1.333. Sheet x is from the left cut edge, y from the block's top.
*check* = engineer verifies and reports the value.

## D0. Finding, decision, scope

- **Finding.** The punch (03 C0) reads as a faint dot. Identity is carried only
  by (i) an ink cut edge with holes beside it and bed beyond, (ii) a notched
  ink silhouette showing bed, (iii) the jade block, (iv) stair tabs, (v) the desk.
- **Decision.** The sheet is pin-feed ticket stock. Its two 28u carrier margins
  run unbroken; between the tear perforations the paper is die-cut into
  **slips**, one unit of content each. Between two slips is **the cut**: a slot
  through the paper. One new part; it replaces the punch and the form perforation.
- **Carries the guarantee:** the cut (horizontal), the vertical cut `V` beside
  tall figures, the existing sheet edge. **Reinforcement only:** stubs, tabs,
  jade current blocks, keylines. No stub can cover a 300u window in a 672u row.
- **Stays:** scene, camera, tape rows, `.sheet-edge`, bail, tabs, stubs, nine
  tokens, type roles and sizes, facts as unmodified DOM text, one `h1`.
- **Supersedes:** 03 C0 punch; C2 boundaries, dividers, crop statement; C3
  G1–G4, G7 and both crop statements; C4 cover size, strip and Tencent rows;
  DESIGN.md §5 "Form perforation" row and "Crop test" paragraph.

## D1. The cut

The upper slip was torn through a hole row and keeps the half-holes. The lower
slip keeps its own hole row and tear line, as the sheet edge does. `c` = 1u
where 24u ≥ 24 px, else 2u. y below is in `c` from the band's top.

| Part | y | Spec |
|---|---|---|
| Height | 0–24 | one feed row (24u) at V16, V32, V21; two rows (48u) under u = 1. In px: 32 (720), 24 (V16, V32), 32 (V21) |
| Span | — | x 28u to W − 28u, tear perforation to tear perforation. Margins, hole columns and `.sheet-edge` are not touched |
| Foot of upper slip | 0–4 | `--sheet` |
| Torn edge | 4 | 1.5 px `--ink`, broken by Ø8c `--bed` half-holes centred on it (they bite upward) |
| Slot | 4–12 | `--bed`, painted (not transparent); each end closed by 1.5 px ink, 8c tall |
| Clean edge | 12 | 1.5 px `--ink`, unbroken |
| Hole row | 12–23 | `--sheet`; Ø8c `--bed` holes centred y 18, no outline |
| Tear line | 23–24 | 1 px `--rule`, dash 6 / gap 4 px |
| Pitch | — | half-holes and holes share x = 40u + 24u·k, last centre ≤ W − 40u; they stack in pairs |
| Label | 12–23 | a form's `h2` label (11 px) at x 44u in the hole row on a `--sheet` knock-out; holes under it omitted. An unlabelled cut is `aria-hidden` |
| Vertical cut `V` | — | the same band turned 90°, 24c wide: torn edge toward the figure, hole column and tear line toward the text. Where `V` meets a cut the slots join and the ink edges stop |
| Build | — | `.cut`, `.cut-v`: hard-stop gradients only; no image, token, radius, shadow or tint |

| Law | Statement |
|---|---|
| L1 Cap | at every viewport, no run of sheet between two consecutive cuts exceeds R rows of 24u. R = 14 at 720 (224 px) · 10 at V16, V32 (240 px) · 7 at V21 (224 px) |
| L2 Placement | cuts sit on block boundaries only. Row 0 of every DOM sheet is a cut; every form starts with a labelled cut; every listing row is a slip; the sheet foot (`END OF SHEET`, edge, bed) closes the last run. Then the fewest unlabelled cuts that satisfy L1 at all three sizes with one DOM |
| L3 Figures | a block taller than the cap (cover, artwork aperture) is ≤ 216u wide, set against a margin (x 44–260 or 500–716) with `V` on its inner side (x 260–284 or 476–500; under u = 1, 260–308 or 452–500). Any other figure is ≤ the cap tall and is a slip of its own |
| L4 Atoms | a paragraph is never cut. One over the cap is set at full measure; if still over (about 700 characters), stop and report. None expected (*check*) |
| L5 Inside a slip | row and cell boundaries are 1 px solid `--rule`; B4's ink rules, axes and jade rule stay. No dash, no punch. ≥ 12u padding above and below |
| L6 Script | the capture script reads every `.cut` rect on every page at 720, V16, V21 and fails on a run over R; it prints the longest run per page |

## D2. Proof

A crop is 400 × 300 px. A cut is complete in it when its whole 24c height and
at least 48u of its length (two hole pairs) are inside.

| u | Crop in u | Cut | Tallest crop with no complete cut must be under | Margin |
|---|---|---|---|---|
| 0.667 | 600 × 450 | 48u | 14 rows + 2 cuts = 432u | 18u = 12 px |
| 1 | 400 × 300 | 24u | 10 rows + 2 cuts = 288u | 12u = 12 px |
| 1.333 | 300 × 225 | 24u | 7 rows + 2 cuts = 216u | 9u = 12 px |

- **Tall crop, between two cuts.** The worst crop opens 1 px below a cut's top
  and must end above the next cut's bottom: run + 2 cuts. L1 keeps that under
  300 px at each size, so no 300 px crop fits strictly between two cuts.
- **Wide crop, inside a text column.** A cut spans the whole interior, so the
  crop shows its full width of it: ≥ 300u, twelve hole pairs. No column escapes.
- **Beside a figure (L3), V21, left case.** Crop = [s, s + 300u]. s ≤ −16u: the
  sheet edge with ≥ 16u of bed, (i). −16u < s ≤ 260u: s + 300u ≥ 284u, so `V`
  is whole. s > 260u: the crop lies over the slip column, where L1 holds.
  `V` runs from the cut above its block to the cut below, so a crop that
  clips `V` to under 48u contains one of those cuts. The right case mirrors;
  at u = 1 and 0.667 the crop is 400u and 600u wide and the same holds.
- **Outside the claim:** crops with no sheet content (bed, plate, tabs).

## D3. Where the cuts fall

| Where | Slips and cuts |
|---|---|
| Listing (`/projects` 1120u; summary and lip 760u) | each `li` is a slip, `min-height: 120u`; a cut above every row and under the last. Cells and widths as 03 C2, no dividers; the only dashed line is the stub cell's tear side. Cover 96u (1120u), 72u (760u). Hover, focus unchanged |
| Project head, five with artwork (336u, rows 0–13) | row 0: cut. Cover 216u unlettered, x 44–260, y 24–240; `V` x 260–284, y 24–264. Right column x 308–716: rows 1–4 number row and cue (y 24), `h1` top y 46, fitted as C4; row 5: cut from `V` to x 732; rows 6–10 tagline, `links[0]` stub (12u padding). Row 11: cut, full span. Rows 12–13: meta strip, 48u, label over value, solid dividers |
| Head under u = 1 or 850 px high | strip in two tiers (4 rows) as C4. Under u = 1 the three cuts (rows 0, 5, 11) are 48u, so the head is 456u (304 px at 720); `V` x 260–308, text from x 320, `h1` fitted to 396u |
| Form 01 | text (label, description) is a slip; the aperture obeys L3. 01 circle Ø ≤ 216u · 02 slit 216u wide at the right · 03 no figure: `skills[0]` in Display is a slip, the description the next · 04 band ≤ 7 rows tall at full measure, its own slip · 05 diagonal aperture ≤ 216u at the right · 06 each row of four tiles is a slip |
| Forms 02–07 | each opens with a labelled cut. 02: the paragraph is one slip at full measure. 03, 04, 06: rows grouped under L1; an extra cut goes at the row boundary nearest the middle. 05: `TOOLS` and `SKILLS` bands with 1.5 px ink between; a cut there only if L1 needs it. 07: stubs in one slip, `PREV` and `NEXT` side by side, no joining line. B4's per-project geometry stays |
| Summary sheet | row 0: cut labelled `00 SUMMARY` · slip: `h1` name, role · cut · slip: summary lead · cut · slip: capabilities, contact stubs, cue · cut `01 PROJECTS` · listing · foot. With the name covered its slip still shows the cut above and below. M8 limit moves to 2.2 (V16, V32), 2.5 (720) (*check*; orchestrator to confirm) |
| About | every heading is a labelled cut; paragraphs are slips grouped under L1 |
| Home sheet under the lip | the first DOM row under the lip line is an unlabelled cut; meta, role, tagline, stub and link are one slip of ≤ 7 rows directly under it (the blank rows there go); then the `01 SUMMARY` cut |

## D4. Join, feed, deletions

- **3D join.** The cut is DOM only and stops at the tear perforations, so
  `.sheet-edge`, the lip, the outer hole columns and every row the tape prints
  are unchanged. The tape painter adds nothing for D1–D3; its one change is D5.
- **Feed and print-in.** A cut is a whole feed row (two under u = 1): it moves,
  prints in and clips at the lip like any row, in one step; the head line
  passes over it. Reduced motion: instant. Slip heights are content heights,
  as today (*check* the column still steps in 24u).
- **Deleted from amendment 03:** the punch everywhere (rows, forms, tile
  corners, Song's axis, `.form-perf` at 212/380/548); dashed row boundaries
  and dashed cell dividers in the listing, forms 02–07 and the meta strip
  (now solid `--rule`, L5, or nothing); the perforation joining `PREV` and
  `NEXT`; `.form-perf` itself (now the labelled cut). G5 and G6 stay.
- **Dashes that remain,** each a real tear line: the two sheet perforations,
  the cut's tear line, the dashed side of tabs and stubs.

## D5. Two unlettered plates (amends 03 C4)

| Cover | What the head shows |
|---|---|
| 03 Tencent Games | **No plate: the head is the cover and the `h1` is its lettering.** Direct head: keyline with ticks x 44–716, y 24–168. Row 1 is the spine row: `03 / 06` at x 56, cue right-aligned to x 676, jade disc Ø16u centred x 700. Rows 2–6: `--ink` block, `h1` in `--sheet`, one line fitted to 624u (cap 120u), centred. Row 7: cut. Rows 8–13 one slip: tagline and `links[0]` stub (72u), solid rule, meta strip (48u). No `V`. **Fall and twin:** in the same rows, the painter draws the spine row and one ink block from x 44 to 716 where the 264u plate and band were; title in two lines, both `--sheet`, fitted to 624u (cap 120u); no keylined square, no ink second line. **Held head:** a 72u `--ink` band x 44–716, title 64u in `--sheet`; no plate |
| 02 Chu Yu Hong | ink ground; the artwork, at the lettered slit's scale and anchor, shows through **three slits** of 26% parted by 7% ink bars, 4% ink at each side; the jade rule on the left of the right-hand slit. Same at 216u, 264u, 72u |
| 01, 04, 05, 06 | as C4: Song's circle and ProcGen's tiles centred under the spine band; NYU's three bands and Shanghai's diagonal halves are whole compositions without type. Judged from §9 geometry, not from captures (*check* on one strip of all six heads) |

## D6. Prototype first

Build D1–D5 on three pages only: the Chu Yu Hong project page (direct),
`/projects`, and the offline summary (`/`, WebGL off); plus Tencent's direct
head for one full frame. Probes are 400 × 300 px, centred as named.

| # | Probe | Size | Region |
|---|---|---|---|
| 1 | `p04-head-cover` | V16 | project head: cover interior and `V` |
| 2 | `p04-head-title` | V16 | right half of the title column, on the `h1` |
| 3 | `p04-v21-head-title` | V21 | first screen, sheet x 410–710, tagline rows |
| 4 | `p04-v21-head-cover` | V21 | first screen, sheet x 0–300, y 30–255 (D2's tightest case) |
| 5 | `p04-form01-text` | V16 | middle of the description |
| 6 | `p04-form02-para` | V16 | middle of the `problem` paragraph, mid-measure |
| 7 | `p04-v21-form05` | V21 | middle of the tools and skills cells |
| 8 | `p04-list-midrow` | V16 | `/projects`: tagline and role cells of row 3 |
| 9 | `p04-list-720` | 720 | `/projects`: title cells of rows 2–4 |
| 10 | `p04-sum-name` | V16 | summary: the name slip, name masked |
| 11 | `p04-sum-lead` | 720 | summary: middle of the lead paragraph |
| 12 | `p04-sum-contact` | V16 | summary: capabilities and contact stubs |

- **Gate.** A fresh Codex spot check, using H5's wording, passes all twelve
  and up to four crops of its own choosing on these pages; L6 is green. Only
  then is the cut rolled out to every page. This document claims no pass.
- **On any fail:** stop; no rollout and no extra part added to a failing crop.
  One fallback may be tried once: the cut is two rows at every size and R
  becomes 14 / 8 / 5 (720 / V16 / V21).
- **Known risk.** The slot is 8 px tall at V16 (10.7 px at 720 and V21); bed on
  sheet is a low contrast. If it reads as a tinted double rule, that is the
  fail the fallback answers.
- **To confirm (orchestrator or owner):** direct-head cover 240u → 216u;
  listing cover 108u → 96u; M8 limits (D3); head 456u at 720.
