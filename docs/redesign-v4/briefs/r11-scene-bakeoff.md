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
