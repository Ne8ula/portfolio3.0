# Brief: the scene's part of owner direction 13 (portfolio-engineer; relaunched from PROGRESS.md until done)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

**This brief is more than one run.** First read
`docs/redesign-v4/captures/b5-scene/PROGRESS.md` (the note for the stage
at its top, the newest run's section, "where the next run starts") and
continue from there: do not redo an item it marks done. Then read
`docs/redesign-v4/direction-04-amendment-09.md`: its head, the section
of the item you are on, §10 and "Order" (not the whole file at once).
The owner's words in `docs/redesign-v4/owner-direction-13.md` win over
the amendment, over this brief and over you. Each section's
**Fallback** is yours to take without asking; say when you took one.

Files you own: `components/feed/scene/**`, `components/feed/contract.ts`
(additions only), `public/v4/plate-*.png`,
`docs/redesign-v4/spikes/capture-d03c-stage.cjs`,
`docs/redesign-v4/spikes/make-plate.cjs`.

## Two things that hold through every item

- **The print shader is near the compiler's link limit** (2,686 slots
  by night after run 8). Nothing in this brief adds a term to the print
  fragment: change constants, delete terms, or build outside it
  (geometry in a family that exists, a small program of its own). Check
  each shader change compiles and links, in a new profile, before you
  save it. **Never leave the scene blank: the owner is using this dev
  server while you work.**
- **The speed budget is part of the task.** He: "Also the website
  currently runs laggy, I have GPU acceleration on, and with no games
  running. So ensure it optimize it." A frame within 16.7 ms at
  1920×1080 in every view (95th percentile; none over 33 ms after
  ready), ready within 3 s on a first visit, nothing rendered while
  nothing moves (amendment 09 §10: what may move at rest in each view,
  and what is given up first). The measure is `node
  docs/redesign-v4/capture-v4.cjs speed --only=SPEED` (it writes
  `SPEED.txt`): run it before your first change and after your last in
  every run, and put both sets of numbers in your report.

## Items, in the amendment's order (most valuable first; a cut loses the end)

Before building anything the stage needs, write the `contract.ts`
addition into PROGRESS.md's note for the stage: the tea's `level` and
`layer` with a call to set the layer, `fieldHex` by layer and the
field's radius (284u); `coverBox` and a start in the sleeve view's
first beat with the disc 18% out at a given angle; a frame counter; the
figure's ten marks; the water's counts; every object's box and whether
it is drawn.

1. **§10's deletions, counted, with what is already in hand.** The
   terms the amendment deletes from the print fragment (the mirror's
   fade with depth, the valves' fifteen dashes, the disc's dashes,
   "inside reflections only", every term of the three stems, the ribs,
   the five thrown lights, the tea's graded band and shallows), each
   taken out with the item that replaces it; the slot count printed
   beside run 8's (aim 2,300 by night). And §7's bleed law, his point
   7: "None of the objects should be deleted when the user clicks on
   the vinyl crate, or the gourd, etc. The rest of the objects should
   stay in the scene, just render it unclickable unless the user
   presses ESC, or navigates from the top bar." All eight objects drawn
   in all five views at V16, V21 and V32; no object side-cut at one
   width and not another (§7 (c), (d)); no outline, tag or lift on an
   object that is not the view's own.
2. **§1, the water.** He: "Water is too dark, I can barely see the
   reflections and ripples, the desks did not fully reflect." and "1B
   (ensure the lighting is also properly reflected)"; of `refs/owner/d13-6`
   and `d13-7` (open both): "what it should feel like (not the color)
   but the reflections, the water ripples, how the water actually looks
   like". Tone W and the table's whole mirror first; then the gaps; the
   lights (the lantern's column, the valves in the mirror, the far
   lamps' marks); the rings.
3. **§2, the tea (the scene's half).** He: "The cup should be empty
   now, the about page should add a new pouring animation, and then
   expand on the teacup. ... The liquid should feel like those
   multilayered glass effects in minecraft" (`refs/owner/d13-1`) and
   "2A (make the interaction feel like the user is drinking the tea
   slowly, also fix the steam, it's weird)", "3A". The cup empty at
   rest; the pour; the three bands over the deep middle; the sip (the
   tip, the level falling one pane, the tide line); the pour back; the
   return; the steam re-ruled (never a cream slash; none 4 s after a
   sip).
4. **§6, the room out of focus behind the contact object.** He: "The
   Fog behind it feels cheap and fake." and "9A (Like blurred out of
   focus)". The focus pass as its own small program, the gourd sharp;
   CONTACT still at ready (the frame counter does not move). The
   card's mesh keeps its outline (the stage rebuilds the DOM object).
5. **§3, the panda.** He: "The Panda feels off. It should be an
   abstract panda with the particles comprising the ink strokes like
   the second reference image" (`refs/owner/d13-2`; open it) and "5A",
   "6A (Idle look)". The ten marks and the rise first; then idle, the
   turn to a hovered question, the answer, unavailable, close. No more
   particles than today; one instanced draw; idle motion in the vertex
   stage. Take the 320 px copy yourself and walk the Fallback ladder if
   it is not a panda.
6. **§5, bamboo and rain.** He: "Add more short bamboos on the screen,
   keep the ones already here.", "7A", and "Remove the 3D bamboo on the
   right side, the scene feels too busy especially when its raining."
   Ten to fourteen short culms as shadows in three or four groves; the
   bamboo target printed once and swayed by the read's offset; rain to
   60 streaks and 12 rings. (The stems are out since r26 if PROGRESS
   says so.)
7. **§4, the lantern to the amendment's numbers.** He: "Also the lines
   on the lantern make it less realistic." (The ribs are out since r26
   if PROGRESS says so: bring the silhouette, the core-to-limb fall and
   the crescent to §4's tests.)
8. **§8, `coverBox` and the start in the sleeve view's first beat.**
   He: "There should be a clean transition between the project's page
   to any of the 3D scene, especially a transition between the
   project's page to taking the vinyl out." and "10A".
9. **Amendment 08 §1, the jade bake-off's candidates** (`JADE_CANDIDATES`
   in `jade.ts`: a Film, b Stone, c Frost; inside §10's ceiling; `--b7
   --only=jade` into `captures/b7-jade/src-<letter>/`). Only if the
   orchestrator has not already run it apart: PROGRESS says.
10. **Closing each run:** `make-plate.cjs` on every plate (the lighter
    water changes every plate's foot: its foot and side test must pass;
    §1's Fallback for a foot band); `--b5` and `--b6` in full with
    every fail kept, the lines these rulings make stale brought to his
    words and named; the road on `/`; each of the amendment's script
    tests for the items you built as one line in `checks.txt`, a fail
    kept as a fail and never relabelled; PROGRESS.md updated (items
    done, part done, what the next run does first).

## Rules

A stage engineer is editing `components/feed/stage/**`,
`components/notes/**`, `app/**`, `tests/unit/**` and the capture
scripts: never touch its files. One capture at a time; close every
Playwright browser in a `finally`; none of yours alive when you report;
touch no process that is not yours. Dev server on
`http://localhost:3000` (`localhost`; never start another; never `next
build`; never a full round capture). `npm run lint` and `npx tsc
--noEmit` clean at the end; the unit run from a capital-`C:` directory
(`cmd.exe //c "cd /d C:\Users\alexx\Documents\portfolio3.0 && npm run
test:unit" 2>&1 | tail -12`; the approvals tests that fail since draft
B was typed are the owner's to re-record: name them, leave them). Do
not commit, stage or push; do not delete files; never touch the fact
files, the approvals file, `docs/agent-handoff.md`, `scripts/**`,
`rubric.md`, `CLAUDE.md`. A permission denial stops that step; report
it; do not find another way. You do not score. **When you pass about
two thirds of your context, stop where lint and tsc are clean and the
scene renders, write where you are in PROGRESS.md, and report**: a
part-way return is expected.

Report (short): model; files changed; each item done, part done or
not, with numbers; SPEED before and after (each view's median and 95th
percentile, ready fresh and warm, frames while still); the fragment's
slot count; each Fallback taken; every failing check kept as a fail,
one line each; the frames I should open (full paths, six at most);
what you did not check.
