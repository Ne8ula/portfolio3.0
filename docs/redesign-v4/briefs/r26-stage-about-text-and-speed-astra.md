# Brief: the owner's about text, a speed measure, stale checks (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

**Your context is the scarce thing.** Pipe every command through `tail
-15` or `grep -E "^FAIL|error"`; never print a JSON or a long log; read
only the lines you edit; open at most six images.

Read: `docs/redesign-v4/owner-direction-13.md`, the sections "Draft B,
as shown to him", "His answer, in his words" and "What the answers
settle". A design lead is ruling the rest of that direction at the same
time: do NOT build any of it.

Files you own: `components/feed/stage/**`, `components/notes/**`,
`app/**`, `tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs`; and, for item 1
only, the one field named there.

1. **The about text, by the owner's explicit word.** He answered "4B":
   draft B, "and an agent may type exactly that into the file". In
   `lib/portfolio/profile.ts` replace the value of `PROFILE.about`, and
   nothing else in that file, with exactly these three strings, in this
   order, character for character (straight apostrophes as the file
   uses):
   - `I'm Alex, a creative technologist and product designer based in New York City.`
   - `Games taught me to watch people. At NYU I co-founded Silverjay Studio and co-directed Song of Maka, and the playtests hooked me more than the game did.`
   - `Today, at Cornell Tech, I build AI characters that talk back instead of reciting lines. I make things for impact, and for beauty.`
   Do not touch `lib/projects/catalog.ts`, any other field, or
   `content/portfolio-approvals.json` and `scripts/record-approvals.ts`
   (the approvals are the owner's alone: he re-records them himself).
   Then: run the unit tests and report exactly which fail because the
   approvals no longer match (keep them failing; say the exact command
   the owner runs to re-record, from `package.json` or the script's
   header, without running it); bring the frozen about snapshot
   (`tests/unit/__snapshots__/about-tea.test.ts.snap`) in line with the
   new text, that snapshot only, and say so; check `/?about=1`,
   `/about`, `/summary` and the gourd's third question (it reads
   `about[1]`) show the new text whole; `06.T-fit` should now pass:
   report it as it measures.
2. **A speed measure on the real site** (he: "the website currently
   runs laggy, I have GPU acceleration on, and with no games running").
   `capture-v4/speed.cjs`, run as `--only=SPEED`: in a fresh profile
   and in a warm one, at 1920×1080, by night: time from navigation to
   `data-ready`; then, in MAIN idle, MAIN in rain, the sleeve view, the
   tea view, ASK ready and contact, 10 s each: the median and 95th
   percentile of `requestAnimationFrame` intervals, the count of frames
   over 33 ms, long tasks over 50 ms, and whether the scene renders
   while nothing moves. One line per view into `SPEED.txt`. No fix in
   this run: the numbers are for the scene engineer. Say what else was
   using the GPU when you measured.
3. **Stale checks in your suite:** `03.6 summary-sheet dark` still asks
   a cream sheet at night (the page is dark at night by the owner's
   rule for the sleeve): correct the check and say what changed; the
   three `06 plain-about measured 19c/18c/17c step` checks that began
   failing in your last run: find the cause and fix the page or the
   check, saying which.

Rules: dev server on `http://localhost:3000` (`localhost`; never start
another; never `next build`; never a full capture). One capture at a
time; close every Playwright browser in a `finally`; none of yours
alive when you report; touch no process that is not yours. A scene
engineer may be editing `components/feed/scene/**`: never touch its
files. At the end: `npx eslint components/notes components/feed/stage
tests/unit app lib` clean; `npx tsc --noEmit 2>&1 | grep -v
"^components/feed/scene/"` empty; the unit run from a capital-`C:`
directory (`cmd.exe //c "cd /d C:\Users\alexx\Documents\portfolio3.0 &&
npm run test:unit" 2>&1 | tail -12`; 237 of 237 before the text
change). Do not commit, stage or push; do not delete files. A
permission denial stops that step (if the edit of `profile.ts` is
refused, stop item 1 and report: do not find another way). You do not
score.

Report (short): model; files changed; the diff of `profile.ts` in
words (which lines, nothing else); the unit result with every failing
test named and why; the owner's re-record command; `SPEED.txt`'s lines;
the stale checks; what you did not check.
