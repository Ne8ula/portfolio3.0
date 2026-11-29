# Portfolio 3.0 — CLAUDE.md

> Current-state map; <=9,000 characters. **Workflow: AGENTS.md only**
> (its "Active task override — Redesign v4"; the body below it is an
> earlier site's) and docs/redesign-v4/WORKFLOW.md (one loop step).
> Live state: RESUME.md beside it, newest first. Build spec:
> SPEC.md beside it (unproofread: an amendment wins where they
> differ). Visual system: DESIGN.md (stands at direction 13). The
> owner's words, owner-direction-07 to -24, win over all.
>
> **State (2026-11-28):** Redesign v4, "Needle Drop", on branch
> `redesign/v5-jazz-bar`, HEAD R43 (`5dc2bc0`). `redesign/v4` is the
> untouched archive: never commit there. Not pushed or deployed. R42 is
> owner-accepted; R43 has no recorded acceptance. Last rubric round: 16
> (`00a4371`: impact 8, aesthetics 7, two axes unscored); R39 to R43
> were reviewed on their own criteria, not the seven axes.
> **Orchestrator: the Fable 5.2 `portfolio-orchestrator` session in
> Claude Code**, spawning `portfolio-engineer`, `portfolio-engineer-astra`
> and a fresh `portfolio-reviewer`. The unattended loop is stopped
> (`captures/loop/STOP`); only the owner restarts it.

## Overview

Alex Xiong (Ne8ula) · Vercel · Ne8ula/portfolio3.0. A record player on
a long hi-fi table in still water, in a Chinese jazz bar at night: a
red lantern, a jade glass wall with bamboo shadow, a crate of six
records, a 问 gourd, a tea set. The objects are the interface; the
camera travels between composed views. Next.js 16 (Turbopack),
React 19, Tailwind v4, imperative three.js `^0.184`; **no React Three
Fiber, WebGPU or TSL; no new package.** `three` is imported only under
`components/feed/scene/` (lint forbids it under `app/` and `lib/`).
Bar: `npm run lint`, `npx tsc --noEmit` (`next build` ignores TS
errors) and `npm run build` with
`NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me`. `npm run test:unit`
(vitest, `tests/unit` only, 297 tests; one fails, the owner-only
approval hash; run from a capital-`C:` directory). Dev server:
`http://localhost:3000` (not 127.0.0.1), the owner's: reuse it, never
start another.

## Flow and URLs

State is the URL; the stage root is `[data-nd-stage]` with `data-shot`,
`data-busy`, `data-weather`, `data-ready`; `window.__nd.scene` is the
scene handle.

- **MAIN** `/` — the whole table, the record turning; 熊, Alex Xiong,
  the role and the 渝 seal stand at the waterline, reflected, as is
  the action a hover or focus names. First paint is server HTML over a
  plate; the canvas takes over in place.
- **CRATE** `/?view=crate` — covers face the viewer; arrows or wheel
  browse; Enter, click or 1–6 plays.
- **SLEEVE** `/?record=<slug>` (`&track=1..5` is the part) — the disc
  goes to the platter; the gatefold opens at the left, its inside page
  (DOM) in five parts. Escape returns.
- **TEA** `/?about=1` — tea leaves letter the about text on the cup,
  the tray, then the pot, stepped by sips; the third drains the cup
  and offers the return. `&tile=0` is the earlier view.
- **ASK** `/?ask=1` — a panda of particles sampled from the owner's ink
  painting rises from the gourd, then the ASK light switches on;
  questions are rows in it; answers are the fact files' own strings.
- **CONTACT** `/?contact=1` — the cartridge, a scene object, leaves the
  gourd's slot and stands on its strut; its words and five links are
  DOM text on its faces (one `matrix3d` each).
- Plain routes, no canvas: `/projects` (six compared; a cover flies
  into its record), `/projects/<slug>` (liner notes), `/about`,
  `/summary` (recruiter sheet; also `/` without WebGL).
- Weather cycles in MAIN only (rain, an awning); `W` holds it. The
  header's Night/Day window, `T` and the lantern tassel share one theme
  request: `<html data-theme>`, stored as `nd-theme`, dark by default.

## Architecture

`app/page.tsx` → `components/feed/stage/needle-stage.tsx`.

- `components/feed/contract.ts` — types shared by scene and stage
  (additions only).
- `components/feed/scene/` (one file per object, named for it):
  `feed-scene.ts` renderer, on-demand loop and API ·
  `shots.ts`/`camera.ts` poses · `light.ts` the print pass with
  `passes.ts`, `shaders.ts`, `kit.ts`, `inks.ts` (the ink table) ·
  `tone.ts`, `wire.ts` the theme change · `cast.ts` the ASK light ·
  `tea-reading.ts` the leaf lettering · `shore.ts` the shore's words
  in the water · `card.ts` (the cartridge) · `covers.ts` the cover
  painter · no three.js: `cover-box.ts` · generated, never hand-edit:
  `cartridge-box.ts`, `tea-box.ts` (`make-plate.cjs`), `figure-ink.ts`
  (`spikes/sample-r42-panda.cjs`) · `scene-harness.tsx` for
  `/v4-scene` (captures, plates).
- `components/feed/stage/`: `needle-stage.tsx` the stage, input and
  history · `needle-state.ts` · `sleeve-insert.tsx` the inside page ·
  `needle-content.ts` (ASK's rows) · `labels.ts` (interface words).
- `components/notes/` (DOM, styles beside each): `tokens.css` **the
  palette** · `record-bar.tsx` the top bar · `theme-state.ts` the theme
  request · `landscape-signature.tsx` MAIN's name · `name-block.tsx`
  the summary's · `project-*.tsx`, `record-flight.tsx` the project ·
  `about-sheet.tsx`, `tea-tile.tsx` the about text ·
  `contact-card.tsx` with `cartridge-face.ts` (the faces' matrices) ·
  `covers.ts` the DOM cover painter.
- Facts: `lib/projects/catalog.ts` and `lib/portfolio/profile.ts`
  (hash-protected); `lib/content/` serializers and approval.

## Rules that bite

- **Facts:** every fact on screen is the two fact files' own text,
  unmodified; in the DOM it carries its `data-fact`. Never invent
  facts, numbers or imagery. No agent edits the fact files or the
  approvals: a content change is the owner's own edit. Chinese on
  screen only from his confirmed set (DESIGN.md §3).
- **Tokens:** the hexes are identical in `components/notes/tokens.css`,
  the shader's ink table, the cover painters and the plates; change
  them together. No other hue, no blur or opacity over lettering, one
  flat hex under every DOM word.
- **Two units:** `--u` (min(vh/1080, vw/1500)) is the scene's; `--c`
  (min(u, 1px)) is the DOM's. Scene-anchored DOM takes position from
  the scene's anchors and size from c.
- **The bar** is one form on every state, page and first paint; no
  word of it moves; nothing of it is cut by a viewport edge.
- **Plates** (`public/v4/plate-*.png`) follow the scene: after any
  scene change re-run `docs/redesign-v4/spikes/make-plate.cjs`.
- **Shader:** compile each change and link it in both themes before
  saving; a failed link blanks the owner's site. The print fragment is
  1,423 slots by night, 865 by day: add nothing to it.
- **Water** is accepted ("Water is perfect."): never touch `WATER2` or
  `waterPassFrag` in `light.ts`.
- **Speed (direction 16):** not measured (no `--only=SPEED`). Still
  checked: nothing is rendered while nothing moves.
- **Ultrawide** adds field around the same composition; nothing
  clipped, no backdrop or plate edge ending inside the frame.
- Reduced motion is an instant-swap path everywhere.
- **Agents' shells:** never `cd`, no heredoc. Never read
  `captures/b5-scene/PROGRESS.md` whole (230 KB).

## Evidence and tooling (docs/redesign-v4/)

- `rubric.md` — frozen (revision 3: seven axes, caps H1–H11). Never
  edit. Builders never score; a fresh reviewer does, from captures.
- `loop/launch-agent.ps1` runs leave reports and `<name>.model.txt`
  (`OK` or `MISMATCH`) in `captures/loop/`.
- `capture-v4.cjs <name> --allow-absent` writes `captures/<name>/`;
  `--only=GATE` is the cap gate, run before every scored capture.
  Playwright `channel: 'chromium'`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`; one capture at a time, every browser closed
  after.
- `reviews/` 29 to 31 are rounds 14 to 16; `scores.md`; `briefs/` has
  R39 to R42's records, `r43-theme-switch.md` is R43's; `captures/`
  and `refs/owner/` are local only.
- Kept fails: RESUME.md and commit messages; never relabel one.

## Preserved, do not touch

`content/portfolio-approvals.json`, `scripts/record-approvals.ts`, the
fact files, `rubric.md`, the owner-direction files, the `loop/`
scripts, `.claude/`, `docs/agent-handoff.md` (never stage it), branch
`redesign/v4`, the archive folder. `docs/responsive-system.md` (read
only its section 9, his approval workflow) and
`docs/content-inventory.md` stay because the fact files cite them.

## Next

The owner names the next task. The standing goal is every rubric axis
at 9 or above; no rubric round has been scored on the R43 build. Open:
the five-question ASK list clips at 1366 × 768 (R42); the finer ink
grain experiment stopped at an approval (R42); lower contour contrast
mid-drawing and the record insert's stepping text backplates (R43);
the owner-only approval hash; unused packages `@pmndrs/vanilla`,
`postprocessing`, `three-mesh-bvh`, `client-only`; eight test files
beside their subjects that vitest does not run. The owner pushes and
deploys.
