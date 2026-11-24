# Brief: round 13's direct fixes, stage and capture (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

Round 13 scored capped 6, 10, 9, 8, 9, 6, 6: a hard cap (H2) tripped on
the recruiter page and no axis improved. These fixes need no design
ruling. A design lead is ruling the mist, the sheet's turn, the jade and
the light theme at the same time: do NOT touch those.

**Your context is the scarce thing.** Pipe every command through `tail
-15` or `grep -E "^FAIL|error"`; never print a JSON or a long log; read
only the lines you edit; open at most eight images.

Read: `docs/redesign-v4/reviews/27-round-13.md`: "Hard caps", "The
orchestrator's audit" and "Change of approach".

Files you own: `components/feed/stage/**`, `components/notes/**`,
`app/**`, `tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs`.

Items, in this order:

1. **H2: the recruiter page's picture ends in a visible edge.** In
   `captures/round-13/E9-summary-first-V21-dark.png` (and V32) the
   plate's lower boundary shows as a level line: the plate's water is
   lighter than the page's ground since the scene began mirroring the
   wall. The scene engineer is re-rendering the plates so their foot is
   the page's ground hex; your part is the page: the picture's box must
   run off the frame's top and right as a bleed and meet the page's
   ground with no visible boundary at its left and foot at V16, V21 and
   V32 in both themes, whatever the plate's last rows hold (the page's
   ground hex under and round it; no line, border, shadow or blur; the
   straight left edge ruled in round 11 stays). Check the phone plate
   and `/about`'s plate the same way.
2. **A cap gate in the capture** (the review's change of approach 1): a
   pre-check group, `--only=GATE`, that runs in under two minutes and
   exits non-zero with one line per failure on the known trip points:
   (a) on `/summary`, WebGL-off `/` and `/about`, at V16, V21 and V32
   in both themes, the rows and columns of the plate's box next to the
   page differ from the page's ground by 2/255 at most (no plate edge
   inside the frame); (b) one `[data-pointer]` per document and no
   tonearm-shaped mark elsewhere in the chrome on every route; (c) no
   chrome box cut by a viewport edge at V16, V21, V32; (d) no clip-path
   or mask with a non-straight edge on chrome; (e) no idle cue node in
   MAIN. The full capture runs GATE first and prints its result at the
   top of INDEX.md.
3. **The recruiter page at night uses the insert's sheet.** Round 13's
   reviewer: "E9 dark first/scrolled has large light blocks ... versus
   the integrated dark sleeve in E5c." The owner's answer for the sleeve
   was "a dark sheet with pale and jade ink at night, cream with dark
   ink by day": give `/summary`'s panels (and the WebGL-off `/`) the
   same rule and the same hexes as the insert, with every word at 7:1
   and the padding you set last round. Change no fact string.
4. **The sleeve's part tells that it scrolls.** "Unadvertised text
   cutoff" at the foot of Song of Maka's first part: where a part
   overflows its box the 2c jade thumb is visible at rest (not only
   while scrolling) and the last visible line is whole; where it does
   not overflow nothing shows.
5. **Look for the "detached floating oval"** the reviewer reports "right
   of sleeves" in `E5a` and `EX-focus-crate`: open
   `captures/round-13/EX-focus-crate-V16-dark.png` at 100%; if a DOM
   focus mark or tag is the oval, fix it; if it is in the canvas, say
   exactly where (x, y) so the scene engineer can find it.
6. Re-run `--b5` and `--only=GATE,E9,E6`; open E9 first at V21 in both
   themes.

Rules: dev server on `http://localhost:3000` (`localhost`; never start
another; never `next build`; never a full capture). One capture at a
time; close every Playwright browser in a `finally`; none of yours
alive when you report; touch no process that is not yours. The scene
engineer is editing `components/feed/scene/**` and the plates at the
same time: never touch its files; its half-saved edits can blank the
canvas or fail tsc inside the scene folder for a minute: retry. At the
end: `npx eslint components/notes components/feed/stage tests/unit app`
clean; `npx tsc --noEmit 2>&1 | grep -v "^components/feed/scene/"`
empty; the unit run from a capital-`C:` directory (`cmd.exe //c "cd /d
C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 | tail
-8`; 235 of 235 now). Never update a frozen snapshot. Do not commit,
stage or push; do not delete files; never touch the fact files, the
approvals file, `docs/agent-handoff.md`, `scripts/**`, any scene file,
`contract.ts`, the plates, `rubric.md`, `CLAUDE.md`. A permission
denial stops that step; report it. You do not score.

Report (short): model; files changed; each of the six items done,
partly done or not, with numbers; GATE's result as it stands now; every
failing check kept as a fail; the frames I should open (full paths);
what you did not check.
