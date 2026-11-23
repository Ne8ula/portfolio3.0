# Brief: scene turn for amendment 10 — the wash grades (portfolio-engineer)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

Round 7 scored 9, 9, 9, 9, 10, 8, 9. Axis 6 (aesthetics) is the one axis
under 9, for the third round: "hard-edged, dry-cut cel/ink illustration";
"E3 light, table legs and ground shadows read as gouged woodcut shapes,
not ink washes or controlled brush pressure"; wanted "fluid tonal masses
and pressure-sensitive brush endings"; also "E3 sleeve edges and
table-front contours show serrated/doubled strokes; dark supports lose
separation." Your strokes of last turn are the base; what reads as
gouged is the hard slit tail on every stroke and paper cut into every
face. Build `docs/redesign-v4/direction-03-amendment-10.md` §1 (a stroke
is a wash that grades), §2 (one contour; night supports) and the plates.

One rule changed, on the owner's own words ("make it more ink like, sort
of like chinese traditional painting"): **a wash may grade between two
neighbouring ladder tokens inside a stroke.** Still no blur, opacity,
dither, noise or new hue; one hex under every word and label.

## Read first (keep it to this)

- `docs/redesign-v4/direction-03-amendment-10.md` §1, §2, §3(b)'s plate
  line, §5, "Not checked", "Assumed". It is the spec; its numbers
  decide. Note what it deletes from 08 §1.
- `docs/redesign-v4/reviews/19-round-7.md` "Axis 6" and the audit.
- `docs/redesign-v4/captures/r8-scene/PROGRESS.md` (your last turn).
- Frames in `captures/round-7/`: `E3-main-V16-light`,
  `E3-main-V16-dark`, `E5c-deck-V16-dark`.

## Files you own (edit nothing else)

`components/feed/scene/**`, `components/feed/contract.ts`,
`public/v4/plate-*.png`,
`docs/redesign-v4/spikes/capture-d03c-stage.cjs` (add `--r10`),
`docs/redesign-v4/spikes/make-plate.cjs`.

Another engineer (GPT-6 Astra) is editing `components/feed/stage/**`,
`components/notes/**`, `app/**`, `tests/unit/**`, `capture-v4.cjs` and
`capture-v4/**` at the same time on the same dev server. Run the full
`npx tsc --noEmit` after every save (last turn a filtered type-check
hid a duplicate identifier and the shared server returned 500 for
minutes). Do not edit a stage file.

## Items, in this order

1. **The harness.** `--r10` adds the mask giving each washed pixel's
   stroke id and travel t, and runs 10 §1's tests 1 to 4 and §2's
   tests. Run it on HEAD into `r10-head.json` (written only by
   `--label=head`, as last turn).
2. **§1 (a) to (c): the grade**, on one part first (a leg and the floor
   wash under it). Look at it at 100% in both themes before the rest.
   Two doubts the design lead named, to answer from what you see: by day
   `row` to `top` is 1.18:1 and may not be seen as a grade at all; a
   400u grade at 8 bits may show bands (dither is banned). If a grade
   bands, shorten it; say so.
3. **§1 (d) to (i)**: wet edge and tide line, tapers and lifts (dry
   tails on two floor strokes a shot at most, none on an object), paper
   by day and the `topShade` ground by night, the slab top, the plinth
   top, the band behind the table as the wall's wash lifting into paper,
   the floor.
4. **The bound against airbrush**: its six numbers, per frame. It is as
   much the item as the grade: a soft 3D shade is the opposite failure.
5. **§2**: one constant contour per protected edge, abutting parts
   sharing it, no stair over 1 device px; bone strokes smooth, 24u clear
   of any parallel line, taper only; by night the bone stroke is `ink`
   inside its mass (no `glass` or `jade` pixel on an object at rest);
   night supports land whole in `row` at the foot.
6. **Held**: L2 at 1.5 or less in both themes (10's "Which wins" gives
   the fallback on the slab top); 0 px change in a held frame; Arrive's
   law and frame 0 still hold with graded strokes (say what frame 0 is
   now); the ASK road; 问 at 14 px or more; rain draws.
7. **Plates**, all re-rendered by the script. For 10 §3(b) the summary
   plate's desk mask is to stand 1000c wide or more at V16: if that is
   a matter of how `make-plate.cjs` frames the plate, do it and write
   the plate's new size, desk box and anchor into `PROGRESS.md` for the
   stage engineer early; if it is only CSS, say so there.
8. **§5**: nothing to build if the disc, steam and tassel already move
   at idle; confirm that "no wash's grade moves" between two frames 0.5
   s apart.

## Keep your context small

Have the script print one line per test (name, pass or fail, the
number) and read that; never print a checks JSON into your context.
Open at most fourteen images. Update
`docs/redesign-v4/captures/r10-scene/PROGRESS.md` after each item. If
you pass about two thirds of your context, stop at a clean compiling
point and report.

## If the ruling does not survive the build

The design lead had no render. Where a number cannot be met, or meeting
it makes the picture worse, build the nearest thing that keeps the
intent (ink that is loaded where the brush lands and thin where it
lifts, hard sides, endings by pressure, no gouges, no airbrush), say
exactly what differs and why, and keep the test's fail as a fail.

## Evidence

`docs/redesign-v4/captures/r10-scene/`: `checks.txt` (one line a test),
`r10-head.json`, `PROGRESS.md`, MAIN, CRATE, DECK, ASK at V16 in both
themes, MAIN at V21, the six crops at 100% in both themes, the 320 px
pair, Arrive at 0, 1.0 and 2.0 s. Do not run `capture-v4.cjs`.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`.
- `npm run lint` and `npx tsc --noEmit` clean at the end. Do not commit
  or push. Never touch `lib/projects/catalog.ts`,
  `lib/portfolio/profile.ts`, `content/portfolio-approvals.json`. A
  permission denial stops that step; report it; no workaround.
- You do not score. Say what you see at 100% in both themes, plainly:
  would a stranger say ink wash, or woodcut, or airbrushed 3D.

## Report (short)

Model; files changed; each item done, partly done or not, with its
numbers; every test that fails, as a fail; what you saw in MAIN both
themes and the crops; what the stage engineer needs to know; what you
did not check.

## Continuation (2026-11-23): what the first run left, before round 8 is scored

The first run is committed (`aaab2b7`); the stage turn too. Read
`captures/r10-scene/PROGRESS.md` and this section; nothing else new.
Nobody else is editing while you work. Do these, in this order, and
stop: this is a short turn.

1. **§2's contours on protected parts, which were not built.** The
   reviewer's words stand unanswered: "E3 sleeve edges and table-front
   contours show serrated/doubled strokes". One line per edge, 1.5 to 2u,
   constant, no stair over 1 device px; abutting parts (sleeve on
   sleeve, tab on cover) share one line: no two contours within 5u of
   each other over 12u (498 to 501 such pixels today, the same as
   before). Look at the crate's sleeves and the table front at 100% in
   both themes before and after.
2. **The summary plate at its shown size.** The stage now shows the
   summary plate at about 1.33× (a 1000c desk), so at dpr 1 the page
   upscales it and the sleeve's lettering and the lines look rough in
   `captures/r10-stage/E9-first-1920-light.png`. Render the summary
   plates so that the shown size is native at dpr 1 and the `@2x` twin
   is native at dpr 2, keeping the names, the pose and the anchor; if
   the stage's CSS must change a number for that, do not edit it: write
   the number into `PROGRESS.md` and your report.
3. **The airbrush bound's worst cases, only where a small change cures
   them**: the least body share (0.17 on the crate's shadow by day and
   the legs' side faces by night, against 0.45) and the hard perimeter
   by day (0.25 against 0.60 on plinth, right leg and the floor wash).
   The soft places a stranger could call airbrush are the band's head
   and the mass under the table: shorten or harden there first. Do not
   start a rewrite; keep what cannot be cured cheaply as a fail.
4. **Night**: bone to face 1.35 on the plinth and the crate (1.9 asked);
   the feet whole in `row` in E5c (0.576 and 0.846).
5. Re-run `--r10` (one line per test), re-render the plates, lint and
   the full type-check.

Report as before, short: what changed, each number before and after,
what you saw on the sleeves and the table front at 100%, fails kept.
