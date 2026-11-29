# R44 · scene brief 2 · the tea view's cup, leaves and kettle (amendment 16, scene items 4 to 6)

You are portfolio-engineer (Fable 5.2), the scene lane. Paths are from the repository root. You never score your own work; a fresh reviewer reads your frames next.

## His words

Owner direction 25: "fix the tea view first ... it should be more creative, like a blow of wind bringing the tea leaves to different places." Owner direction 18: "do a redesign but in similar interaction flow to make it look better and polished like the gourd cartridge flow (which is a great example). Can we also change it so that the camera zooms into the teacup with the similar blur effect as the cartridge as well. This means make the cup more detailed as well."

## Where the work stands

Commit `HEAD` holds the first scene run: the words as landings in Autarchist and ZCOOL XiaoWei, and the wind (`components/feed/scene/tea-reading.ts`, rewritten; the tea wiring of `feed-scene.ts`; `tea().landings` in `contract.ts`). Its frames are in `docs/redesign-v4/captures/r44-tea/` with its scratch drivers (`tea.cjs`, `link.cjs`, `glsl.cjs`, `measure.cjs`, `sheet.cjs`): reuse them. Open `L1-1920x1080-dark.png`, `L2-1920x1080-dark.png`, `L3-1920x1080-light.png`, `SHEET-sip-dark.png` before anything else.

Read `docs/redesign-v4/direction-04-amendment-16.md` whole (sections 2, 5, 6 and 7 are yours now), `tea-reading.ts`, `tea.ts`, and the last 60 lines only of `docs/redesign-v4/captures/b5-scene/PROGRESS.md` (230 KB: never read it whole).

## What you build, in this order

1. **The kettle's share and tone** (what the first run could not meet). It fills about 35% of the CUP frame and 45% of TRAY against the ruled 20% and 30%; its outline is faceted; by night at TRAY it prints warm brown; two landings on it are under 7:1 (night landing 1 at 5.03:1, day landing 2 at 5.95:1). Section 5's kettle: a smooth profile of 24 stations or more, a tapered curved spout, a lid seam, two lugs under the bail, its tone under words within 1.06:1, and 7:1 for every word in both themes. Bring the poses to section 2's shares. In CUP the kettle is soft behind the cup as the room is soft behind the cartridge in CONTACT: reuse that focus pass if it can be reused without adding to the print fragment; if it cannot, say why and leave it.
2. **The cup** (section 5): a bowl-form tasting cup, one continuous curve, the bead rim, the turned foot ring with its undercut and contact shade, pooled celadon, one hard point of light, one tide ring per sip taken, the 渝 seal. Lip radius, lip height and wall thickness stand so that the pour's numbers stand; the tea's disc follows the new wall. MAIN's cup is the same form. On the new wall the name's capitals are 60 to 72u at 1920 x 1080 (they are 33u now) and 熊浩辰 stands upright and readable (its em is about 30u and leaning now). If the form cannot give 60u, report the largest it gives with the frame.
3. **The leaves** (section 5): rolled dry leaves with a smooth lance outline, one midrib, a twist, three tones at most from the jade ladder; the shadow joined to the leaf. They are flat angular shards now.
4. **The tray's orange slab.** A warm rectangle on the tray's front edge is cut by the frame's foot in the POT frame and stands under the words' field in CUP and TRAY. Find what it is. If it is a built object of the tray, keep it and set the poses so that no frame edge cuts it; change nothing else about it.
5. **Plates and side effects.** The new forms change MAIN and the plates: re-run `docs/redesign-v4/spikes/make-plate.cjs`; `node docs/redesign-v4/capture-v4.cjs r44-gate --allow-absent --only=GATE` must pass; the pour still clears the cup's wall (`info().tea.pour.wall` above 0); MAIN at 1920 x 1080 in both themes shows the new cup and kettle with nothing else moved.

Not in this run: section 9's candidate B; the step row and the capture scripts (another lane's); anything in MAIN's lights (amendment 17 is the run after this one).

## Your files

`components/feed/scene/tea.ts`, `components/feed/scene/tea-reading.ts`, the tea wiring of `components/feed/scene/feed-scene.ts`, constants only in `components/feed/scene/light.ts` that belong to the kettle, cup or tray (never `WATER2`, `waterPassFrag`, never an added line in the print fragment), `components/feed/contract.ts` (additions only), `public/v4/plate-*.png` through the plate script, and scratch under `docs/redesign-v4/captures/r44-tea/`. Nothing else. Do not `git add`, commit, stash or restore anything.

## Rules that have each cost a run

- The owner is using the dev server at `http://localhost:3000` (not 127.0.0.1) while you work; reuse it, never start another. **Every single save must compile and render.** The first run broke this once: it saved `tea-reading.ts` without a function `feed-scene.ts` still called. When a change spans two files, save the callee with the old name still exported, then the caller, then remove the old name. `npx tsc --noEmit` after every `.ts` save; link any shader body in a fresh program in both themes before saving it; no backtick inside a shader comment; no line break inside a string.
- Count the print fragment's slots after your last save and report them: 1,423 by night and 865 by day, unchanged.
- Facts: never edit the fact files, the approvals file, `rubric.md`, the owner-direction files, `loop/` or `.claude/`. No new package.
- Shell: never `cd`; every command from the root; no heredoc; pipe long output through `tail` or `grep`. One capture at a time, every browser closed after.
- Stop at two thirds of your context with the work compiling, and say exactly where you stopped.

## Done means

`npm run lint` and `npx tsc --noEmit` pass; the gate passes; plates re-made. Frames in `docs/redesign-v4/captures/r44-tea/`, named `B-...` so that the first run's stay: each passage settled at 1920 x 1080 in both themes, at 21:9 and 32:9 by night, at 1366 x 768; a 200% crop of the cup's rim, foot and seal, of a leaf, and of each passage's smallest words; a sip every 100 ms; MAIN in both themes. Your report: which model you are; files changed; amendment 16's acceptance items 3 to 8 and 16 to 18 and 20 as met, not met or not checked with the frame or measure; every number you departed from and why; what is left.
