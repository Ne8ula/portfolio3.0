# Brief: scene turn for amendment 08 — a fill is a stroke (portfolio-engineer)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

Round 6 left axis 6 (aesthetics) at 8. The reviewer named the picture
"flat ink-colored contour/toon rendering": "hard polygon fills with
scratch outlines, not convincing brush/ink masses"; wanted "actual
brush-and-ink treatment rather than polygonal toon shading with loose
contour duplication". It is the fourth wording of one fault, and each
earlier answer changed a shape's edge and left it a polygon. Build
`docs/redesign-v4/direction-03-amendment-08.md` §1, §2, §3's frame 0 and
Arrive, §5's scene part and every plate: masses painted as strokes, a
few heavy bone strokes instead of an outline, bare paper, and a night
that reads as the day does.

## Read first

- `docs/redesign-v4/direction-03-amendment-08.md` §1, §2, §3, §5 ("The
  lit band", "Leaves and lantern"), §6(b), "Not checked", "Assumed". It
  is the spec; its numbers decide. Note what it deletes from 07 §1.
- `docs/redesign-v4/reviews/18-round-6.md` "Axis 6" and the audit.
- `docs/redesign-v4/captures/r7-scene/PROGRESS.md` (your lane's last
  turn: `lines.ts`, the warp, `--r7`, the kept fails).
- `docs/redesign-v4/direction-03-amendment-06.md` §1 (the slit law and
  comb test that still stand).
- Frames in `captures/round-6/`: `E3-main-V16-light`, `E3-main-V16-dark`,
  `E5c-deck-V16-dark`, `E2-arrive-0000-V16-dark`.

## Files you own (edit nothing else)

`components/feed/scene/**`, `components/feed/contract.ts`,
`public/v4/plate-*.png` (new `plate-arrive-*` included),
`docs/redesign-v4/spikes/capture-d03c-stage.cjs` (add `--r8`; leave
earlier modes), `docs/redesign-v4/spikes/make-plate.cjs`.

Another engineer (GPT-6 Astra) is editing `components/feed/stage/**`,
`components/notes/**`, `app/**`, `tests/unit/**`, `capture-v4.cjs` and
`capture-v4/**` at the same time on the same dev server. Keep the tree
compiling between saves. Do not edit a stage file; say in your report
what you need from it.

## Items, in this order

1. **The harness.** `--r8` gives each face's polygon, stroke ids and the
   bone mask, and runs §1's tests 1 to 5 and §2's contrasts. Run it on
   HEAD and keep the result as `r8.head` in a file the later runs do not
   overwrite (last turn's `r7.head` JSON was lost that way).
2. **§1 (a) to (d): mass, stroke, paper, depth**, on the slab, apron,
   legs, stretcher, plinth, tray, crate body, kettle and the floor
   washes. Start with one part (the right leg or the apron) and look at
   it at 100% in both themes before doing the rest: if bare `bed` on a
   face in front of the wall reads as a hole, not as paper, say so and
   take the nearest reading that still shows a stroke's start, a dry end
   and ground (for example paper only at corners and the tail).
3. **§1 (e) bone strokes and (f) thin line.** Six to ten in MAIN, never
   doubled, never a tick; the stroke under the slab, as built, is the
   model. 07's ribbons from crease edges, split hairs and corner passes
   go. No line under 3u lighter than its ground.
4. **§2 Night.** The room's and objects' tones, `glass` bone strokes on
   the edges toward the lantern, no `jade` on an object's edge at rest
   (E5c dark shows slivers on the plinth today). H3 wins: L2 at 1.6 or
   less (1.37 dark now); the ruled fallback is in §2. If `glass` strokes
   read as wireframe, not as light on edges, say so plainly.
5. **§5's scene part.** The lit band low behind the table (bare paper by
   day, off by night), leaves one step from the wall, the halo one step.
   The pose does not change. The 320 px share test is yours.
6. **§3 frame 0 and Arrive.** Frame 0 is MAIN whole in its body tones;
   the two seconds add laps, loads and bone strokes group by group and
   end on the needle drop; 07's pixel law stands. As soon as frame 0
   exists, render `public/v4/plate-arrive-dark.png` and
   `plate-arrive-light.png` (3840 × 1080) with `@2x` twins and write
   their names, sizes, the scale and anchor at which the stage must lay
   them, and whether a plate per size class is needed, into
   `PROGRESS.md`: the stage engineer builds first paint on them and is
   waiting for that note. Re-render them at the end.
7. **Two things for the stage.** (a) At the notes handoff the 3D
   sleeve's cream backing shows for one frame: `turnSleeve(null,
   { instant: true })` schedules a render instead of finishing before
   the DOM takes over; make the hide complete synchronously at the
   handoff callback. (b) §6(b): at rest in MAIN the crate's front sleeve
   and the platter's label are the record last played, with no sleeve
   raised and no `jade` strip. Check what the scene does today; if the
   stage needs a call for it, add it to `contract.ts` and write its name
   and signature into `PROGRESS.md` early.
8. **Every plate**, re-rendered by the script, not re-posed.

Held, to re-measure and report, never relabel: L2; object and field
shares; the pose in mm at V21 (2 to 17 mm off last turn, cause not
found: find it if it is in your lane); A01 E-2 to E-5 on DECK and ASK;
the ASK road; 问 at 14 px or more; rain draws; off-token share;
`plate-phone-dark` F3; `weather.test.ts` stopping at a roof assertion
before its new case (make the case reachable if it is in your files).

## If the ruling does not survive the build

The design lead had no render. Where a number cannot be met, or meeting
it makes the picture worse, build the nearest thing that keeps the
intent (painted masses with a start and a dry end, a few confident heavy
strokes, bare paper, no outline of doubled scratches), say exactly what
differs and why, and keep the test's fail as a fail. No gradient,
opacity, blur or noise: that is the owner's rule.

## Evidence

`docs/redesign-v4/captures/r8-scene/`: `checks.json`, `r8-head.json`,
`PROGRESS.md` (write it when the harness runs; update after each item),
MAIN, CRATE, DECK, ASK at V16 in both themes, MAIN at V21 and V32, the
six crops at 100% in both themes (plinth corner, arm base, apron and a
leg, kettle and cup, crate body, floor under the table; last turn the
"apron and a leg" crop showed the kettle: check each crop shows what its
name says), E3 V21 at 200%, the 320 px pair, Arrive at every 1/24 s plus
0, 1.0 and 2.0 s. Do not run `capture-v4.cjs`.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`.
- `npm run lint` and `npx tsc --noEmit` clean at the end. Do not commit
  or push. Never touch `lib/projects/catalog.ts`,
  `lib/portfolio/profile.ts`, `content/portfolio-approvals.json`. A
  permission denial stops that step; report it; no workaround.
- You do not score. Say what you see at 100% in both themes, plainly,
  including whether a stranger would still say toon, polygon or pen
  sketch.

## Report (short)

Model; files changed; each item done, partly done or not, with its
numbers; every test that fails, as a fail; what you saw in MAIN both
themes and the six crops; what the stage engineer needs to know; what
you did not check.
