# R44 · scene brief · MAIN's hierarchy, first cut (amendment 17, rows 1 to 4)

You are portfolio-engineer (Fable 5.2), the scene lane. Paths are from the repository root. You never score your own work; a fresh reviewer reads your frames next.

## His words (owner direction 25)

> fix the tea view first, then the main view hierarchy.

Round 17's reviewer on MAIN: the lantern and its orange reflection, the lit gourd, the fascia stripe and the wall lamps compete with the platter and sleeves for first attention; "make the platter and sleeves the first fixation with the other lights visibly subordinate, without enlarging the objects or removing the bamboo, the small lamps or the water."

## Read first

`docs/redesign-v4/direction-04-amendment-17.md` whole. Its line numbers are from before three later edits of `feed-scene.ts`: find each place by name, not by number. Frames as last scored, in `docs/redesign-v4/captures/round-17/`: `E3-main-V16-dark.png`, `E3-main-V16-dark-320.png`, `EX-field-energy-V16.png`, `L2-lamp.md`. Of `docs/redesign-v4/captures/b5-scene/PROGRESS.md` read the last 60 lines only (230 KB: never whole).

## What you build: the smallest cut that could move the first fixation

1. **Measure, change nothing** (amendment 17, order item 1): the "before" values for acceptance items 2, 3 and 4 on the current build's MAIN at 1920 x 1080 by night, and the busy share split by wall, water and name with `docs/redesign-v4/capture-v4/` field-energy code's own measure. Write them to `docs/redesign-v4/captures/r44-main/before.txt`.
2. **Rows 1 and 2 in one edit:** the lantern's level 1.00 to 0.65 by night where `lampLevel` is handed on, and `lamp()` re-based so that the table, disc and sleeves take exactly the light they take now. Then `L2`: dark A:B must stay 1.85 to 2.10 with B within 5% of 0.0792.
3. **Row 3:** the shade's glow core, plateau 0.35 to 0.20 of the radius, ramp 0.25 to 0.40.
4. **Row 4:** the gourd's lit side by night, peak 1.12 to 0.86; day unchanged.
5. Plates re-made (`docs/redesign-v4/spikes/make-plate.cjs`; its exit 1 on `plate-arrive-light@2x.png`'s ramp check and the failure of `--only=tea` are known: report whether each is unchanged), `node docs/redesign-v4/capture-v4.cjs r44-main-gate --allow-absent --only=GATE` passing.

**Held back on purpose:** rows 5 to 8 (the fascia valves, their spill, the far lamps' level and places). They are built only if a reviewer still finds them competing after this cut. Do not touch them. The fallback of 0.55 is not taken in this run either: report the measures at 0.65.

## Your files

`components/feed/scene/light.ts` (constants of `lamp()`, `REACH` and the gourd's lit side only), `components/feed/scene/shaders.ts` (the shade's glow core only), `components/feed/scene/feed-scene.ts` (where `lampLevel` is handed on only), `public/v4/plate-*.png` through the plate script, scratch and frames under `docs/redesign-v4/captures/r44-main/`. Nothing else. Do not `git add`, commit, stash or restore anything.

## Rules that have each cost a run

- **The water is accepted and never touched:** not `WATER2`, not `waterPassFrag`, not a line of the water pass. The lantern's reflection changes only because the lantern does.
- **Nothing is added to the print fragment**: constants change, no new term, uniform or branch. After your last save count its slots in both themes and report them: 1,423 by night, 865 by day. Link each changed shader body in a fresh program in both themes **before** saving it: a failed link blanks the owner's site.
- The owner is using the dev server at `http://localhost:3000` (not 127.0.0.1); reuse it, never start another. **Every single save must compile and render.** The last scene run broke this five times by saving a file that referred to a name its previous save had removed: when a change spans two files, save the callee with the old name still exported, then the caller, then remove the old name. `npx tsc --noEmit` after every `.ts` save. No backtick inside a shader comment; no line break inside a string.
- No hex changes: the token hexes are identical in `components/notes/tokens.css`, the ink table, the cover painters and the plates.
- The fact files, the approvals file, `rubric.md`, the owner-direction files, `loop/` and `.claude/` are never edited. No new package.
- Shell: never `cd`; every command from the root; no heredoc; pipe long output through `tail` or `grep`. One capture at a time, every browser closed after.
- Stop at two thirds of your context with the work compiling, and say exactly where you stopped.

## Done means

`npm run lint` and `npx tsc --noEmit` pass; the gate passes. Frames in `docs/redesign-v4/captures/r44-main/`: MAIN at 1920 x 1080, 2520 x 1080 and 3840 x 1080 by night and at 1920 x 1080 by day, the 320 px copy of the 1920 night frame, and ASK, CONTACT and the tea view's first step by night (the lantern's level is global). Your report: which model you are; files changed; the before and after of acceptance items 1, 2, 3, 4 and 7; the slot counts; what in the frames still competes with the platter and sleeves, as an observation and not a score; what is left.
