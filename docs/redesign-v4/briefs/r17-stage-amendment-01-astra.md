# Brief: direction 04 amendment 01, stage and pages (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

The owner saw the first cut at a checkpoint and answered
(`docs/redesign-v4/owner-direction-08.md`: his words, which win). Of the
interface he said: "The current header design feels nice. However, make
the needle more realistic."; "Mist works."; "the covers should be
directly facing the viewer". The design lead ruled his answer in
`docs/redesign-v4/direction-04-amendment-01.md`. Build its DOM side.
Fresh reviewers then score real captures against `rubric.md` revision 3.

**Your context is the scarce thing** (an earlier run of this role died of
"Prompt is too long"). Pipe every command through `tail -15` or `grep -E
"^FAIL|error"`; never print a JSON, a checks file or a long log; read
only the lines you edit; open at most ten images.

## Read first (keep it to this)

- `docs/redesign-v4/owner-direction-08.md` (short).
- `docs/redesign-v4/direction-04-amendment-01.md`: the head, §6, §7's
  "Lettering" line, §9's "A row hovered" and "Answer" lines, §10, §11,
  and the stage line of "Order". Where a first choice fails its test,
  take the stated Fallback without asking and say so.
- The note for the stage at the TOP of
  `docs/redesign-v4/captures/b4-scene/PROGRESS.md` (the scene engineer
  writes it; it names the new anchors and calls). If it is not there
  yet, do item 1 first and look again; what still waits on it, mark as
  waiting.

## Files you own (edit nothing else)

`components/feed/stage/**`, `components/notes/**`,
`components/print/covers.ts`, `app/**`, `tests/unit/**`,
`docs/redesign-v4/capture-v4.cjs`, `docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs` (add `--b4`).

The scene engineer is rebuilding `components/feed/scene/**`,
`components/feed/contract.ts` and the plates at the same time on the
same dev server: the canvas changes under you and may briefly fail to
compile. Judge DOM; retry; never edit a scene file.

## Items, in this order

1. **§10 the needle.** Only the pointer's drawing changes: carriage with
   a pivot, a tapered arm tube in two flat tones, a headshell with a
   finger lift, a cartridge, a cantilever with a warm stylus point; one
   `[data-pointer]` holding five `[data-part]`. Every other box of the
   bar stays within 0.5c of commit 39fa26d in every state; no word
   moves. Look at it at 200%: a tonearm, or a blot (then its Fallback).
2. **§6 CRATE's DOM and keys** against the scene's ring: Right, Down and
   wheel next; Left and Up previous; 1 to 6 and a click on a strip
   bring that sleeve to the front; Enter or a click on the front cover
   plays it; the h1 names the front sleeve, once; the label line
   stands; the return to MAIN keeps the record last played in front.
   Hover and click must agree with what is lifted.
3. **§9 the figure's interface**: a hovered or focused question row
   turns the figure's head (the scene's call); the mist's clearing from
   the new figure anchors, the head never under mist; the answer as
   built.
4. **§11**: the contact card moves so its box clears the lantern's box
   by 32c (from the scene's lantern anchors) with the mist solid only
   under the card and 48c round it; the band's leader in DECK is not
   drawn inside the crate's screen box grown by 6c (the scene's
   `solids`).
5. **§7 the weather, end to end**: the stage hands the scene its DOM
   text rects (name block, the bar's row, the window, tags), grown by
   16c, whenever they change; the window's caption and `W` still hold
   the weather; 7:1 and 4.5:1 under text hold in rain.
6. **The capture scripts**: each script test of the amendment that is
   the DOM's as one line in the `--b4` checks; in `capture-v4.cjs` a
   rain still (awning up) with its 320 px copy, six frames of the
   awning's build in order, CRATE with the front cover's four corners
   measured as a square, and 320 px copies of E3 dark and of E11's
   third frame. Then one dry run: `node docs/redesign-v4/capture-v4.cjs
   b4-dryrun-2 --allow-absent 2>&1 | tail -20`.

Hold: every fact on screen is DOM text from the two fact files with its
`data-fact`; Chinese only from the confirmed set; 44 px targets; focus
visible on every control; Escape, back and the labelled returns restore
each state; the vinyl road runs; dark when nothing is stored; one
pointer per document; no Arm outside the bar; no idle cue.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`, `colorScheme: 'dark'`.
- `npm run lint`, `npx tsc --noEmit` clean at the end, and the unit run
  from a capital-`C:` directory (`cmd.exe //c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
  tail -8`). If tsc fails only in a scene file, name it; do not fix it.
- Do not commit, stage or push. Do not delete files. Never touch
  `lib/projects/catalog.ts`, `lib/portfolio/profile.ts`,
  `content/portfolio-approvals.json`, `docs/agent-handoff.md`,
  `scripts/**`, any scene file, `components/feed/contract.ts`, the
  plates, `rubric.md`. A permission denial stops that step; report it;
  no workaround. You do not score.
- If you pass about two thirds of your context, stop at a compiling
  point and report at once.

## Report (short)

Model; files changed; each of the six items done, partly done or not,
with its numbers and whether a Fallback was taken; every failing check
kept as a fail; what a stranger would call the needle at 200%; what
waits on the scene; the frames I should open (full paths); what you did
not check.
