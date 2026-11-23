# Brief: the ink bake-off on the scene harness (portfolio-engineer)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

The rubric's ink clause has failed in six scored rounds under six
wordings; the last, of your graded wash, was "broad flat cutouts,
uniformly wavering edges and airbrushed internal bands ... a distorted
cel illustration". No more single rulings. Build
`docs/redesign-v4/direction-03-amendment-11.md` §1: three candidate
treatments, different in kind, as one switch on the scene harness, plus
§2's gate and captures. A fresh reviewer then reads them cold; only the
winner is rolled out. **Nothing you build here changes the site's
default picture**: `ink=0`, round 8 as built, stays the default
everywhere until a winner is named.

## Read first (keep it to this)

- `docs/redesign-v4/direction-03-amendment-11.md` §1 and §2 (not §3: the
  bar is the stage engineer's), "Not checked", "Assumed". It is the
  spec; its numbers decide.
- `docs/redesign-v4/captures/r10-scene/PROGRESS.md` (your last turns:
  how strokes, lines, grades and the aux targets are built).
- Frames: `captures/round-8/E3-main-V16-light.png`,
  `E5c-deck-V16-light.png`; the owner's two references
  `docs/redesign-v4/refs/owner/owner-6-glass-pagoda-silhouette.png` and
  `owner-2-dragon-tea-poster.png`.

## Files you own (edit nothing else)

`components/feed/scene/**`, `components/feed/contract.ts`,
`docs/redesign-v4/spikes/capture-d03c-stage.cjs` (add `--r11`). Do not
re-render any `public/v4/plate-*.png` this turn. Another engineer
(GPT-6 Astra) is editing stage, pages and capture files on the same dev
server: run the full `npx tsc --noEmit` after every save; touch none of
its files.

## Items, in this order

1. **The switch and the capture, on the control first.**
   `/v4-scene?ink=0|a|b|c` (and whatever the harness needs to hold MAIN
   and DECK, both themes, weather clear, a held frame). `--r11 --ink=<s>`
   writes one set into `docs/redesign-v4/captures/r11-bakeoff/src-<s>/`
   with exactly these files, the same names and rects for every switch:
   `crop-1.png` to `crop-6.png` (640 × 480 at 100%, the six of 11 §2;
   put the rects in the script once and write them to `rects.json`),
   `E3-light.png`, `E3-dark.png` (1920 × 1080, canvas only, no DOM
   chrome), `E3-light-320.png`, `E3-dark-320.png`. And the gate of 11
   §2, one line per clause, into `src-<s>/gate.txt`. Run it for `ink=0`
   and check the crops hold what each is named for.
2. **C, silhouette.** Probably the quickest: each unprotected object one
   flat `ink` shape, reserve lines at creases, three upright slabs in
   the wall's plane, the night rule that no `ink` edge lies on `bed`.
3. **A, line.** Objects bare paper inside one brush line whose weight is
   its light; one flat shade wash an object at most.
4. **B, wash on paper.** One static, irregular, screen-fixed fibre field
   that decides where ink took; no ramp anywhere; the two fixed day
   mixes. The amendment says this is the least sure to build in one
   turn: if it cannot be done honestly, say so and leave it out; a
   half-built B must not go to the probe.
5. For each candidate built: its set and its gate; a set that fails the
   gate is mended or withdrawn (say which).

After each candidate, look at its `E3-light` and `E3-dark` once at 100%
and write two honest lines into `PROGRESS.md`: what a stranger would
call it, and its worst place. You do not choose the winner and you do
not tune a candidate toward the others.

## Keep your context small

One line per gate clause; never print a JSON into your context. Open at
most fourteen images. Update
`docs/redesign-v4/captures/r11-bakeoff/PROGRESS.md` after each item
(which candidates exist, how to capture them). If you pass about two
thirds of your context, stop at a clean compiling point with whatever
candidates are complete, and report: a probe can run on two.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`.
- `npm run lint` and `npx tsc --noEmit` clean at the end. Do not commit
  or push. Never touch `lib/projects/catalog.ts`,
  `lib/portfolio/profile.ts`, `content/portfolio-approvals.json`. A
  permission denial stops that step; report it; no workaround.
- The default picture must be pixel-equal to HEAD's with no `ink`
  parameter: say how you checked.

## Report (short)

Model; files changed; which candidates are built, each with its gate
lines and your two honest lines; how the default was shown unchanged;
the exact commands that produce each set; what you did not check.

## Continuation (2026-11-23): candidate B only

The first run is committed (`b214389`): the switch, `--r11`, the gate,
and candidates C and A, both passing the gate. B was left out for want
of room. A first probe is being read on the control, A and C while you
work; you are not told its result and do not need it.

This run builds **B, wash on paper** (amendment 11 §1 B), and nothing
else. Read amendment 11 §1's opening, its "No candidate may" and B;
`captures/r11-bakeoff/PROGRESS.md`; `components/feed/scene/bakeoff.ts`
(how A and C splice into the print pass). Do not change A, C or the
default picture; do not re-run their sets.

- One static, irregular, screen-fixed fibre field decides where ink
  took: fibres 2 to 5u wide and 12 to 60u long, bearings spread over the
  half turn, no period (no autocorrelation peak over 0.2 at any lag from
  4u to 400u; test it in the script). It is never drawn: `bed` stays one
  hex.
- One stroke a mass side; 10 §1(b)'s landing, bearing and travel stand.
  Load falls from 1 at the landing to 0 at the lift; a pixel holds the
  stroke's token where load exceeds the fibre's value there, else the
  next token toward `bed`. No ramp anywhere: every washed pixel is one
  of the fixed set (the ladder, and by day the two fixed `topShade`/`ink`
  mixes within the first quarter of travel from a landing).
- The last third of a stroke reads the fibre stretched 8:1 along the
  bearing, so it breaks into unequal streaks and stops as paper.
  Pooling within 3 to 6u of an edge where load is over 0.6, one step
  deeper, hard on both sides.
- No uniform tooth: an edge moves 0 to 1u where load is over 0.6 and up
  to 12u where it is under 0.3. Two bone strokes an object at most.
- DESIGN §5 still stands: "No field of parallel lines of equal pitch and
  weight, and no dot lattice, anywhere." If the fibre reads as stipple,
  a screen or a texture laid over the picture, that is B's known way to
  fail: say so plainly; do not hide it by turning the fibre down until
  nothing shows.

Then `--r11 --ink=b` (make the script accept it), its ten captures and
its gate into `captures/r11-bakeoff/src-b/`. Look at `E3-light`,
`E3-dark` and the two 320 px frames once and write the two honest lines
into `PROGRESS.md`. Lint and the full type-check clean; the default
picture pixel-equal on the harness with no `ink` parameter. If B cannot
be built honestly in this run, say so and leave no half-built code.

## Continuation 2 (2026-11-23): C′ first, then B

Probe 1 is in (`docs/redesign-v4/reviews/21-probe-1-ink.md`; read its
table and "Reading it against §2", nothing else of it). The control
lost; neither A nor C won; **C was ranked first beside the owner's two
pictures and is kept.** The reviewer's words on what C lacks are the one
change to make: "The dragon poster's richly broken, scratched and
granular black surfaces, and the pagoda's luminous depth through
overlapping glass. M's bench is a largely uniform dark slab crossed by
hairlines; its background rectangles are flat patches." By night the
table was "barely visible" and the teapot "nearly featureless". The run
that was to build B alone was cut off by the usage limit and left
nothing in the tree.

Build, in this order, as new switches; do not change `ink=0`, A or C,
and do not re-run their sets:

1. **The fibre field** of amendment 11 §1 B ("Paper"): one static,
   irregular, screen-fixed field, fibres 2 to 5u wide and 12 to 60u
   long, bearings spread over the half turn, no period (no
   autocorrelation peak over 0.2 at any lag from 4u to 400u; test it in
   the script, one line). Never drawn by itself. It serves both items
   below.
2. **`ink=d`: C′, C with ink that answers to the paper.** Everything of
   C stands (one `ink` shape per unprotected object, reserve lines, the
   slabs, the night rule), with these changes and no others:
   - **The black is broken, scratched and granular.** An `ink` mass is
     laid as one to three broad strokes along its long axis, loaded
     where they land and running dry where they lift: where the load
     exceeds the fibre's value the pixel is `ink`, else it is what
     stands behind (bare `bed`, or the slab). So a mass is solid at its
     landing and along its shade edge, flecked through its body, and
     breaks into unequal streaks (the fibre read stretched 8:1 along
     the bearing) over its last third. At least 60% of every mass stays
     solid `ink`, so the silhouette still reads at 320 px. No uniform
     tooth on its edges; no slit comb; no ramp: every pixel is a token
     hex.
   - **The slabs are glass with depth.** Where two slabs overlap the
     overlap is one step from each (as C), and each slab's edge toward
     the lantern carries a 1.5 to 2.5u line one step lighter than the
     slab (the glass's cut edge), by day and by night; the slab nearest
     the lantern is the lightest. Still flat, hard, straight.
   - **Night.** The table's lit faces (toward the lantern) are `top`,
     not `ink`, laid by the same dry strokes on a `topShade` ground, so
     the table is seen; the kettle and cup keep one `row` reserve line
     each on the lantern side. No `ink` edge lies on `bed` (C's rule).
3. **`ink=b`: B, wash on paper**, as the first continuation above
   describes it, if room remains. If not, say so and leave no
   half-built code.
4. For each built: `--r11 --ink=<s>` into `src-<s>/`, its ten captures
   and its gate (the fixed-set clause: every pixel a token hex or within
   1.5 px of an edge). Look once at `E3-light`, `E3-dark` and the two
   320 px frames; two honest lines into `PROGRESS.md`: what a stranger
   would call it, and its worst place. If the fibre reads as stipple, a
   screen or a texture laid over the picture, say so plainly.

Lint and the full type-check clean; the default picture pixel-equal on
the harness with no `ink` parameter; nobody else is editing while you
work. Report as before, short.
