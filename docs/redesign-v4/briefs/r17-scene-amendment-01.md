# Brief: direction 04 amendment 01, scene (portfolio-engineer; Astra if Fable is out)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

The owner saw the first cut at a checkpoint and answered
(`docs/redesign-v4/owner-direction-08.md`: his words, which win over
every other document). The design lead ruled his answer for the build in
`docs/redesign-v4/direction-04-amendment-01.md`. Build its scene side.
After this build fresh reviewers score real captures against
`docs/redesign-v4/rubric.md` revision 3, where a 9 means the site does
not look weaker than the references: so each item is done when it looks
right in a frame, not when its code exists.

## Read first (keep it to this)

- `docs/redesign-v4/owner-direction-08.md`, all of it (short).
- `docs/redesign-v4/direction-04-amendment-01.md`: the head, §1 to §9,
  §11, "Order", "Not checked", "Assumed". Its numbers decide; where a
  first choice fails its test, **take the stated Fallback without
  asking** and say so.
- `docs/redesign-v4/captures/b2-scene/PROGRESS.md` (how the first cut is
  built: the light pass, the gourd, the figure, the note for the stage).
- Images (fourteen at most over the whole run, your own frames
  included): in `docs/redesign-v4/captures/b3-checkpoint/` `C1.png`,
  `C9.png`; in `captures/b4-owner-08/` `MAIN-rain-dark.png`; in
  `docs/redesign-v4/refs/owner/` two of `d07-2-animus-guide-a.jpg` to
  `d07-5-animus-guide-d.jpg`, `owner-3-bamboo-glass-tearoom.png`,
  `owner-8-red-lantern-interior.png`.

## Files you own (edit nothing else)

`components/feed/scene/**`, `components/feed/contract.ts`,
`public/v4/plate-*.png`, `docs/redesign-v4/spikes/capture-d03c-stage.cjs`
(add `--b4`), `docs/redesign-v4/spikes/make-plate.cjs`.

Another engineer works at the same time in `components/feed/stage/**`,
`components/notes/**`, `components/print/covers.ts`, `app/**`,
`tests/unit/**`, `docs/redesign-v4/capture-v4.cjs` and `capture-v4/**`,
on the same dev server. `contract.ts` grows by addition only: keep every
member the stage calls today working. At the TOP of
`docs/redesign-v4/captures/b4-scene/PROGRESS.md`, as early as you can,
write the note for the stage: the new or changed anchors (the figure's
head and box, the table's parts, the awning, the crate's chosen cover),
how CRATE's ring is driven (next, previous, pick by number or strip, and
which sleeve is in front), how the stage hands the scene its DOM text
rects for the rain to keep off, how a hovered question row turns the
figure's head, what `solids` now holds for the leader to pass behind
the crate, and anything else it must call.

## Items, in the amendment's order (a cut loses the end, not the start)

1. §4 the room: the two free panes out; the bamboo as soft leaf shadow.
2. §1 the table, with §5's six strokes.
3. §2 the light: the ladder of small warm lamps and the five built
   things; L2 between 2.4 and 2.8.
4. §3 the pool, or its Fallback.
5. §9 the figure and ASK's dimmed field.
6. §6 CRATE: the lens square to the covers; the ring.
7. §7 rain: streaks and rings; every glyph gone.
8. §8 the awning: opaque, the lantern in view under it, the drafted
   build and the removal.
9. §11: T1 and T2 whole or out; the table's end under the crate.
10. Day constants (no tuning).
11. Plates re-rendered (`make-plate.cjs`), and every script test of the
    amendment as one line in `checks.txt`, fails kept as fails.

Hold throughout: the vinyl road still runs on `/` by real keys and
clicks (crate, pick, flight, the five bands and track shots, `F` into
the notes and back, the return, `/?ask=1`, a click on the gourd): run it
after items 2 and 6 and at the end. L2 by `capture-v4/lamp.cjs` at 3:1
or less in both themes (aim 2.4 to 2.8 dark); nothing clipped but the
lantern's core; a frame at V16 inside 16.7 ms on this machine, measured;
nothing cut at V16, V21 or V32 in MAIN, CRATE, DECK and ASK; covers,
labels and 问 legible; reduced motion an instant swap everywhere; the
facts untouched. The figure is this site's own: no face, hands, hair,
clothing, legs, no game's or film's character (amendment §9, "Where the
line runs").

## Keep your context small

One line per test; never print a JSON or a long log into your context.
Update `PROGRESS.md` after every item with what exists and how to see
it. **This is more than one run of work.** When you pass about two
thirds of your context, stop at a point where `npm run lint` and `npx
tsc --noEmit` are clean, write exactly where you are, and report: the
next run continues from `PROGRESS.md`.

## Look at what you build

After items 2 to 5 open MAIN dark at V16 and its 320 px copy; after item
5 open ASK ready and its 320 px copy beside one Guide frame; after item
7 a rain still. Say plainly what a stranger would see: a hi-fi console
or a bench; water or a floor; a figure or a bush; rain or text. Where a
ruling does not survive the render, take its Fallback; where there is
none, build the nearest thing that keeps his words, say what differs,
and keep the test's fail as a fail.

## Evidence

`docs/redesign-v4/captures/b4-scene/`: `PROGRESS.md`, `checks.txt`, and
frames by `--b4`: MAIN dark and light at V16, MAIN dark at 320 px, at
V21 and V32; a 100% crop of the table's front with the valves; the push
pair; CRATE with the front sleeve up and one frame mid-browse; DECK;
T1; ASK at about 1,000 ms, ready, ready at 320 px, and answered; a rain
still with the awning up and its 320 px copy; six frames of the awning's
build; the road on `/`. Do not run `capture-v4.cjs`.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`, `colorScheme: 'dark'`.
- `npm run lint` and `npx tsc --noEmit` clean at the end of every run;
  the unit run from a capital-`C:` directory (`cmd.exe //c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
  tail -8`; 199 of 199 now). If tsc fails only in a file of the other
  lane, name it and do not fix it.
- Do not commit, stage or push. Do not delete files (leave dead modules
  unreferenced and list them). Never touch `lib/projects/catalog.ts`,
  `lib/portfolio/profile.ts`, `content/portfolio-approvals.json`,
  `docs/agent-handoff.md`, `scripts/**`, `rubric.md`. A permission
  denial stops that step; report it; no workaround.
- You do not score.

## Report (short)

Model; files changed; each item done, partly done or not, with its
numbers and whether a Fallback was taken; every test that fails, as a
fail; what a stranger would see in MAIN, ASK and rain; the frames I
should open (full paths), marking which you opened; what the stage
engineer needs to know; exactly where the next run starts; what you did
not check.
