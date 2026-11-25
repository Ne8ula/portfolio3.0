# Brief: direction 18 in the scene, run 25: the dabs, the sip, the cup's rest, the tea plates, the awning's cloth (portfolio-engineer; relaunched from PROGRESS.md until done)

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
Write no `$` variable, no `tee`, no `>` into a file (let your `node`
script write its own log), no shell loop; keep a line to one or two
plain commands. A denied line is reported with its exact text and not
tried another way; go on with what is not blocked.

## Where the tree stands (2026-11-24, after run 24; committed eb1961a)

- **Runs 22 to 24 are IN and committed. Do not rebuild them:** the
  gourd's shadow, the panda, the slivers (item 9 is closed); item 1,
  the pour (`info().tea.pour`: wall 24.16 mm, lip 33.4 mm); items 2, 3
  and 4: the close lens with contact's focus pass, the cup, and the
  tile (`components/feed/scene/tile.ts`), all BESIDE the old tea view
  behind ONE opt-in, `setTeaTile(true)` (`?tile=1` on `/v4-scene`);
  `setTeaLines(layer, boxes)` and `lanternAngle()` answer. Print
  fragment: 1,423 slots by night, 865 by day: your "before" counts.
- **You are run 25.** PROGRESS.md
  (`docs/redesign-v4/captures/b5-scene/PROGRESS.md`) is 230 KB:
  **never read it whole.** Read with offset and limit only: run 24's
  entry (the heading `### Run 24`, about line 1663, 45 lines; it holds
  "Run 25 starts here"; stop at the heading `### Run 23`) and note 10
  for the stage (the heading `### 10. Run 23`, about line 492, 60
  lines). Of amendment 12
  (`docs/redesign-v4/direction-04-amendment-12.md`) read only section
  1's bullets for the item you are on and its Fallback, and section 3
  when you reach the cloth; of `owner-direction-18.md` nothing more
  than is quoted below. Do not read `SPEC.md` beside it.
- **This run, in this order (a cut loses the end):**
  1. **Item 5, the dabs** (the spray at rest, the rows, the border).
     With the opt-in on, the tile in MAIN is a bare pale slab until the
     spray stands: this is first.
  2. **Item 6, the sip on the new road** (today a sip there only drops
     the level one pane), the pour back, the return, stillness.
  3. **Item 3's rest:** the three panes down the cup's inner wall, the
     leaves' turning, and the night lip highlight seen in a frame.
  4. **Item 8:** the four tea plates and `tea-box.ts`, of the NEW view;
     then the 18 of 18 plate run still owed.
  5. **Item 7, the awning's cloth.**
  6. Item 1's rest (the dimple, the ring, the jumping beads, a side-on
     frame of the pour).
- **The old view stays, and the opt-in stays an opt-in, this run.**
  Without `setTeaTile(true)` every old answer is unchanged to the
  pixel: prove it as run 24 did, one frame of MAIN and one of the tea
  view at rest on `/v4-scene` without the flag, before your first save
  and after your last, both themes, compared by bytes. The old view is
  removed in a later run, after the stage has switched.
- **A stage engineer IS running beside you.** It binds the tile on `/`
  behind its own flag (`/?about=1&tile=1`), calling `setTeaTile(true)`,
  `anchors().objects.teaTileTL/TR/BR/BL`, `teaTileMin`/`Max`,
  `teaTile()`, `setTeaLines`, `roundHome()`, `lanternAngle()`. **Keep
  every one of those names and meanings exactly as note 10 has them;**
  additions only; a difference goes into note 10 at once. Its files
  are not yours; the GPU lock below is shared with it.
- **The tile's size and place stay as run 24 built them, this run**
  (132 by 88 by 11 mm on the table left of the tray; its face in y 598
  to 1,014u at V16). The design lead is ruling on those two readings
  now (amendment 14); do not move or resize the tile until a brief
  says so.
- **Found by the stage on `/` (old view), yours to look at under item
  6:** with zero calls from the stage, `frames()` still rose from 4.5 s
  to 9.5 s after the tea view opened (312 to 354 by night, 319 to 361
  by day) and stood still only later (367 and 367). Its reading:
  `tick()` resets `teaStir` until the opening settles, then
  `teaView.clock()` goes on drawing to its quiet deadline. On the new
  road, say in your report how long after the opening the last frame
  is drawn, and make nothing draw once nothing moves.
- **Run 24 named `FAM_LIT` in `tile.ts` one save before the save that
  imported it** (tsc was clean after each, but a hot reload between
  them would have thrown on his server). One save carries a name's
  declaration, its import and its first use together, or the
  declaration first.
- **Owed since run 22, yours at item 8:** a clean 18 of 18
  `make-plate.cjs` run (its first run failed `plate-arrive-dark@2x` on
  a page error; two re-runs stopped on `locator.screenshot: UNKNOWN:
  unknown error, open ...` errno -4094; if it returns, report it, do
  not loop on it).
- **Kept fails of run 24 that are yours to close when you pass them:**
  the tile lays no shadow mark by day; the right sidewall's printed
  width is not measured (14u asked); edge energy for cup, tile and
  wall is not measured; `teaOpen` is 2,300 ms (2,600 ruled); not
  checked: `setTeaTile(false)` after `true`, a theme change and rain
  with the opt-in on, a mask test for other ids inside the cup or
  tile, the opening frames.

Each section's **Fallback** in amendment 12 is yours to take without
asking, by the script's numbers and never by eye; say which rung you
stand on. His words, quoted in each item below, win over the
amendment, this brief and you. The contact cartridge's flow is his
example of the quality he wants ("the gourd cartridge flow (which is a
great example)").

Files you own: `components/feed/scene/**`, `components/feed/contract.ts`
(additions only), `public/v4/plate-*.png`,
`docs/redesign-v4/spikes/capture-d03c-stage.cjs`,
`docs/redesign-v4/spikes/make-plate.cjs`, and your own frames, tools
and PROGRESS.md under `docs/redesign-v4/captures/` (this run's frames
in `docs/redesign-v4/captures/b9-scene/run25/`).

## Items (numbered as amendment 12 numbers them; build in the order above)

**5. The dabs: spray, rows, frame.** His words:

> or the porcelain pattern restructures itself molecule-ly/particle-ly,
> into the information etc.

About 900 leaf dabs in the figure's particle program, moved in the
vertex stage from a clock: a bamboo spray on the tile at rest, rows
matching the coming lines of text (`setTeaLines`), then a border round
the face as the words arrive. Never a glyph: the canvas never draws a
letter (the stage prints the words as DOM text). Its Fallback ladder
ends with the spray and the border standing. `teaTile()` reports the
dab count and the phase.

**6. The sip, the pour back, the return, stillness.** His words:

> The cup animation is not what im expecting, do a redesign but in
> similar interaction flow to make it look better and polished like
> the gourd cartridge flow (which is a great example).

The cup picked up 24 mm and tipped, the level falling one pane, the
tide line, set down; the pour back and the return as the amendment
rules them; `frames()` equal 5 s apart at rest with the opt-in on, in
both themes.

**3, its rest. The cup's detail.** His words:

> This means make the cup more detailed as well.

and "Maybe add more details to the teacup or around the teacup, like
tea leaves". Still to build: the three panes down the inner wall, the
two leaves' turning, the lip's one crisp highlight seen by night.
Geometry and vertex tones: no term added.

**8. The four tea plates and `tea-box.ts`** (plain maths, no three.js
in it, generated by `make-plate.cjs`; the stage's `/about` waits for
both), of the new view; then `make-plate.cjs` on every plate the scene
changes of runs 22 to 25 touch, 18 of 18.

**7. The awning's cloth: the lines first, then the sag, then the
movement (amendment 12, section 3).** His words:

> For the awning, take a look at this cloth physics and try to add it
> (it doesnt have be text/typography, it can just be lines or whatever
> you feel fits best):
> https://threeui.com/text-animation/globe-study/cloth-study

and his answer **"4B (and yes)"**: what he likes is the line pattern
bending across the cloth; the awning still appears only in rain. You
may fetch that page's source with `curl` to read its method (nobody
has opened it yet); if its lines run across the cloth and not along
it, the amendment says what turns. No new package. `info().awning`
reports `lines` and `sag`. One later ruling to build to (amendment 13,
"SPEC section 19, settled", U2; the design lead's, his to strike): a
drafted construction line that lies in the cloth stays and settles
into the weave; the marks that do not lie in the cloth retract.

**1, its rest.** His words: "The teapot pour directly clips into the
cup, please fix that." The clearances stand; left are the dimple, the
ring, the jumping beads and one side-on frame of the pour.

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
  `SPEC.md`, `.claude/**`. A permission denial stops that step: report
  its exact text; do not find another way. You do not score, and
  "looks real" is not evidence: give numbers and frames.
- **At about two thirds of your context, stop where lint and tsc are
  clean and the scene renders in both themes, write where you are in
  PROGRESS.md (a new entry `### Run 25` above run 24's, with "Run 26
  starts here"; note 10 kept true), and report.**

## Report (short; no long log, no JSON)

Model; files changed; each item done, part done or not, with numbers
(the dab count and phase, the sip's lift and tip, `frames()` at rest
with and without the opt-in and how long after the opening the last
frame is drawn, the plates made of 18, the cloth's lines counted and
the eave's bend); the byte comparison of the old view before and
after; the slot counts before and after; whether the dev server ever
failed to build; each Fallback taken; every failing check kept as a
fail, one line each; exactly what the stage can bind now and whether
the stage may make the new view the default on `/` (yes only when the
spray, the sip and the return all stand); the frames I should open
(full paths, six at most, each taken AFTER your last change to what it
shows); what you did not check.
