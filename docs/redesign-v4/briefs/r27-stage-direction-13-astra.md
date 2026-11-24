# Brief: the stage's part of owner direction 13 (portfolio-engineer-astra; relaunched from PROGRESS.md until done)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The
owner authorized this task (AGENTS.md "Active task override — Redesign
v4"). State in your report which model you are.

**Your context is the scarce thing.** Pipe every command through `tail
-15` or `grep -E "^FAIL|error"`; never print a JSON or a long log; read
only the lines you edit; open at most six images. **When you pass about
two thirds of your context, stop where lint and tsc are clean, write
where you are in `docs/redesign-v4/captures/r27-stage/PROGRESS.md`
(items done, part done, what the next run does first), and report**: a
part-way return is expected.

**This brief is more than one run.** If
`docs/redesign-v4/captures/r27-stage/PROGRESS.md` exists, read it first
and continue from there. Then read
`docs/redesign-v4/direction-04-amendment-09.md`: its head, the section
of the item you are on, and "Order" (not the whole file at once). The
owner's words in `docs/redesign-v4/owner-direction-13.md` win over the
amendment, over this brief and over you. Each section's **Fallback** is
yours to take without asking; say when you took one. Read the note for
the stage at the top of `docs/redesign-v4/captures/b5-scene/PROGRESS.md`:
the scene engineer writes each `contract.ts` addition there before
building it. Where a call you need is not in the scene yet, build your
side against the contract's type, guard its absence, and record in your
PROGRESS what is waiting; never edit a scene file to get it.

Files you own: `components/feed/stage/**`, `components/notes/**`,
`app/**`, `tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs`.

## Items, in the amendment's order (most valuable first; a cut loses the end)

1. **§10, the measure in the gate.** He: "Also the website currently
   runs laggy, I have GPU acceleration on, and with no games running.
   So ensure it optimize it." `--only=SPEED` exists since r26: bring it
   to §10's tests (per view and per move the three numbers with the
   renderer's name; the frame counter over 5 s at rest in the tea view
   and CONTACT once the contract carries one; ready in a new profile,
   three takes, the worst kept) and run it first on the build as it
   stands, so every later number has a before. A miss is a kept fail
   and is not averaged away. Nothing the stage does may render or lay
   out while nothing moves (no timer or animation left running at
   rest; nothing on a hidden tab).
2. **§9, the name block, with line A** (`Hi! Welcome to my project
   player.` in `labels.ts`, one string, no `data-fact`). He: "Can we
   redesign the main desk page Alex Xiong, 熊浩辰, Creative Technologist
   text display, it feels boring. Take a look at the 3rd reference
   image and on, this is how other people design their stuff, make it
   as impactful and creative as these, while fitting to our aesthetic."
   and "11D (not too large, the desk is still the main focus, I just
   want it to be more design-focused rather than listing the three
   texts)", "12B (make it sound personable and not AI jargon, make it
   introductory, like Hi! Welcome to my portfolio or something like
   that, or something on theme, like welcome to my project player, or
   something)". Open `refs/owner/d13-3`, `d13-4`, `d13-5` once. MAIN,
   the first paint, `/summary` and `/` without WebGL.
3. **§2, the tea's four layers, their input, and `/about`.** He: "The
   actual teacup about me is too many texts and feels static. ... And
   rearrange the texts creatively, to indicate my skills, my
   introduction, etc." and "2A (make the interaction feel like the user
   is drinking the tea slowly, also fix the steam, it's weird)", "3A",
   "4B". Every word DOM text from `lib/portfolio/profile.ts`, each
   string whole and unmodified with its `data-fact` (draft B is in the
   file since r26); `SKILLS`, `NOW` and `ARROWS OR SCROLL · SIP` are
   interface words. Nothing scrolls.
4. **§6, the cartridge with five keys, on `/` and the plain routes.**
   He: "Redesign the Contacts UI, it looks way too messy. It should
   have a Skeuomorphism feeling. The Fog behind it feels cheap and
   fake." and "8A", "9A (Like blurred out of focus)". Five keys of one
   make in one row, the red eject slider, shading only on faces that
   carry no word; no mist, veil, plate or dim layer between canvas and
   card (the scene blurs the room; on the plain routes the page behind
   takes the amendment's filter); no third-party logo.
5. **§8, the projects list into the scene, then amendment 07 §7's
   deal.** He: "There should be a clean transition between the
   project's page to any of the 3D scene, especially a transition
   between the project's page to taking the vinyl out." and "10A". The
   click, the travelling cover in a layer that outlives the route, the
   DOM disc while the scene loads, the handover on `ready`; no canvas
   on `/projects` before a click; the Fallbacks for no WebGL and
   reduced motion.
6. **§7, inert objects and the sub line.** He: "None of the objects
   should be deleted when the user clicks on the vinyl crate, or the
   gourd, etc. The rest of the objects should stay in the scene, just
   render it unclickable unless the user presses ESC, or navigates from
   the top bar." The arrow cursor, no tag, out of the tab order; a
   click on one turns the bar's sub line `jade` for 400 ms; no word of
   the bar moves.
7. **§11, ASK without mist:** only the flat plate under the questions'
   and the answer's rects, 14% of the frame or less.
8. **The evidence:** the new frames in `capture-v4` (`SEQ-tea`,
   `SEQ-projects-record`, the five views at V16, V21 and V32 on one
   sheet, E3 and the rain frame with their 320 px copies) and each of
   the amendment's script tests for what you built as one line in the
   lane's `checks.txt`, a fail kept as a fail and never relabelled.
   (The reviewer questions go into the round's briefs by the
   orchestrator, not by you.)

## Rules

Never touch `lib/projects/catalog.ts`, `lib/portfolio/profile.ts`
(draft B is typed: the exception is spent),
`content/portfolio-approvals.json` or `scripts/record-approvals.ts`,
and never run the approvals script: the unit tests that fail because
the approvals no longer match draft B stay failing and are named in
your report. Dev server on `http://localhost:3000` (`localhost`; never
start another; never `next build`; never a full round capture). One
capture at a time; close every Playwright browser in a `finally`; none
of yours alive when you report; touch no process that is not yours. A
scene engineer is editing `components/feed/scene/**`,
`components/feed/contract.ts`, the plates and the two scene spikes, and
takes captures on the same GPU: never touch its files; say whether a
capture of its was running when you measured speed. At the end: `npx
eslint components/notes components/feed/stage tests/unit app lib`
clean; `npx tsc --noEmit 2>&1 | grep -v "^components/feed/scene/"`
empty; the unit run from a capital-`C:` directory (`cmd.exe //c "cd /d
C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 | tail
-12`). The bar keeps one form and one pointer on every state; no hue
outside the tokens; one flat hex under every DOM word; reduced motion
is a cut to the end state. Do not commit, stage or push; do not delete
files. A permission denial stops that step; report it; do not find
another way. You do not score.

Report (short): model; files changed; each item done, part done or
not, with its checks as measured; SPEED's lines; each Fallback taken;
every failing check and unit test named and kept as a fail; what waits
on the scene; the frames I should open (full paths, six at most); what
you did not check.
