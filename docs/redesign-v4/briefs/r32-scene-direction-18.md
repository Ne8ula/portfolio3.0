# Brief: direction 18 in the scene: the pour, the tea view, the cup, the tile, the dabs, the awning's cloth (portfolio-engineer; relaunched from PROGRESS.md until done)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are. The run is unattended: where
something is undecided take the reading closest to his words and say so.

**Two things that each stopped a run today:** never `cd` (your write
and shell permissions are granted relative to the repository root:
run every command from the root with paths from the root); never a
heredoc (write a script file and run it with `node`). No `powershell`,
no `git -C`, no `npm --prefix`. Shell lines are allowed only when
every part is one of: `npm run lint`, `npm run test:unit`, `npx tsc`,
`npx eslint`, `node`, `cmd.exe`, `curl`, `git apply`, `git status`,
`git diff`, `mkdir`, `rmdir`, `sleep`, `cp`, `ls`, `cat`, `grep`,
`tail`, `head`, `wc`, `sort`, `uniq`, `tasklist`, `echo`.
Run 22 lost two lines to a denial: one used a shell variable
(`${PIPESTATUS[0]}`, `$?`), one chained `mkdir && cp && node ... >
file`. Write no `$` variable, no `tee`, no `>` into a file (let your
`node` script write its own log); keep a line to one or two plain
commands. A denied line is reported with its exact text and not tried
another way; go on with what is not blocked.

## Where the tree stands (2026-11-24, after run 23; committed 1242888)

- **Run 23 is IN: item 1, the pour, is built and committed** (`tea.ts`:
  `ARC`, `kettleAt`, `arc`, `water`, `toWall`, `pourInfo`;
  `info().tea.pour`: wall 24.16 mm, lip 33.4 mm, the same in both
  themes). Do not rebuild it. Run 22's work (the gourd's shadow, the
  panda, the slivers) is in too: item 9 is closed. Print fragment:
  1,423 slots by night, 865 by day: your "before" counts.
- **You are run 24. That run spent two thirds of its context on ONE
  item, most of it on reading.** PROGRESS.md is 230 KB: **never read
  it whole.** Read with offset and limit only: note 10 for the stage
  (it starts at the heading `### 10. Run 23`, about line 492, 40
  lines) and run 23's entry with "Run 24 starts here" (the heading
  `### Run 23`, about line 1653, 40 lines; stop at "Run 23 started
  here"). Of amendment 12 read only section 1's bullets for the item
  you are on and its Fallback; of `owner-direction-18.md` nothing
  more than is quoted below.
- **This run, in this order:**
  1. **Items 2, 3 and 4 together** (the lens and its focus, the cup,
     the tile with `teaTileTL/TR/BR/BL`, `teaTileMin`/`Max` and
     `teaTile()`), as run 23's "Run 24 starts here" (a) to (c) lays
     them out.
  2. `setTeaLines(layer, boxes)` accepted and stored (item 5 uses it),
     and **the lantern's angle for the stage** (one small addition:
     the stage's name block waits for it).
  3. Then items 5, 6, 7, 8 as far as you get; item 1's rest (the
     dimple, the ring, the jumping beads, a side-on frame of the
     pour) after item 6.
- **`/` must show the tea view exactly as built today until the stage
  switches over.** The stage's four DOM layers stand on `roundCentre`,
  `roundRadius`, `fieldRadius`, `fieldHex`, `roundHome()` and
  `setTeaLayer`, and its tile component
  (`components/notes/tea-tile.tsx`) is bound to nothing yet. So land
  the new lens, cup and tile BESIDE the old view (this file's own
  rule: add the new beside the old, move the callers, then remove the
  old): the new view comes on by ONE opt-in the stage will call, which
  you name and write into note 10 before building it, and on
  `/v4-scene` by a query flag for your captures (as `?jade=` was
  done). Without the opt-in every old answer is unchanged to the
  pixel: prove it with one frame of the tea view at rest on
  `/v4-scene` without the flag, before and after, both themes. The old
  view is removed in a later run, after the stage has switched.
- **The stage built against these names** (stage run 12, committed
  f066daf): `teaTileTL/TR/BR/BL`, `teaTile()`, `setTeaLines()`, the
  lantern's angle, and `tea-box.ts` with the four tea plates for
  `/about`. Keep those names exactly as note 10 has them, or write the
  difference into note 10.
- **Owed from run 22, yours when you run the plates (item 8):** a clean
  18 of 18 `make-plate.cjs` run (its first run failed
  `plate-arrive-dark@2x` on a page error; two re-runs stopped on
  `locator.screenshot: UNKNOWN: unknown error, open ...` errno -4094;
  if it returns, report it, do not loop on it).
- **Run 23 left his dev server not compiling for some seconds:** a
  save of `tea.ts` used a constant that the NEXT save declared. One
  save carries a name's declaration and its first use together, or the
  declaration first.
- **A stage engineer IS running beside you** (the name block's failing
  checks; `frames()` at rest on `/` in the tea view as built). It
  measures the old tea view on `/`: one more reason the old view must
  not change under it. Its files are not yours; the GPU lock below is
  shared with it.

The build spec is `docs/redesign-v4/direction-04-amendment-12.md`, read
as said above. (`docs/redesign-v4/SPEC.md` now folds every amendment:
its section 12 is the tea view and section 15 the awning. It has not
been proofread, so for this brief amendment 12 is the text to build
from; do not read both.) Each section's **Fallback** is yours to take
without asking, by the script's numbers and never by eye; say which
rung you stand on. His words, quoted in each item below, win over the
amendment, this brief and you. The contact cartridge's flow is his
example of the quality he wants.

Files you own: `components/feed/scene/**`, `components/feed/contract.ts`
(additions only), `public/v4/plate-*.png`,
`docs/redesign-v4/spikes/capture-d03c-stage.cjs`,
`docs/redesign-v4/spikes/make-plate.cjs`, and your own frames, tools
and PROGRESS.md under `docs/redesign-v4/captures/`.

## Before item 1: the contract's note

**Written by run 23 (note 10): do not write it again.** Mark each
entry LANDED there the moment it answers, and add the opt-in's name
(see "Where the tree stands") before you build it. The names:
`teaTileTL`, `TR`, `BR`, `BL` with `teaTileMin`/`Max`; `teaTile?()`;
`setTeaLines?(layer, boxes)`; `info().tea.pour` (LANDED); the
lantern's angle for the stage; `info().awning`'s `lines` and `sag`;
`tea-box.ts`. `roundCentre`, `roundRadius`, `fieldRadius` and
`fieldHex` go on answering, so the tea view as built never breaks on
his server while you work.

## Items, in the amendment's order (a cut loses the end)

**1. The pour and its clearance, before anything else of the tea.**
His words:

> The teapot pour directly clips into the cup, please fix that.

Section 1's pour: the kettle's lift, swing and tip; the stream on a
true falling arc from the spout's tip INTO the cup's mouth; where it
passes the lip's level it is 6 mm or more inside the lip's inner edge;
no point of it and no bead ever nearer than 4 mm to the wall;
`info().tea.pour` reports both over the last pour.

**2. The view and its focus.** His words:

> Can we also change it so that the camera zooms into the teacup with
> the similar blur effect as the cartridge as well.

and his answer "3A (but based on the answers and design decisions you
choose for 2A, plan accordingly)". The lens close and pitched down
30 degrees, the cup staying on its tray, the cup and the tile sharp
and the room soft by the contact view's focus pass re-used (no second
program); the same spot in the world at V16, V21, V32.

**3. The cup, the tea and the leaves.** His words:

> This means make the cup more detailed as well.

and "Maybe add more details to the teacup or around the teacup, like
tea leaves". A seen wall 2.2 mm thick, a rolled lip with the one crisp
highlight, a turned foot ring, the glaze pooled, one painted band of
leaf dabs, the tea's surface with its meniscus and the lantern's
reflection, two leaves on it, a small heap of dry leaves on the tray.
Geometry and vertex tones: no term added.

**4. The tile.** His answer **"2A"** (the words printed in perspective
on something physical beside the cup, as the cartridge carries its
labels) and "polished like the gourd cartridge flow (which is a great
example)". A porcelain tile of the cup's own set: lying flat on the
tray at rest, standing up when the view opens, its pose, light,
corners and `rung`; an even, flat tone under where the words will be
(the stage prints them: the canvas never draws a letter).

**5. The dabs: spray, rows, frame.** His words:

> or the porcelain pattern restructures itself molecule-ly/particle-ly,
> into the information etc.

About 900 leaf dabs in the figure's particle program, moved in the
vertex stage from a clock: a bamboo spray at rest, rows matching the
coming lines of text (`setTeaLines`), then a border round the face as
the words arrive. Never a glyph. Its Fallback ladder ends with the
spray and the border standing.

**6. The sip, the pour back, the return, stillness.** His words: "do a
redesign but in similar interaction flow to make it look better and
polished". The cup picked up 24 mm and tipped, the level falling one
pane, the tide line, set down; `frames()` equal 5 s apart at rest.

**7. The awning's cloth: the lines first, then the sag, then the
movement (section 3).** His words:

> For the awning, take a look at this cloth physics and try to add it
> (it doesnt have be text/typography, it can just be lines or whatever
> you feel fits best):
> https://threeui.com/text-animation/globe-study/cloth-study

and his answer **"4B (and yes)"**: what he likes is the line pattern
bending across the cloth; the awning still appears only in rain. You
may fetch that page's source with `curl` to read its method (nobody
has opened it yet); if its lines run across the cloth and not along
it, the amendment says what turns. No new package.

**8. The four tea plates and `tea-box.ts`** (no three.js in it);
`make-plate.cjs` on every plate the scene change touches.

**9. The panda, if run 22 left it open** (not ruled by amendment 12;
amendment 09 section 3's form stands). His words:

> Also make the Panda AI more lively and brushstroke-like, currently
> the particles are stiff, make it feel like each particle is moving,
> make it have depth, act like 3D.

## Rules that have each cost a run

- **The water: never touch it** (`light.ts`: `WATER2`,
  `waterPassFrag`). His words: "Water is perfect."
- **He is using this dev server. Every single save must compile and
  render;** never leave the scene blank (add the new beside the old,
  move the callers, then remove the old). `npx tsc --noEmit` after
  every `.ts` save. Any shader body is linked in a new browser profile
  in both themes BEFORE it is saved. No backtick in a shader comment,
  no line break inside a string.
- **Nothing is added to the print fragment:** print its slot counts
  before and after beside the counts in PROGRESS.md; a larger count is
  a build to undo.
- **Milliseconds are not measured** (his direction 16: "ignore the ms
  requirement"): no frame time, no stalls, no time to ready, never
  `--only=SPEED`; the amendment's beats are beats to build to, not
  tests, and its "frame time in rain" line is not run. Still checked:
  `frames()` at rest; no per-frame work on the CPU.
- **His GPU is short. One capture at a time across both lanes:** before
  any Playwright run, `mkdir docs/redesign-v4/captures/.gpu-lock` (if
  it exists, sleep 20 s and try again); `rmdir` it in a `finally` the
  moment your browser is closed. A lock older than 20 minutes with no
  Playwright Chromium alive (`tasklist`) is stale: remove it and say
  so. None of your browsers alive when you report; touch no process
  that is not yours.
- Dev server on `http://localhost:3000` (`localhost`; never start
  another; never `next build`; never a full round capture; not the two
  full suites `--b5`, `--b6`).
- A stage engineer is editing `components/feed/stage/**`,
  `components/notes/**`, `app/**`, `tests/unit/**`,
  `docs/redesign-v4/capture-v4.cjs` and `docs/redesign-v4/capture-v4/**`:
  never touch its files; an error inside them is its mid-edit: name
  it, leave it.
- At the end: `npm run lint` and `npx tsc --noEmit` clean; the unit run
  from a capital-`C:` directory (`cmd.exe //c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
  tail -12`); `content-approval.test.ts` is the owner's to clear: name
  it, leave it.
- Do not commit, stage or push; do not delete files; never touch the
  fact files, the approvals file, `scripts/**`,
  `docs/agent-handoff.md`, `rubric.md`, `CLAUDE.md`, `RESUME.md`,
  `.claude/**`. A permission denial stops that step: report its exact
  text; do not find another way. You do not score, and "looks real" is
  not evidence: give numbers and frames.
- **At about two thirds of your context, stop where lint and tsc are
  clean and the scene renders in both themes, write where you are in
  `docs/redesign-v4/captures/b5-scene/PROGRESS.md`, and report.**

## Report (short; no long log, no JSON)

Model; files changed; each item done, part done or not, with numbers
(the pour's two clearances, the pose, the tile's corners and `rung`,
the dab count, `frames()` at rest, the lines counted and the eave's
bend); the slot counts before and after; whether the dev server ever
failed to build; each Fallback taken; every failing check kept as a
fail, one line each; exactly what the stage can bind now; the frames I
should open (full paths, six at most, each taken AFTER your last
change to what it shows); what you did not check.
