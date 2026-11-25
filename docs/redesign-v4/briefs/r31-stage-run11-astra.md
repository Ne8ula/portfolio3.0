# Brief: stage run 11 again: the cartridge's lettering, the plain routes' cartridge, the tea's focus, the capture's open lines (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The
owner authorized this task (AGENTS.md "Active task override — Redesign
v4"). State in your report which model you are. The run is unattended:
where something is undecided take the reading closest to his words and
say so.

**Your context is the scarce thing.** Pipe every command through `tail
-15` or `grep -E "^FAIL|error"`; never print a JSON or a long log; read
only the lines you edit; open at most six images; save in small whole
steps. At about two thirds of your context, stop where lint and tsc
are clean and report, with the continuation state for the next run in
the report (you write no PROGRESS.md).

The last run of this lane was cut off without a report. Its part-edits
are `docs/redesign-v4/captures/handover-2026-11-24/stage-run11-partial.patch`
(674 lines), with three new capture scripts copied beside it in
`untracked/` (`cartridge-ink.cjs`, `planned-files.cjs`,
`stage-run11.cjs`). It compiled but **left the six `capture-gate` unit
cases failing, mid-edit.** **Read the patch first** (by `grep` and by
hunk, not whole into your context); apply it (`git apply`) or start
clean, as you judge. **Never leave the six gate cases failing:** run
the unit tests after every step that touches the capture scripts.

His words on the object this run finishes
(`docs/redesign-v4/owner-direction-15.md`, `-18.md`; his words win
over every amendment, this brief and you):

> The skeuomorphism could be much stronger. The cartridge could have
> the same shader as the other objects as well.

and, since, of the tea view: "make it look better and polished like
the gourd cartridge flow (which is a great example)". The cartridge is
his example of the quality he wants: its lettering must be faultless.

The build spec is `docs/redesign-v4/direction-04-amendment-10.md` and
`-11.md` (read the head, sections 3 to 5 and "Order" of each; not the
whole files at once), and note 8 at the top of
`docs/redesign-v4/captures/b5-scene/PROGRESS.md` (what the scene
answers: bind only what answers, guard what does not).

Files you own: `components/feed/stage/**`, `components/notes/**`,
`app/**`, `tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs`, and your own frames
under `docs/redesign-v4/captures/`.

## Items, in this order (a cut loses the end)

**A. No glyph off its face.** On the cartridge, no glyph of key four,
key five or `EJECT` may lie off its face at any width. As measured, on
the text rects themselves, they read 1.00:1 by day and 2.69:1 by night
at some width. Make every word of every key and of `EJECT` sit wholly
inside its face's anchor rect at V16, V21, V32 and at 1366, 1536 and
2560 wide, in both themes; then measure tone on each text rect (labels
4.5:1 at the worst pixel) and give the table. Every word stays DOM
text from `lib/portfolio/profile.ts`, whole, with its `data-fact`.

**B. The plain routes' cartridge from the scene's plates.** The plain
routes still show the old DOM card. Put the scene's printed object
there: `public/v4/plate-cartridge-<night|day>-<up|down>.png` with
`components/feed/scene/cartridge-box.ts` (read it; it is the scene's
file: never edit it), under the same DOM words and hit targets, the
`down` plate clipped for hover and press. One component, two grounds.
There is no stack plate under 1,100 px: keep the built DOM object
there and name it a kept fail.

**C. The tea's keyboard focus, and key four's mark.** In the tea view
the focus rectangle lies over the cup on layers two to four: keyboard
focus is to show on the tea's numerals only. Key four's drawn mark at
1366 wide: fix what the patch had begun. **Do not redesign the tea
view, its words' places, or the name block in this run:** a design
ruling for them (amendment 12) is being written now and comes to you
next.

**D. The capture's open lines.** `capture-v4.cjs --list` grouped by
file; and E3, the rain frame and the figure's groups run fresh (the
cut-off run's own frames are in
`docs/redesign-v4/captures/r28-stage-run11-*`). Do not run a full
round capture.

## Rules that have each cost a run

- **Milliseconds are not measured** (his direction 16: "ignore the ms
  requirement"): never `--only=SPEED`, no frame time, no time to
  ready, no timing line added to the gate. Still checked: nothing is
  drawn at rest (`frames()`).
- **He is using this dev server:** never leave a page of his broken
  between edits; `http://localhost:3000` (`localhost`; never start
  another; never `next build`).
- **His GPU is short. One capture at a time across both lanes:** before
  any Playwright run, take the lock with `mkdir
  docs/redesign-v4/captures/.gpu-lock` (if it exists, sleep 20 s and
  try again); `rmdir` it in a `finally` the moment your browser is
  closed. A lock older than 20 minutes with no Playwright Chromium
  alive is stale: remove it and say so. Close every browser in a
  `finally`; none of yours alive when you report; touch no process
  that is not yours.
- A scene engineer is editing `components/feed/scene/**`,
  `components/feed/contract.ts`, the plates and the two scene spikes
  (the gourd's shadow, the panda): never touch its files; an error
  inside them is its mid-edit: name it, leave it. **Never touch the
  water.**
- Never touch `lib/projects/catalog.ts`, `lib/portfolio/profile.ts`,
  `content/portfolio-approvals.json` or `scripts/**`; never run the
  approvals script; `content-approval.test.ts` "hash matching the
  CURRENT content" stays failing until the owner re-records: name it,
  leave it. Never edit `rubric.md`, the round's review briefs, a
  review file, `docs/agent-handoff.md`, `CLAUDE.md`, `RESUME.md`,
  `.claude/**`.
- No third-party logo; no hue outside the tokens; the bar keeps one
  form and one pointer; reduced motion is a cut to the end state.
- At the end: full `npm run lint` and `npx tsc --noEmit` clean; the
  unit run from a capital-`C:` directory (`cmd.exe //c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
  tail -12`: 176 of 177 with only the owner's case failing); the cap
  gate once, holding the lock (`node docs/redesign-v4/capture-v4.cjs
  gate --only=GATE 2>&1 | grep -E "^(PASS|FAIL) GATE"`).
- Do not commit, stage or push; do not delete files. A permission
  denial stops that step: report it; do not find another way. You do
  not score.

## Report (short; no long log, no JSON)

Model; whether you applied the patch; files changed; A to D each done,
part done or not, with its checks as measured (A's table of widths,
themes and ratios); the unit count and the six gate cases; the gate's
five cap lines; every failing check and unit test named and kept as a
fail; the frames I should open (full paths, six at most, each taken
AFTER your last change to what it shows); the continuation state for
the next run; what you did not check.
