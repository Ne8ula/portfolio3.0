# Redesign v4 — resume file for a new orchestrator session

Read this, AGENTS.md "Active task override — Redesign v4", and
`docs/redesign-v4/scores.md`. That is enough to continue; do not re-read the
whole history. Update this file at every round boundary and commit it.

## State (2026-11-20, the owner approved the direction and asked for the spike to be improved first; round 3 design pass running)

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
- **Read `owner-direction-03.md` next, all of it.** The owner tried the
  spike live: "I really like this camera view flow ... I do approve of the
  direction but please improve the spike first." The direction (Needle
  Drop, cuts between composed shots) is approved. The look and feel are
  not; do not build past the spike without his word. He asked for: more
  effects and particles in the transitions; the name not covering the
  table or the screen; a livelier header, more interface elements, new
  fonts, English and Chinese fused; Chinese characters partly behind a
  silk screen; the screen as a wall-to-wall bamboo glass wall; a weather
  cycle (drawn rain, transparent drifting fog) with an automatic awning.
  His six references and video frames are in `refs/owner/d03-*`.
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
2c. DONE (9ff2929): `direction-02.md` is complete, sections 1 to 10,
   14,980 characters, by `portfolio-design` (Fable 5.2, confirmed from the
   session logs) over three runs. Nothing in it is approved. Its poses,
   durations, hit areas and the jade disc's slot are hand-computed and not
   checked against a render. Section 9 names new API: `setShot`,
   `setBand`, `info().shot/busy/stylusR`, `anchors().objects.stylus`.
2d. IN PROGRESS: the motion spike on `/v4-scene?look=ink`, `songofmaka`
   only, in two rounds.
   Round 1 DONE (scene 64adf2c + 2c2d4e6, stage b5d65c6 + 2631f23; models
   confirmed from the logs; lint and build pass): the tea-table desk, nine
   shots cut instantly (`?shot=`, `?band=`, `?labels=0`), bands and the
   arm as cursor, glow mask; the disc-menu state machine, the DOM lettering
   and `SpikeStage`, shown alone on `/v4-lettering`. Evidence:
   `captures/d02-motion-r1/` and `captures/d02-lettering-r1/`, each with
   `checks.json`; re-run with `spikes/capture-d02-motion.cjs` and
   `spikes/capture-d02-lettering.cjs`.
   Measured fails kept as fails: line taper at free ends not built;
   "largest lit thing" on MAIN and CRATE (the glass is larger than the
   deck); text rects not 99% field before the wash; the jade disc is not
   built. Seen by the orchestrator in the frames: sleeve covers blurred in
   T1, stair-stepped shadow edges in T3 and DECK, lead-in and run-out
   rings the same jade as the lit band.
   Round 2 DONE (97b3f37; Fable 5.2 confirmed; lint, build and 179 unit
   tests pass): the §4 iris, whip and wash, every transition with skip
   and reduced motion, `SpikeStage` mounted over the scene, the scene
   leading one clock. Evidence: `captures/d02-motion-r2/` (nine stills,
   five strips, `checks.json`). One measured fail kept: the whip holds
   the disc 382 to 442u from centre against a 200u rule the two poses
   make impossible. Not built: the jade disc (Ask is an iris to its shot),
   line taper, own shots for 贰 肆 伍; T1's blurred covers and the
   stair-stepped shadow edge are not fixed; the light theme is untuned.
   Spot check DONE (`reviews/09-motion-spike-spot-check.md`, GPT-6.1 Sol
   confirmed, not a scoring round): the owner's rejected description no
   longer fits; provisional 7, 8, 7, 7 on axes 1, 4, 6, 7. Top findings:
   the wash reads as damage to the objects it crosses; four of five
   changes use the same iris and read as a generic page transition; the
   navigation collides with the arm in DECK and ASK; the glass outweighs
   the player on MAIN.
   Owner verdict DONE (`owner-direction-03.md`): direction approved,
   improve the spike first.
   Round 3 IN PROGRESS. Spec: `direction-02-amendment-01.md` (deecd94,
   Fable 5.2 confirmed, sections A1 to A9, unapproved). The owner then
   answered five questions (`owner-direction-03.md`, last section): the
   weather cycles on its own with one hold control; the rain is NOT
   red-orange; only the confirmed Chinese set ships; Adobe Fonts count as
   well as open-licence faces (an Adobe face needs his kit ID); both the
   name block and the top navigation line are boring, the navigation most.
   Design correction DONE (c0a432b, Fable 5.2 confirmed): rain has its own
   pale jade token; a top line per header variant; faces per variant
   (a Bricolage Grotesque + Noto Serif SC thin, b Instrument Serif + ZCOOL
   XiaoWei, c Archivo wide + Ma Shan Zheng; all in Next's Google list);
   transition marks 6u or more, 256 live, a Reach floor per change.
   Scene 3a DONE (ee2d71a, Fable 5.2 confirmed, about 400k tokens; lint,
   tsc, build, 179 tests pass): wall, ribbed panel, leaf layers, spine,
   rail at rest; MAIN, CRATE, DECK, ASK, T1, T3 re-posed; wash and iris
   deleted, plain camera travel; `anchors().silk` and `.zones`; evidence
   `captures/d02-motion-r3a/`. Fails kept (A8 tests 1, 2, 5, 6): MAIN
   holds Z2 (floor, from y 940) but Z1 has the crate and sleeve tops in
   it from y 356; the base line is outside y 540 to 680; the sleeve
   covers are brighter than the platter; T1 shows the record as a sliver;
   the lantern is hidden in overhead shots and pops during travel; the
   counterweight rises above y 100 on a band; leaf blur over 22u outside
   MAIN. Orchestrator's view of the frames: the wall is far better than
   the blade but reads as a flat green wall with a spotlight and a few
   faint leaves, short of the owner's reference 2.
   Stage DONE (c7222d4, GPT-6 Astra confirmed; lint, tsc, 179 tests
   pass): `?head=a|b|c` with a top line and faces each, fusion, the
   behind-silk treatment, track readout, meta strip, legend, weather tag;
   all 15 confirmed characters present in each Chinese face. Evidence
   `captures/d02-lettering-r3/`. Fails kept: variant c at 1920 wide (the
   navigation overprints the name; A8 test 14); two fusion ratios outside
   A4(c). Variants b and c were not captured on the real scene.
   Scene 3b DONE (a6fde56, Fable 5.2 confirmed, about 440k tokens; lint,
   tsc, 179 tests pass): a device per change (`light`, `riffle`,
   `flight`, `sweep`, `drop`, `slip`, `leaf`, Back reversed),
   `marks.ts` and `devices.ts`, `?fx=0`, `burst?` on the contract;
   the wall now carries about 70 small sprigs on stalks; DECK and ASK
   re-posed so the arm clears y 100 on every band; the lantern swings
   aside for overhead shots. Evidence `captures/d02-motion-r3b/` (open
   `sheet-mids.png`). Fails kept: Arrive's reach 11.3% against 12%; DECK
   disc 572u against 630; sleeves brighter than the platter; the jade
   model disc for Ask does not exist; Arm cursor's sweep reads weakly.
   For the stage, not yet done: call `arrive()` as soon as `ready`
   fires; call `burst` at the 渝 stamp; fix variant c at 1920.
   Running now: `portfolio-engineer` on scene 3c at the owner's word
   ("continue with the weather pass when transitions finish"): A5 whole
   (cycle, fog, rain in the new `rain` token, ripples, the awning),
   `setWeather`, the `weather` event, `setHead` with 熊浩辰 on the wall
   for variant c. Evidence to `captures/d02-motion-r3c/`; it runs the
   build.
   Then: a small stage tidy on Astra (the three items above); fresh
   reviewer spot check against the owner's references; show the owner
   with A9's questions. Tokens so far this round: design about 300k,
   scene 3a 400k, 3b 440k; 3c estimated 350 to 400k.
   Spec points for `portfolio-design` to rule on when the full direction
   is written (step 3): the 1776u block does not fit 4:3 (text edges are
   clamped to the viewport for now); §6 says all text is inside the shot's
   rect but places the chrome and the way back outside it; "largest lit
   thing" contradicts "lit glass 7% or more" on MAIN and CRATE; "nothing
   clipped" cannot hold on the overhead shots; the whip's 200u rule
   cannot hold between CRATE and DECK as posed; the block centred at V21
   moves the chrome inward, against axis 7's "the chrome keeps its V16
   margins"; a press during Arrive or the arm cursor lands it and then
   plays its own change (the engineer's reading of "skip").
3. Owner approves, redirects or rejects. If approved: `portfolio-design`
   writes the full direction (`direction-02.md`: project page as liner
   notes, chrome, model object behaviour, recruiter version, placeholders)
   and the new `DESIGN.md`; a fresh `portfolio-reviewer` attacks it against
   rubric 2.3 before building.
4. Owner inputs still needed: an OpenAI key as an environment variable;
   canonical values for five resume disagreements (attendee counts, ARPDAU
   wording, studio status, "building" or "shipped", Tencent title), which
   the model's source leaves out until he settles them; the information for
   the new records. From the spec (`direction-02.md` §7, §10): the draft
   ready questions; the five track names (working labels); whether the
   resume's education lines may be shown publicly; a spending cap for the
   model; the 768 px phone breakpoint; which English label stands beside
   each Chinese item (`CHONGQING` beside 渝 could read as a location
   claim next to the profile's "based in New York City").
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
| `components/feed/stage/**`, `components/feed/contract.ts`, `app/page.tsx` | stage engineer (`portfolio-engineer-astra` for the motion spike) |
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
- A design agent asked to hand-compute camera poses spent 123k output
  tokens on one section; told "decide, write, move on, list what is
  unchecked" it wrote seven sections in 72k. Two sessions died on the Fable
  usage limit: commit each saved section or file as it lands.
- A permission denial stops that step; never work around it. Standing: node
  PID 15532 (a stalled early capture) is the owner's to end.
- Local production builds need `NEXT_PUBLIC_SITE_URL`; CI sets it.

## Known non-blocking faults

Print-in line cuts body text mid-glyph for one step; return stub holds focus
without a visible ring after a mouse click; six tabs report scrollWidth >
clientWidth with nothing visibly clipped; narrow (< 400 px) plate overflows
by 5 px; feed line crosses the carriage by a few pixels on the offline plate.
