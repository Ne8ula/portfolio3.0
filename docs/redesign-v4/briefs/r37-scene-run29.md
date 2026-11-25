# Brief: the scene, run 29: the scene's side of the tile's failing checks, the cup's panes, the pour's rest, run 27's kept fails (the scene engineer's own Cline session; continued from PROGRESS.md until done)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
By his direction 22 and his word of 2026-11-25 you are a Cline session
of your own, apart from the orchestrator's and the design lead's. Your
model is as he configured Cline and cannot be confirmed from a session
log: say so in your report and in PROGRESS, never "confirmed". The run
is unattended: where something is undecided take the reading closest
to his words and say so.

**Things that each stopped or cut a run:** never `cd` (every command
from the repository root, paths from the root); no heredoc and no long
inline script (write a script file under
`docs/redesign-v4/captures/b9-scene/tools/` and run it with `node`; it
writes its own log); no `git -C`, no `npm --prefix`. **Each tool call
small:** one file's edit or one or two plain commands a call; read
with a line range, never a whole large file; never print a JSON or a
long log (the last lines only). Run 26's session grew too large to go
on safely: a cut mid-edit leaves his dev server broken. A denied
command is reported with its exact text and not tried another way; go
on with what is not blocked.

## Where the tree stands (2026-11-25, after run 28; committed 7e997c3)

- **Runs 22 to 28 are IN and committed (3aa6d19, d27c65d, 7e997c3). Do
  not rebuild them:** the pour's clearances, the close lens, the cup,
  the tile, its 990 dabs (spray, rows, border), the sip, the awning's
  cloth (`cloth.ts`), the four tea plates and `tea-box.ts`, 18 of 18.
  All of the new tea view stands BESIDE the old one behind ONE opt-in,
  `setTeaTile(true)` (`?tile=1` on `/v4-scene`). Print fragment: 1,423
  slots by night, 865 by day: your "before" counts.
- **You are run 29.** PROGRESS.md
  (`docs/redesign-v4/captures/b5-scene/PROGRESS.md`) is very large:
  **never read it whole.** Read with a line range only: `## Run 28`
  (about line 2037, 41 lines; it holds "Run 29 starts here"), `## Run
  27` (about line 1998, 38 lines) and note 10 for the stage (`### 10.
  Run 23`, about line 492, 45 lines). Of amendment 12
  (`docs/redesign-v4/direction-04-amendment-12.md`) read only section
  1's bullets for the item you are on and its Fallback, and section 3
  when you reach run 27's fails; of `owner-direction-18.md` nothing
  more than is quoted below. Do not read `SPEC.md` beside it.
- **The stage's numbers, to read (not yours to edit):**
  `docs/redesign-v4/captures/loop/stage21.report.md` (41 lines) and,
  in `docs/redesign-v4/captures/r36-stage/`, the `FAIL` lines only of
  `tile-checks.txt`, `tile-diagnostics.txt` and `smoke.txt`; its
  scripts `tile.cjs`, `tile-diagnostics.cjs` and `smoke.cjs` show how
  each was measured.
- **The old view stays, and the opt-in stays an opt-in, this run.**
  Without `setTeaTile(true)` every old answer is unchanged to the
  pixel. **Prove it by bytes before your first save and after your
  last, as `tools/base28.cjs` does** (copy it to `base29.cjs`, its
  folder `run29/base/`): MAIN and the tea view at rest in clear
  weather and MAIN in rain, no opt-in, both themes, reduced motion;
  each of the six 0 bytes changed, or the build is to undo.
- **A stage engineer may be running beside you** (`stage22`, brief
  `r37-stage-tile-checks-and-about-astra.md`): it cures its own side
  of the same checks on `/?about=1&tile=1` and builds `/about` on your
  plates and `tea-box.ts`. **Keep every name and meaning of note 10
  exactly as it has them;** additions only; a difference goes into
  note 10 at once. Its files are not yours; the GPU lock is shared.
- **The tile's size and place stay as built** (132 by 88 by 11 mm on
  the table left of the tray; its face in y 598 to 1,014u at V16).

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
and logs in `docs/redesign-v4/captures/b9-scene/run29/`).

## Items, in this order (a cut loses the end)

**(a) The scene's side of the tile's failing checks.** His words:

> The cup animation is not what im expecting, do a redesign but in
> similar interaction flow to make it look better and polished like
> the gourd cartridge flow (which is a great example).

Stage run 15 measured, on `/?about=1&tile=1` at V16 and 1366 by 768 in
both themes, 168 checks passing and 28 failing. Two things are the
scene's:

- **On the stage's road nothing draws once nothing moves after the
  opening.** `frames()` from 4.5 s after the opening to 5 s later: 392
  to 412 and 392 to 415 by night, 395 to 420 and 392 to 416 by day;
  instrumented, **395 to 418 with no setter call from the stage**.
  Later it is still (427 and 427). Run 26 found `frames()` at rest on
  `/v4-scene`; this is the stage's road, where boxes are sent. Find
  what goes on drawing (a clock running to a quiet deadline, the dabs,
  the steam, the lantern) and end it when the last thing has stopped.
  Say how many seconds after the opening the last frame is drawn,
  before and after.
- **Rows are laid from lines that arrive late.** Of the 10 rows, 5
  stand displaced from the final boxes at V16 and 6 at 1366, both
  themes (`opening-row-boxes-*`); and dabs stand inside the shown
  words: 287, 102 and 93 dab pixels at V16 and 115, 41 and 36 at 1366
  in layers 1 to 3 inside a text rect grown 8c; projected, 43 px under
  `profile.name` and 8 under `profile.targetRole` at V16, 26 and 36 at
  1366; the ground under the words 4.03:1 by night and 2.45:1 by day
  against 7:1. By note 10 a later `setTeaLines` for a layer replaces
  the first: the rows and the border are laid from the LATEST boxes,
  re-laid when they change (one move, then rest), and no dab rests
  inside a sent box grown by the stage's 8c (say in note 10 what that
  margin is in k). The stage is told to send its final boxes before
  the opening; build to note 10, not to its timing today.
- Check by your own script (the stage's `tile.cjs` is the measure;
  copy it, do not edit it). What is the stage's to cure you name with
  numbers and leave. Amendment 12's Fallback for rows that do not
  match is yours ("rows of fixed length in the layer's own block").

**(b) Item 3's rest: the cup's detail.** His words:

> This means make the cup more detailed as well.

and "Maybe add more details to the teacup or around the teacup, like
tea leaves". Still to build: **the three panes down the cup's inner
wall**, and **the lip's one crisp highlight by night, seen in a
frame**. Geometry and vertex tones: no term added.

**(c) Item 1's rest: the pour.** His words: "The teapot pour directly
clips into the cup, please fix that." The clearances stand
(`info().tea.pour`); left are **the dimple, the ring, the jumping
beads, and one side-on frame of the pour**.

**(d) Run 27's kept fails, in PROGRESS's order** (`## Run 27`, "Kept
fails and not done"). His words: "For the awning, take a look at this
cloth physics and try to add it (it doesnt have be text/typography, it
can just be lines or whatever you feel fits best)" and "4B (and yes)".
1. Triangles: cloth 2,176 and lines 3,472 against "2,000 triangles or
   fewer"; three draws added against "the lines' one".
2. U2 in part: the drafted rafters still retract while the cross
   lines settle, so both stand for a moment.
3. The amendment's script tests not written (lines counted on masks,
   eave to chord, the 2u movement, line outside cloth, measured
   contrast); V16, V21 and V32; the build and the removal frame by
   frame; CRATE and the other views in rain.
4. `anchors().solids`, `outline`, `awningShape`, the rain's dry hull
   and the drips still on the board's points.
5. `weather.test.ts` (RAIN at 26 s against its 23): the test file is
   the stage's; name which side is wrong, with numbers, and leave it.
6. The build run by mistake stays unverified: **do not run one.**

**If the cup at rest changes** (the panes will change it): `node
docs/redesign-v4/captures/b9-scene/tools/lockrun.cjs
docs/redesign-v4/spikes/make-plate.cjs --only=tea` again, four of
four, 180 KB a plate at most; if `tea-box.ts` comes out with other
numbers, say so in note 10 and in your report (the stage builds
`/about` on it).

## Rules that have each cost a run

- **The water: never touch it** (`light.ts`: `WATER2`,
  `waterPassFrag`). His words: "Water is perfect."
- **He is using this dev server. Every single save must compile and
  render;** never leave the scene blank (add the new beside the old,
  move the callers, then remove the old). `npx tsc --noEmit` after
  every `.ts` save. Any shader body is linked in a new browser profile
  in both themes BEFORE it is saved. No backtick in a shader comment,
  no line break inside a string. One save carries a name's
  declaration, its import and its first use together, or the
  declaration first.
- **Nothing is added to the print fragment:** print its slot counts
  before and after beside 1,423 and 865; a larger count is a build to
  undo.
- **Milliseconds are not measured** (his direction 16: "ignore the ms
  requirement"): no frame time, no stalls, no time to ready, never
  `--only=SPEED`; the amendment's beats are beats to build to, not
  tests. Still checked: `frames()` at rest; no per-frame work on the
  CPU.
- **His GPU is short. One capture at a time across both lanes, and
  captures ONLY through
  `node docs/redesign-v4/captures/b9-scene/tools/lockrun.cjs <script.cjs>`**
  (it takes `docs/redesign-v4/captures/.gpu-lock`, waits, and removes
  it in a `finally`); never a Playwright script run bare, never the
  lock made or removed by hand. A lock older than 20 minutes with no
  Playwright Chromium alive (`tasklist`) is stale: say so before
  removing it. None of your browsers alive when you report; touch no
  process that is not yours.
- Dev server on `http://localhost:3000` (`localhost`; never start
  another; **NEVER `npm run build` or `next build`**: run 27 ran one by
  mistake; never a full round capture; not the two full suites `--b5`,
  `--b6`).
- A stage engineer is editing `components/feed/stage/**`,
  `components/notes/**`, `app/**`, `tests/unit/**`,
  `docs/redesign-v4/capture-v4.cjs` and `docs/redesign-v4/capture-v4/**`:
  never touch its files; an error inside them is its mid-edit: name
  it, leave it.
- At the end: `npm run lint` and `npx tsc --noEmit` clean; the unit run
  from a capital-`C:` directory (`cmd.exe /c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit"`, its
  last 12 lines); `content-approval.test.ts` is the owner's to clear:
  name it, leave it.
- **Do not commit, stage or push; do not delete files;** never touch
  the fact files, the approvals file, `scripts/**`,
  `docs/agent-handoff.md`, `rubric.md`, `CLAUDE.md`, `RESUME.md`,
  `SPEC.md`, `.claude/**`, `docs/redesign-v4/loop/**`. A permission
  denial stops that step: report its exact text; do not find another
  way. You do not score, and "looks real" is not evidence: give
  numbers and frames; judge no frame of your own as good.
- **At about two thirds of your context, or when the items are done,
  stop where lint and tsc are clean and the scene renders in both
  themes, and write PROGRESS.md's `## Run 29`** (a new entry at the
  file's end, after `## Run 28`, in its form: built, numbers, checks,
  "Kept fails and not done" with EVERY fail kept and run 27's and
  28's that still stand named, the frames, "Run 30 starts here"; note
  10 kept true). Then report.

## Report (short; no long log, no JSON)

Model (as configured, not verified); files changed; items (a) to (d)
each done, part done or not, with numbers (`frames()` after the
opening on the stage's road before and after and the seconds to the
last frame; rows displaced of 10; dab pixels inside the words; the
panes; the pour's four clearances still met; each of run 27's six);
the byte comparison of the old view before the first save and after
the last; the slot counts before and after; whether the dev server
ever failed to build; whether the tea plates were printed again and
whether `tea-box.ts` changed; each Fallback taken; every failing check
kept as a fail, one line each; whether the stage may make the new view
the default on `/` (yes only when the scene's side of the 28 is
cured); the frames to open (full paths, six at most, each taken AFTER
your last change to what it shows); what you did not check.
