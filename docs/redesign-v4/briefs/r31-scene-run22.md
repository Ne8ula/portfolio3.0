# Brief: scene run 22 again: the gourd's shadow, the panda's life, three slivers (portfolio-engineer)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are. The run is unattended: where
something is undecided take the reading closest to his words and say so.

The last run of this lane was cut off without a report. Its part-edits
are `docs/redesign-v4/captures/handover-2026-11-24/scene-run22-partial.patch`
(59 lines; `jade.ts`, `light.ts`: the first lines of the gourd's
shadow). **Read the patch first**; apply it (`git apply`) or start
clean, as you judge. Then read
`docs/redesign-v4/captures/b5-scene/PROGRESS.md` (notes 8 and 9, the
newest run) and `docs/redesign-v4/owner-direction-18.md` whole (his
words and his answers win over every amendment, this brief and you).

Files you own: `components/feed/scene/**`, `components/feed/contract.ts`
(additions only), `public/v4/plate-*.png`,
`docs/redesign-v4/spikes/capture-d03c-stage.cjs`,
`docs/redesign-v4/spikes/make-plate.cjs`, and your own frames and
PROGRESS.md under `docs/redesign-v4/captures/`.

## Read this first: why the last attempt wrote nothing (2026-11-24, 20:55)

The attempt before you was refused every write to the scene and built
nothing. The cause was its own `cd`: your write and shell permissions
are granted relative to the repository root, and it had changed
directory into `docs/redesign-v4/captures/b9-scene`. So:

- **Never `cd`. Run every command from the repository root** with
  paths from the root (`node docs/redesign-v4/captures/b9-scene/tools/…`).
- Shell lines are allowed only when every part is one of: `npm run
  lint`, `npm run test:unit`, `npx tsc`, `npx eslint`, `node`,
  `cmd.exe`, `curl`, `git apply`, `git status`, `git diff`, `mkdir`,
  `rmdir`, `sleep`, `cp`, `ls`, `cat`, `grep`, `tail`, `head`, `wc`,
  `sort`, `uniq`, `tasklist`, `echo`. No `powershell`, no `git -C`, no
  `npm --prefix`, no heredoc: write a script file and run it with
  `node`. For "is a capture browser alive" use `tasklist`.
- If a write to a file you own is still refused from the root, stop
  that step and report the exact text; do not find another way.

What that attempt left for you (all local, yours to use):

- `docs/redesign-v4/captures/b9-scene/run22/A-before/` (the "before"
  frames of the gourd), `run22/slots-before/`, and `run22/link/`
  with `pairs-dark.json` and `pairs-light.json`: the exact shader swap
  for A (the jade patch and its `away` line out, one `sh = max(sh, …)`
  line in before `if (mt == 1 || mt == 6) sh *= 0.6;`), **already
  linked in a new profile in both themes at 1,423 slots by night and
  865 by day.** Tools: `tools/a22.cjs`, `tools/lockrun.cjs`.
- Its findings, to check and use: the live green patch is the default
  patch string in `light.ts`, not the `patch` entry in `jade.ts` (that
  entry is dead text: remove it second); the long shadow to the lower
  right is the shadow map's (take stand, body and stopper out with
  `mesh.castShadow = false` after `kit.mesh`; NOT `cast: false`, which
  drops the gourd's brush tag); the black stroke is the `name:
  'gourd'` block in `feed-scene.ts` `boneList`. Not yet seen on a
  frame: the shade's ramp (48 to 80 mm) and strength (0.85).
- For B: the figure is flat today (0 to 3 mm of z in `figureVert`);
  keep depth inside the room's ±60 mm so the stage's `figureMin` and
  `figureMax` do not move; size and tone by depth belong in the
  figure's own material, not the print fragment; per-particle motion
  needs a second clock (`uClock` stands while a row is hovered);
  `setAskHover(row)` passes only on or off today and must pass the row.

## Items, in this order (a cut loses the end)

**A. The gourd's shadow.** His words:

> the gourd if the lantern is shining right on top, shouldnt have a
> drop shadow like that.

Asked which part is wrong (A the green patch on the table to its lower
right; B the black brush stroke down its right flank; C both), he
answered **"1C"**. So both go: the green patch on the table AND the
black stroke down its flank. What it throws is a short shade under it,
as a lantern hanging above it gives. Nothing else of the gourd changes
(its stone, 问, the stopper, the collar and slot). Then re-run
`docs/redesign-v4/spikes/make-plate.cjs` for the plates that show the
gourd. Frames: MAIN and CONTACT at V16 in both themes, before and
after, the gourd's region also at 100%.

**B. The panda (the figure in ASK).** His words:

> Also make the Panda AI more lively and brushstroke-like, currently
> the particles are stiff, make it feel like each particle is moving,
> make it have depth, act like 3D.

The stroke-panda of amendment 09 section 3 stands as the form (ten
brush marks of 2,520 particles; no drawn face; never a likeness of any
game's or film's character). What changes: every particle has its own
motion (none rigidly locked to its mark: drift along the stroke's
direction, a slow breathing, a dry-brush scatter at the stroke's dry
end), and real depth (the particles lie at different depths so the
figure shows parallax as the lens or the head moves, nearer ones
larger and brighter, the marks read as brush strokes in space, not a
flat decal). Reduced motion: formed and still. It is the one view that
moves at rest, so nothing here breaks "nothing drawn while nothing
moves" elsewhere. Frames: ASK at V16 in both themes at three times one
second apart (so motion can be seen between them), and two frames with
the head turned to different questions (so depth can be seen).

**C. Three side-cut slivers,** cured by a small truck only (no view is
dollied back; his point 7 allows an object to run off the frame's
edge, so only slivers and near-whole chops are cured): CRATE's lantern
13% in frame at V16; CRATE's gourd 18% in frame at V21; CONTACT's
crate 1% in frame at V32. Give each one's fraction before and after.

## Not yours in this run

**The water: never touch it** (`light.ts`: `WATER2`, `waterPassFrag`).
His words: "Water is perfect." The tea view, the cup, the pour and the
awning's cloth wait for a design ruling (amendment 12, being written
now): leave them as they are. The stage's files (below).

## Rules that have each cost a run

- **He is using this dev server. Every single save must compile and
  render;** never leave the scene blank. It broke in five scene runs:
  a file saved before its dependents, a type error, a backtick in a
  shader comment, a line break in a string, a shader saved unlinked.
  `npx tsc --noEmit` after every `.ts` save. Any shader body is linked
  in a new browser profile in both themes BEFORE it is saved.
- **Nothing is added to the print fragment** (1,428 slots by night,
  872 by day): print the slot counts before and after; a larger count
  is a build to undo. The gourd's shade and the panda use what the
  passes already have, or the figure's own pass.
- **Milliseconds are not measured** (his direction 16: "ignore the ms
  requirement"): no frame time, no stalls, no time to ready, never
  `--only=SPEED`. Still checked: `frames()` equal 3 s apart at rest in
  the views ruled still; no per-frame work on the CPU.
- **His GPU is short. One capture at a time across both lanes:** before
  any Playwright run, take the lock with `mkdir
  docs/redesign-v4/captures/.gpu-lock` (if it exists, sleep 20 s and
  try again); `rmdir` it in a `finally` the moment your browser is
  closed. A lock older than 20 minutes with no Playwright Chromium
  alive is stale: remove it and say so. Close every browser in a
  `finally`; none of yours alive when you report; touch no process
  that is not yours.
- Dev server on `http://localhost:3000` (`localhost`; never start
  another; never `next build`; never a full round capture; do not run
  the two full suites `--b5`, `--b6`).
- A stage engineer is editing `components/feed/stage/**`,
  `components/notes/**`, `app/**`, `tests/unit/**`,
  `docs/redesign-v4/capture-v4.cjs` and `docs/redesign-v4/capture-v4/**`:
  never touch its files; an error inside them is its mid-edit: name
  it, leave it.
- At the end: `npm run lint` and `npx tsc --noEmit` clean; the unit run
  from a capital-`C:` directory (`cmd.exe //c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
  tail -12`). `content-approval.test.ts` "hash matching the CURRENT
  content" is the owner's to clear: name it, leave it.
- Do not commit, stage or push; do not delete files; never touch
  `lib/projects/catalog.ts`, `lib/portfolio/profile.ts`,
  `content/portfolio-approvals.json`, `scripts/**`,
  `docs/agent-handoff.md`, `rubric.md`, `CLAUDE.md`, `RESUME.md`,
  `.claude/**`. A permission denial stops that step: report it; do not
  find another way. You do not score, and "looks real" is not
  evidence: give numbers and frames.
- **At about two thirds of your context, stop where lint and tsc are
  clean and the scene renders in both themes, write where you are in
  `docs/redesign-v4/captures/b5-scene/PROGRESS.md`, and report.**

## Report (short; no long log, no JSON)

Model; whether you applied the patch; files changed; A, B, C each
done, part done or not, with numbers; the slot counts beside 1,428 and
872; whether the dev server ever failed to build; every failing check
kept as a fail, one line each; the frames I should open (full paths,
six at most, each taken AFTER your last change to what it shows); what
you did not check.
