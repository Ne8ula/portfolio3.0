# Brief: stage run 15: cap gate b, then amendment 14's name block, then the tile's words over the scene's pattern (portfolio-engineer-astra)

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
(write a script file under `docs/redesign-v4/captures/r36-stage/` and
run it with `node`). Commands from the repository root only.

Files you own: `components/feed/stage/**`, `components/notes/**`,
`app/**`, `tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs`, and your own frames
and scripts under `docs/redesign-v4/captures/r36-stage/`.

## Items, in this order (a cut loses the end)

**1. Cap gate b fails: cure it first.** Run once after stage run 14:
`node docs/redesign-v4/capture-v4.cjs gate --only=GATE` gives `FAIL
GATE pointer / <theme> <V16|V21|V32>: count=1; extra=untagged shaft
path` on MAIN in all six cases (a, c, d, e pass). The rule is in
`docs/redesign-v4/capture-v4/gate.cjs` about line 50: a long, straight
SVG path beside the one `[data-pointer]` reads as a second arm (rubric
H11: one pointer in a view's chrome). A likely cause, not proven: the
name block's lantern emblem in `components/notes/name-block.tsx` (its
cord, cap and tassel as one straight path, 10 by 40). **Find which
node it is by script, then change the DRAWING so no emblem is a long
straight shaft** (amendment 12 section 2: "none with an arm, a needle
or a point"). **Never loosen, rename or special-case the gate's rule
to pass.** No scored round can be captured until this passes.

**2. The name block's four failing checks (amendment 14, section 1,
and its "Order").** Read `docs/redesign-v4/direction-04-amendment-14.md`
lines 29 to 111 and 180 to 205 only. His words on the block:

> The image attached also feels off, can you do a redesign, maybe add
> some more details, motion graphics (small but creative ones), etc.

and his answer "5D"; with, from his direction 13, "not too large, the
desk is still the main focus". Build what amendment 14 rules for
`name-clearances`, `name-background-span`, `name-contrast` and
`name-seal-contrast`, each by its own Fallback ladder and the script's
numbers, never by eye; every fact string whole from
`lib/portfolio/profile.ts` with its `data-fact`; no motion an idle cue.

**3. The tile's words over the scene's pattern.** The scene now draws
the tile's painted pattern behind the same opt-in (scene run 26):
`teaTile()` answers `dabs` (990) and `phase` (`spray`, `rows`,
`frame`); rows follow your `setTeaLines` boxes; `setTeaLayer` on that
road is a real sip (the cup picked up, a tide line, a ring). Under
`/?about=1&tile=1`: check by script at V16 and 1366 in both themes
that no dab lies inside a shown text rect grown 8c, that the rows sit
under your lines (send the boxes before the opening), and re-measure
your kept fails (drawing at rest; the selected numeral by night at
2.40:1; amendment 14 section 2, lines 112 to 179, rules the numerals
and the foot row). **The flag stays a flag: do not make the new view
the default.** His words: "do a redesign but in similar interaction
flow to make it look better and polished like the gourd cartridge
flow (which is a great example)."

## Rules that have each cost a run

- Milliseconds are not measured (his direction 16): never
  `--only=SPEED`; still checked: nothing drawn at rest (`frames()`).
- He is using this dev server (`http://localhost:3000`; never start
  another; never `next build`; never a full round capture); never
  leave a page of his broken between edits.
- One capture at a time: `mkdir docs/redesign-v4/captures/.gpu-lock`
  before any Playwright run (if it exists, sleep 20 s and try again),
  `rmdir` it in a `finally`; every browser closed; none alive when you
  report.
- The scene's files (`components/feed/scene/**`, `contract.ts`, the
  plates) are not yours; never touch the water.
- Never touch the fact files, `content/portfolio-approvals.json`,
  `scripts/**`, `rubric.md`, the review briefs, `RESUME.md`,
  `CLAUDE.md`, `docs/agent-handoff.md`, `.claude/**`.
  `content-approval.test.ts` stays failing: name it, leave it.
- At the end: lint and `npx tsc --noEmit` clean; the unit run
  (`cmd.exe //c "cd /d C:\Users\alexx\Documents\portfolio3.0 && npm run
  test:unit" 2>&1 | tail -12`); the cap gate once, holding the lock,
  its five cap lines in your report.
- Do not commit, stage or push; do not delete files. A permission
  denial stops that step: report its exact text. You do not score.

## Report (40 lines or fewer)

Model; files changed; items 1 to 3 done, part done or not, with
numbers; which node failed gate b and what you changed; the gate's
five cap lines; the unit count; every failing check kept as a fail;
three frames to open (full paths, each taken AFTER your last change);
the continuation state; what you did not check.
