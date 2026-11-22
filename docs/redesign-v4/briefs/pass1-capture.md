You are the capture engineer for Redesign v4 ("Needle Drop"), step R3, on branch redesign/v4 in c:\Users\alexx\Documents\portfolio3.0. The owner authorized this task (AGENTS.md "Active task override — Redesign v4"). State in your final report which model you are.

## Goal
Rewrite the evidence script `docs/redesign-v4/capture-v4.cjs` (with its helpers in `docs/redesign-v4/capture-v4/`) for the new site, so that one command produces the frozen rubric's whole evidence set with a manifest, and fails loudly when an item is missing. The site itself is being rebuilt by other engineers right now, so most views do not exist yet: your script must run today, record what the build lacks as "absent", and need no rewrite when the views land.

## Read first (these only)
- `docs/redesign-v4/rubric.md`: the "Evidence set" table (E1 to E12, L1 to L5), H3's method, and the reviewer rules.
- `docs/redesign-v4/direction-03.md`: the units paragraph at the top; §7 (routes, state, the vinyl road, back, placeholders, the activation table); §10's "E11's three frames" and "L5"; in §14 the "Capture manifest" table and tests 9 to 16, 26 and 27; §6's "Now-playing line".
- The present `docs/redesign-v4/capture-v4.cjs` and `capture-v4/*.cjs` (what to keep: the Playwright launch with the real GPU, the lamp measurement, the facts diff, baseline side-by-sides from `docs/redesign-v4/captures/baseline/`, the contact sheet, INDEX.md).

## Files you own (edit nothing else)
`docs/redesign-v4/capture-v4.cjs` and `docs/redesign-v4/capture-v4/**`. No product code. Two other engineers are editing `components/feed/scene/**`, `components/notes/**`, `app/summary/**` and `app/layout.tsx` at the same time; pages may be half-changed while you test.

## The hooks the site will expose (agreed with the other engineers; code to these, and treat a missing hook as "absent", not as a crash)
- Theme: `<html data-theme="dark|light">`, kept in `localStorage` under `nd-theme`. Set it before load with an init script.
- The canvas stage root: `[data-nd-stage]` with `data-shot` (`MAIN`, `CRATE`, `DECK`, `T1`…`T5`, `ASK`), `data-busy` (`true|false`), `data-weather`, `data-ready`. `window.__nd.scene` is the scene handle (`info()`, `setWeather(state, { instant })`, `anchors()`); `info().turn` gives the platter's turn count, phase and angle for E12.
- URLs as §7: `/`, `/?view=crate`, `/?record=<slug>`, `/?record=<slug>&track=1..5`, `/?ask=1`, `/projects/<slug>`, `/projects`, `/about`, `#contact`, `/summary`. Drive the vinyl road (E5a to E5d, L1, E10) with real inputs (clicks and keys as §7 lists them), not by URL jumps, and log each input with the frames before and after and the share of pixels changed.
- Renderer failure (E9): refuse WebGL with an init script that makes `HTMLCanvasElement.prototype.getContext` return null for `webgl` and `webgl2`, then load `/`.
- Chrome nodes carry `data-device`; fact strings carry `data-fact`.

## What the script must do
1. `node docs/redesign-v4/capture-v4.cjs <name>` writes into `docs/redesign-v4/captures/<name>/` every file in the spec's capture manifest, named `<ID>-<state>-<viewport>-<theme>.png` (V16 1920×1080, V21 3440×1440, V32 3840×1080), plus the sequences and extras rows; L1 `L1-input-log.md`; L2 `L2-lamp.md` with its two masks, by the rubric's own method on linear luminance (A = mean of the brightest patch covering about 5% of the visible desk top; B = median of the desk top excluding objects and their shadows), each theme; L3 `L3-facts.diff` (`git diff main -- lib/projects/catalog.ts lib/portfolio/profile.ts`); L4 the baseline's E3, E5c, E6, E9 beside the candidate's at the same viewport; L5 `L5-ask.md` (the three questions and what the site answered, verbatim, beside their source strings read from the two fact files); E3 downscaled to 320 px; test 17's grid of 400×300 crops over furniture; one contact sheet of all E frames; `INDEX.md` and a machine-readable `manifest.json` mapping every required ID to its file or to `absent` (the build has no such view) or `missing` (the view exists but the capture failed).
2. Exit non-zero and print each `missing` item; `absent` items are listed, and also make the exit non-zero unless `--allow-absent` is passed.
3. A `--only=E3,E9` filter for spot checks, and `--base=<url>` (default `http://localhost:3000`).
4. A facts check over every DOM capture: each `data-fact` text equals a string in the two fact files; any print-era node (`.sheet-edge`, classes containing `perf`, `bail`, `stub`) found in a captured page is reported (rubric H8).
5. No frame is taken while `data-busy="true"`; E3 waits 10 s idle with the pointer outside the window.

## Test it now
The dev server is running on `http://localhost:3000` (use `localhost`; never start another; never run `next build`). Playwright launches with `channel: 'chromium', headless: true` and `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`. Run the script with `--allow-absent` into `captures/r3-dryrun/` and show that it completes, writes the manifest and the L3 and L4 artifacts, captures what exists today (the document routes, the renderer-failure path, both themes where the page honours `nd-theme`), and marks the rest `absent`. Open at most five frames yourself.

## Rules
- `npm run lint` must pass. Never the build. Do not commit or push. Save file by file. If a permission is denied, stop that step and report it; do not work around it.

## Final report (short)
Model; files changed; the command line and its flags; the dry run's counts (captured, absent, missing) and which IDs were captured; every hook the script depends on, so the site's engineers can meet them; what you did not check.