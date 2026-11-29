# R44 · scene brief · the gourd reads second to the disc (amendment 17, row 4, corrected)

You are portfolio-engineer (Fable 5.2), the scene lane. Paths are from the repository root. You never score your own work.

## The finding

After the lantern's cut (`838b866`) a fresh reviewer read MAIN cold (`docs/redesign-v4/captures/loop/r44-main-probe.report.md`): the lantern, its reflection, the fascia and the wall lamps are subordinate now; **the gourd is "still competing. Its luminous mint body rivals the platter's colour and apparent brightness."** Its order: "Reduce the gourd's self-luminous appearance while preserving its green material and silhouette. It should look illuminated by the scene, rather than like a second mint lamp beside the record."

The last run found amendment 17's row 4 pointed at dead code. The gourd the site draws is jade candidate `b` in `components/feed/scene/jade.ts` (about lines 128 to 160: `BTONE * (0.85 + 0.15 * w)`, then a milk layer up to `0.88`). That run's measures, on the capture's MAIN frame at 1920 x 1080 by night: the gourd's lit side is 1.06 of the disc's top and its palest patch 1.21 (squares at gourd (1186, 614) and (1216, 626), disc (960, 640) and (816, 640); scripts in `docs/redesign-v4/captures/r44-main/`, reuse `measure.cjs`).

## What you build

By night only, constants only: bring the gourd's lit side to 0.92 or less of the disc's top and its palest patch to 1.0 or less, on that same frame with the same squares, keeping its hue, its silhouette, the dark slot and the 问 legible. Day is unchanged. The disc is not touched.

The gourd is also the subject of ASK and CONTACT, where an earlier round shaped its milky light on purpose. Capture CONTACT and ASK by night before and after. If the same constants dull the gourd there so that the slot or the milky patch is lost, say so with the frames and stop: do not add a per-view term to the shader.

Then the plates (`docs/redesign-v4/spikes/make-plate.cjs`; its exit 1 on `plate-arrive-light@2x.png` and the failure of `--only=tea` are known) and `node docs/redesign-v4/capture-v4.cjs r44-gourd-gate --allow-absent --only=GATE`.

## Your files

`components/feed/scene/jade.ts` (the gourd's law in candidate `b` only), `public/v4/plate-*.png` through the plate script, frames and scratch under `docs/redesign-v4/captures/r44-main/` named `gourd-...`. Nothing else. Do not `git add`, commit, stash or restore anything.

## Rules that have each cost a run

- Nothing is added to the print fragment: constants change, no new term, uniform or branch. Link the changed shader in a fresh program in both themes **before** saving it: a failed link blanks the owner's site. Report the slot counts before and after by the last run's method (`docs/redesign-v4/captures/r44-main/slots.cjs`).
- The water is never touched. No hex changes. No new package. The fact files, the approvals file, `rubric.md`, the owner-direction files, `loop/` and `.claude/` are never edited.
- The owner is using the dev server at `http://localhost:3000` (not 127.0.0.1); reuse it, never start another. Every single save must compile and render; `npx tsc --noEmit` after every `.ts` save; no backtick inside a shader comment; no line break inside a string.
- Shell: never `cd`; every command from the root; no heredoc; pipe long output through `tail` or `grep`. One capture at a time, every browser closed after.

## Done means

`npm run lint` and `npx tsc --noEmit` pass; the gate passes. Frames: `gourd-MAIN-1920x1080-dark.png` and its 320 px copy, `gourd-MAIN-1920x1080-light.png`, `gourd-CONTACT-before` and `-after`, `gourd-ASK-before` and `-after` by night. Your report: which model you are; the constants changed, from and to; the two ratios before and after; what CONTACT and ASK show; the slot counts; what is left.
