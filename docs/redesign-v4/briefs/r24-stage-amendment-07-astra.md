# Brief: amendment 07, stage and capture (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

Round 12 scored capped 7, 10, 9, 9, 9, 7, 10 with one hard cap tripped
(H11: THE WORK's emblem is a second tonearm in the chrome). The design
lead ruled the fixes in
`docs/redesign-v4/direction-04-amendment-07.md`. Build its stage side.
Fresh reviewers score real captures right after.

**Your context is the scarce thing.** Pipe every command through `tail
-15` or `grep -E "^FAIL|error"`; never print a JSON or a long log; read
only the lines you edit; open at most ten images. If you pass about two
thirds of your context, stop at a compiling point and report at once.

## Read (keep it to this)

- `docs/redesign-v4/direction-04-amendment-07.md`: the head, §2's lines
  on the text, §4's measure, §5, §6, §7, and the stage line of "Order".
  Take a stated Fallback without asking when a first choice fails, and
  say so.
- `docs/redesign-v4/reviews/26-round-12.md`: "Hard caps" and "What must
  not change".
- The note for the stage at the top of
  `docs/redesign-v4/captures/b5-scene/PROGRESS.md`, for anything marked
  CHANGED (the scene engineer is building the scene side of the same
  amendment right now; the tea view's pose and round may change).

## Files you own (edit nothing else)

`components/feed/stage/**`, `components/notes/**`,
`components/print/covers.ts`, `app/**`, `tests/unit/**`,
`docs/redesign-v4/capture-v4.cjs`, `docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs`.

## Items, in the amendment's order

1. **§6 the emblem of THE WORK** (this clears the cap): the tonearm
   pictogram replaced as ruled, in the insert's index, on the plain
   project page and wherever else the emblem file is used; no arm,
   needle or pointer but the bar's one. Add a check: one `[data-pointer]`
   per document and no other tonearm-shaped mark in the chrome.
2. **§2's text on the tea:** the name at the main view's size on the
   round's axis, the body's size and measure as ruled, the 90-word
   budget and the paging stopgap unchanged; from the scene's anchors
   (guard for the round as it is and as it becomes). `T-fit` stays a
   fail until the owner's text is in; never edit
   `lib/portfolio/profile.ts`.
3. **§5:** each record's own cover from the DOM painter at the head of
   part 壹 beside its one line, in the sleeve view and on the plain
   page; and the painter's picture layer (the cover's art without its
   lettering) made available for the scene's inside strip as the
   amendment rules (say exactly how the scene engineer gets it). No new
   imagery; no fact string changed; the frozen snapshots untouched.
4. **§4's measure** in the capture: the edge-energy figure on the
   320 px copy of the main view outside the objects' boxes, run first
   on round 12's frame (`captures/round-12/E3-main-V16-dark.png`) and
   on `refs/owner/owner-6-glass-pagoda-silhouette.png`, reported in the
   capture's index as a diagnostic.
5. **§7's stage part:** scrollbar, empty and error states in the
   site's material as ruled; the hand-over for the project list's deal
   if the scene's part has landed, otherwise guarded and said so.
6. **Evidence:** `EX-jade-compare` and `EX-guide-compare` remade as the
   amendment asks; the six-sleeve sheet; the new EX frames; `--b5`
   checks for all of the above; then `--only=` runs of the changed
   groups (never a full capture: the orchestrator takes it). The
   material sheet's tiles were rough in round 12 (the table top a small
   patch, the crate a thin strip): cut each tile so its object fills
   it.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). One capture at a time; close every
  Playwright browser in a `finally`; none of yours alive when you
  report. The owner is using this machine: touch no process that is not
  yours.
- The scene engineer's half-saved edits can make whole-tree lint and
  tsc fail inside `components/feed/scene/` and can blank the canvas for
  a minute: judge DOM, retry. At the end: `npx eslint components/notes
  components/feed/stage tests/unit app 2>&1 | tail -6` clean; `npx tsc
  --noEmit 2>&1 | grep -v "^components/feed/scene/" | head` empty; the
  unit run from a capital-`C:` directory (`cmd.exe //c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
  tail -8`; 226 of 226 now; one phase-runner integrity test can fail
  while another lane's files change under it: report it, do not touch
  it). Never update a frozen snapshot.
- Do not commit, stage or push. Do not delete files. Never touch the
  fact files, the approvals file, `docs/agent-handoff.md`,
  `scripts/**`, any scene file, `components/feed/contract.ts`, the
  plates, `rubric.md`, `CLAUDE.md`. A permission denial stops that
  step; report it. You do not score.

## Report (short)

Model; files changed; each of the six items done, partly done or not,
with numbers and whether a Fallback was taken; the edge-energy figures
for round 12's frame and for owner-6; every failing check kept as a
fail; what waits on the scene; the frames I should open (full paths);
what you did not check.
