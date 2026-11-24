# Brief: amendments 03 and 04, scene (portfolio-engineer; Astra if Fable is out)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

After round 11 the owner gave two new directions
(`docs/redesign-v4/owner-direction-09.md` and `-10.md`: his words, his
answers, his pictures; they win over every other document). The design
lead ruled them in `docs/redesign-v4/direction-04-amendment-03.md` (one
sleeve view for a project, the tea view for about, materials, bamboo,
water) and `direction-04-amendment-04.md` (the contact card out of a
slot in the gourd; the figure as a panda). Build their scene side. He
said: "Frame time not important right now, I just want to see the
visuals first": each item is done when it looks right in a frame.
Fresh reviewers then score real captures against `rubric.md` revision 3.

## Read first (keep it to this)

- `owner-direction-09.md` and `owner-direction-10.md`, all of both.
- `direction-04-amendment-03.md`: the head, §1, §2, §4, §5, §5b, §6,
  "Order", "Not checked", "Assumed". `direction-04-amendment-04.md`:
  all of it (it wins over 03 where they differ; 03 §6's lines on the
  contact card and the figure's form are overtaken). Where 03 §6 says
  a section of amendment 02 "carries", read that section of
  `direction-04-amendment-02.md` (§3 the lantern and the top's light,
  §4 dark detail, §6 the fragments) when you reach it, not before.
- Where a first choice fails its test or its look, **take the stated
  Fallback without asking** and say so.
- `docs/redesign-v4/captures/b4-scene/PROGRESS.md`: the note for the
  stage at its top and the list of what exists.
- Images (fourteen at most over a run, your own frames included): in
  `docs/redesign-v4/refs/owner/` `d09-1-vinyl-insert-liner-sheets.png`,
  `d09-2-jade-vinyl-material.png`, `d10-2-sd-card-robot-label.png`,
  `owner-3-bamboo-glass-tearoom.png`, one Guide frame (`d07-3`); in
  `docs/redesign-v4/captures/round-11/` `E3-main-V16-dark.png`.

## Files you own (edit nothing else)

`components/feed/scene/**`, `components/feed/contract.ts` (addition
only), `public/v4/plate-*.png`,
`docs/redesign-v4/spikes/capture-d03c-stage.cjs` (add `--b5`),
`docs/redesign-v4/spikes/make-plate.cjs`.

Another engineer builds the DOM side at the same time in
`components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, `docs/redesign-v4/capture-v4.cjs` and `capture-v4/**`,
on the same dev server. It waits on your anchors and calls. At the TOP
of `docs/redesign-v4/captures/b5-scene/PROGRESS.md`, before you build
anything, write the note for the stage, every entry marked LANDED or
PLANNED and kept true: the `sleeve` and `tea` shots and how they are
entered and left; `insertMin`, `insertMax`, the sleeve's corners,
`roundCentre`, `roundRadius`, the cup's rim; how the stage sets the
open part (the band) and reads it back; the crate as a target in the
sleeve view; the contact shot, the slot's target and tag, the card's
anchor in flight and the moment of handoff to the DOM; the figure's
anchors in each lazy pose; what `info()` reports for each. Keep every
member the stage calls today working until the stage has moved off it
(DECK's pose, `turnSleeve`, the notes handoff): retire nothing the
stage still calls; list what is dead.

## Items, in this order (a cut loses the end, not the start)

1. **The sleeve view, scene half** (03 §1): the `sleeve` shot, the
   sleeve and insert on the camera rig, the cover alone then the
   slide, the five-stop arc, the leader, R's picture, the crate
   clickable, the anchors. From CRATE, from MAIN and from a direct load
   of `/?record=<slug>`; next and previous record; back to CRATE.
2. **Jade** (03 §4): the disc and the gourd after `d09-2`, with the
   faint inner light. Open a 200% crop of each beside `d09-2`.
3. **The tea view, scene half** (03 §2): the `tea` shot, the round
   from the cup, its leader, R's picture, the anchors.
4. **Water** (03 §5b): the table standing on a water surface.
5. **Bamboo** (03 §5): real leaf shapes on twigs in the shadows, then
   the three real culms.
6. **The panda** (04 §6, with amendment 02 §6's finer fragments): the
   form, the two tones, the rise, and the held figure moving around
   and sitting lazily. **04's §1 hover and §6 hold are being corrected
   by the design lead as this brief is written (the owner: "highlight
   it differently"; "can move around and sit lazily like a panda"):
   re-read 04 when you reach this item and item 7.**
7. **The contact card, scene half** (04 §1, §2, §4): the slot in the
   gourd, the camera's move, the card out and in flight, the handoff
   anchor, the gourd at the close pose with no loss of resolution (04
   §2's seven demands).
8. **Every other object's material** (03 §4's table).
9. **What carries** (03 §6): the lantern's shape and the top's light,
   dark detail on the front cover and the sleds, the rain's counts.
10. Day constants (no tuning); `make-plate.cjs` on every plate with
    `plate-about-dark` and `-light` added; every script test of both
    amendments that is the scene's as one line in `checks.txt`, fails
    kept as fails.

Hold throughout: the vinyl road runs on `/` by real keys and clicks
(crate, pick, the disc's flight, the sleeve view, the five parts by the
needle, next record, back to the crate, back to MAIN; `/?ask=1` and a
click on the gourd; contact; about): run it after items 1, 3 and 7 and
at the end. No fact is ever drawn in the canvas: the insert, the round
and the card are blank fields under DOM text. L2 by
`capture-v4/lamp.cjs` at 3:1 or less in both themes; nothing clipped
but the lantern's core; nothing cut at V16, V21 or V32 in MAIN, CRATE,
`sleeve`, `tea`, ASK and contact; reduced motion an instant swap
everywhere; the facts untouched. The figure resembles a panda and is no
cartoon and no film's or game's character (04 §6, "Where the line
runs").

## Keep your context small

One line per test; never print a JSON or a long log into your context.
Update `PROGRESS.md` after every item with what exists and how to see
it. **This is several runs of work.** When you pass about two thirds of
your context, stop where `npm run lint` and `npx tsc --noEmit` are
clean, write exactly where you are, and report: the next run continues
from `PROGRESS.md`.

## Look at what you build

After each of items 1 to 7 open the frame at V16 and, where the
amendment asks, its 320 px copy. Say plainly what a stranger would see:
a record sleeve with its insert, or a panel; jade, or green plastic; a
cup of tea, or a record; water, or a floor; bamboo, or a stencil; a
panda, or a mouse, a ghost or a cartoon; a card leaving a gourd, or a
box appearing. Where a ruling does not survive the render, take its
Fallback; where there is none, build the nearest thing that keeps his
words, say what differs, and keep the test's fail as a fail.

## Evidence

`docs/redesign-v4/captures/b5-scene/`: `PROGRESS.md`, `checks.txt`, and
frames by `--b5` for every item (V16 dark; 320 px copies; V21 and V32
for the new shots; light for MAIN, `sleeve`, `tea`; the ordered frames
of the sleeve's opening, the tea's opening, the card's flight and the
panda's rise; two frames of the held panda some seconds apart; 200%
crops of disc and gourd). Do not run `capture-v4.cjs`.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`, `colorScheme: 'dark'`. The owner is using
  this machine: touch no process that is not yours.
- `npm run lint` and `npx tsc --noEmit` clean at the end of every run;
  the unit run from a capital-`C:` directory (`cmd.exe //c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
  tail -8`; 203 of 203 now). If tsc or a unit test fails only in the
  other lane's file, name it and do not fix it.
- Do not commit, stage or push. Do not delete files (leave dead modules
  unreferenced and list them). Never touch `lib/projects/catalog.ts`,
  `lib/portfolio/profile.ts`, `content/portfolio-approvals.json`,
  `docs/agent-handoff.md`, `scripts/**`, `rubric.md`. A permission
  denial stops that step; report it; no workaround.
- You do not score.

## Report (short)

Model; files changed; each item done, partly done or not, with its
numbers and whether a Fallback was taken; every test that fails, as a
fail; what a stranger would see in each new view; the frames I should
open (full paths), marking which you opened in their final state; what
the stage engineer needs to know (LANDED and PLANNED); exactly where
the next run starts; what you did not check.
