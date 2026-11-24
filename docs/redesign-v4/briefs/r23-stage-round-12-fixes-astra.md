# Brief: round 12's direct fixes, stage and capture (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

Round 12 scored capped 7, 10, 9, 9, 9, 7, 10 with one hard cap tripped.
These fixes need no design ruling. A design lead is ruling the rest at
the same time (jade, the tea view's composition, the figure, the
field, each project's identity inside its sleeve, THE WORK's emblem):
do NOT touch those.

**Your context is the scarce thing.** Pipe every command through `tail
-15` or `grep -E "^FAIL|error"`; never print a JSON or a long log; read
only the lines you edit; open at most eight images.

## Read (keep it to this)

`docs/redesign-v4/reviews/26-round-12.md`: "Ranked defects" and "The
orchestrator's audit" only.

## Files you own (edit nothing else)

`components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs`.

## Items, in this order

1. **The recruiter page's text is flush against its panels.** In
   `captures/round-12/E9-summary-first-V16-dark.png` the name, the role
   and the summary paragraph touch the left edge of their cream panels
   and a line runs to the right edge (it came in when the summary's
   panels took the sheet's hex). Give every panel on `/summary`
   deliberate inner margins (the insert's padding is the site's own
   measure) and balanced occupancy, in both themes, first and scrolled
   screens, V16, V21, V32 and phone; nothing may touch or overflow a
   panel's edge. Check the WebGL-unavailable `/` too. Add a check: every
   text rect at least the padding inside its panel's rect.
2. **The capture must not photograph an answer mid-write.** `E11-4`,
   `L5-question-2`, `-3` and the DOM reads in `L5-ask.md` were taken
   while the answer's 900 ms write-in was running, so every answer ends
   mid-sentence. Wait for the write-in to end (a hook or attribute the
   answer sets when complete; add one if none exists), then read and
   photograph. Verify that all three answers are complete and equal
   their fact strings; if an answer really stays cut on the site, that
   is a site fault: fix it and say so.
3. **The NYU Welcome cover's title** is black on dark green on
   `/projects` (`E7-projects`): if the cover painter under your lane
   (`components/notes/covers.ts`) paints it, bring the title to a
   contrast of 4.5:1 or more on its ground without changing the cover's
   composition or any string; if it is painted elsewhere, say where.
4. **A blank page at the start of a record change**
   (`SEQ-record-next-0000`, left half): the DOM's page must not stand
   empty in view while the scene changes records: hide the DOM face
   with the scene's `insertHome()` as ruled, in the same task as the
   input.
5. Re-run your DOM suites (`--b5`) and `--only=E9,E11,L5,E7` of the
   capture; open E9 first in both themes and E11-4.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). One capture at a time; close every
  Playwright browser in a `finally`; before you report confirm none of
  yours is alive. The owner is using this machine: touch no process
  that is not yours.
- `npx eslint components/notes components/feed/stage tests/unit app`
  and `npx tsc --noEmit` clean at the end; the unit run from a
  capital-`C:` directory (`cmd.exe //c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
  tail -8`; 226 of 226 now). Never update a frozen snapshot.
- Do not commit, stage or push. Do not delete files. Never touch the
  fact files, the approvals file, `docs/agent-handoff.md`,
  `scripts/**`, any scene file, `components/feed/contract.ts`, the
  plates, `rubric.md`, `CLAUDE.md`. A permission denial stops that
  step; report it. You do not score.

## Report (short)

Model; files changed; each of the five items done, partly done or not,
with numbers; the three answers as now captured (complete or not);
every failing check kept as a fail; the frames I should open (full
paths); what you did not check.
