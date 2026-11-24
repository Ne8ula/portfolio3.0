# Brief: amendment 07, scene (portfolio-engineer; Astra if Fable is out)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

Round 12 scored capped 7, 10, 9, 9, 9, 7, 10. Impact and aesthetics are
under 9, and every finding behind them but one is the scene's. The
design lead ruled the fixes in
`docs/redesign-v4/direction-04-amendment-07.md`. Build its scene side.
Fresh reviewers score real captures right after: each item is done when
it looks right in a frame you opened in its final state.

## Read first (keep it to this)

- `docs/redesign-v4/reviews/26-round-12.md`: "What each axis under 9
  lacks", "Ranked defects", "Short of the owner's later words", "What
  must not change".
- `docs/redesign-v4/direction-04-amendment-07.md`, all of it (86
  lines). Where a first choice fails its test or its look, take the
  stated Fallback without asking and say so.
- The owner's words where a look is in doubt: "His words" in
  `owner-direction-09.md` (with answers 5, 7, 8, 9 and the tenth
  point), `-11.md`, `-12.md`. They win over the amendment.
- `docs/redesign-v4/captures/b5-scene/PROGRESS.md`: the note for the
  stage at its top, and how the jade family is built today.
- Images (fourteen at most over the run, your own included): in
  `docs/redesign-v4/captures/round-12/` `EX-jade-compare.png`,
  `E3-main-V16-dark.png`, `E8-about-V16-dark.png`,
  `EX-guide-compare.png`; in `docs/redesign-v4/refs/owner/`
  `owner-6-glass-pagoda-silhouette.png`.

## Files you own (edit nothing else)

`components/feed/scene/**`, `components/feed/contract.ts` (addition
only; the amendment asks for no change), `public/v4/plate-*.png`,
`docs/redesign-v4/spikes/capture-d03c-stage.cjs` (add `--b6`),
`docs/redesign-v4/spikes/make-plate.cjs`.

## Items, in the amendment's order (a cut loses the end)

1. **§1 jade:** the disc, then the gourd, by the new construction (what
   lies under the body, with milk over it; the lit rim band; light
   through the gourd). Open a 200% crop of each beside
   `refs/owner/d09-2-jade-vinyl-material.png` in its final state: stone
   or milky glass, or still a painted solid? The reviewer's question
   decides, not the numbers; walk the Fallback ladder if it still reads
   as paint.
2. **§4 the main view's field:** quieter, with nothing removed in kind
   (his bamboo, his small lights, his water stay). Measure the
   amendment's edge-energy ceiling yourself on the 320 px copy of MAIN
   against round 12's frame (`captures/round-12/E3-main-V16-dark.png`)
   and against `owner-6`; open MAIN at V16 and at 320 px.
3. **§2 the tea view:** the ring, the liquid, the right half. The owner:
   "I was hoping for the camera to move on top of the cup": the view
   stays from above; never a horizon.
4. **§3 the figure:** its light and layering, by night and by day; the
   panda's form and lazy poses stay. Open ASK ready at V16 and at
   320 px beside `refs/owner/d07-3-animus-guide-b.jpg`, and the light
   theme's frame.
5. **§5's strip:** the opened cover's inside face carrying that
   record's picture (the stage engineer supplies the painter's picture
   layer; if it has not landed, build to the painter as it is and say
   what waits).
6. **§7's deal** (the six sleeves from the crate onto the project
   list), only if the first five are done and looked at.
7. Day constants (no tuning); `make-plate.cjs` on every plate; each
   script test of the amendment that is the scene's as one line in
   `checks.txt`; `--b5` and `--b6` in full, every fail kept as a fail;
   the road on `/`.

Hold throughout: the vinyl road runs on `/`; L2 by the scene's masks at
3:1 or less in both themes (2.2 to 2.7 dark aimed); nothing clipped but
the lantern's core; nothing cut at V16, V21, V32 in MAIN, CRATE, the
sleeve view, the tea view, ASK and contact; reduced motion an instant
swap; no fact drawn in the canvas; the facts untouched; everything in
the review's "What must not change".

## Concurrency, the owner's machine

The stage engineer (portfolio-engineer-astra) is editing
`components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`, `capture-v4/**` and
`spikes/capture-d03c-chrome.cjs` on the same dev server; its
uncommitted edits are in the tree: never edit, stage or revert them.
The owner is looking at this dev server: check each shader change
compiles before saving (no backtick inside a GLSL comment in a template
string; `npx tsc --noEmit 2>&1 | tail -5` after each save; load
`/v4-scene` once) and never leave the scene blank. One capture at a
time; close every Playwright browser in a `finally`; before you report
confirm none of yours is alive. Touch no process that is not yours.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`).
- `npm run lint` and `npx tsc --noEmit` clean at the end; the unit run
  from a capital-`C:` directory (`cmd.exe //c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
  tail -8`; 226 of 226 now).
- Do not commit, stage or push. Do not delete files. Never touch the
  fact files, the approvals file, `docs/agent-handoff.md`,
  `scripts/**`, `rubric.md`, `CLAUDE.md`. A permission denial stops
  that step; report it; no workaround. You do not score.
- Update `docs/redesign-v4/captures/b5-scene/PROGRESS.md` after every
  item. If you pass about two thirds of your context, stop where lint
  and tsc are clean, write exactly where you are, and report: a next
  run continues from that file.

## Report (short)

Model; files changed; each item done, partly done or not, with its
numbers and whether a Fallback was taken; every failing test of the
last full block, kept as a fail; what a stranger would see of the jade,
the main view at 320 px, the tea view and the figure; the frames I
should open (full paths), marking which you opened in their final
state; what changed for the stage engineer; where a next run starts;
what you did not check.
