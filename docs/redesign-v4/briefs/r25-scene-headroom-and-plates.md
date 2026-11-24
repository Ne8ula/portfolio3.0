# Brief: shader headroom, the plates' foot, the jade bake-off's harness (portfolio-engineer)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

Round 13 scored capped 6, 10, 9, 8, 9, 6, 6: a hard cap (H2) tripped on
a plate and no axis improved. Read
`docs/redesign-v4/reviews/27-round-13.md` ("Hard caps", "The
orchestrator's audit", "Change of approach") and, in
`docs/redesign-v4/captures/b5-scene/PROGRESS.md`, the note for the
stage at its top and the run 7 section. A design lead is ruling the
jade's candidates, the light theme, the mist and the sheet's turn at
the same time (`direction-04-amendment-08.md`, not yet written): this
run prepares the ground and fixes what needs no ruling. Do these four
things, in order, and stop.

Files you own: `components/feed/scene/**`, `components/feed/contract.ts`
(addition only), `public/v4/plate-*.png`,
`docs/redesign-v4/spikes/capture-d03c-stage.cjs`,
`docs/redesign-v4/spikes/make-plate.cjs`.

1. **Shader headroom.** The print shader failed to link three times in
   the last run and the scene drew nothing on the owner's dev server
   for about ten minutes; you reported it "near the limit of what the
   compiler links". Make it smaller before anything else is added:
   find what is largest (the grown bamboo read in the shader, the
   per-material branches, the mirror, the figure's thrown light) and
   move work out of the fragment program (bake the bamboo and other
   static fields to a texture or an aux target once per resize or per
   weather state; fold branches into data), with no change to the
   picture: prove it by a pixel difference of MAIN, the sleeve view,
   the tea view and ASK at V16 in both themes against the frames
   before (report the largest difference). Report the fragment
   source's size before and after and the harness's time to ready in a
   fresh profile by night and by day (43 s and 21 s last run): the
   owner's first visit must not wait on a compile; if ready on a fresh
   profile is over 5 s, say what the visitor sees meanwhile and bring
   it down. Add a `--b6` check that the print program links and that a
   frame is drawn within a bound.
2. **H2: the plates' foot.** In
   `captures/round-13/E9-summary-first-V21-dark.png` the summary
   plate's lower edge shows as a level line: its water is lighter than
   the page's ground since the far water began mirroring the wall. In
   every plate (`plate-summary-*`, `plate-phone-*`, `plate-about-*`,
   `plate-arrive-*`), in both themes, the rows at the foot and the
   columns at any side that meets the page inside the frame must equal
   the page's ground hex within 2/255 (the water returns to `bed`
   before the plate's edge, as MAIN's bottom 12% does), with no visible
   ramp line. Put that test in `make-plate.cjs` so a plate that fails
   it is not written silently, re-render all plates, and open
   `plate-summary-dark` and `-light`.
3. **A harness for the jade's bake-off.** The design lead is defining
   three candidates different in kind for the disc and the gourd. Build
   the switch now, without enlarging the shader: `/v4-scene?jade=0|a|b|c`
   (`0` the present build), each candidate a small set of constants or
   a replaced function compiled as its own program variant chosen at
   scene creation (never a runtime branch across all four), and a
   capture `--b7 --only=jade` that writes, per candidate, the disc and
   the gourd at 200% in MAIN and the sleeve view by night and day into
   `docs/redesign-v4/captures/b7-jade/src-<letter>/`. Candidates `a`,
   `b`, `c` are placeholders equal to `0` until the amendment lands;
   the next run fills them.
4. **Look for a "detached floating oval"** the reviewer reports on the
   table right of the sleeves in CRATE (`captures/round-13/
   E5a-crate-V16-dark.png`, `EX-focus-crate-V16-dark.png`): a record's
   label drawn without its disc, perhaps the platter's label seen while
   the disc is thin or hidden. Open the second frame at 100%; fix it if
   it is the scene's.

Then `make-plate.cjs`, `--b5` and `--b6` in full (every fail kept), the
road on `/`, and PROGRESS.md updated.

The owner is looking at this dev server: check each shader change
compiles before saving and never leave the scene blank. The stage
engineer is editing `components/feed/stage/**`, `components/notes/**`,
`app/**`, `tests/unit/**` and the capture scripts: never touch its
files. One capture at a time; close every Playwright browser in a
`finally`; none of yours alive when you report; touch no process that
is not yours. Dev server on `http://localhost:3000` (`localhost`; never
start another; never `next build`). `npm run lint`, `npx tsc --noEmit`
clean at the end; the unit run from a capital-`C:` directory (235 of
235 now). Do not commit, stage or push; do not delete files; never
touch the fact files, the approvals file, `docs/agent-handoff.md`,
`scripts/**`, `rubric.md`, `CLAUDE.md`. A permission denial stops that
step; report it. You do not score. If you pass about two thirds of your
context, stop where lint and tsc are clean and report.

Report (short): model; files changed; the four items done, partly done
or not, with numbers (shader size before and after; time to ready; the
largest pixel difference; each plate's foot); every failing test kept
as a fail; the frames I should open (full paths); how the next run
fills a jade candidate; what you did not check.
