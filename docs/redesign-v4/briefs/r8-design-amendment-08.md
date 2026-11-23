# Brief: design ruling after round 6 — amendment 08 (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

Round 6 scored 8, 9, 9, 9, 9, 8, 10 with no cap. Two axes are under 9:
axis 1 (Impact) has sat at 8 for three rounds and axis 6 (Aesthetics) at
8 for two, each while its last ruling was refined. Refining again is
ruled out: **change the approach on both.** Write
`docs/redesign-v4/direction-03-amendment-08.md`, 110 lines at most, in
the form of amendments 04 to 07: rulings an engineer can build without
asking, each with a script test and a reviewer test.

## Read first

- `docs/redesign-v4/reviews/18-round-6.md` (the findings, quoted, and my
  audit). This is the problem statement.
- `docs/redesign-v4/rubric.md`: axes 1 and 6 in full; "Owner's sources".
- `docs/redesign-v4/owner-direction-final.md` (what the owner settled:
  "Flat ink objects, with glass and glow in a few lit parts only"; the
  scene; "the lantern and the lit wall rivalling the player" still open).
- `docs/redesign-v4/direction-03-amendment-07.md` §1 to §5 (your last
  ruling) and `docs/redesign-v4/captures/r7-scene/PROGRESS.md` (what the
  engineer could and could not build of it, with numbers).
- Frames in `docs/redesign-v4/captures/round-6/`: `E3-main-V16-light`,
  `E3-main-V16-dark`, `E5c-deck-V16-dark`, `E1-first-paint-V16-dark`,
  `E2-arrive-0000-V16-dark`, `E2-arrive-1000-V16-dark`,
  `E9-summary-first-V21-dark`, `E4-hover-crate-V16-dark`,
  `E10-back-main-V16-dark`, `E6-tencentgames-scrolled-V16-dark`; in
  `docs/redesign-v4/captures/r7-scene/`: `crop-plinth-corner-light`,
  `crop-apron-and-leg-light`, `crop-floor-under-table-dark`. References:
  `docs/redesign-v4/refs/robin-a`, `hirotos-a`. 18 images at most.

## The rulings wanted, in order of score at stake

1. **Axis 6: paint the masses.** The reviewer names today's picture
   "flat ink-colored contour/toon rendering" and fails the ink clause:
   "E3 light's board, legs and bamboo are hard polygon fills with scratch
   outlines, not convincing brush/ink masses"; wanted: "actual
   brush-and-ink treatment rather than polygonal toon shading with loose
   contour duplication", "convincing brush-shaped masses and ink
   variation". This is the fourth wording (halftone, comb, vector, toon).
   My own look at E3 light at 100%: the thin lines come in doubled,
   scratchy pairs with a ladder of ticks down the plinth's left edge and
   read as pen sketch laid on polygons; the one mark that reads as brush
   is the heavy stroke under the slab. Amendment 07 changed the edges of
   a fill; a fill is still a polygon face. What is wanted now is a ruling
   on what a fill *is*: for example each face laid as one to three broad
   strokes with a start, a bristled end and bare ground between, the
   line as one confident stroke (never doubled, never a tick ladder),
   and tone built from overlapping flat strokes. Say what is deleted from
   07 §1 as well as what is added. How it is built today, so you rule
   something buildable: lines are ribbons generated from each mesh's
   silhouette and crease edges (`scene/lines.ts`); fills are the tone
   buffer read through a static warp; slits come from `scene/breaks.ts`.
   Hold: the nine token hexes; the owner's "Flat ink objects" (no
   gradient, opacity, blur or noise: if you conclude that flat steps
   cannot read as ink whatever is done, say so in one paragraph for the
   owner and still rule the best flat version); no repeating mark that
   reads as comb, halftone or line screen; labels, covers, 问 and the
   lantern legible; lamp ratio under 1.6 (now 1.37 dark); nothing moves
   in a held frame.
2. **Axis 6: dark as legible as light.** "E3 dark tea tray and table
   structure lose separation"; "light is materially easier to parse";
   "E5c V16 dark, deck top/right/front edges have thin bright jade
   contour slivers". In dark the lines are thin and pale and the wash
   effects of 07 mostly cannot be seen (`bed` to `topShade` is about
   1.2:1). Rule the dark theme's tones and line so the same structure
   reads, with no "hot pool".
3. **Axis 6 and axis 4: the first frames.** "E2-0000 is largely
   disconnected contour fragments" (stills reviewer); "E1→E2-0000
   replaces the composed SSR page with a near-black scene and relocated
   name before the ink arrival" (road reviewer). 07 §4's pixel law took
   the flecks out and left an empty first frame; first paint shows the
   name at x 120 beside a small plate, then the name jumps to x 48 over
   black. Rule first paint of `/` and the first frame of Arrive as one
   picture that stands as a still, and what the two seconds then do.
   Note the server cannot know the viewport's pose exactly.
4. **Axis 6: E9 at V21.** "a small composition marooned above a large
   empty lower field": 07 §3 keeps DOM pages at V16 pixel sizes and
   "the rest is field at its foot". Rule a DOM page's first screen on a
   viewport taller than 1080 px without undoing "the chrome keeps its
   V16 margins" (axis 7 is at 10 on it).
5. **Axis 1: restructure MAIN's chrome.** "a full-width procession of
   record controls, record numbers, large window, bamboo silhouette and
   lantern share attention"; "E3 V16 upper band and upper-center window
   compete with the player. robin-a has substantially quieter surrounding
   furniture"; asked: "make the upper band subordinate to the player,
   without changing its record idiom." Three rounds named the band;
   removing parts of it (Arms, the Plinth) did not move the score. In
   MAIN it is an opaque strip the width of the frame holding eight discs
   and nine numerals. Rule what MAIN shows at rest from scratch: which
   controls must be on screen at all (axis 2 needs "Current place is
   always shown" and "Contact and the project list are each one input
   from E3 without the 3D path"; H9 needs a visible theme control), where
   they stand, at what size and tone, whether the strip exists over the
   canvas, and where the rest go. Hold the crop test ("any 400×300 crop
   containing interface furniture ... is attributable to this site") and
   44 px targets; other shots and the DOM pages may keep today's band.
   Then the picture's own rivals: rule the lit panel (the owner's open
   item, "the lantern and the lit wall rivalling the player") so that
   the platter is the frame's strongest shape in both themes.
6. **For 10s, short, only if lines remain.** (a) Axis 3: "E4 lower-right
   'CRATE · OPEN' remains the floating hotspot-status tag of a generic
   3D portfolio": a hover legend that belongs to the object. (b) Axis 2:
   "E10 versus E3 ... PICK A RECORD disappears and the sleeve remains
   raised/highlit": what the return shows. (c) Axis 5: "Tencent's
   scrolled view enlarges three identical numbered record icons ... a
   reusable numbered-list arrangement": a composition particular to that
   project from its approved facts only.

## Rules

- You write the one amendment file and nothing else. Do not edit the
  rubric, the fact files or earlier documents.
- Quote the rubric or the owner where a ruling leans on them; invent no
  fact or imagery.
- Where two rulings pull against each other, say which wins and why.
- End with "Not checked" and "Assumed", honestly.

## Report (short)

Model; the file; each ruling in one line; what is most likely to fail in
the build; what you did not open.
