# Brief: amendments 03 and 04, stage and pages (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

After round 11 the owner gave two new directions
(`docs/redesign-v4/owner-direction-09.md` and `-10.md`: his words win).
The design lead ruled them in
`docs/redesign-v4/direction-04-amendment-03.md` (one sleeve view for a
project, with the record's insert as the project's text; the tea view
for about; the plain pages as fallback) and
`direction-04-amendment-04.md` (the contact card out of a slot in the
gourd). Build their DOM side. He said: "I just want to see the visuals
first."

**Your context is the scarce thing** (an earlier run of this role died
of "Prompt is too long"). Pipe every command through `tail -15` or
`grep -E "^FAIL|error"`; never print a JSON, a checks file or a long
log; read only the lines you edit; open at most ten images a run. This
is several runs of work: when you pass about two thirds of your
context, stop at a compiling point and report exactly where you are;
the next run continues from your report.

## Read first (keep it to this)

- `owner-direction-09.md` "His words" and the nine answers;
  `owner-direction-10.md` "His words" and the five answers.
- `direction-04-amendment-03.md`: the head, §1 (the insert's layout,
  scrolling, what each part holds, emblems, canvas and DOM, needle and
  band, records and the crate, URL and history, focus, fallback,
  tests), §2 (the text, the beats' DOM part, tests), §3, §6's lines on
  amendment 02 §1 and §9, §7, and the stage line of "Order".
- `direction-04-amendment-04.md`: §2's URL and handoff lines, §3, §4,
  §5, §7 (it wins over 03 where they differ; 03 §6's contact-card line
  is overtaken).
- For the bar's ground on scrolled pages:
  `direction-04-amendment-02.md` §1 only.
- The note for the stage at the TOP of
  `docs/redesign-v4/captures/b5-scene/PROGRESS.md` (the scene engineer
  writes it first; entries are LANDED or PLANNED). Guard every PLANNED
  call and anchor (`?.`, `if (o.name)`) so the site works before and
  after it lands.
- Where a first choice fails its test or its look, take the stated
  Fallback without asking and say so.

## Files you own (edit nothing else)

`components/feed/stage/**`, `components/notes/**`,
`components/print/covers.ts`, `app/**`, `tests/unit/**`,
`docs/redesign-v4/capture-v4.cjs`, `docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs` (add `--b5`).

The scene engineer is rebuilding `components/feed/scene/**`,
`components/feed/contract.ts` and the plates at the same time on the
same dev server: the canvas changes under you and may briefly fail to
compile. Judge DOM; retry; never edit a scene file.

## Items, in this order (a cut loses the end)

1. **The insert as a component, and `/projects/<slug>` as the insert
   printed whole** (03 §1's layout and §3): the five emblems as one
   inline-SVG file (the scene's own objects, one ink, no lettering);
   the head; the five parts under the bands' names, each holding what
   03 §1 maps to it from today's project page, every node unmodified
   with its `data-fact` (the set of `data-fact` strings per project
   must equal today's page: write that check first); the neighbours.
   This needs nothing from the scene: do it first.
2. **The sleeve view's DOM** on `/?record=<slug>` (03 §1): the insert's
   face placed from `insertMin` and `insertMax`, the index as tabs, one
   part open, the scroll box, the foot, `BAR n/5`; keys (Up, Down, 1 to
   5, Left, Right, Escape), focus order, `&track` replaced in place;
   the needle and the band agreeing with the open part; the crate's
   click to CRATE; DECK's old DOM column, `F` and its label, and the
   notes opening from the deck taken out of the flow (unreferenced, not
   deleted); a click on a project anywhere going to `/?record=<slug>`
   with WebGL and to `/projects/<slug>` without.
3. **The tea view's DOM** (03 §2) on `/?about=1`, and `/about` as the
   round in CSS (03 §3): the name once, every about paragraph
   unmodified with its `data-fact`, the scroll box; ABOUT in the bar
   and the cup's and kettle's tags; the return.
4. **The contact card** (04 §3, §4, §5): the cartridge as DOM and
   inline SVG, its label with his name in both scripts and the line
   drawing of the gourd, the five controls in five forms and the EJECT
   switch, keys 1 to 5, the focus trap, Escape; `?contact=1`; the
   handoff from the scene's card at the scene's anchor; mist with its
   clearings; the same card without WebGL and on the plain pages; the
   slot's own target, tag and highlight as 04 §1 rules (that section's
   hover and focus are being corrected by the design lead as this
   brief is written: re-read it when you reach this item). The old
   contact card goes out of the flow.
5. **03 §6's stage lines:** the bar's ground on the four plain pages
   when content scrolls under it (amendment 02 §1), `/summary` in the
   sheet's hex, the bar's record in three jade steps.
6. **Tests and evidence:** the unit tests that assert the old flow
   brought in line with the new one (never delete coverage); `--b5`
   checks, one line per script test of both amendments that is the
   DOM's; `capture-v4.cjs` following 03 §7 and 04 §7 (E5b, E5c, E5d,
   E6 and `E6p`, E8-about and `E8p`, E8 contact ready and
   `SEQ-contact`, the new SEQ sets, the 200% material crops, the
   320 px copies, L1 with two inputs to the project); then one dry run
   (`node docs/redesign-v4/capture-v4.cjs b5-dryrun --allow-absent 2>&1
   | tail -20`), naming every absent or missing ID.

Hold: every fact on screen is DOM text from the two fact files,
unmodified, with its `data-fact`, on one flat hex; no fact, lettering
or logo is invented (the emblems, the card's label drawing and marks
state nothing); Chinese only from the confirmed set; 44 px targets;
focus visible on every control; Escape, back and the labelled returns
restore each state; the vinyl road runs; dark when nothing is stored;
one pointer per document; no idle cue; the round-11 fixes (the straight
plate edge, whole-word write-ins, `/projects` rows, names on the
index) stand.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`, `colorScheme: 'dark'`. The owner is using
  this machine: touch no process that is not yours.
- `npm run lint`, `npx tsc --noEmit` clean at the end of every run, and
  the unit run from a capital-`C:` directory (`cmd.exe //c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
  tail -8`; 203 of 203 now). If tsc fails only in a scene file, name
  it; do not fix it.
- Do not commit, stage or push. Do not delete files. Never touch
  `lib/projects/catalog.ts`, `lib/portfolio/profile.ts`,
  `content/portfolio-approvals.json`, `docs/agent-handoff.md`,
  `scripts/**`, any scene file, `components/feed/contract.ts`, the
  plates, `rubric.md`. A permission denial stops that step; report it;
  no workaround. You do not score.

## Report (short)

Model; files changed; each of the six items done, partly done or not,
with its numbers and whether a Fallback was taken; every failing check
kept as a fail; what waits on the scene (by name of the PLANNED entry);
the frames I should open (full paths); exactly where the next run
starts; what you did not check.
