# R44 · scene brief 3 · the tea view: rows the wind combed (amendment 16b)

You are portfolio-engineer (Fable 5.2), the scene lane. Paths are from the repository root. You never score your own work; a fresh reviewer reads your frames next.

## His words (owner direction 25)

> I agree the fonts off, even the animation, transitions, the way that the text placement feels super normal with a header and normal text below, it should be more creative, like a blow of wind bringing the tea leaves to different places.

And direction 18: "the camera zooms into the teacup with the similar blur effect as the cartridge".

## Where the work stands

Two scene runs are committed (`3601630`, `1765675`); their frames and drivers are in `docs/redesign-v4/captures/r44-tea/` (`B-*`, `b.cjs`, `b-link.cjs`, `b-measure.cjs`, `pose.cjs`): reuse them. A fresh reviewer read the `B-` frames cold: `docs/redesign-v4/captures/loop/r44-tea-probe.report.md`. Read it, then `docs/redesign-v4/direction-04-amendment-16b.md` whole (the ruling you build), then `components/feed/scene/tea-reading.ts`. Of `docs/redesign-v4/captures/b5-scene/PROGRESS.md` read the last 60 lines only.

## What you build, in this order

1. **Rows, lanes, trailing leaves** (16b section 2 and its three tables). The floors stand: x-height 14 px at 1920 x 1080 and 10 px at 1366 x 768, 7:1, lines broken at spaces only, every fact string whole and in order from `PROFILE`. Keep `tea().landings` true to what stands (same shape; no new field).
2. **The frame and the bar's band** (16b section 3). By day in the second step the bar's `ABOUT` and `PROJECTS` are lost on the dark slate (`B-L2-1920x1080-light.png`): that is the defect the band rule closes. The room, table and water behind the tea set are softened by the contact view's focus pass, which your last run found does reach the print pass's frame; the tea set stays sharp. A bar word no pose can clear is reported with its frame, not worked around.
3. **The gust** (16b section 4): one course, a tube, fronts, the leaf as the writing front.
4. **Finish, these two only:** the kettle's open spout mouth with pierced lugs and a hooked bail (16b section 5, items 2 and 3 without the knob); the cup's point of light moved wholly onto the wall so that no pale patch breaks the rim's outline.
5. Plates re-made (`docs/redesign-v4/spikes/make-plate.cjs`; its exit 1 on `plate-arrive-light@2x.png`'s ramp check is known, report whether it still fails), `--only=GATE` passing, MAIN in both themes.

## Ruled out by the orchestrator, over 16b

- **The 渝 seal comes off the cup** in the tea view and in MAIN. He did not ask for it and the reviewer could not read it at 200%.
- **The tide rings come off.** The reviewer read them as diagrammatic; nothing replaces them.
- **No `curve`, `turn`, `leaf` or `tea().gust` on the handle**, and so 16b's acceptance items 9, 21 and 23 are judged from frames.
- 16b section 5's items 1, 4 (but for the point of light) and 5; the knob; amendment 16's candidate B.

## Your files

`components/feed/scene/tea-reading.ts`, `components/feed/scene/tea.ts`, the tea wiring of `components/feed/scene/feed-scene.ts`, `public/v4/plate-*.png` through the plate script, scratch under `docs/redesign-v4/captures/r44-tea/`. Nothing else: not `light.ts`, `passes.ts`, `shaders.ts`, not the capture scripts, not `components/notes/**`. Do not `git add`, commit, stash or restore anything.

## Rules that have each cost a run

- The owner is using the dev server at `http://localhost:3000` (not 127.0.0.1); reuse it, never start another. **Every single save must compile and render**: when a change spans two files, save the callee with the old name still exported, then the caller, then remove the old name. `npx tsc --noEmit` after every `.ts` save; link any shader body in a fresh program in both themes before saving it; no backtick inside a shader comment; no line break inside a string.
- Nothing is added to the print fragment; the water is never touched; no new package; the fact files, the approvals file, `rubric.md`, the owner-direction files, `loop/` and `.claude/` are never edited.
- Shell: never `cd`; every command from the root; no heredoc; pipe long output through `tail` or `grep`. One capture at a time, every browser closed after.
- Stop at two thirds of your context with the work compiling, and say exactly where you stopped.

## Done means

`npm run lint` and `npx tsc --noEmit` pass; the gate passes. Frames in `docs/redesign-v4/captures/r44-tea/` named `C-...`: each step settled at 1920 x 1080 in both themes, at 2520 and 3840 wide by night, at 1366 x 768 in both themes; a sip every 100 ms with a contact sheet; a `PREVIOUS` sheet; 200% crops of the spout and lugs and of the cup's rim; MAIN in both themes. Your report: which model you are; files changed; 16b's items 3, 4, 8, 22, 24 and 25 as met, not met or not checked with the frame or measure; the contrast of every bar word in every step and theme; every number you departed from and why; what is left.
