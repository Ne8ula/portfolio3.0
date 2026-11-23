You are the engineer for Redesign v4 ("Needle Drop") on branch redesign/v4 in c:\Users\alexx\Documents\portfolio3.0. The owner authorized this task (AGENTS.md "Active task override — Redesign v4"). You are alone in the tree. State in your final report which model you are.

## Where things stand
HEAD 4585b04 holds the last scene turn: DECK and ASK inside amendment 01 E, amendment 04 §4 (brush and wash) in every shot, loose Sides for the last canvas controls. Round 3's reviewers are the source of every item below (`docs/redesign-v4/reviews/15-round-3.md`); the reviewer model is unavailable until 2026-11-25, so this turn is judged by measurement and by frames you open, not by a score. Do not call anything a pass that you have not measured.

## Read first (these only)
- `docs/redesign-v4/direction-03-amendment-04.md` §4 and §5 (they are the spec for items 1 and 2).
- `docs/redesign-v4/reviews/15-round-3.md`: "4 Interaction" and "6 Aesthetics".
- In code: how the deck opens the notes today (`components/feed/stage/needle-stage.tsx`, search the notes/`OPEN`/`pushState` path and the handoff box; `components/notes/project-sheet.tsx`), and the print pass's washed/tight split (`components/feed/scene/passes.ts`, `shaders.ts`, `tea.ts`, `lantern.ts`).
- Frames at HEAD: `docs/redesign-v4/captures/round-4/SEQ-open-notes-{start,half,end}-V16-dark.png`, `E5d-notes-V16-dark.png`, `E3-main-V16-{dark,light}.png`.

## Files you own
`components/feed/**`, `components/notes/**`, `app/projects/[slug]/**`, `docs/redesign-v4/spikes/capture-d03c-stage.cjs` (add a mode `--r5`; leave earlier modes alone), `docs/redesign-v4/capture-v4/**` only where a sequence's sampling must change, `public/v4/plate-*.png` (re-render with `docs/redesign-v4/spikes/make-plate.cjs` if MAIN's picture changes). Nothing else. Never `lib/projects/catalog.ts`, `lib/portfolio/profile.ts`, `content/portfolio-approvals.json`, `docs/agent-handoff.md`, `DESIGN.md`, `CLAUDE.md`.

## Items, in this order; finish one before starting the next
**1. The notes landing (amendment 04 §5).** Round 3: the sleeve's turn "terminates … in a conventional full-page document replacement". Build §5 as written: from the handoff box the 1.5u outline grows in six steps past the frame's edges, covering the desk as it passes; the frame becomes the sleeve's inside (`bed`), the title and credits on it, the record sliding half out as the track index's Side. Back (the way back, Escape, browser back) reverses it and restores the deck exactly as today. Reduced motion swaps at once. Keep everything that carries a score today: the cover and title carried from the deck to the page, the URL and history behaviour, the staged Escape, one `h1` per state, the server-rendered direct load of `/projects/<slug>` with no canvas. Stepped, like every other move on the site (no easing blur, no opacity blend, no CSS transition running free of the stepper).
 Tests (script, V16, both themes, real inputs): over the opening, sampled every step, the covered rect only grows and ends at the whole frame; no sampled frame holds a pixel that is a blend of scene and page (every pixel is either the scene's frame or the page's frame at that pixel, or the 1.5u outline); the reverse likewise; under `prefers-reduced-motion` one frame separates the two states; the official `SEQ-open-notes` and `SEQ-back-notes-deck` `half` frames show the rect part-grown.
**2. Kettle, cup and steam as wash (amendment 04 §4, items 2 to 4).** At HEAD the kettle "is a flat mass" and its handle break is not noticeable (your predecessor's own words). In MAIN at 100%, both themes, a crop holding the whole kettle, cup and steam plus 40 px must show: a tide line where each wash meets open ground; the line only on shade edges and undersides, heaviest under the belly, tapering to nothing, with its gap; the handle's dry break at a size seen without zooming; the lid told from the body by a hard step, not by a rounding shade. "Never" in §4 still holds (no fourth hex across an edge, no shading that rounds a form, nothing on the slab top, platter or records).
**3. Token hexes only.** The lantern's halo steps and the lit panel's ribs are non-token hexes. Make every fill in MAIN, DECK and ASK a token hex of that theme. Test: a histogram of each of those frames, both themes, canvas area only; report the share of pixels on no token hex and the five commonest such hexes; target under 1.5% (anti-aliased edges).
**4. Specks.** §4 test 1 fails on 1 to 4 px bits at dash ends (dark a 14, c 1; light a 5, b 2, c 1). Bring every region to 0.
**5. If there is room: the leader at 3840.** In DECK at V32 the stylus leader crosses the crate's cover and strikes through its title. Stand the crate where the leader misses it and E-2 still holds, or hide it there as at V21. Say which.

## Hold steady (re-measure after your changes and report; a slip is a fail to report, not to hide)
Lamp ratio within 0.1 of 1.25 dark and 0.92 light. MAIN's object share 20% at most and field shares 60 / 70 / 70% at V16 / V21 / V32. Amendment 01 E-3 to E-5 on DECK and ASK at the three widths. A flat ground behind every lettering rect. E12's frames about 2 s apart.

## Evidence
Your script's frames and `checks.json` into `docs/redesign-v4/captures/r5-scene/`; then one official run `node docs/redesign-v4/capture-v4.cjs r5-dryrun` (no `--allow-absent`; it must exit 0). The dev server runs on `http://localhost:3000` (`localhost`, never 127.0.0.1; never start another; never `next build`). Playwright: `channel: 'chromium', headless: true`, `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`. Open your own frames before reporting: the landing's six steps as a strip, and the kettle crop in both themes.

## Rules
`npm run lint`, `npx tsc --noEmit` and `npm run test:unit` (from a capital `C:` path) must pass. Do not delete files. Do not commit or push. If a permission is denied, stop that step and report it; do not work around it. Save file by file so a cut-off leaves a compiling tree.

## Final report (short)
Model; files changed; each item done, partly done or not started, with its numbers; every fail kept as a fail; what you saw in the frames you opened; what you did not check.

## Continuation (appended 2026-11-22 after a cut-off; this section governs where it differs from the text above)
Your predecessor was cut off by a usage limit. Its work is committed at HEAD and compiles (lint, tsc, 185 unit tests). Read `git show --stat HEAD` and `docs/redesign-v4/captures/r5-scene/checks.json` (test names and pass flags only) before anything else.
- **Item 1 is built.** `--r5` passes "rect only grows", reduced motion, back restores the deck, and the later wording of the no-blend test; an earlier wording of that test is still in the file as a fail: say what the difference is, and delete neither. Not yet done for item 1: the official `SEQ-open-notes` and `SEQ-back-notes-deck` `half` frames (the sampling in `capture-v4/stage.cjs` was edited, not yet run). Open `captures/r5-scene/landing-open-dark-strip.png` once; do not rebuild what works.
- **Item 2 was in progress** (`tea.ts`: the kettle body on a wash step, a separate lid tone, a thicker bail; `shaders.ts`: the steam's dry break and a line-gap phase). Its last words were "Now the shader — the largest piece". Finish it and measure it. The region is now amendment 05 §2's box b: x 1300–1540, y 340–600 in MAIN at V16.
- **Items 3 and 4 fail** in `checks.json` as left. Do them.
- **Item 5 is replaced by amendment 05** (`docs/redesign-v4/direction-03-amendment-05.md`, read it whole, it is short): §5 hide the crate in DECK and ASK at every width; §1 test 2, the caption test on the `T17` grid, with `PICK A RECORD` centred under its Side (amendment 03: a caption is centred under its loose Side); §2's three boxes replace amendment 04's for every §4 test; §3's and §4's tests. Run each test it names and report the numbers.
- Also, if there is room: the mono note under `CUT A NEW QUESTION` stands alone in two ASK crop tiles, (0, 780) and (200, 780) on the `T17` grid; bring it within its Side's caption block or say why it cannot be.
- Usage is tight. Work in this order: 2, 3, 4, amendment 05 §5, §1, then the rest; run the official `r5-dryrun` once, near the end; save file by file; write a three-line progress note to `docs/redesign-v4/captures/r5-scene/PROGRESS.md` after each item so a cut-off can be resumed.
