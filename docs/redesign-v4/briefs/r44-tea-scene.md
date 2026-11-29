# R44 · scene brief · the tea view's words and wind (amendment 16, scene items 1 to 3)

You are portfolio-engineer (Fable 5.2), the scene lane. Paths are from the repository root. You never score your own work; a fresh reviewer reads your frames.

## His words (owner direction 25; they win over everything here)

> fix the tea view first, then the main view hierarchy. I agree the fonts off, even the animation, transitions, the way that the text placement feels super normal with a header and normal text below, it should be more creative, like a blow of wind bringing the tea leaves to different places.

## Read first

1. `docs/redesign-v4/direction-04-amendment-16.md` whole: it is the ruling you build. `docs/redesign-v4/owner-direction-25.md`.
2. `components/feed/scene/tea-reading.ts` whole; `tea.ts`; the tea parts of `feed-scene.ts` (search `buildTeaReading`, `readingPose`, `setTeaLayer`, `teaReading`); `components/feed/contract.ts` near `tea?()`.
3. The frames as built: `docs/redesign-v4/captures/round-17/EX-tea-V16-dark.png`, `EX-tea-V16-light.png`, `SEQ-tea-layer-2-V16-dark.png`, `SEQ-tea-layer-3-V16-dark.png`; his model of quality `E8-contact-V16-dark.png`.
4. `docs/redesign-v4/captures/b5-scene/PROGRESS.md` is 230 KB: never read it whole. Read only its last 60 lines.

## What you build in this run

Amendment 16 section 8, scene lane, **items 1, 2 and 3 only**, to its sections 2, 3, 4 and 6:

1. **Type.** No Georgia, Arial or YaHei, no `SKILLS` or `NOW`, no hex literal in `tea-reading.ts` (every fill from `inks.ts` tokens). Autarchist (`'autarchist-vf'`) and ZCOOL XiaoWei (the family behind `--font-nd-xiaowei`; resolve its real name from the document) at the weights section 4 names, drawn only after `document.fonts.load` resolves for each face and weight. A canvas drawn before the face has loaded is the old defect again: prove the face by measuring a glyph's width against the fallback's, not by trusting the call.
2. **Landings.** Each passage as landings, not a block: the sizes, floors, stagger, facing, hexes and the four poses of section 2's table. Text comes only from `PROFILE`; sentences are split and lines broken by computation at spaces; no fact text is typed into scene code.
3. **The wind.** Section 3's timeline: the breath, one lift front, one stream of whole leaves and slivers lying along their velocity, the landing in reading order with the leaf first, `PREVIOUS` and the return as the in-draught along the same path, a turn mid-flight with no cut. Reduced motion: one cut to the settled arrangement, no fleck drawn. Nothing rendered once it has settled.

Also add to the handle, as an addition only: `tea()` gains `landings: { key: string; lines: string[]; box: [number, number, number, number]; xHeight: number }[]` for the settled passage: `key` is the DOM transcript's `data-fact` value (`profile.chineseName`, `profile.name`, `profile.targetRole`, `profile.capabilities.0` to `.3`, `profile.about.0` to `.2`; two sentences of one paragraph are two landings with one key, in reading order), `box` is x, y, width, height in CSS pixels of the canvas, `xHeight` in CSS pixels. Empty while a flight is under way and at the drain.

**Not in this run** (the next scene run takes them): the cup's new form, the leaves' new form, the kettle's profile, the 渝 seal, tide rings, the plates, and section 9's candidate B. Read every vessel's wall through one profile function so that the forms can change under your landings without a second layout. Where a ruled share or size cannot hold on the forms as built (the design could not measure whether the slate landings fit), keep his sentence and the floors (x-height 14 px at 1920 x 1080, 10 px at 1366 x 768; 7:1) before the table's other numbers, and report each number you could not meet with the frame that shows it.

## Your files

`components/feed/scene/tea-reading.ts`, `components/feed/scene/feed-scene.ts` (the tea wiring only), `components/feed/contract.ts` (additions only), and scratch under `docs/redesign-v4/captures/r44-tea/`. Nothing else. Another engineer is editing `components/notes/**`, `components/feed/stage/**`, `tests/unit/**` and the capture scripts at the same time: do not touch them, and do not `git add`, commit, stash or restore anything.

## Rules that have each cost a run

- The owner is using the dev server at `http://localhost:3000` (not 127.0.0.1) while you work. Reuse it; never start another. **Every single save must compile and render**: run `npx tsc --noEmit` after every `.ts` save; link any shader body in a fresh program in both themes before saving it; no backtick inside a shader comment, no line break inside a string.
- Nothing is added to the print fragment (`light.ts`); the water (`WATER2`, `waterPassFrag`) is never touched. No new package. `three` stays under `components/feed/scene/`.
- Facts: never edit `lib/projects/catalog.ts`, `lib/portfolio/profile.ts`, the approvals file, `rubric.md`, the owner-direction files, `loop/` or `.claude/`.
- Shell: never `cd`; every command from the root; no heredoc; pipe long output through `tail` or `grep`.
- Captures: one at a time, every browser closed after. The existing groups are enough: `node docs/redesign-v4/capture-v4.cjs r44-tea --allow-absent --only=SEQ-tea` (and `--list` for the others that show the tea view). Do not edit the capture scripts; if a check in them now fails because the view changed by design, report it and leave it.
- Stop at two thirds of your context with the work in a compiling state, and say exactly where you stopped.

## Done means

- `npm run lint`, `npx tsc --noEmit` pass; the tea shader links in both themes; the print fragment's slot counts are unchanged (1,423 night, 865 day).
- Frames in `docs/redesign-v4/captures/r44-tea/` of each passage settled at 1920 x 1080 in both themes and at 1366 x 768, and a sip and a `PREVIOUS` every 100 ms.
- Your report: which model you are; the files changed; each of amendment 16's acceptance items 1 to 15 as met, not met or not checked, with the frame or measure; every number of the ruling you departed from and why; what you left for the next run.
