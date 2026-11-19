# Redesign v4 — resume file for a new orchestrator session

Read this, AGENTS.md "Active task override — Redesign v4", and
`docs/redesign-v4/scores.md`. That is enough to continue; do not re-read the
whole history. Update this file at every round boundary and commit it.

## State (2026-11-19, amendment 04 prototyped, rollout in progress)

- Branch `redesign/v4`. Never push, deploy, touch
  `content/portfolio-approvals.json`, the 8A trees, or use Kimi.
- The new site ("FEED TABLE": a record desk that prints the page) is built.
  Map: `CLAUDE.md`. System: `DESIGN.md`. Spec history:
  `direction.md` + `direction-amendment-01..04.md`.
- Bar: `npm run lint`, `npm run test:unit` (179), and
  `NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me npm run build`. All passed
  at 3badaf9.
- Scores (min capped axis is the result; finish line is 9 on all seven):
  baseline 5 · round 1: 6 · round 2: 6, raw 9/9/8/9/9/8/8.
  Flow and interaction are at 9 capped. Round 3 is not scored yet.
- Amendment 04 ("the cut") is prototyped on three pages (3badaf9) and
  spot-checked twice on the same crops (`reviews/08`): check A failed 16 of
  16 under a brief that paraphrased the rubric more strictly than it is
  written; check B passed 16 of 16 under the rubric sentence verbatim with
  the references open. Both stand. The gate is treated as met under the
  rubric wording; the full round 3 arbitrates.

## What blocks 9 now

1. **H5 / axis 3 crop test.** Unsettled until round 3 (see above). If round
   3 trips H5 on a crop that contains a cut, the cut is insufficient: return
   to `portfolio-design` with check A's proposal (a subject-specific
   record-to-print device in every block boundary). Do not spend the
   two-row fallback; check A said larger holes would not change its view.
2. **H2** tripped in round 2 on the offline view; the round-3 offline
   composition cleared it in spot check 07. Not yet confirmed in a full round.
3. Raw 8s in round 2: UI uniqueness (interiors), aesthetics (project first
   screens, 1280x720 metadata, underused form cells), consistency (offline
   rows). Both spot checks also noted a large empty bed left of the sheet on
   direct project pages, and check B called the cut conspicuous ("whether it
   is too busy is a separate aesthetics question").

## Next steps, in order

1. DONE: amendment 04 written, prototyped (3badaf9), spot-checked (08).
2. IN PROGRESS (launched 2026-11-19): two engineers in parallel.
   Print (`portfolio-engineer-astra`): seven prototype defects (720 head
   overlap, fixed by a 480u head at 720; cut labels across the ink edge;
   empty slip under form 01; ROLE label baseline; END OF SHEET clearance;
   title word spacing; SUMMARY tab current state offline), rollout to the
   other five project pages, /about, /summary, /v4-print, D4 deletions,
   `spikes/probe-p04.cjs` extended to all pages (L6 and a collision check),
   plate regenerated. Stage (`portfolio-engineer`): home sheet under the lip
   (D3 last row), Tencent fall, twin and held head (D5). Neither runs the
   build; the orchestrator runs lint, tests and build once after both, then
   commits each agent's paths separately. If a new session finds these
   changes uncommitted in the tree, check them against this list, run the
   bar and the probe script, and commit or re-brief.
3. Full capture `node docs/redesign-v4/capture-v4.cjs round-3`. The capture
   script may still look for markup amendment 04 deleted (punch,
   `.form-perf`); if it fails, brief a capture engineer
   (`portfolio-engineer`) to repair it and to fold in L6.
4. Fresh `portfolio-reviewer` scores round 3. Record in `reviews/09` and
   `scores.md`. Quote the rubric in the brief; never paraphrase a test.
5. When all seven are 9: remove unused packages (`@pmndrs/vanilla`,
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
- Reviewer briefs quote the rubric and name the reference captures to
  open. A paraphrased test cost one spot check (08, check A).
- Two engineers in one tree must not both run `next build`; the
  orchestrator builds once after both report.
- A permission denial stops that step; never work around it. Standing: node
  PID 15532 (a stalled early capture) is the owner's to end.
- Local production builds need `NEXT_PUBLIC_SITE_URL`; CI sets it.

## Known non-blocking faults

Print-in line cuts body text mid-glyph for one step; return stub holds focus
without a visible ring after a mouse click; six tabs report scrollWidth >
clientWidth with nothing visibly clipped; narrow (< 400 px) plate overflows
by 5 px; feed line crosses the carriage by a few pixels on the offline plate.
