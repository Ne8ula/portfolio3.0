# R44 · stage brief · the tea view's step row, its return word and its capture checks (amendment 16, stage lane)

You are portfolio-engineer-astra (GPT-6 Astra), the stage lane. Paths are from the repository root. You never score your own work.

## His words (owner direction 25)

> fix the tea view first, then the main view hierarchy. I agree the fonts off, even the animation, transitions, the way that the text placement feels super normal with a header and normal text below, it should be more creative, like a blow of wind bringing the tea leaves to different places.

## Read first

`docs/redesign-v4/direction-04-amendment-16.md` (sections 4, 7 and 8's stage lane), `components/notes/tea-tile.tsx`, `tea-tile.css`, `tea-layer.tsx`, `components/notes/record-bar.css` lines 20 to 26, `tests/unit/tea-tile.test.ts`, and the tea parts of `docs/redesign-v4/capture-v4/` (search `SEQ-tea`, `EX-tea`, `teaReady`, `tea-reading-hint`).

## What you build

1. **The step row** (`tea-tile.tsx`, `tea-tile.css`): the hint paragraph `.tea-reading-hint` goes, both of its lines; `↑ PREVIOUS` is absent at the first passage instead of disabled and struck through; the return reads `BACK TO THE DESK`; every word of the row computes to IBM Plex Mono 500, capitals, letter-spacing 0.08em, at 12c with a 12 px floor; the numerals stay ZCOOL XiaoWei 400 at 28c. The numerals, `SIP ↓`, `READ AS A SHEET`, the keys and the wheel stay as they are. The hidden transcript and its `data-fact` nodes stay exactly as they are.
2. **The kept fail from Round 17:** in the light theme the bar's return word in TEA stays ink during inert feedback where it should turn jade (`record-bar.css` lines 24 and 25, a specificity clash). Fix it at the cause; the dark theme and every other view keep their present result.
3. **The capture checks** (`docs/redesign-v4/capture-v4.cjs`, `docs/redesign-v4/capture-v4/*.cjs`): bring the tea checks in line with the ruling without weakening any check that still applies. Remove or replace only what asserts the things step 1 removes. Add amendment 16 section 7's captures and measures: `EX-tea-L{1,2,3,4}-{V16,V21,V32}-{dark,light}`, `EX-tea-1366-L{1,2,3}`, `EX-tea-type-200`, `SEQ-tea-sip`, `SEQ-tea-prev`, `SEQ-tea-turn` every 100 ms; acceptance items 2, 3, 4, 7, 14 and 19 as checks. They read a handle field the scene engineer is adding in this same run: `window.__nd.scene.tea().landings`, an array of `{ key: string; lines: string[]; box: [x, y, width, height]; xHeight: number }` for the settled passage, where `key` is the transcript's `data-fact` value, `box` and `xHeight` are CSS pixels, and two sentences of one paragraph are two landings with one key in reading order. While the field is not there yet the new items record themselves as absent with that reason; they must not throw.
4. `tests/unit/tea-tile.test.ts` follows step 1.

## Your files

`components/notes/tea-tile.tsx`, `components/notes/tea-tile.css`, `components/notes/record-bar.css`, `tests/unit/tea-tile.test.ts`, `docs/redesign-v4/capture-v4.cjs`, `docs/redesign-v4/capture-v4/*.cjs`. Nothing else. Another engineer is editing `components/feed/scene/**` and `components/feed/contract.ts` at the same time: do not touch them, and do not `git add`, commit, stash or restore anything.

## Rules that have each cost a run

- The owner is using the dev server at `http://localhost:3000` while you work; never start another. Save in small whole steps that compile.
- **Run no browser capture in this run**: the scene engineer has the browser. Verify with `npm run lint`, `npx tsc --noEmit`, the unit run (`cmd.exe //c "cd /d C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit"`; one fail is known and the owner's alone: the approval hash in `content-approval.test.ts`), `node docs/redesign-v4/capture-v4.cjs x --list`, and `node docs/redesign-v4/capture-v4/self-check.cjs <an absolute scratch directory>`.
- Facts: never edit `lib/projects/catalog.ts`, `lib/portfolio/profile.ts`, the approvals file, `rubric.md`, the owner-direction files, `loop/` or `.claude/`. No threshold, fact comparison or cap scan is loosened.
- Shell: never `cd` (the unit run's `cmd.exe` line is the one exception); no heredoc; pipe long output through `tail` or `grep`.
- Stop at two thirds of your context and report your state.

## Done means

Lint, `tsc`, the self-check and the unit run pass (but for the known one). Your report: which model you are; the files changed; for each capture check you removed, replaced or added, its name and why; the cause of the return-word defect in one sentence; what can only be verified once the scene's `landings` field exists.
