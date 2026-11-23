You are the scene engineer for Redesign v4 ("Needle Drop") on branch redesign/v4 in c:\Users\alexx\Documents\portfolio3.0. The owner authorized this task (AGENTS.md "Active task override — Redesign v4"). State in your final report which model you are.

## Where things stand
Round 4 scored raw 8, 8, 9, 9, 9, 7, 10 (`docs/redesign-v4/reviews/16-round-4.md`). Aesthetics, at 7, is the lowest axis and is yours: the reviewer called the dry breaks "mechanically parallel scratch fringes" ("a comb"), the steam "broad angular white ribbons", said the dark sleeve and supports "lose tonal separation", and that bamboo masses, their shadows, the lantern and the upright single "compete" with the player. `docs/redesign-v4/direction-03-amendment-06.md` §1 and §2 are the rulings that answer it. Another engineer (GPT-6 Astra) is editing `components/notes/**`, `app/**` and `tests/unit/**` at the same time; a failure there is theirs: report it and go on.

## Read first (these only)
- `docs/redesign-v4/direction-03-amendment-06.md` §1 and §2, and its "Not checked" and "Assumed".
- `docs/redesign-v4/direction-03-amendment-04.md` §4 and `-05.md` §2 to §5 (06 §1 wins where it differs from 04 §4; say where it did).
- `docs/redesign-v4/reviews/16-round-4.md`: "1 Impact", "6 Aesthetics", "Keep".
- `git log -3 --stat` and `docs/redesign-v4/captures/r5-scene/PROGRESS.md`, for what the last turn left.
- Frames: `docs/redesign-v4/captures/round-4/E3-main-V16-{dark,light}.png`, `docs/redesign-v4/refs/robin-a.jpg`.

## Files you own
`components/feed/scene/**`, `components/feed/contract.ts`, `public/v4/plate-*.png` (re-render with `docs/redesign-v4/spikes/make-plate.cjs` at the end), `docs/redesign-v4/spikes/capture-d03c-stage.cjs` (add a mode `--r6`; leave earlier modes alone). Nothing else. Never `components/feed/stage/**` (if the single's new pose needs a stage change, anchors for instance, describe it in your report and stop short of it), `components/notes/**`, `app/**`, the two fact files, `docs/agent-handoff.md`, `DESIGN.md`, `CLAUDE.md`.

## Items, in this order; finish one before starting the next
**1. Amendment 06 §1, the dry break and the wash edge.** Ground showing through the wash's far 15 to 30%, never strokes added outside the mask; 4 to 9 slits, their lengths, widths and gaps each varying (CV 0.45 or more), ends staggered; none where §1 says none (the grass fringe at the lit panel's foot goes). Build the script's "no comb" test first (run-length CV and the autocorrelation bound, three lines across each break), run it on HEAD to see it fail, then build until it passes in both themes.
**2. §1, the steam:** two strokes at most, tapering, on an S with no corner, the top third dry-broken.
**3. §1, the dark steps:** legs and crate body `top` lit and `topShade` shaded; front cover `row`; back sleeves parted by `rule` gaps. Test: the contrast medians §1 names; the disc stays the brightest area over 1%; the lamp ratio (below) still holds.
**4. §2, the quiet field:** one leaf cluster, in the new region c; every other group leaves MAIN; leaves cast no shadow; the 96u margin round the disc and Arm holds only plinth, slab, wall wash and floor. Tests as §2 writes them at V16, V21, V32, both themes.
**5. §2, the question single.** It lies on the slab at the platter's angle, propped 10° at most, clear of the margin, at 40% of the platter disc's screen area at most. A guard the amendment does not have: 问 on its label must measure 14 px or more in height in MAIN at V16 and the single must stay a 44 px target with its hover outline; if lying flat cannot give that, take the amendment's fallback (it leans behind the kettle under the same 40%) and say so. The single is the model object (rubric H10) and is on the reviewers' Keep list: the ASK road (it leaves its place, takes the platter, questions become bands) must still run; check `/?ask=1` and the `SEQ-ask-open` frames.

## Hold steady (re-measure after your changes and report; a slip is a fail to report)
Lamp ratio within 0.1 of 1.21 dark and 0.98 light. MAIN's object share 20% at most; field shares 60 / 70 / 70% at V16 / V21 / V32. Amendment 01 E-3 to E-5 on DECK and ASK at the three widths. A flat ground behind every lettering rect. Token hexes only (under 1.5% of canvas pixels off-token). No speck in a fill. Rain (`EX-rain`) still draws.

## Evidence
`--r6` frames and `checks.json` into `docs/redesign-v4/captures/r6-scene/`; MAIN at V16 in both themes at 100%, the three regions as amendment 05 §2 and 06 §2 box them, MAIN at 320 px beside `robin-a` at 320 px, ASK at rest and open. Do not run the official capture (the orchestrator runs it once both engineers are back). The dev server runs on `http://localhost:3000` (`localhost`, never 127.0.0.1; never start another; never `next build`). Playwright: `channel: 'chromium', headless: true`, `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`. Open MAIN in both themes at 100% and the 320 px pair before reporting, and say plainly whether the breaks still look ruled by a machine. Write a three-line note to `docs/redesign-v4/captures/r6-scene/PROGRESS.md` after each item.

## Rules
`npm run lint`, `npx tsc --noEmit` and `npm run test:unit` (from a capital `C:` path) must pass for your files. Do not delete files. Do not commit or push. If a permission is denied, stop that step and report it; do not work around it. Save file by file so a cut-off leaves a compiling tree.

## Final report (short)
Model; files changed; each item done, partly done or not started, with its numbers; every fail kept as a fail; what you saw in the frames you opened; what the stage engineer must change for the single, if anything; what you did not check.

## Added after the last turn landed (HEAD holds it; read `git show --stat HEAD`)
- **The ribs.** The lit panel's ribs are now `topShade` strokes rising from the wall's foot; in `captures/r5-dryrun/E3-main-V16-dark.png`, lower left (x 0 to 320, y 450 to 730), they read as ruled vertical strokes, the same fault the reviewer named in the dry breaks. Treat them under item 1: they pass the same "no comb" test, or they go.
- **Kept fails that are yours now:** specks in region c on some leaf-sway steps (item 4 removes most leaves; re-measure over 24 sway steps on what remains); the tea test's join clause (two hexes on 56 of 70 join columns against a 90% bound; find out whether it is the measure or the picture and say which).
- The crate is hidden in DECK and ASK (amendment 05 §5); leave that.
