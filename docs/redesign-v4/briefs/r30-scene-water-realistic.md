# Brief: the water's reflection, made realistic (portfolio-engineer)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## His words (`docs/redesign-v4/owner-direction-17.md`: read all of it; they win over every amendment, this brief and you)

> The water reflection feels too cartoonish, just make it realistic
> please.

And of his two pictures, `docs/redesign-v4/refs/owner/d13-6-water-frame-reflection.png`
and `d13-7-water-paper-boat-ripples.png` (open both before you write
anything, and again beside every result): "what it should feel like
(not the color) but the reflections, the water ripples, how the water
actually looks like".

## What is wrong now

Open `http://localhost:3000/v4-scene` at MAIN by night and by day (or
`docs/redesign-v4/captures/b9-scene/item2/SITE-MAIN-dark.png`). The
table's mirror image is cut by hard-edged level gaps shaped like
lenses; open water carries the same lens marks; the lantern's light
lies as a column of separate orange lozenges; each far lamp has two
dashes. Those are drawn marks. He calls it cartoonish. Amendment 09
section 1 ruled them; his sentence overtakes that construction (its
tone W, the whole mirror, the lights being on the water, and rings
round what stands in it all stand).

## What to build

Water a viewer believes, in this scene's palette:

1. **One continuous mirror image** of everything that stands over the
   water (table, sleds, objects, lantern and its post, the wall with
   its bamboo shadows and far lamps, the awning and poles in rain):
   the scene's own mirrored draw, not a drawn copy. No gap with a hard
   edge anywhere in it and no lens-shaped mark.
2. **Bent by the water's surface.** A smooth ripple field (a few
   summed waves of different length and bearing, slowly moving, no
   texture file) displaces where the mirror is read: by almost nothing
   at the far waterline (the calm sheet of his pictures) and more
   toward the viewer, more along the vertical than sideways, so
   uprights waver and stretch and the near image breaks into soft
   level bands by the bending itself.
3. **Softer with distance from the thing mirrored**: the image is
   sharpest where an object meets the water and blurs downward (a few
   taps along the vertical, or a mip of the mirror target).
4. **Fresnel:** the far water is nearly all reflection; toward the
   viewer the reflection weakens and the water's own tone W shows (its
   two ends as amendment 09 section 1 gave them: 0.75 to 0.85 of the
   wall's mean at the far waterline, 0.40 to 0.50 at the frame's
   foot).
5. **Light on it as glitter, not dashes:** the lantern's, the valves'
   and the far lamps' reflections come from the same mirror read
   through the same ripple field, so each stretches into a long
   broken path toward the viewer on its own; brightest thing on the
   water, `warm` toward `glow`, never a drawn lozenge. If the mirror
   alone leaves the lantern's path too faint to read, add a specular
   term from the ripple's slope toward the lantern, in the same pass.
6. **Rings** round each sled, each floating leaf and, in rain, each
   pole and each drop: as a disturbance of that same ripple field
   (they bend the image), not as drawn lines.
7. **By day** the same water under the day's tokens: the wall and the
   table mirrored softly, no line along the waterline.

Where it is built: prefer a small pass or program of its own that
reads the mirrored draw, and DELETE from the print fragment the terms
it replaces (the gaps, the open-water marks, the lantern's column, the
lamps' dashes, the swell's level cuts): the fragment stands at 2,356
slots by night and 1,282 by day and may only go down; print the counts
before and after. If the mirror is not a target today, say what it is
and choose the cheapest true way.

## Acceptance

- Your own eye first, beside his two pictures, at 100% and on a 320 px
  copy of MAIN, both themes: no hard-edged gap, lens or lozenge
  anywhere on the water; the table's image whole and wavering; the
  lantern's light a path.
- Script lines in `captures/b9-scene/checks.txt`: the water mask's
  mean, hue and saturation and W's two ratios as amendment 09 section
  1; the mirror present over 85% or more of the table's mirrored
  silhouette above the frame's foot; within the water mask no run of
  12 or more neighbouring pixels along a row whose step to the next
  row is over 1.25:1 (no hard level edge), measured on a frame and on
  the frame 2 s later; the lantern's path longer than 3 lantern
  heights; L2 on the table top 3:1 or less; `frames()`: the water
  draws in MAIN, CRATE and SLEEVE as before and is held at one phase
  in the tea view, ASK and CONTACT; reduced motion: one phase, still.
- A fresh reviewer will be asked cold, beside his pictures: "What does
  the table stand on? Is its reflection drawn, or does it look like
  real water? What tells you?" It passes on water that looks real, by
  ripples, wavering or a light path; it fails on drawn, cartoon,
  stripes, dashes, glass or a floor.

Capture for that reading, into `docs/redesign-v4/captures/b9-scene/water/`:
`MAIN-V16-dark.png`, `MAIN-V16-light.png`, the same two frames 2 s
later, their 320 px copies, MAIN in rain by night, and one frame each
at V21 and V32 by night.

Then `make-plate.cjs` on every plate (the water changed: foot and side
tests passing; a plate's foot must still meet the page's ground).

## Rules

Files you own: `components/feed/scene/**`, `components/feed/contract.ts`
(additions only), `public/v4/plate-*.png`, the two scene spikes.
**Every single save must compile and render; the owner is using this
dev server:** add the new beside the old and switch when the new one
links; `npx tsc --noEmit 2>&1 | tail -5` after every `.ts` save; no
backtick or `${` inside a shader template's comments; ANY shader body
is checked to compile and link in a new profile in both themes BEFORE
it is saved. Milliseconds are not measured
(`docs/redesign-v4/owner-direction-16.md`): no frame-time measuring,
no `--only=SPEED`; still, no per-frame work on the CPU, one extra pass
at most, and nothing built before `ready` that the first frame does
not need. A stage engineer is editing `components/feed/stage/**`,
`components/notes/**`, `app/**`, `tests/unit/**`,
`docs/redesign-v4/capture-v4/**`: never touch its files. One capture
at a time; close every Playwright browser in a `finally`; none of
yours alive when you report; touch no process that is not yours. Never
start a dev server, never `next build`, never a full round capture; do
not run `--b5` or `--b6` in full (say which of their water lines this
makes stale). Never touch the fact files, the approvals file,
`docs/agent-handoff.md`, `scripts/**`, `rubric.md`, `CLAUDE.md`. Do
not commit, stage or push; do not delete files. A permission denial
stops that step: report it, do not find another way. You do not score.
`npm run lint` and `npx tsc --noEmit` clean at the end; the unit run
from a capital-`C:` directory (`content-approval.test.ts` is the
owner's: name it, leave it). At about two thirds of your context, stop
where lint and tsc are clean and the scene renders in both themes,
write where you are in `docs/redesign-v4/captures/b5-scene/PROGRESS.md`,
and report.

Report (short): model; files changed; how the water is built now (the
pass, what was deleted); the slot counts beside 2,356 and 1,282; the
script lines as measured; whether the dev server ever failed to build;
every failing check kept as a fail, one line each; the frames I should
open (full paths, six at most, MAIN dark and light among them); your
own plain answer to "drawn, or real water?"; what you did not check.
