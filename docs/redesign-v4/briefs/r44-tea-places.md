# R44 · scene brief 4 · the tea view: different places, settled frames only

You are portfolio-engineer (Fable 5.2), the scene lane. Paths are from the repository root. You never score your own work; a fresh reviewer reads your frames next.

## His words (owner direction 25)

> the way that the text placement feels super normal with a header and normal text below, it should be more creative, like a blow of wind bringing the tea leaves to different places.

## Why a change of approach

Three scene runs are committed (`3601630`, `1765675`, `69067ab`). Two fresh reviewers read them cold and gave the same verdicts (`docs/redesign-v4/captures/loop/r44-tea-probe.report.md`, `r44-tea-probe-2.report.md`; read the second whole):

- Placement partly met: "Step 2 still explicitly presents a headline above body copy"; the pot step is "two tidy lines across a largely empty kettle"; "merely rotating the same block is not enough".
- The close-ups expose the props: "The kettle is not sufficiently resolved for the size at which it is shown", while at MAIN's distance the same tea set reads well.
- The cup step by night "is dominated by brown tabletop"; the bar's title fails contrast on it.

Each run laid a passage on one surface near one lens, so each came out as a block. This run tests the other reading of his sentence: **different places**. It builds the settled frames only. The flight keeps working between whatever landings stand; do not rework it. Motion is the run after, and only if these frames pass a cold read.

Open first, in `docs/redesign-v4/captures/r44-tea/`: `C-L1-1920x1080-dark.png`, `C-L2-1920x1080-light.png`, `C-L3-1920x1080-dark.png`; and `docs/redesign-v4/captures/round-17/E8-contact-V16-dark.png` (his model of quality). Read `components/feed/scene/tea-reading.ts`. Of `docs/redesign-v4/captures/b5-scene/PROGRESS.md` read the last 60 lines only.

## What you build

1. **One framing for all four steps**: the tea corner at about the contact view's distance from its subject. Cup, tray and kettle are whole in the frame, with table around them, at 1920 x 1080; no vessel is cut by an edge and none fills more than a quarter of the frame. Steps may differ by a small drift of the lens (under a tenth of the frame), not by a new close-up. The room stays soft behind, as now. Wider frames add field at both sides.
2. **Each passage's phrases in different places.** A passage's phrases (the fact strings and sentences, as now: 4, 6 and 2 landings) stand in at least three separate places on at least two kinds of surface: the cup's wall, the slate, the kettle, the table. No phrase stands directly under another as a stack: no two phrases of a passage share a left edge within 80u or lie within 60u of each other, and within a passage every sentence is one size and one weight, so none reads as a headline over body. A sentence breaks into two rows at most. Each phrase lies at the angle its own leaf came to rest, the leaf at its end as now.
3. **The floors stand**: x-height 14 px at 1920 x 1080 and 10 px at 1366 x 768; 7:1 for every word in both themes; lines broken at spaces only; every fact string whole, in order, from `PROFILE`; `tea().landings` true to what stands, same shape.
4. **The table as a place.** By day ink on the table should hold 7:1. By night the lantern-lit table does not carry cream at 7:1 as built. The view may hold the lantern lower while it is open, by the same per-view level CONTACT and ASK use (`lampLevel`), if that brings the table under the words to 7:1 and the brown no longer takes over the frame; measure and report the level you chose. If no level gives 7:1 on the table by night, keep night's phrases to slate, cup and kettle and say so.
5. **The bar's band** in all four steps, both themes, at 1920, 1366, 2520 and 3840 wide: every bar word 4.5:1 at its worst pixel. One framing makes this one solve.
6. **Delete what the framing makes needless**: the per-step close-up poses, and the reading's flat-toned redraw of the kettle wherever no word lies on it, so that the print pass's lit kettle shows.

Not in this run: any rework of the flight, the leaves' number or form, the gust; the capture scripts; MAIN's lights.

## Your files

`components/feed/scene/tea-reading.ts`, `components/feed/scene/tea.ts`, the tea wiring of `components/feed/scene/feed-scene.ts`, scratch and frames under `docs/redesign-v4/captures/r44-tea/` (reuse `c.cjs`, `c-band.cjs`, `c-measure.cjs`, `c-link.cjs`). Nothing else: not `light.ts`, `jade.ts`, `passes.ts`, `shaders.ts`. No plates in this run unless MAIN's frame changes (it should not). Do not `git add`, commit, stash or restore anything.

## Rules that have each cost a run

- The owner is using the dev server at `http://localhost:3000` (not 127.0.0.1); reuse it, never start another. **Every single save must compile and render.** The last tea run broke this five times by saving a file that referred to a name its previous save had removed: save the callee with the old name still exported, then the caller, then remove the old name. `npx tsc --noEmit` after every `.ts` save; link any changed shader body in a fresh program in both themes before saving it; no backtick inside a shader comment; no line break inside a string.
- Nothing is added to the print fragment; the water is never touched; no new package; the fact files, the approvals file, `rubric.md`, the owner-direction files, `loop/` and `.claude/` are never edited.
- Shell: never `cd`; every command from the root; no heredoc; pipe long output through `tail` or `grep`. One capture at a time, every browser closed after.
- Stop at two thirds of your context with the work compiling, and say exactly where you stopped.

## Done means

`npm run lint` and `npx tsc --noEmit` pass; `node docs/redesign-v4/capture-v4.cjs r44-tea-gate-d --allow-absent --only=GATE` passes. Frames in `docs/redesign-v4/captures/r44-tea/` named `D-...`: each step settled at 1920 x 1080 in both themes, at 1366 x 768 in both themes, at 2520 and 3840 wide by night; one sip as a contact sheet (to show the flight still lands, not to judge it); MAIN by night. Your report: which model you are; files changed and what was deleted; for each passage where each phrase stands and on what; the landing contrasts and x-heights; the bar words' contrast table; the lantern level chosen; every rule above you could not meet, with the frame.
