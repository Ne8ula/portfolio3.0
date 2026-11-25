# Redesign v4 — resume file for a new orchestrator session

Read this, `owner-direction-13.md`, AGENTS.md "Active task override —
Redesign v4" and CLAUDE.md. That is enough to continue. Update the
"Run C" section at every step and commit it. The prompt that starts the
run is `NEXT-PROMPT.md`.

## This branch (owner direction 14, 2026-11-24)

Work continues on **`redesign/v5-jazz-bar`**, cut from `redesign/v4` at
5794672 by the owner's order (`owner-direction-14.md`, his words and
answers). Where a stored profile or an older document says
`redesign/v4`, read this branch. `redesign/v4` is the untouched archive:
never commit to it.

- **What left this branch (nothing erased; all of it is on
  `redesign/v4`):** the cockpit's and the print concept's documents
  (directions 01 to 03 and their amendments, his directions 02 to 06 and
  "final", rubric 2.3, reviews 01 to 24, briefs before r26), the phase
  documents, `docs/baselines/`, the root screenshots, the logs and the
  loose folders (f0d2808); the earlier sites' code, the specimen routes
  and the phase runner (96250ec: 68 files; `components/print/` gone, its
  covers painter now `components/feed/scene/covers.ts`; `/v4-scene` is
  canvas only). 276 files are tracked, down from about 1,040. DESIGN.md
  (3a79710) and CLAUDE.md are rewritten to this branch.
  This file's own history before Run C (rounds 0 to 13, Run B) is in
  `RESUME.md` on `redesign/v4`.
- **Where a kept document names a file that is not here** (`rubric.md`
  names `rubric-2.3.md` and `owner-direction-02.md`, `-06.md`;
  `scores.md` names reviews before 25; the fact files name the phase
  plan): it is on `redesign/v4`, and nothing here needs it.
- **Kept on purpose:** `content/portfolio-approvals.json` and
  `scripts/record-approvals.ts` (the owner's alone);
  `docs/content-inventory.md` and `docs/responsive-system.md` (cited by
  the fact files and the approvals script; only section 9 of the second,
  his approval workflow, rules anything here: **do not read the rest**);
  `scores.md` whole; `rubric.md` unedited.
- **Local captures (not tracked):** in place are `captures/round-12`
  (read by the field-energy and `--b6` comparisons), `round-13`,
  `baseline` (read by the L4 pairs), `b5-scene`, `b5-stage-run7`,
  `b6-scene`, `b7-scene`, `b7-jade`, `r8-scene` (the plates' numbers)
  and `refs/owner/`. The other 167 capture folders and the other
  reference pictures were MOVED, not deleted, to
  `C:\Users\alexx\Documents\portfolio3.0-archive\redesign-v4\`. If a
  script reports a folder missing, move that one folder back.
- **Still describing the cockpit, not rewritten (the owner's policy
  file):** the body of AGENTS.md below its Redesign v4 override. Only
  the override applies to this task.

## Run C: direction 13 (START HERE; written 2026-11-24)

The owner tested the live site and gave a new direction; the conversation
that took it grew too large, so a new one builds it. This section is all
a new orchestrator needs with `owner-direction-13.md`, AGENTS.md "Active
task override — Redesign v4" and CLAUDE.md. The prompt that starts the
run is `NEXT-PROMPT.md`.

**Where things stand (branch `redesign/v5-jazz-bar`, nothing pushed; the
commits named below are shared with `redesign/v4`):**

- **Round 13 is the last scored round** (ded87e7, `reviews/27-round-13.md`):
  raw 8, 10, 9, 8, 9, 7, 8; capped 6, 10, 9, 8, 9, 6, 6 under H2. No axis
  improved on round 12: **the count of rounds without improvement is 1 of
  6.** The next scored round is ROUND 14, review file
  `reviews/29-round-14.md` (28 is kept for the jade probe).
- **Owner direction 13** (`owner-direction-13.md`; a43e95c, answers
  d352f45): ten points, twelve answered questions, seven pictures in
  `refs/owner/d13-1` to `d13-7` (local only), and "the website currently
  runs laggy ... ensure it optimize it". His words win over every
  amendment. No scored round is taken until his ten points are built.
- **What direction 13 overtakes:** amendment 08 section 3 (mist behind
  the contact card) and section 5 (the stems' leaves) are void; the three
  real bamboo stems, the lantern's ribs, the name block, the tea view as
  built (04 sections 3, 4, 6; 06; 07 sections 2, 3), the panda as built,
  the contact card as built, and every rule that does not draw a
  neighbour the frame would cut. What stands of amendment 08 unless
  amendment 09 says otherwise: section 1 the jade bake-off, section 2
  the light theme, section 4 the sheet's leaf turn.
- **The about text:** he answered 4B: draft B, "and an agent may type
  exactly that into the file". That is the ONE exception to "no agent
  edits the fact files": `PROFILE.about` in `lib/portfolio/profile.ts`,
  the three strings in `briefs/r26-stage-about-text-and-speed-astra.md`,
  nothing else. TYPED (step C1). The approvals no longer
  match: those unit tests stay failing until HE re-records (no agent
  touches `content/portfolio-approvals.json` or
  `scripts/record-approvals.ts`); tell him the command.
- **Stage, round 13's direct fixes DONE (82c4a4f; `claude-gpt-6-astra`
  confirmed):** the cap gate (`--only=GATE`, 90 views pass), the recruiter
  plate's edges, dark panels at night on `/summary`, a scroll thumb.
- **Scene run 8 DONE (7b0ff25; `claude-fable-5-2` confirmed; lint, tsc,
  unit 237 of 237 on the orchestrator's runs):**
  - Shader headroom: the print fragment from 9,919 to 2,686 compiled
    slots by night; **ready in a fresh profile from 50 to 93 s down to
    3.4 to 3.7 s by night, 1.7 to 1.9 s by day** on this machine (RTX
    5080); the bamboo is its own pass; programs link off the first
    frame (the page answers input meanwhile; `ready` comes one frame
    later than before). `--b6 --only=link` tests it. The r26 scene
    brief's "50 s" is this run's "before": its targets stand.
  - Plates: 14 of 14 pass a foot and side test in `make-plate.cjs`.
  - The jade switch: `/v4-scene?jade=0|a|b|c`, `--b7 --only=jade` into
    `captures/b7-jade/src-<letter>/`; **`a`, `b`, `c` are placeholders**,
    filled by editing only `JADE_CANDIDATES` in
    `components/feed/scene/jade.ts` (the site only ever builds `0`).
  - The cream oval alone in CRATE is gone (the r26 scene brief's item 5
    is done; the brief says so).
  - Frame time was NOT measured or worked on in this run: the owner's
    "laggy" is still open and is item 1 of the r26 scene brief.

**Steps (mark each DONE with its commit as it lands):**

- **C0. DONE 2026-11-24 (the orchestrator's part), with the owner's dev
  server up:** `npx tsc --noEmit` exit 0; `capture-v4.cjs gate
  --only=GATE` PASS at 90 views (plate edges 18 of 18, maximum 0/255);
  `/`, `/?view=crate`, `/?record=songofmaka`, `/projects`, `/summary`
  opened in one capture at V16 by night: all five render, no page or
  console error, ready on `/` 4.1 s in that fresh profile. Seen there
  and kept: on `/summary` the plate shows a dark disc lying over the
  front sleeve's cover (the scene's or the plate's; the scene brief
  re-makes the plates). The rest of the proof is the r26 scene brief's
  item 0 and both engineers' suites: their baselines are scene `--b6`
  76 PASS, 10 FAIL; scene `--b5` 102 PASS, 5 FAIL; the road on `/` 14
  PASS; stage `--b5` 4 FAIL (below). A NEW fail is suspected of the
  cleanup first; 96250ec reverts alone.
- **C1. LAUNCHED 2026-11-24.** Three agents in one message, disjoint files:
  `portfolio-design` on `briefs/r26-design-amendment-09.md` (writes
  `direction-04-amendment-09.md`); `portfolio-engineer-astra` on
  `briefs/r26-stage-about-text-and-speed-astra.md` (draft B, the about
  snapshot, `capture-v4/speed.cjs` as `--only=SPEED`, stale checks);
  `portfolio-engineer` on `briefs/r26-scene-speed-and-plain-points.md`
  (speed; nothing removed in any view; the three real stems out; the
  lantern's ribs out; plates; `--b5`, `--b6`).
  - Design DONE (6a344f2; `claude-fable-5-2` confirmed from the session
    log; lint, tsc clean, unit 159 of 159 on the orchestrator's run):
    `direction-04-amendment-09.md`, 133 lines, nothing rendered. The
    name block's line is A, `Hi! Welcome to my project player.` (B `Hi!
    Welcome to my portfolio.`; C `Hi! Glad you dropped in. The record's
    on.`): his to change by one string. Said openly in it: review 27's
    "differentiated controls" as six forms is lost to his "way too
    messy"; rubric axis 4's "arrives on mist" conflicts with his point
    6, so the round-14 briefs quote his points 6 and 7 and answers 8A
    and 9A beside that anchor. Most at risk: the tea's nested bands
    (may read as a target), the panda by night (may read as a skull),
    the focus pass, the lighter water against plates that end in `bed`.
  - Stage r26 DONE IN PART (9ae144f; `claude-gpt-6-astra` confirmed;
    lint, tsc clean, unit 159 of 159): `--only=SPEED`
    (`capture-v4/speed.cjs`) and the two stale checks (chrome suite 25
    of 25). **Draft B NOT typed by it:** it declined because its stored
    profile says never to edit the fact files (not a permission
    denial). ASSUMPTION taken: the owner's "an agent may type exactly
    that" names no one agent, so a second engineer was asked once,
    told plainly of the refusal.
  - **Draft B TYPED** (the commit after 9ae144f; a fresh
    `portfolio-engineer`, `claude-fable-5-2` confirmed; the
    orchestrator's own runtime compare: exact; only the `about` array
    changed). `/about` now fits (type 20, fit pass). Unit 156 of 159,
    three kept fails: `content-approval.test.ts` "hash matching the
    CURRENT content" (HIS to clear: `npx tsx
    scripts/record-approvals.ts`); `profile.test.ts` "the four
    owner-approved about paragraphs" (hard-codes the old text) and
    `about-tea.test.ts` "keeps the present over-budget text as a
    failing fit" (its premise is gone): both the stage lane's, to be
    put in its next relaunch. `/summary` reads `PROFILE.summary`, not
    `about`: draft B will not show there.
  - **SPEED, the first numbers** (1920x1080, night, RTX 5080, the scene
    engineer mid-run): ready fresh 3,676 ms, warm 900 ms. 95th
    percentile of frame intervals: MAIN idle 33.3, MAIN rain 33.3,
    SLEEVE 33.3, TEA 16.8, ASK 33.4, CONTACT 16.8 ms fresh (warm: MAIN
    idle and ASK at a 33 ms median, 50 ms 95th); 48 to 88 frames over
    33 ms in 10 s in the four missing views. Nothing drawn while still
    under reduced motion. Budget: 16.7 ms and 3,000 ms.
  - **Scene r26 = scene run 9 DONE (8fac2b4; `claude-fable-5-2`
    confirmed; lint, tsc clean; unit 165 of 166).** The cleanup's pixel
    proof: 0 px differ on the eight headroom frames, `--b6` and the
    road as run 8, no new fail: **step C0 is closed.** Frame time (the
    engineer's own measure, GPU made to finish each frame, V16, night;
    median / 95th percentile ms, before to after): MAIN idle 24.9/40.2
    to 6.0/8.8; MAIN rain 27.0/31.8 to 8.8/13.1; CRATE 20.0/21.1 to
    5.1/8.8; sleeve 23.7/26.2 to 5.8/8.4; tea 10.4/27.1 to 7.6/10.3;
    ASK 54.9/68.4 to 9.2/14.5; contact 33.4/57.0 to 3.4/7.2; frame
    intervals 16.7/16.8 in all seven (MAIN was 33.3). The bamboo pass
    was 16.4 ms of a 20 ms frame. Nothing hidden in any view; the
    stems not built; the ribs out; 14 of 14 plates (the dark disc on
    `/summary` was an emptied sleeve's window: gone). **Kept:** ready
    on a first visit 3,579 and 3,683 ms (budget 3,000): the print
    program's link, about 2.7 s. The orchestrator's `--only=SPEED`
    after this run was refused by its guard (the stage's capture was
    live): one take, ready fresh 3,467 ms.
- **C2. RUNNING.** Briefs (a90ba69): `briefs/r27-scene-direction-13.md`
  and `briefs/r27-stage-direction-13-astra.md`, from amendment 09's
  "Order" with his sentences quoted. One writer per set of files;
  relaunch each until its items are done. SPEED before and after each
  scene run, numbers kept here.
  - **Scene r27 run 1 = scene run 10 DONE IN PART (32f504c;
    `claude-fable-5-2` confirmed; lint, tsc clean; unit 165 of 166):**
    contract additions `frames()`, `objects()` and the `inert` event
    (the tea's setter, `coverBox`, `startSleeve`, the figure's marks
    and the water's counts are named in PROGRESS note 8, not answered);
    0 draws at rest in the tea view and CONTACT; the print fragment
    2,694 to 2,614 slots by night (aim 2,300); the awning kept in a
    view. **Kept:** ready fresh 3,678, 3,679, 3,639 ms; amendment 09
    section 7 (c) fails in 9 of 18 frames and no truck inside its 80u
    cures one; moves with intervals over 33 ms (MAIN to CRATE 1, CRATE
    to sleeve 1, a record change 2, MAIN to ASK 3, ASK to MAIN 1, MAIN
    to CONTACT 1); items 2 to 10 not begun. SPEED after this run (the
    engineer's, flagged by a hand-off hook at its end): all seven views
    16.7 / 16.8 ms.
  - **Scene r27 run 2 = scene run 11 DONE IN PART (58db657;
    `claude-fable-5-2` confirmed; lint, tsc clean; unit 164 of 166, the
    second fail the stage's contact test in work):** amendment 09
    section 1, the water (lighter, jade, the table's whole mirror,
    level gaps, the lantern's column; the waterline's step 1.14 to
    1.22:1, it was 1.57 to 2.15; the water's mean 2.09 times round
    13's), all but the rings; section 2's scene half (the cup empty at
    rest, the pour, three panes, the sip, the tide line, wisps), the
    contract's `setTeaLayer`, `tea()`, `fieldRadius` answering; the
    awning out of the tea view; the fragment 2,490 slots by night; 14
    of 14 plates. **Kept:** W over 0.85 in three columns; the column's
    runs taller and wider than ruled; no rings; the tea's bands built
    to the ratio, not the ruled tones; no 7 degree tilt; fewer wisps;
    the side-cut ruling not built; `--b5`, `--b6` not run and their
    water and tea lines stale; the arrive plate's last rows end in
    `bed` while the live water does not.
  - **SPEED by the orchestrator after scene run 11** (V16, night; the
    GPU quiet until the last seconds, when the stage's own capture
    flagged the run): cold first visit 3,175, 3,159, 3,209 ms (budget
    3,000); every view 16.70 / 16.80 ms; 0 draws at rest in the tea
    view and CONTACT; intervals over 33 ms: the tea view 1, ASK 1 at
    rest; moves: CRATE to sleeve 1, a record change 2, MAIN to tea 1,
    MAIN to ASK 5, MAIN to CONTACT 1, the other four 0.
  - **Scene r27 run 3 = scene run 12 DONE IN PART (6ec0d4e;
    `claude-fable-5-2` confirmed; lint, tsc clean):** `coverBox`,
    `discBox`, `startSleeve` and `scene/cover-box.ts` (corners within
    0.022 px); the focus pass behind the contact object (three small
    programs, the gourd keeps 0.98 of its edges, CONTACT still at
    ready); stalls cured in four moves. **Kept:** MAIN to ASK 3 to 4
    intervals over 33 ms (with the panda's rebuild); the wall 0.51 /
    0.41 with the pass on (0.35 asked) and the player and pole stay
    sharp, so the room hardly reads out of focus; the disc's tone
    changes at the handover; the side-cut cures not built.
  - **SPEED by the orchestrator after scene run 12:** cold first visit
    2,747, 2,790, 2,787 ms: UNDER 3,000 for the first time. The rest
    of the run was cut off by the stage's capture (no view or move
    lines).
  - **Scene r27 run 4 = scene run 13 DONE IN PART (1e6c55a;
    `claude-fable-5-2` confirmed; lint, tsc clean; unit 168 of 169):**
    amendment 09 section 3, the panda as ten brush marks of 2,520
    particles (16,840 before), laid from the gourd, idle, hover,
    answer, close; night jade, day ink; the fragment 2,399 slots by
    night. **Kept:** the dev server failed to build twice during the
    run (one minute; two to three), the engineer's saves out of order;
    `card.ts`'s face, a blur that is seen, the side-cut cures not
    built; the 320 px reading is the builder's; one of its own tests
    changed (by-day ink share, interior pixels only: 89.7% before);
    `--b6`'s figure lines stale.
  - **SPEED by the orchestrator after scene run 13, a full clean run
    (V16, night):** cold first visit 2,885, 2,559, 2,586 ms: PASS. All
    seven views 16.70 / 16.80 ms with none over 33 ms: PASS. The tea
    view and CONTACT 0 draws at rest; reduced motion 0 draws in every
    view: PASS. Moves: six of nine PASS; **FAIL: CRATE to sleeve 1
    interval over 33 ms (1 long task), a record change 1, MAIN to
    CONTACT 2 (1 long task).** ASK reaches its target at 2,585 ms on
    the stage's road (2,300 ruled).
  - **Scene r27 run 5 = scene run 14 DONE IN PART (07d6342;
    `claude-fable-5-2` confirmed; lint, tsc clean; unit 168 of 169):**
    the blur seen (sharp is an ellipse about the gourd; the wall 0.194
    and the player 0.284 by night); 14 short culms in 4 groves and the
    bamboo printed once; rain 41 to 57 streaks and 7 to 12 rings; the
    lantern without a line (core over limb 2.29); `card.ts`'s new
    face; `info()` no longer reads the frame back; `dealToList` typed,
    no motion; the fragment 2,356 slots by night, 1,282 by day; 14 of
    14 plates. **Kept:** the dev server failed to build once (four
    minutes); by day the wall keeps 0.652 with the pass on; the
    lantern's script numbers (0.173 against 0.15; steps 1.158:1); the
    deal's motion, the two stalls, the rings, the side-cut cures not
    built; `--b5`, `--b6` not run.
  - **Scene r28 run 1 = scene run 15 DONE IN PART (fb3c770;
    `claude-fable-5-2` confirmed; lint, tsc clean; unit 168 of 169; the
    dev server did not break):** amendment 10 sections 1 to 4, the
    scene's half: one mesh from slot to rest (2,145 triangles), a
    72k shell, sunk label, five keys 36k proud that rise on landing,
    pips, the slider; `cartridge()`, `setCartridgeKey()`, the
    `cartridge` event and the `cartLabel`, `cartKey1..5`, `cartSlider`,
    `cartEject` anchors answer (the shell keeps the name `card`); the
    stage switches by calling `setContact(true)` without its card box.
    The fragment unchanged (2,356 / 1,282). **Kept:** by night the
    paper faces are flat tokens (lit they stood at 2.52:1); the lean
    is a shift lens, so the shell's top edge shows 3 to 4u; the
    outline 1.6:1 at 23 of 178 points by night; the plates and
    `cartridge-box.ts` not begun. **The orchestrator's eye: it still
    reads close to flat against his "much stronger".**
  - **PROBE DONE (`reviews/28b-probe-cartridge.md`, 390412a;
    `claude-gpt-6.1-sol` confirmed; not a scored round):** against his
    "much stronger" a cold reader says "Somewhat"; against "the same
    shader as the other objects", "Not convincingly throughout" (a
    flat upper panel, minimal sidewall, "the unwavering frontal
    alignment", no convincing light on the casing, no grounded
    shadow). **Owner direction 15 is NOT met at fb3c770.**
  - **Amendment 11 IN (083cff0; `direction-04-amendment-11.md`, 58
    lines; `claude-fable-5-2` confirmed; nothing rendered):** the
    object stands on the table leaned against the player's plinth,
    turned 20 degrees and leaned back 26; a 96k shell, keys 44k proud,
    a 40k press; the lantern's shadow on the table; by night the shell
    in the table body's lacquer; words placed by one `matrix3d` per
    face from four corner points (added to the contract; old names
    kept). Most at risk: lantern light on a face that also faces the
    lens (its ladder never returns to a square face).
  - **Scene run 16 DONE IN PART (368e312; `claude-fable-5-2`
    confirmed; lint, tsc clean; unit 170 of 171):** the jade's three
    candidates behind `?jade=a|b|c` with the four sets in
    `captures/b7-jade/src-*`; `dealToList` built (0.000 px, 702 to 716
    ms); the record's form at the projects handover (the body's step
    63/255 to 0). **Kept:** the dev server broke once (40 s); the deal
    is the plainest form; the handover's label does not match; the
    rings, the side-cut cures and the day kettle and cup not begun.
  - **STEP C3 PROBE DONE (`reviews/28-probe-jade.md`;
    `claude-gpt-6.1-sol` confirmed; not a scored round):** key P=0,
    Q=c, R=b, S=a, read after the answer. Ranked R, S, P, Q: **`b`
    "Stone" is kept**; the present build was third. All four were
    named painted somewhere (b in its day disc), so the jade stays a
    kept fail, not relabelled. **Owed by the scene:** make `b` the
    build (the day disc's groove field not one flat green; the
    gourd's vein softened or removed), then the plates and `--b6`'s
    jade lines.
  - **Scene run 17 DONE IN PART (7732195; `claude-fable-5-2`
    confirmed; lint, tsc clean; unit 175 of 176; no failed build):**
    amendment 11's cartridge: a true turn (24.5 degrees) and lean (32),
    a 96k shell, keys 44k proud with seen sides, a 40k press, the
    lacquer shell lit by night, four corner points per word face. The
    orchestrator's eye: plainly a thick physical thing now. **Kept:**
    it stands on the player's plinth, not the table (no room there;
    rung 3) and hides most of the player; no cast shadow reads; by
    night the paper faces are flat `sheet` (lit they gave 3.2 to
    5.2:1); by day the shell's lit edges print darker; the turn 29.5
    degrees at 21:9 and 32:9; the plates not begun. The engineer's own
    answer: thick yes; lit by that lantern, half; on that table, no.
    **Next for the cartridge:** the stage's words (run 8, in flight),
    then a second cold probe WITH words, then what it marks.
  - **Scene run 18 DONE (04234b9; `claude-fable-5-2` confirmed; lint,
    tsc clean; unit 175 of 176; no failed build):** owner direction
    17's water: one extra pass redraws the water from the printed
    frame (seven slow waves, the mirrored ray bent by the slope,
    softer with distance, Fresnel, lights as soft streaks, wave trains
    round sleds and leaves); the old gaps, marks, column and dashes
    deleted. **The print fragment 2,356 to 1,551 slots by night, 1,282
    to 977 by day** (the water program 1,178 / 747). 14 of 14 plates.
    The orchestrator's eye: a continuous wavering reflection; plainly
    not the drawn manner. **Kept:** the lantern's path is still level
    streaks and 2.4 to 2.7 lantern heights; hard runs at the streaks'
    edges; a dark hatched patch by day under the table's left end;
    rain's drop rings still drawn; W a little over at the foot; jade
    `b` not made the build.
  - **WATER PROBE DONE (`reviews/28d-probe-water.md`;
    `claude-gpt-6.1-sol` confirmed; not a scored round): owner
    direction 17 NOT met.** Cold: "drawn water rather than realistic
    water"; beside his pictures: "Somewhat". Still drawn: "the orange
    ladder below the lantern", "the broadly combed, dark table
    silhouette", "the thin outline rain rings". **Owed by the scene
    (its run 20):** the lantern's trail as one irregular connected
    reflection; distortion varied in scale and direction with smooth
    patches between; rain's rings as deformations; black scraps right
    of the trail and the day residue removed; then a third reading.
  - **Scene run 19 DONE IN PART (636dee2; `claude-fable-5-2`
    confirmed; lint, tsc clean; no failed build):** jade `b` is the
    build (the print fragment 1,428 / 872 slots; the gourd's vein and
    the patch behind its glyph gone); the crate picks again in the
    sleeve view; the cartridge's paper grades inside the words'
    contrast (worst 9.11:1), its casing is lit the right way by day, a
    cheek at each end, EJECT's strip 60k; the day patch under the
    table gone; 14 of 14 plates. **Kept:** the contact shade hardly
    seen by night and popping in at the landing's end; sockets by
    shading only; the jade by day not read by a reviewer; the
    cartridge's plates, the side-cut cures, the day kettle and cup not
    begun.
  - **Scene run 20 DONE (1012666; `claude-fable-5-2` confirmed; lint,
    tsc clean; unit 176 of 177; no failed build):** the water's second
    surface: the lantern's light as one wavering column; nine waves
    off the level with calm and ruffled patches; rain's drops and the
    poles as ring-waves; ripples seen by day. Hard runs by night with
    the lights 57/51 to 0. The water program 1,320 / 1,030 slots; the
    print fragment unchanged (1,428 / 872). Run 18's water kept behind
    `WATER2` until the reading rules. **Kept:** the column is drawn in
    by a constant, not physics; a pale triangle (the gourd's mirrored
    head) near the foot by night; the rings evenly spaced.
  - **WATER PROBE 3 DONE (`reviews/28e-probe-water-2.md`;
    `claude-gpt-6.1-sol` confirmed): direction 17 still NOT met.**
    Cold: "Stylized water, not convincingly real"; beside his
    pictures "Somewhat"; against the first build "More realistic
    overall, but partly through smoothing". Still drawn: target-like
    rings, scalloped edges under the feet, the lantern's "soft orange
    zigzag", outline ovals in rain. **Two readings at "Somewhat": the
    approach changes** (the scene's run 22): the surface from layered
    noise instead of regular waves; one or two dying rings warped by
    the surface instead of trains; light as irregular sharper
    connected patches; then a fourth reading. If that too says
    "Somewhat", the water goes to round 14 as a kept fail.
  - **Scene run 21 DONE (380f8e9; `claude-fable-5-2` confirmed; lint,
    tsc clean):** the cartridge's four plates and `cartridge-box.ts`
    for the plain routes (18 of 18 plates pass); its cheeks and shade
    from the touch-down, the shade seen by night (1.62:1); the kettle
    and cup lit by day (1.54:1 and 1.44:1). **Kept:** `tea.ts` saved
    once before its shader was linked; no narrow-screen stack; the
    three side-cut slivers stand.
  - **The scene lane is IDLE on purpose** until amendment 12 is in
    (owner direction 18): its next run takes, in one, the gourd's
    shadow under the lantern, then amendment 12's tea view (the pour
    into the cup's mouth with it), the awning's cloth, and the scene's
    part of the name block if any. The water is closed: nothing
    touches it.
  - ASSUMPTION: the crate is one of the sleeve view's own things
    (DESIGN.md section 9: "The crate there, Escape or `BACK TO THE
    CRATE` closes"), so his point 7 does not make it inert there.
  - ASSUMPTION (Fable budget): the scene's two full suites (`--b5`,
    `--b6`) are NOT re-run before round 14; their stale lines stay
    stale and are named as such. The round's own capture is the
    evidence the reviewers score.
  - ASSUMPTIONS given to the scene as rulings: (1) section 7's law is
    relaxed to his own reading, "an object may run off the frame's
    edge": the V16 poses stand, nothing is dollied back; a side cut is
    accepted between a quarter and three quarters of an object's box;
    only slivers and near-whole chops are cured, by a truck of 80u at
    V16 and 160u at V21 and V32 at most; the rest are kept fails. (2)
    The awning stays drawn when a view opens in rain (his point 7;
    section 7 (b) names it), EXCEPT in the tea view, where the lens is
    under the roof (drawn, it hid the lantern and the gourd). (3) The
    lantern's sway stays in MAIN though section 10's list omits it.
  - **Stage r27 run 1 DONE IN PART (398e1ae; `claude-gpt-6-astra`
    confirmed; lint, tsc clean; unit 158 of 161):** amendment 09 §9's
    name block with line A on MAIN, the first paint, `/summary` and
    no-WebGL (`components/notes/name-block.tsx`); the stage's layout
    loop still at rest; SPEED widened (three fresh takes, seven views,
    nine moves, draws at rest) and wired into GATE. Kept fails: the
    block's clearance to the crate 12.9c at V16 (24u asked); its frames
    predate its last fixes; draws at rest in TEA and CONTACT (the
    scene's); items 3 to 7 not started. **The Astra engineer's standing
    instructions do not let it write a PROGRESS.md: its continuation
    state comes in its report and is kept HERE.**
  - **Stage r27 run 2 DONE IN PART (65e0348; `claude-gpt-6-astra`
    confirmed; lint, tsc clean; unit 165 of 166, the one fail the
    owner's approval):** the gate split from speed (caps a to e decide
    it); the name block 340 by 284c and 27.1u clear of the crate; the
    tea's four DOM layers with their input and `/about`'s three panes
    (day field `glass`: a Fallback taken); the two stale unit tests
    brought to draft B. **Kept:** cap check b FAILED on MAIN (the
    block's lantern emblem read as a shaft; the path was split after
    and not re-captured); the tea's liquid does not answer the layers
    (the scene's setter is not in the contract); moves with intervals
    over 33 ms (CRATE to SLEEVE 1, a record change 2, MAIN to ASK 4,
    MAIN to CONTACT 1: the scene's); its "fresh ready 1,046 ms" shared
    one browser's shader cache and is not a first visit; a black
    ellipse with a `LEAD-IN` tag over the player in
    `captures/r27-stage-run2b/NAME-sheet.png` (third frame), not
    explained; brief items 4 to 7 not started.
  - **Stage r27 run 3 DONE IN PART (c1d452a; `claude-gpt-6-astra`
    confirmed; lint, tsc clean; unit 165 of 166):** the cap gate a to e
    PASS at 90 views; the black ellipse was the loading mark (now a
    small text status); cold takes of ready on a new profile each;
    amendment 09 section 6's DOM cartridge (five keys, eject, the plain
    routes; 94 of 94); the tea's layers bound to the scene (134 of
    134). **Kept:** the card's flight mesh (`scene/card.ts`) still has
    the old face; no focus pass yet; by night the keys read flat and
    the shell's lower third is empty (the orchestrator's eye); items 5,
    6, 7 not started; the old tea probes stale; item 8's sequences not
    built.
  - **Stage r27 run 4 DONE IN PART (e22c26c; `claude-gpt-6-astra`
    confirmed; lint, tsc clean; unit 168 of 169; cap gate a to e PASS
    at 90 views):** amendment 09 section 8's flight from `/projects`
    into the scene (bound to `coverBoxAt`, `discBoxAt`, `startSleeve`);
    section 7's inert objects and the sub line; section 11's ASK
    without mist; the cartridge's cap sides and ridges. **Kept:** the
    way back as 07 section 7's deal not built (no scene operation
    yet); the handoff not proved frame by frame; by night the keys
    still read nearly flat; ASK's plate reads as a soft dark cloud
    (the orchestrator's eye); the old tea probes stale; item 8's
    sequences not built.
  - **Stage r27 run 5 DONE IN PART (ee4ada8; `claude-gpt-6-astra`
    confirmed; capture tooling only; lint, tsc clean; unit 168 of 169;
    cap gate PASS at 90 views):** the round's modules brought to
    direction 13 (void checks removed and named in the commit); the
    round now writes `SEQ-tea`, the five views at three widths per
    theme, the contact object at 320 px and `SEQ-projects-record`.
    **Kept:** the handoff 34 PASS, 6 FAIL (URL at 360 ms against 300;
    cold record four 3.19/255 and 1.42 px across ready; its disc not
    sampled twice) and a huge unplaced DOM disc flashing in every
    run's first frame; the tea still busy at 2,300 ms; `04.5 plain
    close 240ms and EJECT 120ms`; the inert and ASK-plate matrices not
    run.
  - **Stage r27 run 6 DONE (99bbfe5; `claude-gpt-6-astra` confirmed;
    lint, tsc clean; unit 168 of 169; cap gate PASS at 90 views):** no
    unplaced disc in the flight's first frame; the handoff 42 PASS, 0
    FAIL on the stage's side (URL at 218 ms; 0 px across ready); the
    inert matrix (130 PASS, 2 FAIL where the lantern could not be hit
    in CONTACT, 20 UNVERIFIED off-frame); ASK's plate 16 of 16; a
    walk-through of the whole stage 42 of 42. **Kept:** the disc's tone
    steps at the handover (the scene's); the tea's ready at 2,298 to
    2,318 ms (a timing line: not kept either way since direction 16);
    `/favicon.ico` 404; by day the kettle and cup read flat (the
    scene's).
  - **Stage run 7 DONE (f9a2a33; `claude-gpt-6-astra` confirmed;
    lint, tsc clean; unit 170 of 171; cap gate PASS at 90 views):**
    amendment 08 section 4's leaf turn (420 ms a leaf, the body alone;
    a cosine narrowing, no perspective: a Fallback); no half-cut line
    in 120 record, part and view combinations (40 failed before); a
    favicon; 16 of the 20 unverified inert cases reached. **Kept:** the
    leaf's look not judged by a reviewer; the picture-only inside
    strips are the scene's (07 section 5); the lantern in CONTACT
    cannot be hit to test it. Its report of blank scenes on some cold
    loads was NOT reproduced by the orchestrator (three cold loads of
    `/` at normal motion, the canvas drawn each time, no error).
  - **Stage run 8 DONE IN PART (c0e79c3; `claude-gpt-6-astra`
    confirmed; lint, tsc clean; unit 175 of 176; cap gate PASS at 90
    views):** the live contact view runs on the scene's cartridge; its
    words sit on eight faces by one `matrix3d` each (corners within
    0.011 px at V16, both themes); `setCartridgeKey` bound for pointer,
    focus, digits, Enter and Space, eject; `dealToList` bound for
    PROJECTS, P and Back from a record. The orchestrator's eye
    (`captures/r28-stage-run8/CONTACT-dark.png`): a physical object
    with printed legends. **Kept:** words hidden at 1366 by 768 (keys
    four, five, EJECT) and at 2560 and 3840 wide (key four); the
    crate's click test intercepted by the canvas (a visitor's click
    not shown either way); the DOM cartridge still on the plain
    routes.
  - **PROBE 2 DONE (`reviews/28c-probe-cartridge-2.md`;
    `claude-gpt-6.1-sol` confirmed; not a scored round):** "much
    stronger?" **"Yes."** "The same shader as the other objects?"
    **"Only partly"** (kept as a fail): the cream nameplate and key
    tops are even fields, the casing front is uniform by day, the
    support and contact shadow are unclear. **Owed by the scene after
    the water:** light with direction on the paper faces and the day
    casing inside the words' contrast; a seen support and contact
    shadow at the heel; clearer sockets; the rectangular patch behind
    the gourd's glyph (two reviewers).
  - **Stage run 9 DONE IN PART (602adeb; `claude-gpt-6-astra`
    confirmed; lint, tsc clean; unit 175 of 176; cap gate PASS):** all
    five keys show their words at every size and theme; every exit
    from contact tested; PROJECTS deals from all five views; the
    contact frames and sequences selectable in `capture-v4`.
    **Kept:** EJECT has no word at 1366 by 768 (the scene widens its
    strip); a click on the crate in the sleeve view does nothing (the
    scene's ownership list: a regression of scene run 9); 48 tone
    lines fail on text rects grown 8c; no words at the 1,700 ms beat
    and key five's absent at 2,000.
  - **Stage run 10 STOPPED BY A USAGE LIMIT, not by a fault
    (2026-11-24):** the Astra engineer's run ended with "You've hit
    your weekly limit · resets Nov 29, 8:41pm (America/New_York)" a
    few minutes in. **`portfolio-engineer-astra` cannot run before
    then.** It left five files part-edited (the words' arrival clock
    in `contact-card.tsx`; `capture-v4.cjs`, `amendments.cjs`,
    `cartridge.cjs`, `direction13.cjs`), which compiled but broke six
    `capture-gate` unit cases. The orchestrator saved them whole as
    `captures/r28-stage-run10-partial/stage-run10-partial.patch`
    (local; `git apply` takes it cleanly on 602adeb) and restored
    those five files to 602adeb, so the stage lane stands at its last
    tested commit: tsc clean, unit 175 of 176, the gate's script as
    tested. Nothing of run 10's list (A to E) is done.
  - **Stage run 10 DONE (db27ab5; `claude-gpt-6-astra` confirmed; the
    saved patch applied and finished; lint, tsc clean; unit 176 of
    177; cap gate PASS):** a round now writes CONTACT, SEQ-contact,
    SEQ-cart-press, CART-checks and SEQ-deal with the rest, an INDEX
    row for every file, and `--list` (488 manifest entries, no
    browser); a default round runs no SPEED; the cartridge's words
    arrive on their beats; history Back from a record restores the
    list; a visitor's walk 45 of 45. **Kept:** on the text rects
    themselves keys four and five and EJECT fail tone (a word leaves
    its face at some width: 1.00:1 by day, 2.69:1 by night); the tea's
    focus rectangle on layers two to four; the plain routes' DOM
    cartridge.
  - **Stage run 11 LAUNCHED 2026-11-24, the last before round 14:**
    (A) no glyph off its face at any width; (B) the plain routes'
    cartridge from the scene's plates if `cartridge-box.ts` is there;
    (C) keyboard focus on the tea's numerals only; key four's mark;
    (D) `--list` by file, and E3, rain and the figure's groups run
    fresh.
  - ASSUMPTION (B): his "a frame within 16.7 ms" is read as "no frame
    misses a 60 Hz refresh": the check passes at a 95th percentile of
    17.0 ms or less with no interval over 33 ms after ready, raw
    numbers always printed. (A display at 60 Hz gives 16.67 ms
    intervals with a tenth of jitter, so a strict 16.7 on the 95th
    percentile cannot pass even at a perfect 60.)
  - ASSUMPTION (A): speed is his requirement but not a rubric cap, so a
    speed miss is a kept fail printed by the gate and does not stop a
    round's capture; the cap checks do.
- **C2b. OWNER DIRECTION 15 (2026-11-24, given in session while Run C
  ran; `owner-direction-15.md`, fed40a0):** "The skeuomorphism could
  be much stronger. The cartridge could have the same shader as the
  other objects as well." Reading taken: the contact cartridge becomes
  a scene object lit in the print pass, the DOM keeps only its words
  and hit targets; amendment 09 section 6's DOM card is overtaken.
  **Amendment 10 IN** (`direction-04-amendment-10.md`, 63 lines,
  `claude-fable-5-2` confirmed; nothing rendered): a 72k-thick shell,
  a sunk paper label, five keys 36k proud with metal skirts and paper
  legends, jade pips, the red slider, on materials the pass has; one
  mesh from slot to rest, no DOM card; words as DOM over anchors; the
  key travels in the scene; plates for the plain routes. Most at
  risk: pale paper under `ink` words by night (its ladder gives the
  dark faces back). **Briefs written:** `briefs/r28-scene-cartridge.md`
  (launch when scene r27 run 5 returns; the scene goes first) and
  `briefs/r28-stage-cartridge-astra.md` (launch when the scene's
  anchors answer). Its section 6 timing tests are NOT run (direction
  16). The scene's run 5 item A1
  (`card.ts`'s face) and the stage's run 5 item C (CSS depth) were
  launched before he spoke and are groundwork, not the end state.
  **No scored round before this is built.**
- **C2c. OWNER DIRECTION 16 (2026-11-24, in session;
  `owner-direction-16.md`):** "I have AC Shadows running. So ignore
  the ms requirement needed, or use Modal's setup to test the ms."
  Taken: ignore it. **From now no agent measures or chases frame time,
  move stalls or time to ready; the orchestrator does NOT run
  `--only=SPEED` between scene runs; a millisecond line is neither a
  kept fail nor a pass.** The frame counter at rest (0 draws in the
  tea view and CONTACT) is still checked. The record stands at the
  clean run after scene run 13. Modal not taken (no setup in the
  repository; it would send the repository to a cloud service): it
  waits for his word. The two engineers in flight were launched before
  he spoke: any timing they report is discounted, and their next
  briefs say this.
- **C2d. OWNER DIRECTION 17 (2026-11-24, in session;
  `owner-direction-17.md`):** "The water reflection feels too
  cartoonish, just make it realistic please." Reading taken: the
  drawn manner of amendment 09 section 1 (hard level gaps, lens marks,
  the lantern's orange lozenges) goes; one continuous mirror bent by a
  smooth ripple field, softer with distance, Fresnel toward the
  viewer, light as a glitter path; tone W and the whole mirror stand.
  No design amendment first (the manner he calls cartoonish came from
  the last one): the brief is `briefs/r30-scene-water-realistic.md`,
  written from his sentence and his pictures `d13-6`, `d13-7`. **It is
  the FIRST item of the scene's next run** (after run 17, the turned
  cartridge), then a cold probe beside his pictures, then the plates.
  **No scored round before it is built.**
- **C2e. OWNER DIRECTION 18 (2026-11-24, in session;
  `owner-direction-18.md`, e5596da):** "Water is perfect." **Direction
  17 is CLOSED by his word; the water is not rebuilt again; the change
  of approach planned after review 28e is CANCELLED** (reviews 28d and
  28e stand as records, overruled by him). New: the gourd's shadow
  under the lantern; the tea view redesigned on the cartridge's model
  ("the camera zooms into the teacup with the similar blur effect as
  the cartridge ... make the cup more detailed"); the pour must not
  clip through the cup; the awning as cloth; the name block redesigned
  with details and small motion. `portfolio-design` LAUNCHED on
  `briefs/r31-design-amendment-12.md` (tea view, name block, cloth).
  The gourd's shadow and the pour go straight to the scene. He then
  said "Ask any clarifying questions if needed": five were put to him
  (the gourd's shadow, where the tea's words go, the cup lifted or in
  place, the awning's cloth, what is off in the name block); the
  design lead rules on the defaults meanwhile and his answers correct
  them. **No scored round before these are built.**
  **HIS ANSWERS (in `owner-direction-18.md`): 1C, 2A, 3A, 4B "and
  yes", 5D,** with two additions in his words: for the tea, "more
  details to the teacup or around the teacup, like tea leaves, or the
  porcelain pattern restructures itself molecule-ly/particle-ly, into
  the information"; and "make the Panda AI more lively and
  brushstroke-like, currently the particles are stiff, make it feel
  like each particle is moving, make it have depth, act like 3D."
  Routing: the gourd's shadow (1C: the green patch AND the black
  flank stroke go) and the panda go straight to the scene (run 22,
  launched); amendment 12, written on the defaults, is revised by the
  design lead for 2A's porcelain particles and tea leaves when its
  first pass returns.
- **C3. PROBE DONE, WINNER NOT YET THE BUILD (see C2 below: `b`). The jade bake-off** (amendment 08 section 1): brief
  the scene engineer to fill candidates a (Film), b (Stone), c (Frost)
  and run `--b7 --only=jade`; copy the four sets to
  `captures/b7-jade-probe/set-<random letter>/` with the key kept
  outside the repo; one fresh `portfolio-reviewer` (`claude-gpt-6.1-sol`)
  with the amendment's four cold questions and `refs/owner/d09-2` only;
  record it in `reviews/28-probe-jade.md`; the best passing column
  becomes the build (`0` may win). A probe is not a scored round.
- **C4. NOT STARTED. Round 14:** with nothing else running: lint, tsc,
  unit; `node docs/redesign-v4/capture-v4.cjs gate --only=GATE`; ONE
  build (`NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me npm run build`);
  `node docs/redesign-v4/capture-v4.cjs round-14 --allow-absent`; E9 at
  V21 and V32 opened by the orchestrator; the two round briefs
  (`briefs/round-review-stills.md`, `briefs/round-review-road.md`) set
  to ROUND 14 with direction 13's "His words" and "His answer, in his
  words" added to the owner's sources (08 to 12 are there); two fresh
  reviewers; the audit; `reviews/29-round-14.md`; `scores.md`. Then fix
  and score again. Stops: every axis at 9 or above after caps; a
  permission denial (that step only); six scored rounds in a row with
  no axis improved.

**Kept fails, open:**

- The no-flag run of
  `spikes/capture-d03c-chrome.cjs` opens the removed `/v4-bakeoff` and
  is dead: always pass a flag. Six test files beside their subjects
  (`breaks`, `shots`, `weather`, `ask-data`, `covers`, `lead-in`) are
  not run by vitest (it takes `tests/unit` only).
- DESIGN.md writes amendment 08 sections 2 to 5 and amendment 07
  section 7 as the standing spec though they are not built (its head
  says so). Where its sources disagreed the design lead took: the
  `--nd-*` tokens of `components/notes/tokens.css` (not the older set
  in `app/globals.css`'s `:root`); the code's `glass` by night
  `#4C7B64`; the tea's pitch 64 degrees (07 over 06); the far lamps of
  07 section 4; no number for a cast shadow's strength (01 section 2
  and 07 section 4 differ); answers as the fact files' own strings
  though rubric H6 would allow prose. Not found in any source: a rule
  for the paper fibre, the phone breakpoints, the theme's key, one list
  in code of the confirmed Chinese set (it is spread over
  `scene-harness.tsx`, `notes/labels.ts`, `record-bar.tsx`, the
  profile).

- Ready within 3 s on a first visit: 3.4 to 3.7 s by night (was 50 s).
- Frame time in every view: not measured (no `SPEED` yet).
- `/summary` at V21 by night: the picture's left cut shows as a soft
  upright band on the page's mask (seen by the orchestrator in
  `captures/b7-scene/SUMMARY-V21-dark.png`); the stage's; a possible H2
  reading, and the gate should test it.
- `--b6`: 10 FAIL (E3 top percentiles 1.55:1; rim 1.29 B and 1.26 B;
  bright green share 2.9% and 3.3%; gourd patch 37 px; E5c body
  saturation 0.79; field edge energy 0.84 of round 12's, the bamboo
  kept plainly visible by his word; R's water at V32 3.4%; strips 2 and
  5 at 3.7/255). `--b5`: 5 FAIL (06 T6 at four views, 0.19; and, new and
  intermittent, "record change (3 to 4): one disc", one sample at 741
  ms).
- Stage suite (`capture-d03c-chrome.cjs --b5`): `T-fit` (the about text
  over budget until draft B is typed); stale `03.6 summary-sheet dark`;
  three `06 plain-about` step checks: all in the r26 stage brief.
- NYU and Shanghai Noir inside strips show enlarged lettering; amendment
  07 section 7's deal not built; the rail on narrow layouts; the mid
  rain layer straying; the one-disc cure unproven.
- The dev server sometimes logs `No link element found for chunk ...
  components_notes ... css`; cause unknown.
- DESIGN.md and CLAUDE.md describe the site before direction 04: bring
  them in line at the finish (CLAUDE.md at 9,000 characters or fewer).

**Practice that cost a round when forgotten:** the unit run only from a
capital-`C:` directory; every Astra brief says to pipe output through
`tail` or `grep` and stop at two thirds of context (one died on "Prompt
is too long"); a design brief says to write the file in stages (one died
on a stream timeout with nothing saved); the print shader failed to link
three times before run 8, so each shader change is compiled before it is
saved; after each agent, list capture browsers (`chrome` with
`ms-playwright` or `--use-angle=d3d11` in the command line) and stop only
orphaned capture trees (the two `@playwright/mcp` node processes are the
owner's editor's, not a capture); his words on the bamboo beat any
ceiling a script sets; never run a scored capture before GATE passes.
