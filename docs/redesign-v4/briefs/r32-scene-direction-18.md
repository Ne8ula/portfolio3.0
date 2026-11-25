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

## Where the tree stands (2026-11-24, after run 22; committed fbeb93d, f066daf)

- **Run 22 is IN: the gourd's shadow, the panda and the three slivers
  are built.** Do not rebuild them (item 9 below is closed unless a
  check of yours shows one broken). `shots.ts` now trucks CRATE 72u
  from 1,920u up and CONTACT 90u at V32; the figure has a second clock
  and `setAskHover(row)`; the gourd is out of the shadow map. Print
  fragment: 1,423 slots by night, 865 by day: your "before" counts.
- **Owed from run 22, yours when you run the plates (item 8):** a clean
  18 of 18 `make-plate.cjs` run (its first run failed
  `plate-arrive-dark@2x` on a page error; two re-runs stopped on
  `locator.screenshot: UNKNOWN: unknown error, open ...` errno -4094;
  if it returns, report it, do not loop on it).
- **The stage is waiting on you and built against these names** (stage
  run 12, committed): `components/notes/tea-tile.tsx` is a dormant
  fixture that binds to `teaTileTL/TR/BR/BL`, `teaTile()`,
  `setTeaLines()`, the lantern's angle (its name block's small lantern
  runs on its own clock until you give it) and `tea-box.ts` with the
  four tea plates for `/about`. Keep those names exactly, or write the
  difference into PROGRESS's note for the stage.
- **A fail of the stage's to settle in item 6:** its check
  `tea-frames-at-rest` reported the renderer still drawing at rest in
  the tea view in all eight size and theme combinations, while run 22
  measured 0 draws there. Find which is true after your change and
  report `frames()` 5 s apart.
- No stage engineer is running beside you now; the stage's files are
  still not yours.

The build spec is `docs/redesign-v4/direction-04-amendment-12.md`
(read its head, the section of the item you are on, "Order" and "Not
checked"; not the whole file at once). Each section's **Fallback** is
yours to take without asking, by the script's numbers and never by
eye; say which rung you stand on. His words
(`docs/redesign-v4/owner-direction-18.md`: "His words" and "His
answer") win over the amendment, this brief and you. The contact
cartridge's flow is his example of the quality he wants. First read
`docs/redesign-v4/captures/b5-scene/PROGRESS.md` (notes 8 and 9, the
newest run, where the next run starts) and continue from there.

Files you own: `components/feed/scene/**`, `components/feed/contract.ts`
(additions only), `public/v4/plate-*.png`,
`docs/redesign-v4/spikes/capture-d03c-stage.cjs`,
`docs/redesign-v4/spikes/make-plate.cjs`, and your own frames, tools
and PROGRESS.md under `docs/redesign-v4/captures/`.

## Before item 1: the contract's note

Write each contract addition into PROGRESS's note for the stage BEFORE
building it, exactly as the stage must use it (amendment 12, "Order"):
`teaTileTL`, `TR`, `BR`, `BL` with `teaTileMin`/`Max`; `teaTile?()`;
`setTeaLines?(layer, boxes)`; `info().tea.pour`; the lantern's angle
for the stage; `info().awning`'s `lines` and `sag`; `tea-box.ts`.
`roundCentre`, `roundRadius`, `fieldRadius` and `fieldHex` go on
answering, so the tea view as built never breaks on his server while
you work. If run 22's items (the gourd's shadow, the panda, the three
slivers) are not finished in PROGRESS.md, they are still open: finish
the gourd's shadow first, the panda after item 2.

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
