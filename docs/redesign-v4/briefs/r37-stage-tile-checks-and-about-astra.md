# Brief: stage run 16: the tile's 28 failing checks, then `/about` on the tea plates (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The
owner authorized this task (AGENTS.md "Active task override — Redesign
v4"). State in your report which model you are. The run is unattended:
where something is undecided take the reading closest to his words and
say so.

**Spend little (his direction 20):** pipe every command through `tail
-15` or `grep`; never print a JSON or a long log; read only the lines
you edit and only the sections named below; open at most six images;
report in 40 lines or fewer. At two thirds of your context stop where
lint and tsc are clean and report with the continuation state.

**Never `cd`; no heredoc; no `$` variable, `tee`, `>` or shell loop**
(write a script file under `docs/redesign-v4/captures/r37-stage/` and
run it with `node`). Commands from the repository root only.

Files you own: `components/feed/stage/**`, `components/notes/**`,
`app/**`, `tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs`, and your own frames
and scripts under `docs/redesign-v4/captures/r37-stage/`.

## Where the tree stands

Stage run 15 is in (71e9b93): gates a to e pass, the name block 80 of
80. Do not rebuild either. Its scripts and numbers are yours to copy
and read: `docs/redesign-v4/captures/r36-stage/tile.cjs`,
`tile-diagnostics.cjs`, `smoke.cjs`, and (with `grep FAIL` only)
`tile-checks.txt`, `tile-diagnostics.txt`, `smoke.txt`. Scene runs 27
and 28 are in (d27c65d, 7e997c3): the awning's cloth, and the four tea
plates with `components/feed/scene/tea-box.ts`. A scene engineer may be
writing beside you in `components/feed/scene/**`; the GPU lock below is
shared with it.

His words for the tea view (owner direction 18), which win over the
amendments, this brief and you:

> The cup animation is not what im expecting, do a redesign but in
> similar interaction flow to make it look better and polished like
> the gourd cartridge flow (which is a great example). Can we also
> change it so that the camera zooms into the teacup with the similar
> blur effect as the cartridge as well. This means make the cup more
> detailed as well.

and his answer on where the words go:

> 2A (Maybe add more details to the teacup or around the teacup,
> like tea leaves, or the porcelain pattern restructures itself
> molecule-ly/particle-ly, into the information etc.)

## Items, in this order (a cut loses the end)

**1. The tile's 28 failing checks under `/?about=1&tile=1`.** As run 15
left them (V16 and 1366, both themes; 168 pass):

- **Four early rest** (`tile-rest-*`): `frames()` from 4.5 s after the
  opening to 5 s later, 392 to 412 (V16 night), 392 to 415 (1366
  night), 395 to 420 (V16 day), 392 to 416 (1366 day); instrumented,
  395 to 418 with no setter call of yours. Later rest passes (427 and
  427).
- **Twelve dab clearance** (`dab-clearance-8c-*`, layers 1 to 3): dab
  pixels inside a shown text rect grown 8c: 287, 102 and 93 at V16;
  115, 41 and 36 at 1366; the same in both themes. Projected: 43 px
  under `profile.name` and 8 under `profile.targetRole` at V16, 26 and
  36 at 1366.
- **Twelve underlying contrast** (`scene-text-contrast-8c-*`, layers 1
  to 3): 4.03:1 by night and 2.45:1 by day against 7:1. Likely, not
  proven: the dab pixels above are what lower it.
- **Opening boxes differ from final boxes:** of 10 rows, 5 displaced
  at V16 and 6 at 1366, both themes (`opening-row-boxes-*`). The scene
  lays its rows from the boxes it has when the opening runs.

**The stage cures its own and never loosens a check.** Yours: what
`setTeaLines` is sent and when (each layer's boxes measured at their
final layout, fonts ready, and sent before the opening, so the opening
boxes ARE the final boxes; a re-send only when a box really changed);
where your lines stand on the face; your own draws. Never widen the
8c, lower the 7:1, shorten the 5 s, drop a layer or a size from the
run, or rename a check. Re-run the whole set (196 checks) after each
cure and give the counts. **What needs the scene you name with numbers
and leave:** which check, which layer and size, how many pixels or
frames, and the call or anchor of note 10 it turns on (note 10 is in
`docs/redesign-v4/captures/b5-scene/PROGRESS.md` under the heading
`### 10. Run 23`, about line 492, 45 lines; never read that file
whole). If frames still advance with no setter call of yours after
your cures, that is the scene's: its count, the seconds, and leave it.

**2. `/about` on the tea plates** (amendment 12 section 1, the
"`/about`" bullet: `docs/redesign-v4/direction-04-amendment-12.md` line
20 only, with the "Tests" bullet's string lines on line 22). The scene
has landed what it waits for (note 10, its last bullet, LANDED in run
28). Read `components/feed/scene/tea-box.ts` whole (31 lines; it is
generated: never edit it):

- `teaPlateSrc(theme, which)` answers `/v4/plate-tea-<tile|cup>-<night|day>.png`;
  `TEA_PLATE[which]` is `{ width, height, aspect, pxPerK }` (tile 1,116
  by 835, cup 813 by 724, `pxPerK` 1.682 for both: shown at one px a k
  they stand beside each other as in the scene); `TEA_TILE` is the
  face's four corners as fractions of the tile's plate (top left, top
  right, bottom right, bottom left); `TEA_TILE_K` is `[600, 400]`;
  `TEA_CUP_MOUTH` is the middle of the cup's mouth on its plate.
- **Build:** no canvas, no script, the page scrolls. The tile's plate
  stands THREE times down the page, each with one layer's words
  printed on its face and that layer's numeral from
  `components/notes/labels.ts`, through the same path the tile and the
  cartridge use: `TEA_TILE` times the plate's shown size gives the
  four corners, handed to `cartridgeFace(corners, 600, 400)`
  (`components/notes/cartridge-face.ts`), one `matrix3d` a plate. The
  cup's plate stands ONCE, right of the first tile. Amendment 09
  section 2's three flat panes go.
- **Every word is DOM text from `lib/portfolio/profile.ts` with its
  `data-fact`,** each string whole and equal to its profile string;
  the set of facts on `/about` stays what it is today
  (`tests/unit/about-tea.test.ts` holds it: amend that test's pane
  count for the new page, never its fact set; `profile.name` once,
  one `h1`). No word in a picture, no canvas. Each theme shows its own
  plate, chosen the way the site's other plates are chosen on a page
  with no script; say how.
- **A unit test of `tea-box.ts`** in `tests/unit` (the form of
  `cartridge-face.test.ts`, its plate case): every point within 0 to
  1; `TEA_TILE` through `cartridgeFace` maps the four corners of 600
  by 400 within 0.25 px; `aspect` equal to width over height; the two
  `pxPerK` equal; `TEA_CUP_MOUTH` inside; the four names
  `teaPlateSrc` answers, each a file in `public/v4`.
- **Checks by script,** `/about` at V16 and 1366 by 768, both themes:
  no `canvas`; each string and its `data-fact`; every text rect inside
  its tile's face; three `matrix3d`; the words 7:1 or more on the
  plate under them, measured; the page scrolls; no page error.
- **The scene's kept fails you name and leave:** the cup's plate has
  no foot's shade; one size only (no `@2x`); the tea's four plates are
  outside gate a; the plates are the scene's files.

**3. NOT this run: the new tea view as the default.** The flag stays a
flag (`/?about=1&tile=1`); `/?about=1` without it is the old view,
unchanged. **Your report says yes or no:** may the next run make the
new view the default, and if no, each check that stands between, one
line each.

## Rules that have each cost a run

- Milliseconds are not measured (his direction 16): never
  `--only=SPEED`; still checked: nothing drawn at rest (`frames()`).
- He is using this dev server (`http://localhost:3000`; never start
  another; never `next build` or `npm run build`; never a full round
  capture); never leave a page of his broken between edits.
- One capture at a time: `mkdir docs/redesign-v4/captures/.gpu-lock`
  before any Playwright run (if it exists, sleep 20 s and try again),
  `rmdir` it in a `finally`; every browser closed; none alive when you
  report.
- The scene's files (`components/feed/scene/**`, `contract.ts`, the
  plates, `tea-box.ts`, `make-plate.cjs`) are not yours; an error
  inside them may be its mid-edit: name it, leave it. Never touch the
  water.
- Never touch the fact files, `content/portfolio-approvals.json`,
  `scripts/**`, `rubric.md`, the review briefs, `RESUME.md`,
  `CLAUDE.md`, `docs/agent-handoff.md`, `.claude/**`.
  `content-approval.test.ts` stays failing: name it, leave it.
- At the end: lint and `npx tsc --noEmit` clean; the unit run
  (`cmd.exe //c "cd /d C:\Users\alexx\Documents\portfolio3.0 && npm run
  test:unit" 2>&1 | tail -12`); the cap gate once, holding the lock
  (`node docs/redesign-v4/capture-v4.cjs gate --only=GATE`), its five
  cap lines in your report.
- Do not commit, stage or push; do not delete files. A permission
  denial stops that step: report its exact text. You do not score.

## Report (40 lines or fewer)

Model; files changed; item 1: of the 196 tile checks how many pass and
fail now, each of the four kinds with its numbers before and after,
what you cured and how, and what you name for the scene (check, layer,
size, pixels or frames, the call of note 10); item 2 done, part done
or not, with its checks' numbers and the unit count; item 3: yes or
no, and why; the gate's five cap lines; every failing check kept as a
fail; three frames to open (full paths, each taken AFTER your last
change); the continuation state; what you did not check.
