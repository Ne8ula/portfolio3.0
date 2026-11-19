# Redesign v4 — resume file for a new orchestrator session

Read this, AGENTS.md "Active task override — Redesign v4", and
`docs/redesign-v4/scores.md`. That is enough to continue; do not re-read the
whole history. Update this file at every round boundary and commit it.

## State (2026-11-19, owner direction 02: the printing idea is replaced)

- Branch `redesign/v4`. Never push, deploy, touch
  `content/portfolio-approvals.json`, the 8A trees, or use Kimi.
- **Read `owner-direction-02.md` first.** The owner looked at the amendment
  04 captures and replaced the printing idea. Subject: the record player and
  records. Source: Chongqing (bamboo, tea, a city fused with technology).
  A language-model object on the desk that answers questions about the
  projects. The shader moves toward Chinese ink painting. Light and dark
  themes. A looping title and author on the deck. Print bridge, hanging
  sheet and all paper hardware go. Desk, crate, record and deck keep their
  style. `direction.md` and amendments 01–04 are superseded where they
  conflict.
- `rubric.md` is revision 2 (05fe5a7), revised at the owner's request: an
  "Owner's sources" section, E11 (model object), E12 (looping title), L5,
  both themes required, the crop test limited to interface furniture, and
  new caps H8 (unrelated idiom or any paper hardware), H9 (one theme), H10
  (model object absent or dead). Scores from revision 1 are not comparable.
- The built site is still "FEED TABLE" (map: `CLAUDE.md`). Bar passed at
  3badaf9. Scores so far (revision 1): baseline 5, round 1: 6, round 2: 6.
- The owner asked to set the direction together. He chooses the concept
  before anything is built; do not start building on a concept he has not
  picked.

## Uncommitted work in the tree (do not build on it)

The amendment 04 rollout by the print engineer (`components/print/**`,
`app/about`, `app/projects`, `spikes/probe-p04.cjs`) and the stage engineer
(`components/feed/stage/**`, `spikes/probe-p04-stage.cjs`) is moot. It is
left uncommitted until the owner says discard or keep for the record. Do not
discard it without his word. Spot checks of the prototype: `reviews/08`.

## Next steps, in order

1. IN PROGRESS: `portfolio-design` writes `concepts-02.md`, three concept
   candidates under owner direction 02, at most 12,000 characters, for the
   owner to choose from.
2. Present the three to the owner with the design agent's recommendation and
   its questions. Wait for his choice.
3. `portfolio-design` writes the direction for the chosen concept
   (`direction-02.md`) and the new `DESIGN.md`. A fresh
   `portfolio-reviewer` attacks it against rubric revision 2 before building.
4. Owner decision needed before the model object is built: provider, key and
   cost. Answers come only from `catalog.ts` and `profile.ts`; a designed
   unavailable state is required.
5. Build with engineers on disjoint files; prototype risky parts (the ink
   shader, the model object, the project-page form) and spot-check them
   before rollout. The capture script needs E11, E12, L5 and both themes.
6. Each round: capture, fresh reviewer on rubric revision 2, record in
   `reviews/` and `scores.md`. Finish line: 9 on every axis.
7. At the finish: remove unused packages (`@pmndrs/vanilla`,
   `postprocessing`, `three-mesh-bvh`, `client-only`), refresh `DESIGN.md`
   and `CLAUDE.md`, final lint/test/build, final Handoff to the owner.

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
- Reviewer briefs quote the rubric and name the reference captures to
  open. A paraphrased test cost one spot check (08, check A).
- Two engineers in one tree must not both run `next build`; the
  orchestrator builds once after both report.
- The loop chased one rubric clause into paper hardware the owner did not
  recognise as his. Show him the concept and a few captures before a
  direction is built out, and trace every device to his stated sources.
- A permission denial stops that step; never work around it. Standing: node
  PID 15532 (a stalled early capture) is the owner's to end.
- Local production builds need `NEXT_PUBLIC_SITE_URL`; CI sets it.

## Known non-blocking faults

Print-in line cuts body text mid-glyph for one step; return stub holds focus
without a visible ring after a mouse click; six tabs report scrollWidth >
clientWidth with nothing visibly clipped; narrow (< 400 px) plate overflows
by 5 px; feed line crosses the carriage by a few pixels on the offline plate.
