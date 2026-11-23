# Review 21 — Probe 1 of the ink bake-off (2026-11-23). Not a scored round.

Amendment 11 §2. One fresh `portfolio-reviewer`, confirmed
`claude-gpt-6.1-sol` from the session log (81 messages, about 83k tokens,
32 images and no other file). It was shown three sets under letters drawn
at random, the owner's `owner-2-dragon-tea-poster` and
`owner-6-glass-pagoda-silhouette`, the four questions of §2 and nothing
else: no history, no scores, no word list. Captures:
`captures/r11-probe/set-K`, `set-M`, `set-R` (copies of
`captures/r11-bakeoff/src-a`, `src-c`, `src-0` at `b214389`). Candidate B
was not built in time and was not in this probe. Limits of the blind: the
unlettered `src-*` folders stayed in the repository and the reviewer was
only told not to open them; its list of opened files names none of them.

Key (kept outside the repository until the reply was in): **K = A, line.
M = C, silhouette. R = the control, round 8's graded wash.**

## What it said, in its own words

| Set | Q1, crops | Q2, whole, light | Q2, whole, dark | Clause |
|---|---|---|---|---|
| R, control | "Broad uneven colour bands, soft shaded patches and tapering dark strokes"; "Dark pooled colour with blurry green streaks" | "Broad painted colour bands with tapered black accents and soft smears" | "Dark painted blocks with soft green streaks and thick black curves" | not met, not met |
| K, A line | "Flat pastel planes with thin, slightly ragged black outlines"; "Sparse, broken brushlike contours over flat cream" (crop 4) | "Flat-colour contour illustration" | "Subdued silhouettes with thin green edge tracing" | not met, not met |
| M, C silhouette | "Solid dark silhouette with fine cream incisions"; "Almost-black cutout with hairline green boundaries" | "Stark silhouettes with fine pale incisions and rectangular colour blocks" | "Near-black cutouts with hairline edge tracing" | not met, not met |

Q3: every 320 px frame, all three sets, both themes, is named a record
player or turntable with sleeves, tea things and a lantern. In K dark
"the teapot is difficult to distinguish"; in M dark the table is "barely
visible".

Q4, beside the owner's two pictures: **M first, K second, R third.** "M
has the strongest direct relationship to the pagoda reference: assertive
black silhouettes, green rectangular layers and fine structural
divisions. Its heavy dark bench also shares more of the dragon poster's
black-and-green weight than K does." What M still lacks: "The dragon
poster's richly broken, scratched and granular black surfaces, and the
pagoda's luminous depth through overlapping glass. M's bench is a largely
uniform dark slab crossed by hairlines; its background rectangles are
flat patches." Of R: "adds waviness and softness without either
reference's precision".

## Reading it against §2 (the orchestrator matches the words)

- **The control lost**, so the probe is valid: its clause is "not met" in
  both themes and it is ranked last beside the owner's pictures. It drew
  none of the listed banned names here ("painted", "soft shaded
  patches", "blurry", "smears"), though round 8's reviewer called the
  same picture "airbrushed internal bands".
- **No candidate won.** In no view of any set does the reviewer use ink,
  brush or wash for the treatment, except "brushlike contours" for one
  crop of K; the clause is "not met" six times of six. Condition (3),
  the 320 px read, holds for all three.
- **Banned names:** K draws the outline family in four or more views
  ("outlines", "outlined", "contour illustration", "geometrically
  outlined"). M draws the paper-cut family in three ("cutout", twice in
  crops and once whole). M has the fewer, and is first in Q4.
- **So C is kept** (§2, "None wins"), and the reviewer's words on it
  become one change: black masses that are "richly broken, scratched and
  granular", not "a largely uniform dark slab crossed by hairlines";
  slabs with "luminous depth through overlapping glass", not "flat
  patches"; and by night a table that is not "barely visible" nor a
  teapot "nearly featureless". C and its changed form are probed again.
  Crossing with B's paper is allowed now that a probe has failed: the
  granular surface the reviewer asks for is what B's fibre field makes.
- The design lead's first fear is not confirmed and not ruled out: no
  set was named 3D or a render, so the geometry is not yet the question.

## Next

One harness turn: C′ (C with the ink masses answering to B's fibre, the
slabs as overlapping glass, night legibility), and B if there is room.
Probe 2: the control, C, C′ and B if built, a fresh reviewer, the same
questions. A second empty probe goes to the owner with the E3 pairs and
these words.

## Note on the repository

While this probe ran, the owner committed `a5dcfc1` ("deletes") himself.
It holds his removal of five `concepts/` images and three
`even-terminal-*.log` files (which agents were never to stage), the
hook-kept `docs/agent-handoff.md`, and, because it took the whole working
tree, the stage engineer's bar of amendment 11 §3 (GPT-6 Astra, confirmed
from the session log: `components/notes/bar-geometry.ts`,
`record-bar.css`, `record-bar.tsx`, `capture-v4/r12.cjs`,
`spikes/capture-d03c-chrome.cjs`, `tests/unit/main-chrome.test.ts`). The
bar therefore has no commit of its own. Its numbers: no word moves (0 px
over 50 frames); the tile rule holds on the 200 px grid (364 ring-bearing
windows, none unsupported); loud ink 19.8% of the platter's mask (21
allowed); largest loud component 347 px² (700 allowed). Kept as fails:
amendment 09 test 2's raster proxy (17,804 pixels inside glyph
rectangles) and test 5's scene-box comparison (deck bounds drift by up to
31.62 px across measured states, cause not found). Lint, tsc and 201 unit
tests pass at `a5dcfc1`.
