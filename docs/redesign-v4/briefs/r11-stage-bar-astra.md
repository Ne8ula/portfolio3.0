# Brief: the bar with the record on screen, amendment 11 §3 (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are. This is a short turn.

## Goal

The owner asked for "a unique view of a top menu/navigation bar that
usual websites have not seen before." Two bars of rings with the
record's centre off the screen were read as slashes and then as diagonal
stripes, and round 8 tripped H5 on a tile holding only the rim's lines
(16 ring-bearing tiles still fail after your last turn). Build
`docs/redesign-v4/direction-03-amendment-11.md` §3: the record's centre
comes on screen in the top-left corner. A stranger should say: "a record
tucked into the top-left corner of the page, the menu written across its
grooves, the needle resting on the page you are on."

## Keep your context small

Read only amendment 11 §3 (and 09 §3 if you need the bounds it
restates), this brief, and the files you edit. One line per test. Open
at most eight images. Stop at a clean compiling point if you pass about
two thirds of your context.

## Files you own (edit nothing else)

`components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs` (add `--r12`).

Another engineer (Fable 5.2) is building ink candidates in
`components/feed/scene/**` on the same dev server; the default picture
does not change, but the server may briefly fail to compile. Retry;
never edit a scene file.

## Items, in this order

1. **The record in the corner**: C = (16c, 16c); the hole (∅ 10c, `bed`,
   a Quiet contour, whole and on screen); the label (radius 44c, `top`,
   Quiet contour, cut by the page's top and left edges, carrying
   nothing); the three dead-wax quarter arcs at 48c, 53c and 60c. Every
   ring of the bar re-centred on C, crossing y 72c at the midpoint of
   its gap, from the top edge to the foot; the double ring and the rim
   as amendment 09; the rim's outer edge 30c at most past the last ink
   of the last word shown. Every word's rect, the stylus, the bands, the
   ground, the brushed foot, "one gap" and the grooved-record focus mark
   stand unchanged: no word moves from where it is today.
2. **The tile rule**: on every `T17` sheet, using the grid's real 200 px
   stride, no 400 × 300 tile holds a ring, groove or rim without 16c of
   a word, the stylus head, a numeral or the label in the same tile.
   If the rule cannot hold with all rings present, apply "Which wins":
   rings go from the right end inward, the rim last; never the label,
   the hole or the three grooves. Say which rings went.
3. **Quiet, by number** (MAIN at rest): loud ink 21% at most of the
   platter disc's mask; `jade` and `warm` together 3%; no loud component
   over 700 px² (919 today: say what it is now); label, hole, grooves
   and rings never over 2.6:1 against `bed`; the 320 px chrome share 5%
   at most.
4. **The probe's captures**, into
   `docs/redesign-v4/captures/r12-bar-probe/`: `bar-dark.png` and
   `bar-light.png` (the bar alone, 1920 × 128, MAIN at rest); the bar's
   `T17` tiles from E3 and from E9, each as its own 400 × 300 file named
   `tile-<E3|E9>-<x>-<y>-<theme>.png`, only tiles that hold any bar ink.
   Nothing else in that folder.
5. Tests in `--r12`, one line each (09's 1 to 5 with the new centre;
   hole, label and arcs; the tile rule; word rects equal to today's
   within 1 px); lint, tsc, unit tests; the official script with
   `--only=E3,E9,T17` into `captures/r12-dryrun/`.

Look at the bar once in each theme and say plainly what a stranger
would call it: a record and a needle, or a logo, pipes, tabs. Build it
as ruled; do not invent another bar; keep each failing test as a fail.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`.
- Do not commit or push. Never touch `lib/projects/catalog.ts`,
  `lib/portfolio/profile.ts`, `content/portfolio-approvals.json`,
  `scripts/**`, or any scene file. A permission denial stops that step;
  report it; no workaround. If your shell stops executing, stop and
  report where you were.
- You do not score.

## Report (short)

Model; files changed; each item with its numbers; which rings, if any,
went under the tile rule; what you saw of the bar in both themes; what
you did not check.
