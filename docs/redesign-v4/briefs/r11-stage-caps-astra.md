# Brief: the two caps of round 8, and two small things (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are. Nobody else is editing while
you work. This is a short turn.

## What happened

Round 8 tripped two hard caps, both from last turn's stage changes:

- **H2**, "a floor or backdrop edge ending inside the frame":
  "E9-summary-first-V21-dark and V32-dark, upper-right scene
  illustration: the green backdrop and floor/shadow end at a hard
  rectangular right boundary within the viewport. V16 carries that
  region to the viewport edge."
- **H5**, the crop test: "The isolated, almost straight pair of rules at
  x1520,y0 on T17-E6 and both T17-E9-first sheets does not disclose
  record grooves." That tile holds the bar's rim and nothing else: "one
  gap" left the index band empty and pushed the rim to the far right; on
  a DOM sheet the bar's brushed foot does not show.

## Keep your context small

Read only this brief and the files you edit. One line per test. Open at
most eight images. Stop at a clean compiling point if you pass about two
thirds of your context.

## Files you own (edit nothing else)

`components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs` (add `--r11`).

## Items, in this order

1. **The summary's plate has no straight edge inside the frame, at any
   width.** (a) Its box runs to the viewport's right edge at V16, V21,
   V32 and every width between: the picture is wide enough (the `@2x`
   file is 8064 px); the desk keeps its size and its place beside the
   text column. (b) Its left edge is not a straight cut: give it the
   brushed edge the bar's foot has (the same generator: moved 2 to 6c at
   wavelengths of 40 to 160c, no run over 140c straight, static, one
   seed), by a clip path or a mask, so the wall's wash stops as a
   painting's does. (c) Its foot: by night the floor is the page's hex
   and shows no edge; by day check that no straight line shows where
   the plate's floor meets the page; if one does, treat it as (b).
   Text stays wholly on one hex. Test (script; E9 first at V16, V21,
   V32, both themes): no straight vertical or horizontal run over 140c
   on the plate's outline inside the viewport; the plate's ink reaches
   the viewport's right edge; the desk mask's width and the name block's
   rect equal round 8's at V16.
2. **The bar's rim stands beside its last band.** Where the index does
   not show, the rim follows the last band that does (as in round 7); no
   word moves in any state (keep last turn's 0 px drift): only the rim
   and the index move when the index joins. Test: on every T17 tile of
   E3, E5c, E6, E9 and E11 that holds a ring or the rim, the tile also
   holds 16c of a bar word, the stylus head or a numeral; word drift 0.
3. **A section heading is not under the fixed bar.** On scrolled project
   pages "the section heading is largely behind the fixed navigation":
   set the scroll offset so a heading brought to the top by the index,
   by `#element` or by the capture's scroll lands whole under the bar's
   foot. Test: after each index click on two project pages, the active
   heading's rect is whole and 24c or more under the bar.
4. **The cue follows the shot.** In E5b "CRATE · OPEN lingers while the
   header already says DECK": the cue's legend clears or changes when
   the shot does.
5. **Checks and captures**: `--r11` with the tests above, one line each;
   lint, tsc, unit tests; the official script with `--only=` for E9
   (three widths, both themes), the E6 scrolled frames, E5b and the T17
   sheets, into `captures/r11-dryrun/`.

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
- You do not score. Keep each failing test as a fail.

## Report (short)

Model; files changed; each item with its numbers; what you saw in E9 at
V21 and in the bar's last tile; what you did not check.
