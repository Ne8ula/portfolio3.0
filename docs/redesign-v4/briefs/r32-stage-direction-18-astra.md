# Brief: direction 18 on the stage: the name block, the tea's words on the tile, /about (portfolio-engineer-astra; relaunched until done)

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

**Two things that each stopped a run today:** never `cd` (your write
and shell permissions are granted relative to the repository root:
run every command from the root with paths from the root); never a
heredoc (write a script file under `docs/redesign-v4/captures/` and
run it with `node`). No `powershell`, no `git -C`, no `npm --prefix`.

The build spec is `docs/redesign-v4/direction-04-amendment-12.md`
(read its head, in section 1 the bullets "The words, printed on the
tile", "`/about`", "Fallback" and "Tests", section 2 whole, and
"Order"; not the whole file at once). Each **Fallback** is yours to
take without asking, by the script's numbers and never by eye; say
which rung you stand on. His words
(`docs/redesign-v4/owner-direction-18.md`, read "His words" and "His
answer") win over the amendment, this brief and you. The contact
cartridge's flow is his example of the quality he wants ("the gourd
cartridge flow (which is a great example)").

Files you own: `components/feed/stage/**`, `components/notes/**`,
`app/**`, `tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs`, and your own frames
and scripts under `docs/redesign-v4/captures/`.

## Items, in the amendment's order (a cut loses the end)

**1. The name block, redesigned whole (amendment 12, section 2), then
its four small motions.** His words:

> The image attached also feels off, can you do a redesign, maybe add
> some more details, motion graphics (small but creative ones), etc.

Asked what feels off, he answered **"5D"** (all of it; redesign
freely). And from his direction 13, still standing: "not too large,
the desk is still the main focus, I just want it to be more
design-focused rather than listing the three texts". The image he
means is `docs/redesign-v4/refs/owner/d18-1-name-block-as-built.png`.
Build section 2's block: the greeting (line A, `Hi! Welcome to my
project player.`), the paper strip with `chineseName` and the seal,
the name as one h1 node, the lantern emblem, the rule and the cup, the
role, the four `capabilities` as cut-corner tags; then motions (a) to
(d). Every fact string whole from `lib/portfolio/profile.ts` with its
`data-fact`. No motion is an idle cue or a second pointer (rubric
H11); reduced motion and a hidden tab still all four; the first paint
shows the arrived state. Night and day. The same block on `/summary`
and on `/` without WebGL.

**2. The tea's words printed on the tile (section 1).** His answer
**"2A"**: the words printed in perspective on something physical
beside the cup, as the cartridge carries its labels; and from his
direction 13: "The actual teacup about me is too many texts and feels
static." One element placed by one `matrix3d` from the tile's four
corners (`teaTileTL`, `TR`, `BR`, `BL`), by the cartridge's own solver
(`components/notes/cartridge-face.ts`); the four layers' type as
ruled; `setTeaLines?(layer, boxes)` sent once a layer after the fonts
are ready. **The scene has not built the tile yet:** read
`components/feed/contract.ts` and the note for the stage at the top of
`docs/redesign-v4/captures/b5-scene/PROGRESS.md` at the start of every
run, and bind only what answers. **While `teaTile?.()` does not
answer, the tea view stays exactly as built today** and never breaks
on his server; build the tile's layout as a component you can test
with fixed corner points, and switch over only when the scene answers.

**3. The tea's inputs, numerals and sub line re-bound to the tile**
(arrows, wheel, click, the numerals, `ARROWS OR SCROLL · SIP`), the
words waiting on `busy` and `roundHome()`. His words: "do a redesign
but in similar interaction flow". Keyboard focus stays on the numerals
only (run 11's fix).

**4. `/about` on the plates** (`plate-tea-tile-<night|day>.png`,
`plate-tea-cup-<night|day>.png`, with the scene's `tea-box.ts`: never
edit it) under the same DOM words. **Until those plates exist `/about`
stays as built.**

**5. The frames and the tests.** In the round's capture: `SEQ-tea` as
the amendment lists it; the tea's ready frame at four sizes and two
themes with and without words; the rain frame three times one second
apart; E3 six times 2 s apart; the 320 px copies. Each of the
amendment's script tests for what you built as one line in your
lane's `checks.txt`, fails kept and never relabelled. Unit tests: the
strings against `profile.ts`, one `data-fact` each, the block's box.
**Also, left open by run 11:** take the plain routes' cartridge frames
again (they were taken before your last edits to `contact-card.tsx`
and `.css`), and run E3, the rain frame and the figure's groups fresh
(by a script file, not a heredoc).

## Rules that have each cost a run

- **Milliseconds are not measured** (his direction 16: "ignore the ms
  requirement"): never `--only=SPEED`, no frame time, no time to
  ready, no timing line in the gate. The amendment's beats are beats
  to build to, not tests. Still checked: nothing is drawn at rest
  (`frames()`), and no animation of the name block runs under reduced
  motion or with the tab hidden.
- **He is using this dev server:** never leave a page of his broken
  between edits; `http://localhost:3000` (`localhost`; never start
  another; never `next build`; never a full round capture).
- **His GPU is short. One capture at a time across both lanes:** before
  any Playwright run, take the lock with `mkdir
  docs/redesign-v4/captures/.gpu-lock` (if it exists, sleep 20 s and
  try again); `rmdir` it in a `finally` the moment your browser is
  closed. A lock older than 20 minutes with no Playwright Chromium
  alive (`tasklist`) is stale: remove it and say so. Close every
  browser in a `finally`; none of yours alive when you report; touch
  no process that is not yours.
- A scene engineer is editing `components/feed/scene/**`,
  `components/feed/contract.ts`, the plates and the two scene spikes:
  never touch its files; an error inside them is its mid-edit: name
  it, leave it. **Never touch the water** ("Water is perfect.").
- Never touch `lib/projects/catalog.ts`, `lib/portfolio/profile.ts`,
  `content/portfolio-approvals.json` or `scripts/**`; never run the
  approvals script; `content-approval.test.ts` "hash matching the
  CURRENT content" stays failing until the owner re-records: name it,
  leave it. Never edit `rubric.md`, the round's review briefs, a
  review file, `docs/agent-handoff.md`, `CLAUDE.md`, `RESUME.md`,
  `.claude/**`.
- Chinese on screen only from his confirmed set (DESIGN.md section 3);
  no third-party logo; no hue outside the tokens; one flat hex under
  every DOM word; the bar keeps one form and one pointer; reduced
  motion is a cut to the end state.
- At the end: full `npm run lint` and `npx tsc --noEmit` clean; the
  unit run from a capital-`C:` directory (`cmd.exe //c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
  tail -12`: only the owner's case failing; the six `capture-gate`
  cases passing); the cap gate once, holding the lock (`node
  docs/redesign-v4/capture-v4.cjs gate --only=GATE 2>&1 | grep -E
  "^(PASS|FAIL) GATE"`).
- Do not commit, stage or push; do not delete files. A permission
  denial stops that step: report its exact text; do not find another
  way. You do not score, and "looks good" is not evidence.

## Report (short; no long log, no JSON)

Model; files changed; items 1 to 5 each done, part done or not, with
its checks as measured; exactly what you bound of the scene and what
still waits on it; each Fallback taken and its rung; the unit count
and the six gate cases; the gate's five cap lines; every failing check
and unit test named and kept as a fail; the frames I should open (full
paths, six at most, each taken AFTER your last change to what it
shows); the continuation state for the next run; what you did not
check.
