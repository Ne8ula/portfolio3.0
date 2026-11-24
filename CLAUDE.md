# Portfolio 3.0 — CLAUDE.md

> Current-state map; <=9,000 characters. **Workflow: AGENTS.md only**
> (for this task its "Active task override — Redesign v4"; the body
> below it is an earlier site's).
> Visual system: DESIGN.md. Resume point: docs/redesign-v4/RESUME.md.
> Build spec: docs/redesign-v4/direction-04.md with
> direction-04-amendment-01 and -03 to -08 (02 is superseded; a later
> amendment wins). The owner's words, owner-direction-07 to -14, win
> over all of them.
>
> **State (2026-11-24):** Redesign v4, "Needle Drop", the Chinese jazz
> bar, on branch `redesign/v5-jazz-bar`. `redesign/v4` is the untouched
> archive: the earlier iterations (the cockpit, the print concept) are
> off this branch on purpose; do not look for them and never commit
> there. Not accepted, pushed or deployed. Last scored round: 13
> (minimum 6 after caps; docs/redesign-v4/scores.md). Next:
> owner direction 13 (ten points and speed), to be ruled by amendment
> 09 and built before round 14.

## Overview

Alex Xiong (Ne8ula) · Vercel · Ne8ula/portfolio3.0. A record player on
a long hi-fi table standing in still water, in a Chinese jazz bar at
night: a red lantern, a wall of frosted jade glass with bamboo shadow,
a crate of six records, a 问 gourd, a kettle and cup. The objects are
the interface and the camera travels between composed views. Next.js
16 (Turbopack), React 19, Tailwind v4, imperative three.js `^0.184`;
**no React Three Fiber, WebGPU or TSL; no new package.** `three` is
imported only under `components/feed/scene/` (lint forbids it under
`app/` and `lib/`). Bar: `npm run lint`, `npx tsc --noEmit` (`next
build` ignores TS errors) and `npm run build` with
`NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me`. `npm run test:unit`
(vitest, `tests/unit` only, 159 tests; run from a capital-`C:`
directory). Dev server: `http://localhost:3000` (not 127.0.0.1); it is
the owner's: reuse it, never start another.

## Flow and URLs

State is the URL; the stage root is `[data-nd-stage]` with `data-shot`,
`data-busy`, `data-weather`, `data-ready`; `window.__nd.scene` is the
scene handle.

- **MAIN** `/` — the whole table, the record turning, the name block
  upper left; no cue, hover names the action. First paint is server
  HTML over a plate; the canvas takes over in place.
- **CRATE** `/?view=crate` — covers face the viewer, the chosen sleeve
  in front; arrows or wheel browse; Enter, click or 1–6 plays.
- **SLEEVE** `/?record=<slug>` (`&track=1..5` is the part) — the disc
  goes to the platter; the gatefold opens like a book at the left and
  its inside page (DOM) carries five parts, `WHAT IT IS` … `MADE
  WITH`; the scene fills the right half. Escape or `BACK TO THE CRATE`.
- **TEA** `/?about=1` — the camera above the cup, the about text on
  the tea, no scroll.
- **ASK** `/?ask=1` — a panda of glowing fragments rises from the
  gourd; ready questions are rows; answers are the fact files' own
  strings.
- **CONTACT** `/?contact=1` — the card ejects from the gourd's slot
  and lands as the DOM card with five links.
- Plain routes, no canvas: `/projects` (six compared), `/projects/<slug>`
  (liner notes), `/about`, `/summary` (recruiter sheet; also `/`
  without WebGL).
- Weather cycles in MAIN only (rain, an awning); `W` holds it. The
  Night/Day window sets `<html data-theme>` (stored as `nd-theme`);
  dark is the default.
- Tooling: `/v4-scene`, the canvas-only harness for captures and plates
  (`?ink=`, `?jade=0|a|b|c`, `?shot=`).

## Architecture

`app/page.tsx` → `components/feed/stage/needle-stage.tsx`.

- `components/feed/contract.ts` — types shared by scene and stage
  (shots, anchors, the scene handle; additions only).
- `components/feed/scene/` (sole place for three.js): `feed-scene.ts`
  renderer, on-demand loop and API · `shots.ts`/`camera.ts` poses ·
  `light.ts` the print pass (lit per pixel) with `passes.ts`,
  `shaders.ts`, `kit.ts`, `inks.ts` (the ink table) · `jade.ts` the
  stone and its bake-off candidates · `desk.ts`, `deck.ts`, `crate.ts`,
  `tea.ts`, `lantern.ts`, `lamps.ts`, `gourd.ts` (and the figure),
  `card.ts`, `roof.ts`, `screen.ts` (the wall), `bamboo.ts` (shadows,
  own pass), `stems.ts` objects · `sleeve-view.ts`, `tea-view.ts`,
  `sleeve-turn.ts` the views · `vinyl.ts`/`motion.ts` record and arm ·
  `weather.ts` · `strokes.ts`, `lines.ts`, `breaks.ts` ink marks ·
  `covers.ts` the sleeves' cover painter · `scene-harness.tsx` for `/v4-scene`.
- `components/feed/stage/`: `needle-stage.tsx`/`.css` the stage, input
  and history · `needle-state.ts` (the URL owns the level) ·
  `sleeve-insert.tsx`/`.css` the inside page · `labels.ts`
  (interface words) and small helpers.
- `components/notes/` (DOM): `tokens.css` **the palette** ·
  `record-bar.tsx` the top bar · `chrome.tsx` page chrome and the name
  block · `project-insert.tsx`, `insert-emblems.tsx`,
  `project-sheet.tsx`, `project-bands.tsx`, `project-navigation.tsx`
  the project · `about-sheet.tsx`, `about-fit.ts`, `write-words.ts`
  the about text · `contact-card.tsx` · `ask-sheet.tsx`, `ask-data.ts`
  · `mist.tsx` · `summary-sheet.tsx` · `covers.ts` the DOM cover
  painter · `theme.tsx` · `labels.ts` (the numerals). Styles beside each.
- Facts live only in `lib/projects/catalog.ts` and
  `lib/portfolio/profile.ts` (six projects and the profile,
  owner-approved, hash-protected); `lib/content/` serializers and
  approval; `lib/site/`.
- `public/v4/plate-*.png` — static pictures rendered from `/v4-scene`; `public/vinyl-covers/`.

## Rules that bite

- **Facts:** every fact on screen is DOM text from the two fact files,
  unmodified, with its `data-fact`. Never invent facts, numbers or
  imagery. No agent edits the fact files, with ONE exception by the
  owner's word (direction 13, answer 4B): draft B typed exactly into
  `PROFILE.about`. Never create or refresh
  `content/portfolio-approvals.json` or run
  `scripts/record-approvals.ts` (owner-only). Chinese on screen only
  from his confirmed set (DESIGN.md §3).
- **Tokens:** the hexes are identical in `components/notes/tokens.css`,
  the shader's ink table, the cover painters and the plates; change
  them together. No other hue, no blur or opacity over lettering, one
  flat hex under every DOM word.
- **Two units:** `--u` (min(vh/1080, vw/1500)) is the scene's; `--c`
  (min(u, 1px)) is the DOM's. Scene-anchored DOM takes position from
  the scene's anchors and size from c.
- **The bar** is one form on every state, page and first paint; no
  word of it moves; nothing of it is cut by a viewport edge; one
  pointer.
- **Plates** follow the scene: after any scene change re-run
  `docs/redesign-v4/spikes/make-plate.cjs` (it tests each plate's foot
  and sides against the page's ground).
- **Shader:** compile each change before saving; a failed link blanks
  the owner's site. The print fragment was cut to 2,686 slots in scene
  run 8; keep it small.
- **Speed (owner, direction 13):** a frame within 16.7 ms at 1920×1080
  in every view, ready within 3 s on a first visit, nothing rendered
  while nothing moves. Not met and not yet measured per view.
- **Lamp:** rubric caps L2 at 3:1 on the table top (2.4 by night now).
- **Ultrawide** adds field around the same composition; nothing
  clipped, no backdrop or plate edge ending inside the frame.
- Reduced motion is an instant-swap path everywhere.

## Evidence and tooling (docs/redesign-v4/)

- `rubric.md` — frozen (revision 3: seven axes, caps H1–H11). Never
  edit. Builders never score; a fresh reviewer does, from captures.
- `capture-v4.cjs <name> --allow-absent` — the full evidence set into
  `captures/<name>/`; `--only=GATE` is the cap gate, run before every
  scored capture. Playwright `channel:
  'chromium'`, `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`;
  one capture at a time, every browser closed after.
- `spikes/capture-d03c-stage.cjs --b5|--b6|--b7 --only=jade` scene
  checks; `spikes/capture-d03c-chrome.cjs --b5` stage checks (always
  with a flag: its no-flag run is dead).
- `reviews/` 25 to 27, `scores.md`, `briefs/`; `captures/` and
  `refs/owner/` are local only (older ones: RESUME.md says where).
- Kept fails: RESUME.md and commit messages; never relabel one.

## Preserved, do not touch

`content/portfolio-approvals.json`, `scripts/record-approvals.ts`, the
facts (but for draft B), `rubric.md`, `docs/agent-handoff.md` (never
stage it), branch `redesign/v4`, and the archive folder.
`docs/responsive-system.md` and `docs/content-inventory.md` stay only
because the fact files cite them: read only the first's section 9
(his approval workflow).

## Next

RESUME.md "Run C": amendment 09 for direction 13, draft B, speed, the
jade bake-off, then round 14 and on until every rubric axis is at 9 or
above. Open: the cleanup's code removal has no pixel proof yet
(RESUME.md step C0); unused packages `@pmndrs/vanilla`,
`postprocessing`, `three-mesh-bvh`, `client-only`; six test files
beside their subjects that vitest does not run. The owner pushes and
deploys.
