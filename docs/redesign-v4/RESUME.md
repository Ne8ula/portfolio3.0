# Redesign v4 — resume file for a new orchestrator session

Read this, AGENTS.md "Active task override — Redesign v4", and
`docs/redesign-v4/scores.md`. That is enough to continue; do not re-read the
whole history. Update this file at every round boundary and commit it.

## State (2026-11-19, after amendment 04)

- Branch `redesign/v4`. Never push, deploy, touch
  `content/portfolio-approvals.json`, the 8A trees, or use Kimi.
- The new site ("FEED TABLE": a record desk that prints the page) is built.
  Map: `CLAUDE.md`. System: `DESIGN.md`. Spec history:
  `direction.md` + `direction-amendment-01..04.md` (04 is not built yet).
- Bar: `npm run lint`, `npm run test:unit` (179), and
  `NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me npm run build`. All pass.
- Scores (min capped axis is the result; finish line is 9 on all seven):
  baseline 5 · round 1: 6 · round 2: 6, raw 9/9/8/9/9/8/8.
  Flow and interaction are at 9 capped.

## What blocks 9 now

1. **H5 / axis 3 crop test.** Any 400x300 px crop with UI from E3, E5c, E6,
   E9 must be attributable to this site. The reviewer hunts the plainest
   interior (mid-paragraph, mid-listing-row, mid-form). Spot check
   `reviews/07-round-3-spot-check.md`: 7 of 8 interior crops fail. Identity
   is carried only by: an ink cut edge with sprocket holes and bed beyond;
   notched tear-off stubs with a cut silhouette; the jade block; the stair
   tabs; the desk. Not by dashed rules, pale dots, mono labels, titles.
2. **H2** tripped in round 2 on the offline view; the round-3 offline
   composition (desk plate fixed on the bed beside the sheet) cleared it in
   the spot check. Not yet confirmed in a full round.
3. Raw 8s: UI uniqueness (interiors), aesthetics (project first screens,
   1280x720 metadata, underused form cells), consistency (offline rows).
4. Two covers left hollow by "title set once": Tencent Games (empty keylined
   box under its ink band) and Chu Yu Hong (large empty ink block).

## Next steps, in order

1. DONE: `direction-amendment-04.md` is in the repo. Construction: "the cut",
   a full-interior band (torn ink edge with half-holes, an 8c bed slot, a
   clean ink edge, a hole row, a tear line) on every block boundary, at most
   10 rows apart at u = 1 (14 at 720, 7 at 3440), plus a vertical cut beside
   tall figures. Punches and dashed dividers from amendment 03 are deleted.
   Tencent Games: the head is the cover (ink block carrying the title).
   Chu Yu Hong: artwork through three slits. Orchestrator accepted the
   agent's five sizing changes (direct-head cover 216u, listing cover 96u
   and row 120u, page-height limits 2.2 / 2.5 screens, 456u head at 720,
   form-01 apertures at most 216u wide). Its own stated risk: the slot may
   read as "a tinted double rule with dots"; one fallback is specified.
   START HERE: brief the print engineer with D6 of the amendment (prototype
   on the Chu Yu Hong project page, `/projects`, the offline summary, plus
   one Tencent head frame; twelve `p04-` probe crops), build nothing else.
2. Print engineer (`portfolio-engineer-astra`) prototypes it on three pages
   (one project page, the listing, the offline summary) and takes the
   twelve probe crops.
3. **Spot check** with a fresh `portfolio-reviewer` on the probe crops only
   (about 5 minutes, about 65k tokens). Iterate 2-3 until it passes.
4. Roll out to all pages; stage engineer repaints anything the 3D tape must
   mirror; regenerate plates (`node docs/redesign-v4/spikes/make-plate.cjs`).
5. Full capture `node docs/redesign-v4/capture-v4.cjs round-3`, then a fresh
   reviewer scores it. Record in `reviews/` and `scores.md`.
6. When all seven are 9: remove unused packages (`@pmndrs/vanilla`,
   `postprocessing`, `three-mesh-bvh`, `client-only`), refresh `DESIGN.md`
   and `CLAUDE.md` for amendments 02-04, final lint/test/build, final
   Handoff to the owner.

## How to run things

- Dev server: `npm run dev` in the background; use `http://localhost:3000`
  (not 127.0.0.1: pages do not hydrate there).
- Captures need the real GPU: Playwright `chromium.launch({ channel:
  'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu',
  '--ignore-gpu-blocklist'] })`. Capture images are git-ignored.
- Confirm each agent's model from
  `~/.claude/projects/c--Users-alexx-Documents-portfolio3-0/<session>/subagents/*.jsonl`
  (`grep -o '"model":"[^"]*"' | sort | uniq -c`), not from its own claim.
  Reviewer must be `claude-gpt-6.1-sol`, Astra engineer `claude-gpt-6-astra`.
- Commit yourself after each agent reports; add only that agent's paths.
  `docs/agent-handoff.md` is hook-maintained; leave it unstaged.

## File ownership (one writer per area)

| Area | Agent |
|---|---|
| `components/feed/scene/**`, `app/v4-scene/**` | scene engineer (`portfolio-engineer`) |
| `components/feed/stage/**`, `components/feed/contract.ts`, `app/page.tsx` | stage engineer (`portfolio-engineer`) |
| `components/print/**`, `app/globals.css`, `app/layout.tsx`, document routes, `public/v4/**`, `spikes/make-plate.cjs` | print engineer (`portfolio-engineer-astra`) |
| `docs/redesign-v4/capture-v4*` | capture engineer (`portfolio-engineer`) |
| design documents | `portfolio-design` |
| scoring | fresh `portfolio-reviewer` each time |

`.sheet-edge` geometry in `components/print/print.css` is mirrored by the 3D
shader; nobody changes it without the scene engineer changing the shader.

## Lessons that save tokens and rounds

- Spot-check a risky change on crops before a full round (a full round is
  about 100k reviewer tokens and 40 minutes; a spot check is about 65k and 5).
- Engineers cost 300-400k tokens per pass. Give one bounded brief, name the
  exact sections to read, and tell them to open crops and a handful of
  frames, never every capture. Two agents died from reading too many images
  and one from emitting a whole document in one response: require
  incremental writes and "save each item before the next".
- Do not run a design pass and its build in the same breath when the design
  is unproven on pixels: prototype, spot check, then roll out.
- The reviewer reads the frozen rubric literally and varies between rounds.
  Audit its cap findings against the captures and record the audit, but
  never relabel a result.
- A permission denial stops that step; never work around it. Standing: node
  PID 15532 (a stalled early capture) is the owner's to end.
- Local production builds need `NEXT_PUBLIC_SITE_URL`; CI sets it.

## Known non-blocking faults

Print-in line cuts body text mid-glyph for one step; return stub holds focus
without a visible ring after a mouse click; six tabs report scrollWidth >
clientWidth with nothing visibly clipped; narrow (< 400 px) plate overflows
by 5 px; feed line crosses the carriage by a few pixels on the offline plate.
