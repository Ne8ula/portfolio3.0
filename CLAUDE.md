# Portfolio 3.0 — CLAUDE.md

> Current-state map; <=9,000 characters. **Workflow: AGENTS.md only.**
> Client/model/role setup: docs/astra-orchestration.md. Visual system:
> DESIGN.md. Build spec: docs/redesign-v4/direction.md, as amended by
> docs/redesign-v4/direction-amendment-01.md.
>
> **State (2026-11-19):** Redesign v4 ("FEED TABLE") is built on branch
> `redesign/v4` under the owner's active override in AGENTS.md. It is not
> accepted, pushed or deployed. Scores per round: docs/redesign-v4/scores.md.
> The old "Editorial Cockpit" site (boot terminal, warp, first-person
> cockpit, AX-01, `window.__cockpit*` bridge, layout/content contracts, e2e
> suite) is deleted from this branch; it survives on `main` and in history.

## Overview

Alex Xiong (Ne8ula) · Vercel · Ne8ula/portfolio3.0. The site is one
continuous printed sheet: a freestanding record-printing desk (crate of six
records, deck, jade lamp, print bridge) prints the page you read. Pick a
record and, while it turns, the desk prints that project's sheet, which falls
off the desk, lands on the floor and becomes the DOM page. Next.js 16
(Turbopack), React 19, Tailwind v4, imperative three.js `^0.184`; **no React
Three Fiber, WebGPU or TSL.** `three` is imported only under
`components/feed/scene/` (lint forbids it under `app/` and `lib/`). Bar:
`npm run lint` and `npm run build`. `next build` ignores TS errors. A local
production build needs `NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me` (the
site code rejects a non-https origin outside development); CI sets it.
`npm run test:unit` covers the approved content and kept tooling only.

## Flow and URLs

State is the URL plus scroll (DESIGN.md §8; direction.md §7 as amended).

- **S0 rest** `/` — desk at rest, the falling sheet prints the name; lip below
  the join carries role, summary, then the project listing. Cue callout on the
  crate: `PICK A RECORD`. Entry needs no input: SSR paints a flat usable page,
  then the desk is printed in and feeds the name (about 2 s; any input skips;
  static under reduced motion).
- **S1 records** `/?view=crate` — sleeves fan; hover, tab hover, arrows or
  wheel highlight one (lifts, jade outline) and show its cover as a DOM proof
  plate in the right field; click, Enter or 1–6 picks.
- **S2 deck** `/?record=<slug>` — disc flies to the platter, arm in; one
  stepper feeds the 3D tape and the DOM column together; the fall now prints
  that project's cover and title, the lip its meta, tagline and the single
  `OPEN THE SHEET` stub; the forms continue down the same sheet.
- **S3 project** `/projects/<slug>` — from the deck: native `pushState` plus a
  stepped scroll down the same sheet (the home tree and canvas stay
  mounted); `BACK TO THE DESK`, Escape or browser back restore S2 exactly.
  Direct load: server-rendered sheet, no canvas.
- `/projects` listing (six comparable on one screen), `/about`, contact slip
  (overlay, no route), `/summary` (recruiter sheet; also what `/` renders when
  WebGL is unavailable). `/v4-print` (component specimen) and `/v4-scene`
  (scene harness, used by capture and plate scripts) are tooling routes.
- The lamp's pull chain switches the printed light plate off and on.

## Architecture

`app/page.tsx` → `components/feed/stage/feed-stage.tsx`.

- `components/feed/contract.ts` — types shared by scene and stage
  (`FeedState`, `SceneEvent`, `Anchors`, `FeedScene`).
- `components/feed/scene/` (sole place for three.js): `feed-scene.ts`
  renderer, on-demand loop, API (`setState`, `setFan`, `setHighlight`,
  `setHover`, `setLamp`, `reprint`, `carriage`, `resize`, `anchors`) ·
  `camera.ts` frozen yaw −33°, pitch 31°, FOV 46°, position solved from the
  paper · `path.ts`/`sheet-strip.ts` sheet path, rows H 14 / F 4 ·
  `passes.ts`/`shaders.ts`/`inks.ts` the print pass (flat palette tints,
  selective line screen, outlines, baked shadows) · `desk.ts`, `lamp.ts`,
  `deck.ts`, `crate.ts` objects · `vinyl.ts`/`motion.ts` record, arm, fan ·
  `pick.ts` hit-testing · `scene-harness.tsx` for `/v4-scene`.
- `components/feed/stage/`: `machine.ts`/`url-state.ts` states and history ·
  `tape.ts`/`paint-dom.ts` painter for the `printed` canvas (head panel and
  lip rows) · `stepper.ts`/`runs.ts` the single feed stepper · `sheet-parts.tsx`
  lip, twin (real DOM `h1`, clipped only under `data-print="live"`), proof
  plate · `stage-input.ts` keys, wheel, pointer · `scene-loader.ts` dynamic
  import and WebGL probe.
- `components/print/` (DOM print library; README.md lists every export):
  `Sheet`, `FormPerf`, `Keyline`, `Bail`, `Tabs`, `Stub`, `CoverPlate`,
  `paintCover`/`prepareCovers` (`covers.ts`, canvas-2D painter for the six
  covers), `ProjectSheet`, `ProjectForms`, `ListingTable`, `SummarySheet`,
  `ContactSlip`, `ContactLinks`, `DocumentFrame`. Styles: `print.css`,
  `documents.css`, `project-forms.css`.
- Facts live only in `lib/projects/catalog.ts` and `lib/portfolio/profile.ts`
  (six projects + profile, owner-approved, hash-protected);
  `lib/content/serializers.ts` (metadata, JSON, sitemap helpers),
  `lib/content/content-approval.ts`, `lib/site/`.

## Rules that bite

- **Facts:** every fact on screen is DOM text from the two files above,
  unmodified. Never invent facts, numbers or imagery; never create or refresh
  `content/portfolio-approvals.json` (owner-only).
- **One print (DESIGN.md §2–3):** nine palette tokens, identical hexes in
  CSS, the shader ink table, the cover painter and the tape painter (four
  literal copies today: change all four together). No other hue, no opacity
  tints, gradients, shadows, blur or rounded corners; full colour only inside
  a project page's artwork aperture.
- **The join:** the 3D sheet meets the DOM sheet with zero differing pixel
  rows because the shader mirrors `.sheet-edge` in `components/print/print.css`
  (1.5 px cut edge, 28u × 24u hole tile, 5u radius, 6/4 dash, tear line at
  28u). Change that CSS and the shader constants in `feed-scene.ts` together,
  then re-run `docs/redesign-v4/spikes/capture-a3-stage4.cjs join`.
- **The tape:** the hanging sheet changes only by feeding; 3D tape and DOM
  column move from one JS stepper, never a free-running CSS animation.
- **Camera never tweens;** only flat-ink parts move; yaw, pitch and FOV are
  frozen (edges on screened faces must stay outside 1°–12° on screen).
- **Lamp:** its light is a printed knock-out, not emission. Measured 1.44:1
  against the desk-top median (rubric cap 2:1).
- **Ultrawide** adds only bed around the same composition; never enlarge
  the desk.
- Reduced motion is an instant-swap path everywhere; keep it when adding
  motion.

## Evidence and tooling (docs/redesign-v4/)

- `rubric.md` — frozen scoring rubric (seven axes, hard caps). Do not edit.
- `capture-v4.cjs <name>` — full evidence set into `captures/<name>/`
  (E1–E10, input log, lamp measurement, facts diff, baseline side-by-sides,
  contact sheet, INDEX.md). Needs the dev server on `http://localhost:3000`
  (`localhost`, not 127.0.0.1) and launches Playwright with
  `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist` for the real GPU.
- `spikes/make-plate.cjs` — regenerates `public/v4/plate-desk-*.png` (the
  static desk plate on the summary sheet) from `/v4-scene`; re-run after any
  scene change.
- `reviews/` — condensed reviewer reports; `scores.md` — scores per round;
  `captures/` and `refs/` are local only (git-ignored).

## Preserved, do not touch

`content/portfolio-approvals.json`, `scripts/record-approvals.ts`,
`scripts/phase-runner/**`, the recovered Phase 8A trees and evidence, and
historical docs (phase plans, baselines, handoffs). Phase 6 and the 8A
candidate remain unfinished and unaccepted; nothing here resumes them.

## Next

Redesign v4 continues under the AGENTS.md override until every rubric axis is
at 9 or above, or the owner accepts or cancels it. Not yet removed: unused
packages `@pmndrs/vanilla`, `postprocessing`, `three-mesh-bvh`, `client-only`.
The owner pushes and deploys; agents never do.
