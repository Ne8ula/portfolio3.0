# Portfolio 3.0 — CLAUDE.md

> Current-state map; <=9,000 characters. **Workflow: AGENTS.md only.**
> Client/model/role setup: docs/astra-orchestration.md. Resume point for the
> running task: docs/redesign-v4/RESUME.md. Build spec:
> docs/redesign-v4/direction-03.md with direction-03-amendment-01 to -11
> (a later amendment wins where it says "Changes"). DESIGN.md is the visual
> system but is behind amendments 06 to 11: where they differ, the
> amendments win.
>
> **State (2026-11-23):** Redesign v4, "Needle Drop", is built on branch
> `redesign/v4` under the owner's active override in AGENTS.md. Not
> accepted, pushed or deployed. Scores per round:
> docs/redesign-v4/scores.md (best after caps: round 7 at 9, 9, 9, 9, 10,
> 8, 9). Two decisions are open with the owner and no agent rules on them:
> which ink picture the site keeps (reviews/21 and 23) and which top bar
> (reviews/22). The old sites (Editorial Cockpit on `main`; FEED TABLE
> earlier on this branch) survive only in history.

## Overview

Alex Xiong (Ne8ula) · Vercel · Ne8ula/portfolio3.0. The site is a record
player on a tea table in a Chongqing tea room, seen in composed camera
shots: a crate of six records, the deck, a jade question single, a kettle
and cup, a red lantern. Picking a record, putting it on the deck and
dropping the needle on a band is the navigation; the project's liner notes
are drawn out of its sleeve. Next.js 16 (Turbopack), React 19, Tailwind
v4, imperative three.js `^0.184`; **no React Three Fiber, WebGPU or TSL.**
`three` is imported only under `components/feed/scene/` (lint forbids it
under `app/` and `lib/`). Bar: `npm run lint` and `npm run build`.
`next build` ignores TS errors, so also run `npx tsc --noEmit`. A local
production build needs `NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me`.
`npm run test:unit` (vitest, `tests/unit` only; run from a capital-`C:`
working directory). Dev server: `http://localhost:3000` (`localhost`, not
127.0.0.1; reuse the running one).

## Flow and URLs

State is the URL; the stage root is `[data-nd-stage]` with `data-shot`,
`data-busy`, `data-weather`, `data-ready`; `window.__nd.scene` is the
scene handle.

- **MAIN** `/` — the desk at rest, the record turning, cue `PICK A RECORD`.
  First paint is server HTML over a plate of the picture's first layer;
  the canvas takes over in place and Arrive paints the rest in about 2 s
  (any key skips; reduced motion is one cut).
- **CRATE** `/?view=crate` — sleeves fan; arrows, wheel or hover browse;
  Enter, click or 1–6 picks.
- **DECK** `/?record=<slug>` — the disc flies to the platter; five bands
  (`WHAT IT IS` … `MADE WITH`) joined to the stylus by a leader;
  `&track=1..5` are the track shots T1–T5; `F` opens the liner notes.
- **NOTES** `/projects/<slug>` — from the deck the sleeve, record and
  inner sleeve are drawn out in twelve steps over the mounted scene;
  Escape, back or `BACK TO THE DECK` restore the deck exactly. Direct
  load: a server-rendered sheet, no canvas.
- **ASK** `/?ask=1` — the jade single goes on the platter; ready
  questions are bands; answers are the fact files' own strings.
- `/projects` (six compared on one screen), `/about`, the contact card
  (drawn from under the bar, no route), `/summary` (recruiter sheet; also
  what `/` shows when WebGL is unavailable).
- The return to MAIN keeps the record last played in front. Weather
  cycles in MAIN only (rain, an awning); `W` holds it. `NIGHT`/`DAY`
  switch the theme (`<html data-theme>`, stored as `nd-theme`).
- Tooling routes: `/v4-scene` (scene harness for captures and plates;
  `?ink=0|a|c|d` switches the ink bake-off candidates, `0` is the site's
  picture), `/v4-bakeoff`, `/v4-lettering`, `/v4-print`, `/v4-spike`.

## Architecture

`app/page.tsx` → `components/feed/stage/needle-stage.tsx`.

- `components/feed/contract.ts` — types shared by scene and stage
  (shots, anchors, `FeedLook`, the scene handle, `setPlayed`).
- `components/feed/scene/` (sole place for three.js): `feed-scene.ts`
  renderer, on-demand loop and API · `shots.ts`/`camera.ts` poses ·
  `passes.ts`/`shaders.ts`/`kit.ts`/`inks.ts` the print pass and aux
  targets · `strokes.ts` washes laid as strokes · `lines.ts` bone
  strokes and contours · `breaks.ts` slits · `bakeoff.ts` ink candidates
  and the paper fibre · `desk.ts`, `deck.ts`, `crate.ts`, `tea.ts`,
  `lantern.ts`, `single.ts`, `roof.ts` objects · `vinyl.ts`/`motion.ts`/
  `sleeve-turn.ts` record, arm, handoff · `weather.ts` · `screen.ts`
  wall, leaves · `scene-harness.tsx` for `/v4-scene`.
- `components/feed/stage/`: `needle-stage.tsx`/`.css` the stage, input,
  history and the notes opening · `needle-state.ts` · `notes-landing.ts`
  · `headers.tsx` the name block (reads `PROFILE.chineseName`) ·
  `scene-loader.ts` dynamic import and WebGL probe. `feed-stage.tsx`,
  `machine.ts`, `tape.ts`, `stepper.ts`, `sheet-parts.tsx` and the like
  are the earlier site's and are not mounted.
- `components/notes/` (DOM): `record-bar.tsx`/`bar-geometry.ts` the top
  bar · `chrome.tsx` page chrome and contact card · `player.tsx` the
  Side, Arm and Plinth grammar · `focus-ring.tsx` · `project-sheet.tsx`,
  `project-bands.tsx`, `project-navigation.tsx` liner notes ·
  `summary-sheet.tsx` · `ask-sheet.tsx` · `covers.ts` cover painter ·
  `theme.tsx`. Styles: `notes.css`, `pages.css`, `player.css`,
  `record-bar.css`, `covers.css`, `ask.css`.
- `components/print/` is the earlier site's library; only its covers
  painter is still used by the scene's sleeves.
- Facts live only in `lib/projects/catalog.ts` and
  `lib/portfolio/profile.ts` (six projects + profile, owner-approved,
  hash-protected); `lib/content/` serializers and approval; `lib/site/`.
- `public/v4/plate-*.png` — static pictures rendered from `/v4-scene`:
  `plate-arrive-*` (first paint), `plate-summary-*`, `plate-phone-*`.

## Rules that bite

- **Facts:** every fact on screen is DOM text from the two fact files,
  unmodified, with its `data-fact`. Never invent facts, numbers or
  imagery; never create or refresh `content/portfolio-approvals.json`
  (owner-only). Chinese on screen only from the owner's confirmed set.
- **Tokens:** the palette's hexes are identical in CSS (`app/globals.css`),
  the shader ink table, the cover painter and the plates; change them
  together. A wash may grade between two neighbouring ladder tokens
  inside a stroke (recorded assumption, reviews/19); no other hue, no
  blur or opacity over lettering, one flat hex under every word.
- **Two units:** `--u` (min(vh/1080, vw/1500)) is the scene's; `--c`
  (min(u, 1px)) is the DOM's, so chrome keeps its 1920×1080 pixel sizes
  on taller viewports. Scene-anchored DOM takes position from the
  scene's anchors and size from c.
- **The bar** is one form on every state, page and first paint; no word
  of it moves between states; nothing of it is cut by a viewport edge;
  every 400×300 tile that holds a ring also holds a word, the stylus
  head or a numeral (rubric H5 is tested on a 200 px grid).
- **Plates** follow the scene: after any scene change re-run
  `docs/redesign-v4/spikes/make-plate.cjs`.
- **Lamp:** its light is printed, not emitted; rubric cap 2:1 on the desk
  top (L2 in every capture run; 1.46 dark, 1.19 light now).
- **Ultrawide** adds field around the same composition; no object or
  chrome may be clipped, and no backdrop edge may end inside the frame.
- Nothing moves in a held frame but the disc, steam, tassel and leaves.
  Reduced motion is an instant-swap path everywhere.

## Evidence and tooling (docs/redesign-v4/)

- `rubric.md` — frozen scoring rubric (seven axes, caps H1–H10). Do not
  edit. Builders never score; a fresh reviewer does, from captures.
- `capture-v4.cjs <name>` — the full evidence set into `captures/<name>/`
  (E1–E12, sequences, L1 input log, L2 lamp, L3 facts diff, L4 baseline
  pairs, T17 crop sheets, INDEX.md, manifest.json); `--only=` for parts.
  Needs the dev server; Playwright `channel: 'chromium'`, `--use-angle=d3d11
  --enable-gpu --ignore-gpu-blocklist`.
- `spikes/capture-d03c-stage.cjs` (`--r6` … `--r11`, scene checks and the
  bake-off sets) and `spikes/capture-d03c-chrome.cjs` (`--r9` … `--r13`,
  bar and page checks): one line per test.
- `reviews/` — reviewer reports with the orchestrator's audit; `scores.md`;
  `briefs/` — every agent brief; `captures/` and `refs/` are local only.
- Kept fails are listed in commit messages and RESUME.md; never relabel one.

## Preserved, do not touch

`content/portfolio-approvals.json`, `scripts/record-approvals.ts`,
`scripts/phase-runner/**`, the recovered Phase 8A trees and evidence, and
historical docs (phase plans, baselines, handoffs). Phase 6 and the 8A
candidate remain unfinished and unaccepted; nothing here resumes them.

## Next

Redesign v4 continues under the AGENTS.md override until every rubric axis
is at 9 or above, or the owner accepts or cancels it. Open: the owner's two
decisions above; DESIGN.md to be brought in line with amendments 06 to 11;
unused packages `@pmndrs/vanilla`, `postprocessing`, `three-mesh-bvh`,
`client-only` (nothing imports them); the earlier site's unmounted stage
and print modules. The owner pushes and deploys; agents never do.
