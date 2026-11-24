# Brief: round 11's direct fixes, stage and capture (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

Round 11 (rubric revision 3) scored capped 7, 9, 8, 9, 10, 7, 8. One
hard cap tripped and several defects need no design ruling: fix those
now. A design lead is ruling the rest at the same time (the bar over
scrolled content, the contact card's place, the bamboo, the light): do
NOT touch those.

**Your context is the scarce thing.** Pipe every command through `tail
-15` or `grep -E "^FAIL|error"`; never print a JSON, a checks file or a
long log; read only the lines you edit; open at most eight images.

## Read (keep it to this)

- `docs/redesign-v4/reviews/25-round-11.md`: "Hard caps", "Ranked
  defects" and "The orchestrator's audit" only.
- `docs/redesign-v4/rubric.md`: H11's row and axis 3's 9 anchor, nothing
  else.

## Files you own (edit nothing else)

`components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs`.

## Items, in this order

1. **H11: the recruiter page's picture has a wavering edge.** On
   `/summary` (and on `/` when WebGL is unavailable) the plate's left
   boundary (about x 745 to 760 at V16) and lower boundary (about y 920)
   are a brushed, wavy mask, in both themes
   (`captures/round-11/E9-summary-first-V16-dark.png`). The rubric:
   "a wavering or squiggly edge on any chrome". Make every edge of that
   picture straight and clean (a hard straight edge, the form the
   project page's cover and panels use), in both themes and at V16, V21
   and V32, on first and scrolled screens, and on the phone plate. It
   must still run to the frame's right edge and top as it does (H2: a
   bleed, not an edge ending inside the frame), and nothing of it may be
   cut that was whole. Add a check: no mask or path with a wavy edge on
   any plate or chrome node on any route. Look for the same brushed
   mask anywhere else in `components/notes/**` and remove it there too.
2. **The answer's write-in** (`SEQ-ask-answer-half`): mid-way the words
   are "sliced horizontally" by the reveal. Reveal by whole lines or
   whole words, never through a letter; 900 ms stands; reduced motion at
   once.
3. **`/projects`:** where a role wraps to two lines (Chu Yu Hong) its
   date and one-line description drop below its neighbours'. Align the
   title, role, date and line rows across the six columns (reserve the
   role's two lines in every column, or the equivalent); change no fact
   string.
4. **The records index** (`RECORDS` 壹 to 玖 in DECK and NOTES): on
   hover or focus of a numeral, name the record it leads to (its title,
   from the catalogue, with its `data-fact`), in the label style, where
   it covers nothing; the placeholders say they are not yet available.
5. **Capture additions** (`capture-v4.cjs`): (a) a 400% crop of the
   platter's label in E3 and in E10 (`E3-label-V16-dark`,
   `E10-label-V16-dark`), cut from the scene's deck anchors, so that
   "same record selected" can be read (a reviewer misread a 60 px label
   in round 11); (b) ordered frames of the moves from MAIN into About
   and into `/projects` and back (`SEQ-about-{start,half,end}`,
   `SEQ-projects-{start,half,end}`, and their returns), driven by real
   clicks on the bar, so axis 4's "no step ... falling back to a generic
   page transition" can be judged; report plainly what those moves are
   today (a cut, a fade, or something of the scene's).
6. Re-run the stage's amendment checks (`--b4`, 125 of 125 before) and
   the affected captures only: `node docs/redesign-v4/capture-v4.cjs
   r11fix-dryrun --allow-absent --only=E9,E7,E10,E3,SEQ 2>&1 | tail
   -15`. Open four frames: E9 first in both themes, the E10 label crop,
   one of the new SEQ halves.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`, `colorScheme: 'dark'`.
- `npm run lint`, `npx tsc --noEmit` clean at the end; the unit run from
  a capital-`C:` directory (`cmd.exe //c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
  tail -8`; 201 of 201 now).
- Do not commit, stage or push. Do not delete files. Never touch
  `lib/projects/catalog.ts`, `lib/portfolio/profile.ts`,
  `content/portfolio-approvals.json`, `docs/agent-handoff.md`,
  `scripts/**`, any scene file, `components/feed/contract.ts`, the
  plates (`public/v4/plate-*.png`), `rubric.md`. A permission denial
  stops that step; report it; no workaround. You do not score.
- If you pass about two thirds of your context, stop at a compiling
  point and report at once.

## Report (short)

Model; files changed; each of the six items done, partly done or not,
with numbers; every failing check kept as a fail; what the moves into
About and `/projects` are today; the frames I should open (full paths);
what you did not check.
