# Brief: the top navigation bar, amendment 09 (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## What happened, in five lines

- Amendment 08 §5 took the top band out of the main shot (a desk list
  under the role, three Sides in a corner). You built that last run; it
  is in the tree at checkpoint `78e346c`.
- The owner overruled it: "the top navigation bar should be aesthetic as
  well a unique view of a top menu/navigation bar that usual websites
  have not seen before." MAIN keeps a top navigation bar.
- The design lead ruled the bar in
  `docs/redesign-v4/direction-03-amendment-09.md`: "The menu is one
  record too large for the screen: the top of the page is a strip across
  its bands, each band is a place to go, and the needle rests in the band
  you are in."
- Your last run ended when its context filled, with no report. Its other
  work stays (the cue as legend, the return, the tall screen, Tencent's
  element, first paint over the arrive plate, in progress).
- The scene turn for amendment 08 is committed (`22cf74e`): the canvas is
  stable now and nobody else is editing while you work.

## Goal

Build amendment 09: one bar, the same on the nine states, every DOM
sheet and the server's first paint. It replaces the desk list and the
corner in MAIN **and** round 6's band everywhere else (the four
destination Sides, the way-back Player, the weather Side, the theme
pair). Then finish first paint with the bar.

## Keep your context small (the last run died of it)

- Read only: amendment 09 whole; amendment 08 §3 and §6(b); this brief;
  the files you edit. Do not re-read earlier amendments, reviews or
  RESUME.
- Never print a checks JSON or a long log into your context: have your
  script print one line per test (name, pass or fail, the number) and
  read that. `captures/r8-stage/*.json` are megabytes: do not open them.
- Open at most twelve images in the whole turn.
- If you pass about two thirds of your context, stop at a clean,
  compiling point and report.

## Files you own (edit nothing else)

`components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs` (add `--r9`).

## Items, in this order

1. **The bar's form (09 §2)**, as one component used by the stage and by
   every DOM sheet: the `bed` ground 128c tall with its brushed foot; the
   rings about C = (−320c, −260c); the bands and their words on one
   baseline; the place band with `[data-place]`, `BACK TO THE …` and
   `ESC`; the stylus head on the present band's post with its `jade`
   groove; the double ring, the rim; `W 晴`/`雨`, `NIGHT` and `DAY`; the
   `RECORDS` index as a last band where it shows today, not in MAIN at
   rest. SVG or canvas-free DOM, token hexes, no opacity. In c.
2. **States (09 §2 "States")**: hover is the groove without the stylus;
   focus adds the 3c ring ∅ 28c at the post; the `jade` dot on the
   present theme and on `W` while held; the head lifting and landing in
   four steps on a change of place; reduced motion one cut.
3. **Remove what it replaces**: the desk list and corner; the band's
   loose Sides, way-back Player, weather Side and theme pair in every
   state and on every page. Other Players, the cue Side and the scroll
   Side stay as built. Every route and return that worked must still
   work: one click to `/projects`, one to the contact slip, the theme
   switch, the weather hold, Escape and the way back from each of the
   eight other states, number keys.
4. **Fit (09 §2 "Fit")** at 1280, 1024 and 768 wide; phones keep the top
   line they have.
5. **First paint (08 §3 with 09's change)**: the server's first screen of
   `/` is header b and the bar at E3's rects over `plate-arrive-<theme>`
   (3840 × 1080, `@2x` twins; lay it at `width: calc(3840 * u); height:
   calc(1080 * u); left: calc(50% - 1920 * u); top: 0`, u the scene's
   unit, one plate for every width); the canvas's first frame replaces
   the plate in one frame; lettering never moves. The scene's new
   `setPlayed(index | null)` exists for 08 §6(b); check that your return
   uses it and that the front sleeve and platter label follow the record
   last played.
6. **Tests 1 to 5 of 09** in `--r9`, one line each; then the official
   script with `--only=` on what changed, into `captures/r9-dryrun/`.
   Where a capture step reached a control that no longer exists (a band
   Side, the theme pair), point it at the bar's band.

## If the ruling does not survive the build

The design lead had no render and no font metrics. It named its own
doubts: the bar may be wider than 1400c (then "Fit" applies); at the
right end the rings are nearly straight and may read as slashes; Quiet
rings 1.5c wide may be too faint by night; the cut tube may read as a
stray stroke. Build it as ruled, look at it in both themes, and say
plainly what you see. Do not invent a different bar: report, and keep
each failing test as a fail.

## Evidence

`docs/redesign-v4/captures/r9-stage/`: the bar in MAIN at V16 in both
themes, at V21 and V32 dark, in CRATE, DECK and on a project page, a
hovered band, a focused band, 1024 wide, E1 first paint beside E2's
first frame; a one-line-per-test `checks.txt`.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`.
- `npm run lint`, `npx tsc --noEmit` and `npm run test:unit` clean at the
  end (unit tests from a capital-`C:` working directory; update or
  delete `tests/unit/main-chrome.test.ts` as the bar requires). Do not
  commit or push. Never touch `lib/projects/catalog.ts`,
  `lib/portfolio/profile.ts`, `content/portfolio-approvals.json`,
  `scripts/**`, or any scene file. A permission denial stops that step;
  report it; no workaround.
- You do not score.

## Report (short)

Model; files changed; each item done, partly done or not; each of tests
1 to 5 with its numbers, fails as fails; what you saw of the bar in both
themes (does it read as a record and a needle; are the rings visible by
night; does the right end read as slashes); what you did not check.
