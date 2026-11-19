# Redesign v4 — resume file for a new orchestrator session

Read this, AGENTS.md "Active task override — Redesign v4", and
`docs/redesign-v4/scores.md`. That is enough to continue; do not re-read the
whole history. Update this file at every round boundary and commit it.

## State (2026-11-19, owner direction 02; visual spike in progress)

- Branch `redesign/v4`. Never push, deploy, touch
  `content/portfolio-approvals.json`, the 8A trees, or use Kimi.
- **Read `owner-direction-02.md` first, all of it.** The owner replaced the
  printing idea and has answered every question in session; that file
  quotes him. In short: the record player and records are the subject;
  Chongqing (bamboo only as leaf shadow on frosted jade glass, tea); flat
  ink objects with glass and glow in a few lit parts; opens dark, dim and
  cinematic with warm light; one red-orange accent; a simple pendant
  lantern; teapot and teacup with steam; empty field; a model object on the
  desk using the GPT API, writing freely from the catalogue, profile and
  his resumes; ready questions first; looping title and "Alex Xiong";
  three placeholder records; a confirmed Chinese text set.
- **Nothing is approved.** The owner approves after seeing captures.
  Working concept: A "Side A" in `concepts-02.md`. He asked to set the
  direction together; do not build past the spike without his word.
- `rubric.md` is revision 2.3. Scores from revision 1 (baseline 5, round 1:
  6, round 2: 6) are not comparable.
- The built site is still "FEED TABLE" with the three-page prototype of the
  cut (3badaf9). The amendment 04 rollout was discarded at the owner's
  word. Bar passed at 3badaf9.
- Local only, not in Git: `refs/owner/` holds his eight reference images
  and the three resume transcriptions (contact line left out).

## Next steps, in order

1. DONE: the visual spike is built as a switchable look, off by default
   (`/v4-scene?look=ink`, `&theme=light`, `&record=1`), from
   `direction-02-spike.md`. Frames F0–F6 and `checks.json` are in
   `captures/d02-spike/`; re-run with `spikes/capture-d02-spike.cjs`. Bar
   passes. Known weak points: little warm light, the model screen is larger
   on screen than the deck, bamboo shadow barely reads, tea set small,
   shaky line on long edges, glow halos look like soft rectangles.
2. DONE: the owner saw the frames and did not approve. He agreed with the
   weak points, wants the desk redesigned (more modern, creative), 熊浩辰
   in place of 山城, and said the main issue is the interaction flow: it
   should be immersive like the Persona games and Metaphor, not "the vinyl
   goes in the player and a scroll appears". The frozen-camera rule is
   lifted. See the last sections of `owner-direction-02.md`.
2b. DONE: the owner chose Needle Drop (concept 1 in `concepts-03-flow.md`)
   "with aesthetic and innovative transitions and animations", the model
   split into pressed and improvised answers (improvised always labelled),
   one-sheet project pages under a still of the desk on phones, 壹–伍 for
   tracks, and ready questions he approves from a draft.
2c. STOPPED PART-WAY (billing): `portfolio-design` was writing
   `direction-02.md`, the build spec for Needle Drop, and died after sections
   1 (corrections to the first spike) and 2 (the desk) with "Credit balance
   is too low" when the owner switched Fable to an API key. The partial file
   is committed. Relaunch the design agent to finish sections 3 to 10 from
   the existing text (keep 1 and 2 unless they conflict); the original brief
   asked for: shot list, transitions, the disc as menu, lettering, the model
   disc with DRAFT ready questions, sleeve back and phones, the motion spike
   scope, open points; at most 15,000 characters. Tell the owner the
   estimated cost before launching any Fable agent; he pays per token now.
2d. NEXT: engineer(s) build the motion spike on `/v4-scene?look=ink`; the
   owner tries it live and approves or redirects before the full build.
3. Owner approves, redirects or rejects. If approved: `portfolio-design`
   writes the full direction (`direction-02.md`: project page as liner
   notes, chrome, model object behaviour, recruiter version, placeholders)
   and the new `DESIGN.md`; a fresh `portfolio-reviewer` attacks it against
   rubric 2.3 before building.
4. Owner inputs still needed: an OpenAI key as an environment variable;
   canonical values for five resume disagreements (attendee counts, ARPDAU
   wording, studio status, "building" or "shipped", Tencent title), which
   the model's source leaves out until he settles them; the information for
   the new records.
5. Build with engineers on disjoint files; prototype and show the owner the
   risky parts before rollout. The capture script needs E11, E12, L5 and
   both themes.
6. Each round: capture, fresh reviewer on rubric 2.3 (quote the rubric,
   never paraphrase), record in `reviews/` and `scores.md`. Finish line: 9
   on every axis.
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
- `npm run test:unit` fails to load ("reading 'config'") from a shell whose
  working directory has a lower-case drive letter; run it from `C:`.
- A permission denial stops that step; never work around it. Standing: node
  PID 15532 (a stalled early capture) is the owner's to end.
- Local production builds need `NEXT_PUBLIC_SITE_URL`; CI sets it.

## Known non-blocking faults

Print-in line cuts body text mid-glyph for one step; return stub holds focus
without a visible ring after a mouse click; six tabs report scrollWidth >
clientWidth with nothing visibly clipped; narrow (< 400 px) plate overflows
by 5 px; feed line crosses the carriage by a few pixels on the offline plate.
