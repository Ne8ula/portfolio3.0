# Brief: scene turn for amendment 07 — one ink, Arrive, the plates (portfolio-engineer)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are. HEAD is `7a06b73`.

## Goal

Round 5 scored axis 6 (aesthetics) at 8. The reviewer named the picture
"flat cel-ink with irregular contours" and failed "an ink treatment a
viewer would place with Chinese ink painting": "desk supports, kettle and
floor, remain largely solid vector-like fills"; wanted "a coherent
wash/dry-brush material treatment across the actual player, tea set,
supports and ground—not just ornamental brush strokes." Build
`docs/redesign-v4/direction-03-amendment-07.md` §1 (one ink), §4 (Arrive)
and §5's plate, so that the whole picture, the player and table included,
is drawn by one hand.

## Read first

- `docs/redesign-v4/direction-03-amendment-07.md` §1, §4, §5 (plate
  line), "Not checked", "Assumed". It is the spec; its numbers decide.
- `docs/redesign-v4/reviews/17-round-5.md` "Axis 6" and the audit.
- `docs/redesign-v4/direction-03-amendment-06.md` §1 (the comb test and
  slit law that still stand).
- `docs/redesign-v4/captures/r6-scene/PROGRESS.md` (your lane's last
  turn: what exists, the script's `--r6` parts, the kept fails).
- Frames: `captures/round-5/E3-main-V16-light.png`, `E3-main-V16-dark.png`,
  `E2-arrive-1000-V16-dark.png`, `E5a-crate-V16-dark.png`.

## Files you own (edit nothing else)

`components/feed/scene/**`, `components/feed/contract.ts`,
`public/v4/plate-*.png`,
`docs/redesign-v4/spikes/capture-d03c-stage.cjs` (add `--r7`; leave
earlier modes), `docs/redesign-v4/spikes/make-plate.cjs`.

Another engineer (GPT-6 Astra) is editing `components/feed/stage/**`,
`components/notes/**`, `app/**`, `tests/unit/**`, `capture-v4.cjs` and
`capture-v4/**` at the same time, on the same dev server. A shader that
does not compile breaks that engineer's captures: keep the tree
compiling between saves (last turn a backtick in a shader comment did
this). If you need something from the stage, say so in your report; do
not edit it.

## Items, in this order

1. **The harness first.** `--r7` gives each object's mask and projected
   edges (amendment 07 assumed it can; `info().boxes` gives boxes only)
   and runs §1's tests 1 to 6. Run it on HEAD and keep the failing
   result as `r7.head`: the tests must fail on today's picture or they
   measure nothing. If a test passes HEAD as written, say so and tighten
   it by the ruling's own numbers, as you did for the comb test.
2. **§1(a) the line and §1(b) wash off the line**, on every object: the
   plinth, platter, arm, slab, apron, legs, crate, kettle, cup and mast.
   Capture MAIN in both themes at this point and look at 100% before
   going on.
3. **§1(c) strokes and §1(d) dry passes.** Amendment 06 §1's comb test
   runs on every pass; a pass that reads as a comb is worse than none.
4. **"Legibility beats ink on the player"**: the protected masks, the
   slab top's 2% limit, L2 at 1.6 or less (now 1.20 dark, 0.98 light).
   "Hold": nothing moves in a held frame; the steam 12u clear of the
   lantern's mask in every shot (in CRATE, dark, it crosses the lantern
   today).
5. **§4 Arrive.** The pixel law: every pixel of every frame is first
   paint's or MAIN's; line, then wash; no fleck, no stroke past its
   final length. Reduced motion stays one cut.
6. **The weather's clock stands still outside MAIN**, so the visitor
   returns to the weather he left (the reviewer: "E10's camera/weather
   composition differs from E3"; the cycle ran on to RAIN COMING while
   the road was walked). `weather.test.ts` gets the case.
7. **The plates**, re-rendered by the script after everything above, not
   re-posed. Last turn's plate run logged one `plate-phone-dark FAIL`
   line: find out what it was and report it as it is.

Held from last turn, to re-measure and report, never relabel: the 1 to 3
px speck at the kettle spout's root in region b; tide coverage; the
crate break's stagger; the object and field shares (04 §3); A01 E-2 to
E-5 on DECK and ASK; the ASK road (click, Enter, Escape twice,
`/?ask=1`); 问 at 14 px or more; rain draws.

## If the ruling does not survive the build

The design lead had no render. Where a number cannot be met, or meeting
it makes the picture worse, build the nearest thing that keeps the
ruling's intent (a contour with a pulse, tone off the geometry, visible
strokes, bare ground), say exactly what differs and why, and keep the
test's fail as a fail. Do not introduce a gradient, opacity, blur or
noise: amendment 07 leaves that to the owner. If in dark a reserve or
slit cannot be seen at all on some ground (`bed` to `topShade` is about
1.2:1), say where; do not invent a hex.

## Evidence

`docs/redesign-v4/captures/r7-scene/`: `checks.json`, `PROGRESS.md`
(resumable: update it after each item), MAIN, CRATE, DECK, ASK at V16 in
both themes, MAIN at V21 and V32, the six crops of §1 test 7 at 100%
(plinth corner, arm base, apron and a leg, kettle and cup, crate body,
floor under the table) in both themes, E3 V21 at 200%, the 320 px pair,
and Arrive at every 1/24 s plus 0, 1.0 and 2.0 s. Do not run
`capture-v4.cjs`; the orchestrator runs the official capture.

## Rules

- The dev server is on `http://localhost:3000` (use `localhost`; never
  start another; never run `next build`). Playwright: `channel:
  'chromium', headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`.
- `npm run lint` and `npx tsc --noEmit` clean at the end. Do not commit
  or push. Never touch `lib/projects/catalog.ts`,
  `lib/portfolio/profile.ts`, `content/portfolio-approvals.json`. If a
  permission is denied, stop that step and report it; no workaround.
- You do not score. Say what you see in the frames at 100%, plainly,
  including whether a stranger would still call it cel or vector.

## Report (short)

Model; files changed; each item done, partly done or not, with its
numbers; every test that fails, as a fail; what you saw in MAIN both
themes and the six crops; what you need from the stage engineer; what
you did not check.

## Continuation (2026-11-23, after the first run was cut short)

The first run hit the usage limit before it changed any file: no scene
file differs from `7a06b73`, `captures/r7-scene/` does not exist and
there is no `PROGRESS.md`. Start from item 1. Write `PROGRESS.md` as
soon as the harness runs and update it after each item, so a second cut
loses little.

Since then the stage engineer's first run was committed as a checkpoint
(the c unit, the band at rest, the notes opening): DOM chrome over the
canvas has changed and is being verified now. One thing it reported for
your lane: amendment 07 §6(b) wants the sleeve to travel from the
handoff box to the page's cover slot in steps 1 to 3, but "the existing
scene handoff already ends at the page slot", so there is nothing left
to travel. If the stage engineer names a pose it needs, the orchestrator
will pass it on; until then change nothing about the handoff.
