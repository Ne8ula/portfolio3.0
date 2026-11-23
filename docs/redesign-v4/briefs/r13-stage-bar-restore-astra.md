# Brief: the bar back to round 7's rings, keeping what was gained (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are. Nobody else is editing while
you work. This is a short turn.

## Why

Round 9 tripped two hard caps, both on the bar you built last (amendment
11 §3, the record in the top-left corner):

- **H2**, "a clipped object or chrome": "E3 V21/V32, upper-left: the
  navigation's record emblem is cut by both viewport edges ... this
  clause supplies no intentional-bleed exception."
- **H5**, the crop test, on the bar's word tiles: "Bowed separators,
  conventional navigation and wavy boundary do not independently
  communicate a record/player idiom."

That bar also lost its cold probe. The bar of round 7 (amendment 09) is
the only one of the three that has scored without a cap. Which bar the
site finally keeps is the owner's decision and he has been asked; until
he answers, the tree goes back to round 7's rings. This is a restore,
not a design.

## Keep your context small

Read only this brief, `git show 20d49a0:components/notes/bar-geometry.ts`
(round 7's geometry, for the numbers) and the files you edit. One line
per test. Open at most six images.

## Files you own (edit nothing else)

`components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs` (add `--r13`).

## Items

1. **Rings as round 7's**: the record's centre at C = (−320c, −260c),
   off the screen; no hole, no label, no dead-wax arcs; nothing of the
   bar drawn onto or cut by a viewport edge except the rings and the
   stylus tube as round 7 had them; the stylus head on the present
   band's post with its `jade` groove, as round 7.
2. **Keep, exactly as they are today**: every word's rect (no word moves
   between states: 0 px); "one gap"; the grooved-record focus mark; the
   contact card and its place under `CONTACT`; the brushed foot; the
   theme and weather dots; hover and present grooves.
3. **The rim and the tile rule**: the rim (round 7's two rings) stands
   beside the last word or numeral shown, its outer edge 30c at most
   past that ink. On the real T17 grid (400 × 300 tiles, 200 px stride,
   E3, E5c, E6, E9, E11 at V16, both themes) no tile holds a ring or the
   rim without 16c of a bar word, the stylus head or a numeral in the
   same tile. If the rim cannot meet that where the index is absent,
   move it left until it does; if a ring cannot, it goes (from the right
   end inward). Say what moved or went.
4. **Quiet bounds in MAIN at rest**, one line: loud ink against the
   platter's mask (21% allowed), largest loud component (700 px²
   allowed), rings 2.6:1 at most, chrome at 320 px (5% allowed).
5. `--r13` with the tests above; lint, tsc, unit tests; the official
   script with `--only=E3,E5c,E9,T17` into `captures/r13-dryrun/`.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`.
- Do not commit or push. Never touch `lib/projects/catalog.ts`,
  `lib/portfolio/profile.ts`, `content/portfolio-approvals.json`,
  `scripts/**`, or any scene file. A permission denial stops that step;
  report it; no workaround.
- You do not score. Keep each failing test as a fail.

## Report (short)

Model; files changed; each item with its numbers; what moved or went
under the tile rule; what you saw of the bar at V16 and at V21; what you
did not check.
