# Brief: speed, and the owner's four plain points (portfolio-engineer)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

The owner tested the live site: `docs/redesign-v4/owner-direction-13.md`
(read "His words", "What is already plain" and "His answer, in his
words"; they win over every amendment). A design lead is ruling the rest
of that direction at the same time (`direction-04-amendment-09.md`): this
run does what needs no ruling. Read also
`docs/redesign-v4/captures/b5-scene/PROGRESS.md` (the note for the stage
at its top; the newest run's section; where the next run starts).

Files you own: `components/feed/scene/**`, `components/feed/contract.ts`
(addition only), `public/v4/plate-*.png`,
`docs/redesign-v4/spikes/capture-d03c-stage.cjs`,
`docs/redesign-v4/spikes/make-plate.cjs`.

0. **First, the proof of the branch cleanup** (commit 96250ec removed
   the earlier sites' code with no dev server running, so no frame was
   taken; it moved the covers painter to `components/feed/scene/covers.ts`
   and made `/v4-scene` canvas only). Before you change anything:
   re-take the eight frames of
   `docs/redesign-v4/captures/b7-scene/headroom/after/` the way scene
   run 8 took them and report each difference (repeat noise is up to 8
   px at 1/255); take CRATE at V16 by night and compare its sleeves
   with `captures/round-13/E5a-crate-V16-dark.png` by eye (the cream
   oval is gone since); run the road on `/`, `--b5` and `--b6` and
   compare with run 8's lines (76 PASS and 10 FAIL; 102 and 5; 14
   PASS). A new fail here is the cleanup's until shown otherwise: stop
   and report it before the items below.
1. **Speed.** He: "the website currently runs laggy, I have GPU
   acceleration on, and with no games running. So ensure it optimize
   it." (Since this brief was written, scene run 8 at 7b0ff25 cut the print
   program: ready in a fresh profile is now 3.4 to 3.7 s by night and
   1.7 to 1.9 s by day; frame time was not measured. The targets below
   stand.) Measured by the orchestrator before that run: `/` in a fresh browser profile
   took 50 s to reach ready. Targets on this machine at 1920×1080: a
   frame within 16.7 ms (median) and 25 ms (95th percentile) in MAIN
   idle, MAIN in rain, the sleeve view, the tea view, ASK ready and
   contact; ready within 3 s on a first visit and 1.5 s warm; no frame
   rendered while nothing moves. Measure first (the stage engineer's
   `node docs/redesign-v4/capture-v4.cjs speed --only=SPEED` if it has
   landed, else your own), then cut the largest costs first and report
   each one's saving: the print program's compile and link time
   (smaller program, compile off the critical path, a plate shown until
   it is ready as first paint already does); frames rendered every tick
   because the lantern sways (render on demand; a lower rate for slow
   motion; redraw only what changed); the mirrored second draw; the
   figure's 16,800 pieces; the water; the id and aux targets' sizes;
   the device pixel ratio. No change to the picture beyond what is
   named in the report; prove it by pixel differences.
2. **Nothing is removed (his point 7).** In CRATE, the sleeve view, the
   tea view, ASK and contact, every object stays drawn where it stands
   (the rules that do not draw a neighbour the frame would cut, and the
   tea view's wipe of the player and crate, are withdrawn); an object
   may run off the frame's edge. `info().hidden` reports none. Picking
   and hover are off for everything but the view's own subject until
   the stage leaves the view (the stage already ignores them; make the
   scene not outline them).
3. **The three real stems go (his point 9)**, with their leaves, their
   reflection and their lit leaves; the wall's shadows stay.
4. **The lantern's ribs go (his point 4)**: "the lines on the lantern
   make it less realistic". Keep the smooth outline, the glow core to a
   red limb and the gore shading as soft tone only; it must not return
   to a flat orange shape.
5. **DONE at 7b0ff25; skip.** The "floating oval": a cream record-label oval drawn on the
   table right of the sleeves in CRATE, at about (1639, 769) at V16
   (`captures/round-13/EX-focus-crate-V16-dark.png`): find and fix.
6. `make-plate.cjs` on every plate (its foot test must still pass),
   `--b5`, `--b6` in full (every fail kept; say which lines these four
   points make stale and bring those lines to his words), the road on
   `/`, PROGRESS.md updated.

The owner is using this dev server: check each shader change compiles
before saving and never leave the scene blank. A stage engineer is
editing `components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, `lib/portfolio/profile.ts` (one field, by the owner's
word) and the capture scripts: never touch its files. One capture at a
time; close every Playwright browser in a `finally`; none of yours
alive when you report; touch no process that is not yours. Dev server
on `http://localhost:3000` (`localhost`; never start another; never
`next build`). `npm run lint`, `npx tsc --noEmit` clean at the end; the
unit run from a capital-`C:` directory. Do not commit, stage or push;
do not delete files; never touch the fact files, the approvals file,
`docs/agent-handoff.md`, `scripts/**`, `rubric.md`, `CLAUDE.md`. A
permission denial stops that step; report it. You do not score. If you
pass about two thirds of your context, stop where lint and tsc are
clean, write where you are in PROGRESS.md, and report.

Report (short): model; files changed; the six items done, partly done
or not, with numbers (each view's median and 95th percentile frame
time before and after; time to ready fresh and warm before and after;
each saving); every failing test kept as a fail; the frames I should
open (full paths); what you did not check.
