# Design brief · Finish the tea interaction and the rain awning

Written by a CAstra session under owner direction 22, model not verified.
November 25, 2026 · Redesign v4 · `redesign/v5-jazz-bar`

**Status.** This is a design assignment. No score, QA verdict or owner
approval is claimed.

**Deliverable for the next design lead.** Write one short ruling in
`docs/redesign-v4/direction-04-amendment-15.md`. Give each decision an
owner observation, a visible result, the lane responsible and a fallback
if the existing treatment falls short. Identify anything that still needs
a shared capture or an independent reading. This brief authorizes that
document only.

## 1. Make each sip readable through the cup and the printed words

The owner wants drinking the tea to feel slow. He chose words printed
on a physical object beside the cup (2A), a camera move toward the cup
on its tray (3A), and the cartridge as the example of a polished
interaction. A visitor should be able to follow the pour into the mouth,
see the level fall one step with each sip, and see the porcelain pattern
gather into the next passage. The fourth state leaves an empty cup and
a way back to the desk. [Owner notes](../owner-direction-18.md) ·
[Interaction and motion fallbacks](../direction-04-amendment-12.md)

- **Reserve space for the reader’s next action.** The stage’s final run
  records 196/196 checks passing. The scene’s run records 194/196. Both
  name the same 1366 × 768 limit for layer two. In the latter run the
  paragraph ends at 316k, 8.794k into the clearance reserved for the
  controls, in both themes. Ask stage to reconcile the two results on
  one identified snapshot with the fonts ready. If it reproduces, use
  amendment 14’s existing order: reduce paragraph leading by 2k first,
  then use 40k tags with an 8k row gap. Retain the complete paragraph,
  13 CSS px body, 11 CSS px labels and 44 CSS px targets as minimums.
  Check the resulting column on the scene tile and the three static
  tiles. Keep the tile’s position, face and lens as ruled.
  [Stage record](../captures/r37-stage/final3/tile-checks.txt) ·
  [Scene record](../captures/b9-scene/run29/tile/tile-checks.txt) ·
  [Tile dimensions and fallback](../direction-04-amendment-14.md)
- **Decide how the tea comes to rest.** Run 29 records a final frame
  4.3–4.4 seconds after opening. Its five-second stillness sample starts
  at 4.5 seconds. Amendment 12 calls for stillness by four seconds, but
  starts a three-second leaf turn 1.3 seconds into the sequence. Specify
  which motion yields at the end. Prefer letting the leaves settle
  earlier while preserving the sip, the falling level and a stable
  reading interval. Keep the reduced-motion cut. Use the frame counter
  at rest under the existing check and respect the owner’s direction on
  millisecond benchmarking. [Run 29, “Kept fails and not done”](../captures/b5-scene/PROGRESS.md#run-29--scene-side-of-the-tile-cup-pour-and-awning) ·
  [Owner direction 16](../owner-direction-16.md)
- **Make the depth legible on the live and static routes.** Run 29
  reports three, two, one and zero visible panes and a stream landing
  within 4.31 mm of centre. The 1.18:1 step between panes is an
  authored colour value. Use the side-on pour and a layer transition
  to decide whether the near lip, landing point and exposed inner wall
  read in sequence. Inspect the dark dots previously reported along
  the far edge of the tea in the daylight cup plate at its displayed size.
  On the plain page the cup plate omits the contact
  shade and the separate dry leaves. Specify the smallest plate change
  that makes its foot read as resting on the same surface as the tile.
  Identify whether the dry leaves contribute at the plate’s displayed
  size. Preserve three readable tiles, one cup and the complete profile
  text with scripts disabled. [Side-on pour](../captures/b9-scene/run29/cup/POUR-side-light.png) ·
  [Plain page at 1366](../captures/r37-stage/final3/ABOUT-1366-light.png)

## 2. Let the weave show where the awning bends

The owner chose the lines bending across the cloth (4B) and kept the
awning rain-only. The clearest moment to judge is when the drafted
rafters give way to the woven lines. Follow a line from a fixed support
to the moving eave through unfolding, a gust and retraction. It should
stay attached to the sheet and remain visible across the bend.
[Owner’s answer](../owner-direction-18.md) ·
[Build sequence](../captures/b9-scene/run29/cloth-opt/build-V16-light.png)

Run 29 accounts for all 22 roof lines and three hem lines. The core
pixels meet the contrast target, while measurements including
antialiased edges fall to 1.196 at night and 1.216 by day against
1.25. State which part of the rendered stroke communicates continuity.
If the line disappears at a fold, specify a local change to stroke
width or tone using the existing palette. Retain both measurements so
engineering can see the effect on the edges. Use the existing wide rain
frames for the line work. If a drip appears detached, request a crop
from release at the moving hem through its fall. Preserve the fixed supports, still
reduced-motion pose and 2,000-triangle ceiling. The revised cloth
currently shares the tea opt-in, so a tea default change also changes
what a visitor sees in rain. [Cloth measurements](../captures/b9-scene/run29/cloth-opt/cloth29.txt) ·
[Wide rain frame](../captures/b9-scene/run29/cloth-opt/verified-V32-dark.png)

## 3. Evidence needed before changing the default

Stage reports 96/96 checks for the plain About page. The separate gate
still queries the retired `.about-plate` and aborts in both themes,
leaving 12/18 plate checks and 86/90 views. Stage owns restoring
coverage for the actual cup and tile plates and accounting for every
expected view. The old and new plate sets should be identifiable in
the result. Keep the default decision open until the two tile records
agree and the gate completes on the same candidate. Include the
ultrawide tile text and a theme change, which the scene report leaves
unverified. [Stage handoff](../captures/loop/stage22.report.md) ·
[Gate output](../captures/r37-stage/gate.txt)

Use the planned single cold reading for the tea, panda, name block and
cartridge. Ask the reviewer to describe what moves with each sip, where
the panda’s marks sit in depth, what draws the eye first on arrival,
and which surface supports the cartridge. Show the owner’s notes after
the unaided descriptions. The gourd beneath the lantern also needs a
visible short contact shadow, with neither the former lower-right green
patch nor the dark flank stroke reading as a second shadow. Keep this
in the ordinary scene evidence. The existing name-block checks (80/80)
establish its spacing and legibility. The open question is whether its
small motions leave the desk dominant. Preserve the cartridge flow and
the water the owner accepted. [Owner direction 13](../owner-direction-13.md) ·
[Cartridge material request](../owner-direction-15.md) · [Review order](../RESUME.md)

## 4. Carry forward after direction 18

- The round still owes a daylight reading of the jade, the crate and
  contact framing at ultrawide sizes, cartridge lettering, and the
  project-list → sleeve → desk transition. Use the actual visitor views,
  including the plain-route fallback where applicable. Keep the
  crate → record → deck interaction intact. [Outstanding round evidence](../RESUME.md)
- Direction 19’s next design deliverable is the owner’s picture sheet
  from the seventh-project fixture. Amendment 13 already specifies
  six decisions: cover composition, cover ground, inside page, crate
  packing, the tenth numeral and list layout at seven to nine projects.
  Use its fixture frames when available. Keep the owner’s choices open,
  the six real projects intact and the fixture out of the live catalogue.
  [Picture sheet brief](../direction-04-amendment-13.md#for-his-picture-sheet) ·
  [Owner’s priority order](../owner-direction-21.md)
