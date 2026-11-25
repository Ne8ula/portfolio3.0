# Brief: the tea's words bound to the scene's tile, behind a flag on `/` (portfolio-engineer-astra; direction 18 on the stage, run 14)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The
owner authorized this task (AGENTS.md "Active task override — Redesign
v4"). State in your report which model you are. The run is unattended:
nobody answers a question; where something is undecided take the
reading closest to his words and say so.

**Your context is the scarce thing.** Pipe every command through `tail
-15` or `grep -E "^FAIL|error"`; never print a JSON or a long log; read
only the lines you edit; open at most six images; save in small whole
steps. At about two thirds of your context, stop where lint and tsc
are clean and report, with the continuation state for the next run in
the report (you write no PROGRESS.md).

**Three things that each stopped a run today:** never `cd` (your write
and shell permissions are granted relative to the repository root: run
every command from the root with paths from the root); never a heredoc
(write a script file under `docs/redesign-v4/captures/` and run it with
`node`); never a compound line with `tee`. Write no `$` variable, no
`tee`, no `>` into a file (let your `node` script write its own log),
no shell loop; keep a line to one or two plain commands. No
`powershell`, no `git -C`, no `npm --prefix`. A denied line is
reported with its exact text and not tried another way; go on with
what is not blocked.

## Where the tree stands (2026-11-24; scene run 24 is committed, eb1961a)

- **The scene now has the new tea view beside the old one**, behind one
  opt-in: the close lens pitched 30 degrees with the room out of
  focus, the detailed cup, and a porcelain tile standing left of the
  tray. Without the opt-in `/` shows the tea view exactly as before.
  What answers (read `components/feed/contract.ts` for the exact
  types, and the scene's note for you: the heading `### 10. Run 23` in
  `docs/redesign-v4/captures/b5-scene/PROGRESS.md`, about line 492, 60
  lines, **with offset and limit only; that file is 230 KB, never read
  it whole**):
  - `setTeaTile(true)`, called once after the scene is made;
  - then `anchors().objects.teaTileTL/TR/BR/BL` with
    `teaTileMin`/`Max`, in TEA while the tile stands;
  - `teaTile()` (`dabs` is 0 and `phase` is `'spray'` for now);
  - `setTeaLines(layer, boxes)`;
  - `lanternAngle()`, which needs no opt-in;
  - `roundHome()`, `roundCentre`, `roundRadius` (the cup's mouth) and
    `tea().fieldHex` (the tile's face).
- **Two things the scene built otherwise than amendment 12 ruled**
  (the design lead is ruling on them now; build to what the scene
  answers, never to a ruled number): the tile is 132 by 88 by 11 mm
  with the same 600k by 400k face; it stands on the table left of the
  tray, so at V16 its face is in y 598 to 1,014u, where 300 to 800 was
  ruled. Corners at V16 (u): TL 420.2, 598.5; TR 985.0, 636.0; BR
  965.6, 1014.0; BL 412.5, 966.2 (0.93 to 0.95u a k). **Your column
  has to fit the box the anchors give.**
- **Not built in the scene yet** (a scene engineer is building them
  beside you, in this order): the dabs (the spray, the rows, the
  border), the sip's lift and tip on the new road (a sip there only
  drops the level one pane), the tea plates and `tea-box.ts`. So:
  **`/about` stays as built in this run**, and **the new view does NOT
  become the default on `/` in this run.**
- **The flag.** Bind the new view only when the URL carries `tile=1`
  (for example `http://localhost:3000/?about=1&tile=1`): read it once
  when the stage mounts, keep it for the life of the page (history
  moves must not lose it), call `setTeaTile(true)` once, and print the
  words on the tile. Without the flag every pixel and every input of
  `/` is as it is today: prove it with one frame of the tea view at
  rest on `/?about=1` at V16 in both themes, before your first save
  and after your last. A later run of yours makes the new view the
  default and removes the old layers, when the scene's spray, sip and
  return stand.
- Your `components/notes/tea-tile.tsx` (stage run 12, f066daf) is the
  fixture component, bound to nothing, with its tests. Your last run
  (run 13, `captures/r34-stage/`) changed no product code. The name
  block's four failing checks wait for a ruling (amendment 14, being
  written): **do not touch the name block in this run**, but for one
  thing, item 3 below.

The build spec is `docs/redesign-v4/direction-04-amendment-12.md`:
read in section 1 the bullets "The words, printed on the tile",
"Fallback" and "Tests" only (with offset and limit; the file's
headings are at lines 7, 24, 33 and 44). `docs/redesign-v4/SPEC.md`
sections 12.5 and 12.6 (from about line 1394, 70 lines) fold the same
and are not proofread: the amendment wins where they differ. Each
**Fallback** is yours to take without asking, by the script's numbers
and never by eye; say which rung you stand on. His words, quoted in
each item, win over the amendment, this brief and you.

Files you own: `components/feed/stage/**`, `components/notes/**`,
`app/**`, `tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs`, and your own frames
and scripts under `docs/redesign-v4/captures/` (this run's go in
`docs/redesign-v4/captures/r35-stage/`).

## Items, most valuable first (a cut loses the end)

**1. The tea's words printed on the tile.** His answer **"2A"**: the
words printed in perspective on something physical beside the cup, as
the cartridge carries its labels. His words:

> The cup animation is not what im expecting, do a redesign but in
> similar interaction flow to make it look better and polished like
> the gourd cartridge flow (which is a great example).

and from his direction 13: "The actual teacup about me is too many
texts and feels static." One element placed by one `matrix3d` from the
tile's four corners, by the cartridge's own solver
(`components/notes/cartridge-face.ts`); the four layers' type as
ruled, sized so the column fits the box the anchors give at V16, V21,
V32 and 1366 by 768; `setTeaLines(layer, boxes)` sent once a layer
after the fonts are ready. Every word is DOM text from
`lib/portfolio/profile.ts`, whole, with its `data-fact`; one flat hex
under every word (`tea().fieldHex`); no glyph off the tile's face at
any of the four sizes; no line half cut. The words wait while the
scene is `busy` and until the tile stands (the anchors answer).

**2. The tea's inputs, numerals and sub line on the new road.** His
words: "do a redesign but in similar interaction flow". Arrows, wheel,
click, the numerals and `ARROWS OR SCROLL · SIP` step the four layers
on the tile exactly as they step the old layers; Escape returns;
keyboard focus stays on the numerals only; reduced motion is a cut to
the end state. Where a step needs the scene's sip and it is not built
yet, the words still change: say what waits on the scene.

**3. The name block's lantern on the scene's angle.** His words: "maybe
add some more details, motion graphics (small but creative ones)".
Amendment 12 section 2 has the block's lantern sway with the real one:
bind it to `lanternAngle()` (it answers now), stilled under reduced
motion and with the tab hidden, no clock of its own beside the
scene's. Nothing else of the name block changes in this run.

**4. Checks and frames, with the flag on.** Each of the amendment's
script tests for what you built as one line in
`docs/redesign-v4/captures/r35-stage/checks.txt`, fails kept and never
relabelled: the words' tone on their own glyph rects against the tile
(7:1 or more), every glyph inside the face, the `data-fact` count,
`frames()` equal 5 s apart from 4.5 s after the opening (your last
run found the OLD view still drawing then, 312 to 354, with no call of
yours: say what the new road does), the old road unchanged without the
flag. Unit tests for the tile's layout from fixed corners. The ready
frame at V16, V21, V32 and 1366, both themes, with words. Then `npm
run lint 2>&1 | tail -5`; `npx tsc --noEmit 2>&1 | tail -5`; the unit
run from a capital-`C:` directory (`cmd.exe //c "cd /d
C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
tail -12`: only the owner's case failing; the six `capture-gate` cases
passing). **Do not run the cap gate:** the loop runs it as its own job
when no engineer is alive.

## Rules that have each cost a run

- **Milliseconds are not measured** (his direction 16: "ignore the ms
  requirement"): never `--only=SPEED`, no frame time, no time to
  ready. The amendment's beats are beats to build to, not tests. Still
  checked: nothing is drawn at rest (`frames()`).
- **He is using this dev server:** never leave a page of his broken
  between edits; `http://localhost:3000` (`localhost`; never start
  another; never `next build`; never a full round capture).
- **His GPU is short. One capture at a time across both lanes:** before
  any Playwright run, take the lock with `mkdir
  docs/redesign-v4/captures/.gpu-lock` (if it exists, sleep 20 s and
  try again); `rmdir` it in a `finally` the moment your browser is
  closed. A lock older than 20 minutes with no Playwright Chromium
  alive (`tasklist`) is stale: remove it and say so. Close every
  browser in a `finally`; none of yours alive when you report; touch
  no process that is not yours.
- A scene engineer is editing `components/feed/scene/**`,
  `components/feed/contract.ts`, the plates and the two scene spikes:
  never touch its files; an error inside them, or a tile that looks
  half-built (dabs appearing, a cup that moves), is its mid-edit: name
  it, leave it, do not wait on it. **Never touch the water** ("Water
  is perfect.").
- Never touch `lib/projects/catalog.ts`, `lib/portfolio/profile.ts`,
  `content/portfolio-approvals.json` or `scripts/**`; never run the
  approvals script; `content-approval.test.ts` "hash matching the
  CURRENT content" stays failing until the owner re-records: name it,
  leave it. Never edit `rubric.md`, the round's review briefs, a
  review file, `docs/agent-handoff.md`, `CLAUDE.md`, `RESUME.md`,
  `SPEC.md`, `.claude/**`.
- Chinese on screen only from his confirmed set (DESIGN.md section 3);
  no third-party logo; no hue outside the tokens; one flat hex under
  every DOM word; no blur or opacity over lettering; the bar keeps one
  form and one pointer.
- Do not commit, stage or push; do not delete files. A permission
  denial stops that step: report its exact text; do not find another
  way. You do not score, and "looks good" is not evidence.

## Report (short; no long log, no JSON)

Model; files changed; items 1 to 4 each done, part done or not, with
its checks as measured (per size and theme); exactly what you bound of
the scene and what still waits on it; the flag's name and proof that
`/` without it is unchanged; each Fallback taken and its rung; the
unit count and the six gate cases; every failing check and unit test
named and kept as a fail; the frames I should open (full paths, three
at most, each taken AFTER your last change to what it shows); the
continuation state for the next run (what is left to make the new
view the default, and `/about`); what you did not check.
