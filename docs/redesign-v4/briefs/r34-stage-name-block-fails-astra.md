# Brief: the name block's failing checks, stillness in the tea view on `/`, the frames still owed (portfolio-engineer-astra; short track, one run)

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
`node`); and **your own last run (stage run 12) lost its final checks
to one compound line with `tee`.** Write no `$` variable, no `tee`, no
`>` into a file (let your `node` script write its own log); keep a
line to one or two plain commands. No `powershell`, no `git -C`, no
`npm --prefix`. A denied line is reported with its exact text and not
tried another way; go on with what is not blocked.

## Where the tree stands (2026-11-24; your run 12 is committed, f066daf)

- The name block is built as amendment 12 section 2 rules it
  (`components/notes/name-block.tsx`/`.css`), with your scripts and
  check lines in `docs/redesign-v4/captures/r32-stage/` (`name.cjs`,
  `flow.cjs`, `ink.cjs`, `tile.cjs`, `checks.txt`).
- `components/notes/tea-tile.tsx` is a dormant fixture. **The scene has
  not built the tile yet** (only the pour): do NOT bind the tile, do
  not touch the tea view's words, inputs or `/about` in this run. A
  scene engineer is building the tile, the new lens and the cup beside
  the old view right now; `/` keeps the tea view as built until a
  later run of yours switches it over.
- The build spec for the name block is now
  `docs/redesign-v4/SPEC.md` section 9.2 (about 80 lines from the
  heading `### 9.2 The name block`; read only that, with offset and
  limit). It folds amendment 12 section 2 and has not been proofread:
  where the two differ the amendment wins, and say where.

Files you own: `components/feed/stage/**`, `components/notes/**`,
`app/**`, `tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs`, and your own frames
and scripts under `docs/redesign-v4/captures/` (this run's go in
`docs/redesign-v4/captures/r34-stage/`).

## Items, most valuable first (a cut loses the end)

**1. The name block's four failing checks.** His words (direction 18,
and his answer "5D"):

> The image attached also feels off, can you do a redesign, maybe add
> some more details, motion graphics (small but creative ones), etc.

and from direction 13, still standing: "not too large, the desk is
still the main focus". Your run 12 kept these fails
(`captures/r32-stage/checks.txt`; `grep -E "^FAIL name"` shows them):

- `name-clearances` at V16 and 1366 in both themes: the crate's gap is
  3.1 px and 2.2 px. The rule is 48c or more from every object and 24u
  from the crate's box.
- `name-contrast` at V16 and 1366 by night: the least is 5.79:1 and
  5.91:1 (`profile.capabilities.3`).
- `name-background-span` in all eight combinations (1.654 at V16 by
  night, over whole glyph rects): the rule is one flat hex under every
  DOM word, and the wall under the block carries no shadow over 1.06:1.
- `name-seal-contrast` in all eight: the seal 3.64:1 by night, 5.54:1
  by day.

Cure each in your own files, by the spec's box, sizes and **Fallback**
ladder (SPEC 9.2), a rung at a time, by the script's numbers and never
by eye; say which rung you stand on. Never loosen, drop or rename a
check to pass it. Where the cause is the scene's (the crate's place,
the wall's light under the block) and no rung of yours cures it: keep
the fail, give its numbers and say exactly what the scene or a ruling
would have to change. The six facts stay whole with their `data-fact`;
no hue outside the tokens; nothing of the block becomes an idle cue or
a second pointer.

**2. Stillness in the tea view on `/`.** Your check
`tea-frames-at-rest` failed in all eight combinations (the renderer
goes on drawing at rest). The scene engineer measured the scene alone
on `/v4-scene` since: `frames()` 247 and 247 by night, 244 and 244 by
day, 5 s apart: 0 draws. So look on `/` for what asks the scene to
draw at rest in the tea view: a call of the stage's into the scene
each frame, a clock of the name block's, the tea layers' own timers.
Measure `window.__nd.scene` `frames()` 5 s apart, 4.5 s after the
opening, at V16 in both themes, before and after. If it is the
stage's, cure it; if it is the scene's, name the call and leave it.
Do this item's measuring early in your run (the scene engineer is
still reading then); if the tea view looks half-built or broken later,
that is the scene's mid-edit: name it, leave it, do not wait on it.

**3. The frames still owed from run 11.** The plain routes' cartridge
frames were taken BEFORE your last edits to `contact-card.tsx` and
`.css`: take them again (each plain route that shows the cartridge, as
run 11 took them in `captures/r31-stage-run11/`, at V16 and 1366,
both themes). Run the rain frame (three times, one second apart)
and the figure's groups fresh if run 12 did not (E3 frames of run 12
exist in `captures/r32-stage/`; say what you found there). By a script
file, not a heredoc. Kept from run 11 and still open, to report and
not to build here: no stack plate under 1,100 px; the 390 px stack
obstructs the theme toggle.

**4. The checks your last run could not finish,** each as its own
plain line: `npm run lint 2>&1 | tail -5`; `npx tsc --noEmit 2>&1 |
tail -5`; the unit run from a capital-`C:` directory (`cmd.exe //c "cd
/d C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
tail -12`: only the owner's case failing; the six `capture-gate` cases
passing). **Do not run the cap gate:** the loop runs it as its own job
when no engineer is alive.

## Rules that have each cost a run

- **Milliseconds are not measured** (his direction 16: "ignore the ms
  requirement"): never `--only=SPEED`, no frame time, no time to
  ready. Still checked: nothing is drawn at rest (`frames()`), and no
  animation of the name block runs under reduced motion or with the
  tab hidden.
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
  never touch its files; an error inside them is its mid-edit: name
  it, leave it. **Never touch the water** ("Water is perfect.").
- Never touch `lib/projects/catalog.ts`, `lib/portfolio/profile.ts`,
  `content/portfolio-approvals.json` or `scripts/**`; never run the
  approvals script; `content-approval.test.ts` "hash matching the
  CURRENT content" stays failing until the owner re-records: name it,
  leave it. Never edit `rubric.md`, the round's review briefs, a
  review file, `docs/agent-handoff.md`, `CLAUDE.md`, `RESUME.md`,
  `SPEC.md`, `.claude/**`.
- Chinese on screen only from his confirmed set (DESIGN.md section 3);
  no third-party logo; no hue outside the tokens; one flat hex under
  every DOM word; the bar keeps one form and one pointer; reduced
  motion is a cut to the end state.
- Do not commit, stage or push; do not delete files. A permission
  denial stops that step: report its exact text; do not find another
  way. You do not score, and "looks good" is not evidence.

## Report (short; no long log, no JSON)

Model; files changed; items 1 to 4 each done, part done or not, with
its checks as measured (each of the four name checks per size and
theme: the number before and after, and the rung taken); `frames()` at
rest on `/` before and after, and whose call it was; the unit count
and the six gate cases; every failing check and unit test named and
kept as a fail; where SPEC 9.2 and amendment 12 section 2 differed;
the frames I should open (full paths, three at most, each taken AFTER
your last change to what it shows); the continuation state for the
next run; what you did not check.
