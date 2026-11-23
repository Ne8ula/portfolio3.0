# Brief: the first cut, scene (portfolio-engineer; Astra if Fable is out)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

The owner looked at the site after nine scored rounds and said it
"feels too busy": he keeps the ink shader but wants it minimal and
modern, with real-time jazz-bar light. Build the scene side of
`docs/redesign-v4/direction-04.md`: the **first cut he will look at
before anything is final**. It is judged by his eye at a checkpoint, not
by a scored round, so build what the checkpoint stills need and stop.

## Read first (keep it to this)

- `docs/redesign-v4/direction-04.md`: the head, §1 to §4, §8 (the gourd,
  the rise, the figure, the ASK pose), §10 (the checkpoint set and "The
  first cut leaves out"), "Order", "Not checked", "Assumed". It is the
  spec; its numbers decide. Where it and
  `docs/redesign-v4/owner-direction-07.md` differ, his words win: read
  that file's quoted answers 2, 3 and 4.
- `CLAUDE.md` (the modules), and
  `docs/redesign-v4/captures/r11-bakeoff/PROGRESS.md` (how `ink=a`, the
  line candidate he picked to start from, is built).
- Images (ten at most): `docs/redesign-v4/refs/owner/
  owner-6-glass-pagoda-silhouette.png`, `owner-8-red-lantern-
  interior.png`, `owner-1-glass-turntable.png`, `d07-6-gourd.png`, two
  of `d07-2` to `d07-5` (the manner of the figure, never its content);
  `captures/round-10/E3-main-V16-dark.png`;
  `captures/r11-bakeoff/src-a/E3-dark.png`.

## Files you own (edit nothing else)

`components/feed/scene/**`, `components/feed/contract.ts`,
`public/v4/plate-*.png`, `docs/redesign-v4/spikes/capture-d03c-stage.cjs`
(add `--b2`), `docs/redesign-v4/spikes/make-plate.cjs`.

Another engineer is editing `components/feed/stage/**`,
`components/notes/**`, `app/**`, `tests/unit/**`, `capture-v4.cjs` and
`capture-v4/**` at the same time on the same dev server. Run the full
`npx tsc --noEmit` after every save. That engineer needs from you, as
early as you can, written at the top of
`docs/redesign-v4/captures/b2-scene/PROGRESS.md`: the scene's anchors
for the gourd, its mouth and the figure's box (for the mist's clearing
and the interface's place); how the stage tells the scene to open and
close ASK and when the rise is ready; how a click on the lantern and on
the gourd is reported; anything renamed in `contract.ts`.

## Items, in this order (a cut loses the end, not the start)

1. **§4 The light**: the lantern as a real point light and the one
   shadow caster, the disc glowing as glass, the screen as back-lit
   fill, smooth falloff with no step or band, the lantern's sway and
   push, everything following every frame. Inside the print pass; no
   new package. Dark first; day gets constants and no tuning.
2. **§3 The objects**: one long low table carrying crate, player, gourd
   and tea, left to right; nothing on the floor but legs and the
   lantern's post; the sizes and gaps ruled; MAIN re-placed to hold the
   whole table; CRATE, DECK and the other shots as §3 "Shots" says. The
   vinyl road must still run: crate, sleeve, flight to the deck, the
   bands, the notes handoff, the return.
3. **§2 The room**: the back wall as frosted jade glass off both sides,
   two free panes in front, the bamboo shadow (five culms and forty
   leaves or more in MAIN), one clean floor of one hex.
4. **§1 The picture**: `ink=a`'s tone inside one clean 1.5u line (no
   tooth, wobble or taper), and exactly four brushed ink strokes
   (lantern post and arm; under the player; under the crate; under the
   table's near edge). This becomes the site's default picture; the
   bake-off switch may go or stay as a harness aid.
5. **§8 The gourd at rest**, in the question single's place, with 问;
   hover as any scene object.
6. **§8 The ASK pose and the rise**: stopper, lantern dimming, the one
   camera move, the fragments leaving the mouth and taking their places,
   ready at 2,300 ms; any key cuts to ready; close drains them back.
7. **§8 The figure held** (shards drifting), then the scatter on a
   chosen question if room remains.
8. **Plates** re-rendered from the new scene.

Hold throughout: L2 at 2.6 or less (the lamp measure is
`docs/redesign-v4/capture-v4/lamp.cjs`); nothing clipped but the
lantern's core; covers, labels, 问 legible; the facts untouched. The
figure is never a likeness: no face, hands, hair, clothing, legs, no
game's or film's character, no blossom trees, reticles or grid floor.

## Keep your context small

One line per test; never print a JSON into your context. Open at most
fourteen images. Update `PROGRESS.md` after every item with what exists
and how to see it. **This is more than one turn of work.** When you pass
about two thirds of your context, stop at a clean compiling point,
write exactly where you are, and report: a second run continues from
`PROGRESS.md`.

## If the spec does not survive the build

The design lead had no render and did not open the code. Its own
doubts: a 1.5u line may not carry the forms by night; smooth light on
flat tokens may read as a 3D render and not as ink; warm light on jade
may muddy; the player at a third of the table may lose the 320 px read.
Build as ruled, look at MAIN dark at 100% and at 320 px beside the
owner's pictures, and say plainly what you see. Where a number cannot be
met, build the nearest thing that keeps his words, say what differs, and
keep the test's fail as a fail.

## Evidence

`docs/redesign-v4/captures/b2-scene/`: `PROGRESS.md`, `checks.txt`,
MAIN dark and light at V16 and MAIN dark at 320 px, the lantern pushed
left and right (two frames), a 100% crop of disc, lantern and table
top with L2's number, CRATE with a sleeve lifted, DECK, ASK at about
1,000 ms and at ready. Do not run `capture-v4.cjs`.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`.
- `npm run lint` and `npx tsc --noEmit` clean at the end of every run.
  Do not commit or push. Never touch `lib/projects/catalog.ts`,
  `lib/portfolio/profile.ts`, `content/portfolio-approvals.json`. A
  permission denial stops that step; report it; no workaround.
- You do not score.

## Report (short)

Model; files changed; each item done, partly done or not, with its
numbers; every test that fails, as a fail; what you saw in MAIN dark at
100% and at 320 px; what the stage engineer needs to know; exactly where
a second run should start; what you did not check.
