# Brief: the capture set for rubric revision 3 (portfolio-engineer-astra)

You are the stage and capture engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

The scored rounds restart under `docs/redesign-v4/rubric.md` revision 3.
`docs/redesign-v4/capture-v4.cjs` still produces revision 2.3's evidence
(the question single, three E11 frames, no E13). Bring the official
capture in line with revision 3 on the site as it stands today, so that
a full run is one command when the next build lands. The scene will
change again after this (a new table, a pool, more lights, a new figure):
write against the stage's hooks and the scene's anchors and masks, not
against pixel positions.

**Your context is the scarce thing** (an earlier run died of "Prompt is
too long"). Pipe every command through `tail -15` or `grep -E
"FAIL|missing|absent|error"`; never print a JSON, a manifest or a long
log; read only the lines you edit; open at most ten images.

## Read (keep it to this)

- `docs/redesign-v4/rubric.md`: "Evidence set" (the table E1 to E13, L1
  to L5) and the hard caps H3, H6, H10, H11. Nothing else of it.
- `docs/redesign-v4/capture-v4.cjs` and the parts of
  `docs/redesign-v4/capture-v4/stage.cjs`, `sheets.cjs`, `lamp.cjs` you
  change; `docs/redesign-v4/capture-v4/b2.cjs` for how the checkpoint
  stills reached the gourd, the push pair and the dark default.
- The note for the stage at the top of
  `docs/redesign-v4/captures/b2-scene/PROGRESS.md`.

## Files you own (edit nothing else)

`docs/redesign-v4/capture-v4.cjs`, `docs/redesign-v4/capture-v4/**`,
`components/print/covers.ts` (item 6 only), `components/feed/stage/**`
and `components/notes/**` (items 7 and 8 only), `tests/unit/**`.

## Items, in this order

1. **E11 as four ordered frames**, both themes: the gourd at rest on the
   table; the figure part-risen (about 1,000 ms after the click, exempt
   from the busy guard as sequence frames are, and said so in the
   manifest); the figure risen with its interface; one question
   answered. Drop the single's frames, `E11-bars` and `E11-third`, and
   every label that says "single".
2. **E13**, dark, V16: two frames of MAIN between which only the lantern
   has moved (its two swing ends), with the measured shift of the pool's
   centroid in the index. `--only=E13` works.
3. **L2 by the rubric's H3 method** on E3 V16 in each theme: A the mean
   of the brightest patch covering about 5% of the visible table top, B
   the median of the table top excluding objects and their shadows; cap
   3:1. Use the scene's `slab` and `slab-lit` masks through
   `capture-v4/lamp.cjs`; write the masks and the number.
4. **L5**: three questions put to the gourd and their answers, verbatim,
   beside the fact-file strings they draw on.
5. **H11 and the dark default as diagnostics in the index** (one line
   each, never a score): no idle cue node in E3; one `[data-pointer]` in
   each captured view; with empty storage the site is dark. Remove any
   check that expects `PICK A RECORD`, the rings bar, or the single. The
   contact sheet and T17 crop sheets cover E1 to E13.
6. **`01` on the sleeve strips**: direction-04 §6 "Any sleeve" drops the
   `01`-style number before the strip's title (the strip's numeral
   stays). It is painted in `components/print/covers.ts` near line 165.
   Remove it there and nowhere else; change no title string. The plates
   are re-rendered later by the scene engineer: do not touch them.
7. **The rail on narrow layouts**: where the row wraps, the pointer's
   rail moves vertically between rows; the spec is sideways only. Fix it
   or say why it cannot hold under 768 px, and keep the fail if so.
8. **Theme changed during Arrive**: a capture timed out when the theme
   was switched before MAIN was idle. Reproduce it once; fix it if it is
   the stage's; report it if it is the scene's.
9. **A dry run**: `node docs/redesign-v4/capture-v4.cjs b4-dryrun
   --allow-absent` on the running dev server (about 8 minutes; pipe the
   output through `tail -20`). Report captured, absent and missing by
   count and name every missing or absent ID. Open four frames: E11's
   second and fourth in dark, one of E13, the contact sheet.

Hold: the dev indicator hidden in every frame; `colorScheme: 'dark'`;
weather held clear except where a frame is of weather; stills wait for
`data-ready="true"` and `data-busy="false"`; the renderer string in the
manifest; never a frame from a software renderer counted.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`.
- `npm run lint`, `npx tsc --noEmit` clean at the end, and the unit run
  from a capital-`C:` directory: `cmd.exe //c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
  tail -8` (it is 199 of 199 now).
- Do not commit, stage or push. Do not delete files. Never touch
  `lib/projects/catalog.ts`, `lib/portfolio/profile.ts`,
  `content/portfolio-approvals.json`, `docs/agent-handoff.md`,
  `scripts/**`, any scene file, `components/feed/contract.ts`, the
  plates, `rubric.md`. A permission denial stops that step only; report
  it; no workaround. You do not score.
- If you pass about two thirds of your context, stop at a compiling
  point and report at once.

## Report (short)

Model; files changed; each of the nine items done, partly done or not,
with its numbers; every failing check kept as a fail; the dry run's
counts and every absent or missing ID; the frames I should open (full
paths); what you did not check.
