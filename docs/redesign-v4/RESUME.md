# Redesign v4 — resume file for a new orchestrator session

Read this, AGENTS.md "Active task override — Redesign v4", and
`docs/redesign-v4/scores.md`. That is enough to continue; do not re-read the
whole history. Update this file at every round boundary and commit it.

## Automated run (start here; the owner finalized the direction on 2026-11-21)

The owner's direction is final and listed in `owner-direction-final.md`.
Read it, all of it, before anything else. The hold on building past the
spike is lifted. The run is fully unattended: do not stop for him, do not
ask him questions; where something is undecided, take the reading closest
to `owner-direction-final.md`, record the assumption here, and go on. The
only stops are: every rubric axis at 9 or above after caps, scored by a
fresh `portfolio-reviewer` confirmed as `claude-gpt-6.1-sol`; a permission
denial (that step only); or six scored rounds in a row with no axis
improved (stop and report). If the Fable usage limit kills or blocks an
agent, give engineering to `portfolio-engineer-astra` and carry on; design
work waits for Fable.

Mark each step DONE here, with its commit, as it lands, and commit this
file, so that the same prompt pasted again resumes from the first step not
marked DONE. Steps R1 and R2 touch different files and run in parallel.

- **R1. Spike round 5: the decided fixes** (no design pass; scene on
  `portfolio-engineer`, stage on `portfolio-engineer-astra`, disjoint
  files, neither builds). DONE (stage d8cf4b2, scene 8844d1a; lint, tsc,
  one build and 179 unit tests pass on the orchestrator's runs at
  8844d1a). Stage DONE (d8cf4b2, GPT-6 Astra
  confirmed from the session log, 232k tokens; lint, tsc and 179 unit
  tests pass by its report; not built yet). Evidence
  `captures/d02-lettering-r5/` (15 frames, `checks.json`; the scene
  frames were taken on a half-edited scene and are to be re-run).
  Fail kept: `NYU Welcome 2022` and `ProcGen Dungeon` do not fit one
  line at the 0.70 floor and are set on two balanced lines. Seen in the
  frames by the orchestrator: the band numerals in the deck list are
  about 10 px and hard to read; on a two-line title the 渝 seal stays
  at the first line; the weather tag sits left of centre in DECK and at
  the right in T1; the meta line still has square brackets (direction
  03 drops them). The per-frame field `bandNamesPass` reads false on
  frames that have no band list; it is not one of the seven tests.
  Scene DONE (8844d1a, Fable 5.2 confirmed from the session log, 448k
  tokens). Evidence `captures/d02-motion-r5/` (18 stills, arrival
  strip, two 100% crops, `checks.json`); `captures/d02-lettering-r5/`
  re-run by the orchestrator on the final scene (no failures listed).
  Built: fog, the wall name, `setHead` and `?rain=2` gone; glyph rain
  in 24u cells, upright, 36 streams in MAIN, CRATE and T1 to T5, 4u off
  the per-line rects; the awning with ribs, an ink hem and a scalloped
  valance, the smudges traced to the glaze pass and removed; MAIN and
  CRATE rain poses clear of the name (0 px); lantern r50, body
  `#BE2A1F`, a warm pool under it, H3 1.44 clear and 1.51 in rain;
  platter rim lit, player 1.27 times the lantern's lit area in CRATE
  rain; `arrive()` 0.1 ms after `ready`, called by the harness; a
  `cartridge` solid. The engineer listed no fail; the orchestrator
  keeps these as fails or open: (a) the overhead shots are mostly dry
  in rain (DECK 16 streams, ASK 17, T3 4; six of eight strips of DECK
  have no rain) against "across the whole frame in every shot"; (b)
  RAIN COMING is 3 s, so the awning arrives in 2.8 s, not 4.8; (c) the
  record index (top right) prints over the awning's end in MAIN and
  CRATE rain; (d) in CRATE 壹 overprints `BACK TO THE DESK` and the
  title's rule runs into the sleeve (the stage's overlap check does not
  measure CRATE); (e) in T1 `ESC BACK` meets the headshell, which the
  `cartridge` box (from y 986) does not cover, the stylus leader
  crosses the tagline and the weather tag sits on the record's rim;
  (f) DECK: the plinth and slab are cut by the frame, the lantern's
  mast and the wall show as odd blocks at the right edge, the warm
  pool reads as a blotch round the disc; (g) the warm pool in MAIN
  reads as a brown stain more than as light; (h) rain between lens and
  awning reads as rain under it. Not checked by anyone: the light
  theme, any width but 1920, all motion live. The older capture modes
  (`r3a` to `r4c`) call removed API and no longer run.
  Scene: remove fog entirely (the FOG state, both fog treatments,
  `?fog`, `Anchors.fog`; the cycle is clear, rain coming, rain,
  clearing); keep only the glyph rain, its characters large enough to
  read as characters, about twice the streams, even across the frame,
  off the letters only; remove `?rain=2`; the awning with ribs and a
  fabric edge and without the pale smudges; the pulled-back pose framed
  so the awning clears the name, using the licence to reframe any shot
  for looks; the lantern dark red with a reddish-orange glow inside H3's
  2:1; the player the largest lit thing in CRATE; `arrive()` on time.
  Stage: remove fog over the name and 雾 and `FOG` from the weather tag;
  delete headers a and c and faces 1 to 3 (Autarchist only, main header
  500); the track shot's legend off the cartridge; the three long titles
  in the deck column; a band pressed on a fresh deck or a designed empty
  state.
- **R2. The full direction.** DONE (06bcfa6). R2a DONE (6485274):
  `direction-03.md`, 14 sections, 68,229 characters, 49 tests, 20
  assumptions listed at its end; `portfolio-design`, Fable 5.2
  confirmed from the session log, 164k tokens. Nothing in it is checked
  against a render. R2b DONE: `reviews/11-direction-03-attack.md`, 21
  ranked findings, no scores; GPT-6.1 Sol confirmed, 102k tokens. R2c
  DONE (06bcfa6): the spec answers all 21 findings (table at its end;
  79,641 characters) and the new `DESIGN.md` (11,842 characters) is
  written; Fable 5.2 confirmed, 278k tokens. Not fully removed, by the
  design lead's own account: the six covers were not inspected (14);
  the whole-slab DECK may give a disc under 572u (1); light `jade`
  display characters stay at 2.7:1 as marks (3); the E6 rects come
  from string lengths, not rendered widths (7). `CLAUDE.md` still
  describes FEED TABLE until R6. `portfolio-design` writes
  `direction-03.md`, one build spec that replaces `direction-02.md` and
  both amendments, from `owner-direction-final.md`: shots and their
  fitted poses; a device per change, with Arrive, Arm cursor, Track to
  track and Ask redesigned from physical objects and the jade model disc
  designed; rain and awning; lettering and chrome; the project page as
  liner notes; the listing, about, contact and recruiter pages; Ask's
  pressed and improvised answers and its unavailable state, with drafted
  ready questions; the phone layout under 768 px; the light theme as a
  re-toning; 21:9 and 32:9; and rulings on the spec points listed under
  step 2d below. Then the new `DESIGN.md`. Section by section, each
  saved and committed as it lands ("decide, write, move on, list what is
  unchecked"). Then a fresh `portfolio-reviewer` attacks it against
  rubric 2.3 (quote the rubric); one design pass answers the attack.
- **R3. Capture.** IN PROGRESS (launched with R4 pass 1, so it is
  written against routes as they land; hooks below). The capture engineer extends
  `capture-v4.cjs` for the new site: E1 to E12, L1 to L5, both themes,
  V16, V21 and V32, with a manifest.
- **R4. Rollout.** IN PROGRESS, in passes (plan below). Needle Drop replaces FEED TABLE on `/`
  and every route, to `direction-03.md`, with engineers on disjoint files
  (ownership table below); the printing desk, hanging sheet, print bridge
  and perforations are deleted, since H8 trips if any appears in a
  capture. The orchestrator builds once per round. Risky parts first, on
  a few captures, before the wide rollout.
- **R5. Scored rounds.** IN PROGRESS: round 4 scored (`28b3f88`), raw 8, 8, 9, 9, 9, 7, 10, capped axis 5 at 3 under H6, see "ROUND 4 SCORED" below; before it round 3 scored (`e95b101`), capped 6, 8, 7, 9, 3, 6, 6, raw 8, 8, 8, 9, 8, 7, 8; see "Round 3" below. Each round: full capture, a fresh
  reviewer on rubric 2.3, the review condensed into `reviews/`, the
  scores into `scores.md`, the orchestrator's audit of every cap against
  the captures (never relabel a result), then fixes. Repeat to the finish
  line. A spot check on crops before a full round when a change is risky.
- **R6. Finish.** NOT STARTED. Remove unused packages, refresh
  `DESIGN.md` and `CLAUDE.md` (9,000 characters or fewer), final lint,
  unit tests and build, final Handoff. Never push.

### Rollout plan (R3 and R4), set by the orchestrator

- Pass 1, three agents on disjoint files. Scene (`portfolio-engineer`;
  `components/feed/scene/**`, `app/v4-scene/**`, `contract.ts` this
  pass only, `spikes/make-plate.cjs`, `public/v4/plate-*`,
  `spikes/capture-d02-motion.cjs`): tokens and wall of §2, the disc
  rule, MAIN, CRATE, DECK and ASK poses at every width with the whole
  slab in DECK, rain poses clear of name and top band, the light theme
  (`setTheme`), the jade single at rest, `info()`, both plates. Chrome
  and summary (`portfolio-engineer-astra`; new `components/notes/**`,
  `app/summary/**`, `app/layout.tsx`, `app/globals.css`, `lib/site/**`,
  `spikes/capture-d03-chrome.cjs`): the `--nd-*` tokens, fonts, theme
  control, the top line, arm scale, groove-and-stylus parts, insert
  card and the whole `/summary` sheet, phones included. Capture
  (`portfolio-engineer`; `capture-v4.cjs`, `capture-v4/**`): the
  manifest of §14.
- Then a spot check by a fresh reviewer on the summary's 400×300 crops
  and the scene's frames (the spec's prototype gate), before the wide
  rollout.
- Pass 2: the remaining DOM pages (liner notes, listing, about,
  canvas-free Ask, phones) and the scene's ink treatment, track shots
  and devices of §4.
- Pass 3: the stage on `/` (routes, state, lettering in shots, loading,
  Ask), the old print site deleted (`components/print/**`, the old
  stage files, `/v4-print`), then the first full capture (R5).
- Hooks shared by every brief: theme on `<html data-theme>` kept in
  `localStorage` under `nd-theme`; the stage root is `[data-nd-stage]`
  with `data-shot`, `data-busy`, `data-weather`, `data-ready`;
  `window.__nd.scene` is the scene handle; plates are
  `public/v4/plate-summary-{dark,light}.png` (3840×560, with `@2x`) and
  `plate-phone-{dark,light}.png` (1560×1170).

### Pass 1 status (2026-11-22; read this before relaunching anything)

- Interrupted on 2026-11-21. The scene and capture engineers (both
  Fable 5.2, confirmed from the session log) died on the Fable 5-hour
  limit mid-work; the chrome engineer (GPT-6 Astra, confirmed) got
  through one evidence run; a safety-check service outage then blocked
  every commit and the session ended. The owner: "keep going with
  Astra".
- Checkpointed 2026-11-22, nothing lost: scene `ed2cee7` (PARTIAL: no
  evidence mode, no plates, `make-plate.cjs` untouched; `tsc` fails on
  `PLATE` in `components/feed/stage/lettering.tsx:253`), chrome and
  summary `2c4ea48`, capture script `cee31c9` (PARTIAL: a dry run
  wrote some E1, E6 to E9 frames into `captures/r3-dryrun/`, never
  shown to complete). Lint passes at `cee31c9`; no build, no unit run.
- Chrome evidence `captures/d03-chrome-r1/` (26 frames, 103 crops,
  `checks.json`, RTX 5080 via ANGLE D3D11). Pass: 18, 19, 46, 48,
  contrast (7.37:1 at least), facts equal their sources. Fails kept:
  17 (54 of 103 crops hold no whole furniture part), 20, 21, 34 (23
  labels in no registry), 44 (the Chinese face check reads false), 45,
  47 (no plate files). One unit test fails on `Ask` in the navigation.
  Orchestrator's view of two frames: the plate band is a broken image
  in a bordered box; in the capability rows the jade numerals print
  over the first letters of the words; the silk patches on the name
  read as dark square blocks; at 1920 the right 40% of the sheet is
  empty and under three records fit a screen.
- The three briefs as given are kept in `briefs/pass1-*.md`.
  Continuations all go to `portfolio-engineer-astra` on the same
  disjoint files: finish the brief from the committed partial work.
  The scene engineer may also make the one-line `lettering.tsx` fix.
  Then the spot check, then pass 2.

### Pass 1 returns (2026-11-22)

- Chrome turn 2 DONE (`3b7286b`, GPT-6 Astra confirmed, 206k tokens).
  Evidence `captures/d03-chrome-r2/`. 44 and 47 now pass (the six
  plates landed from the scene engineer mid-run). Strict fails kept:
  17 (14 of 103 crops; the engineer changed the measurement as well as
  the page), 20 (seven ink components in the bottom third of 熊), 21
  (other routes still old chrome), 34 (22 labels absent from
  `components/feed/stage/labels.ts`; the stage owner adds
  `NOTES_LABELS`), 45 (the old cover painter's default palette).
  Unit 178 of 179 (`tests/unit/navigation.test.ts` expects three
  entries). Left for design, by the engineer's reading of the spec:
  the jade numerals over the capability words (§6), the empty right
  side of the sheet (§9). Seen by the orchestrator in four frames and
  kept as fails: at 1920 `Alex Xiong` overprints the four dots of 熊
  (reads as 能; the phone layout is right); the Tencent Games cover is
  two flat blocks and NYU's looks blank; the dark plate's warm pool
  still reads as a brown stain.
- Chrome turn 3 DONE (GPT-6 Astra confirmed, 125k tokens; lint, tsc
  and 179 of 179 unit tests by its report). Evidence
  `captures/d03-chrome-r3/`. The name block no longer overprints at
  desktop widths (four dots counted on the composed screenshot at
  1920, 3440 and 1024 in both themes); the navigation test asserts
  `Ask`; Tencent's typographic cover is back. Strict fails kept: 17
  (14 of 103), 20 (nine blobs under the old rule), 21, 34, 45. Seen
  by the orchestrator in three images: the name block is right; the
  叁 tab covers the first letters of `TENCENT` on its cover; Chu Yu
  Hong and Shanghai Noir are very dim at row size in the dark theme.

- R3 capture script DONE (`c6b5032`, GPT-6 Astra confirmed, 228k
  tokens). `node docs/redesign-v4/capture-v4.cjs <name>
  [--allow-absent] [--only=E3,E9] [--base=<url>]`. Dry run
  `captures/r3-dryrun-2/`: 14 captured, 160 absent, 0 missing; exit 0
  with `--allow-absent`, 4 without. Old print views are saved as
  labelled `ABSENT / OLD VIEW` diagnostics, never counted. Open before
  R5: (a) the busy guard refuses every frame while `data-busy` is
  true, but the spec's `SEQ-*-half` frames are mid-transition by
  definition, so they would come out `missing`; ruling: the guard
  applies to stills, sequence frames are exempt and say so in the
  manifest; (b) nothing stage-dependent (road, E12, L2, L5, back) has
  run, since the new stage does not exist; (c) L2's masks come from
  tokens and need a look once a real E3 exists. The hooks the script
  needs from the stage are listed in the engineer's report: the
  shared ones above plus `anchors().objects.crate/single/sleeveTop-N`,
  `info().turn.{count,phase,angle}`, optional `anchors().slabTop` and
  `info().boxes.slab`, six `data-cover` nodes, `#records`, `#contact`,
  Ask buttons with `aria-pressed` and `BAR n/m` text.
- Scene continuation DONE as a PARTIAL pass (`c98469e`, GPT-6 Astra
  confirmed, 144k tokens). Evidence `captures/d03-scene-r1/` (46
  frames, six plates, masks, `checks.json`, `plates.json`); re-run
  with `node docs/redesign-v4/spikes/capture-d02-motion.cjs
  d03-scene-r1`. In: whole-or-absent poses, identical in mm at 1920,
  3440 and 3840; the six plates (`make-plate.cjs` rewritten);
  `setTheme`; the jade single with hover and pick; `info()`; RAIN
  COMING and CLEARING at 6 s; the `lettering.tsx` line. Strict fails
  kept: wall saturation 33% dark and 32% light (30 allowed); the disc
  rule in 21 frames; CRATE-R lantern to disc area 1.25; MAIN deck
  width 24.7% against 30 to 33; the raised cover 314u against 440;
  zones in 32 frames; all eight awning checks (deck scale or text
  clearance); four rain chrome-band checks; 19 rain-free floor tiles
  in each overhead theme. H3 by its diagnostic 1.53 dark, 1.00 light
  (brightest 5% of pixels, not a contiguous patch). DECK's disc is
  249u (209u at 1024×768); the spec notes the owner found 572u small.
  Seen by the orchestrator in four frames: MAIN clear and MAIN rain
  are strong; the warm pool is still a brown stain under the table;
  the platter disc reads as a flat plate at MAIN's size; DECK is the
  weak shot (small record, the crate as strips from above, dark bands
  of wall at the right, the blotch round the player); in CRATE 壹
  still overprints `BACK TO THE DESK` (stage, pass 3).
- Bar at `c98469e`, the orchestrator's runs: lint, tsc, 179 of 179
  unit tests and one build pass.
- Spot check DONE (`13fd7e5`, `reviews/12-pass-1-spot-check.md`,
  GPT-6.1 Sol confirmed, 81k tokens, no scores). Three stops, each
  confirmed by the orchestrator against the captures: the recruiter
  sheet fails the crop test (H5); the rule-and-square "groove and
  stylus" furniture has no visible owner source (H8); the summary
  plate's wall ends inside the band at 3840 (H2). Also: DECK's 250u
  record is "timid"; the jade numerals damage the capability words;
  the sheet wastes its width; the warm area reads as a stain; the
  surroundings outweigh the player; the rendering is short of ink.
- Design amendment DONE (`7ea081f`, `direction-03-amendment-01.md`,
  Fable 5.2 confirmed, 180k tokens; it wins over direction 03 where
  they differ; `DESIGN.md` edited to match). Nothing in it is
  rendered. A: four forms (fused word, track row, record mark,
  credits); the square head, every groove rule, the pair, the legend,
  the place rail and the labels `ROLE`, `DATE`, `CATEGORY`, `STATUS`,
  `EMAIL` are deleted. B: numerals beside words, never behind; `jade`
  glyphs become `jadeDeep` in light. C: the sheet in two screens, six
  256u sleeve units in one row. D: the tab above the cover; a
  small-size treatment for the replacement painter. E: DECK is the
  whole compact table from a high three-quarter, disc 470u ± 30, the
  crate undrawn at V16; the table is re-proportioned in every shot.
  F: a `PLATE` pose with the wall at both edges. G: the warm floor
  wash removed, luminance ceilings on wall, canopy and halo, the
  second outlines deleted. Its own list of what is most at risk is at
  its end.
- Owner checkpoint recorded, not blocking: DECK's disc is capped near
  470u at 1920 by the whole table, and he found 572u small; T1 and T3
  stay the large-record shots.
- Prototype of amendment 01 DONE, both halves GPT-6 Astra confirmed.
  Chrome `a5ec1b0` (206k tokens): the four forms, numerals beside
  words, two screens with six sleeve units in a row, the tab above
  the cover; `Head`, `Groove`, `Pair`, `Legend`, `ArmScale` removed.
  Pass: A-4, B-2, B-3, C-1, C-3. Strict fails kept: A-2 (626 of 848
  grid crops), A-3 and B-1 (other routes), C-4 (two cells 5u over at
  1024), D-2 (the pinned way back over the first cover at 1024); the
  header block ends at y 531u against 500, the sleeve row at 683u
  (737u for Chu Yu Hong) against 680. Scene `dafe4ca` (286k tokens):
  the compact table on modelled supports, DECK and ASK from a high
  three-quarter with a 445u disc, the `PLATE` pose and six new
  plates, the neutral pool, the second outlines deleted. Strict fails
  kept: MAIN deck share 28.8% (30 to 33), DECK disc to plinth area
  0.83 (2), disc 285u at 1024 (300), the crate hidden at V21, CRATE
  crops the table and lantern, light name-zone flatness 85.5% (97),
  the visible pool's hull ratio, jade outside the disc in light.
  Evidence: `captures/d03a-chrome/` and `d03a-crops/` (re-run by the
  orchestrator on the new plates; the old-plate run is kept in
  `*-oldplate/`), `captures/d03a-deck/`, `captures/d03a-scene/`. C-2
  is unmeasured on the new plate (the chrome script finds no geometry
  manifest for it). Bar at `dafe4ca`, the orchestrator's runs: lint,
  tsc, 179 of 179 unit tests, one build.
  Seen by the orchestrator: the six-sleeve screen and DECK are clear
  gains; MAIN has a table on legs and no stain; the record mark reads
  as a bullseye or radio button; the characters behind `PROJECTS` are
  cut by the viewport top and 熊浩辰 behind `ABOUT` is illegible; the
  `RECORDS` head overprints the pinned way back; CRATE crops the
  table and the index prints over the lantern's mast.
- Spot check 2 DONE (`2a50470`, `reviews/13-amendment-01-spot-check.md`,
  GPT-6.1 Sol confirmed, 86k tokens, no scores). Scene: both stops of
  review 12 cleared (no H2 trip on the 3840 plate band or DECK at V32;
  "the record is the subject" of DECK). Sheet: still stopped; ten of
  twelve A-1 crops fail (only the sleeve unit passes), the record mark
  "reads as targets", `RECORDS` overprints the way back, so H5 and H8
  would trip. Six records in one view passes. Keep unchanged: the six
  named sleeves, the palette relationship, DECK's whole-arm framing
  and circular record label.
- CHANGE OF APPROACH (the override's rule when rounds stop improving).
  The DOM furniture has failed the crop test on four designs (rounds 1
  and 2, reviews 12 and 13), each specified on paper and built alone.
  On the captures, every passing crop holds a picture from the site's
  world and every failing one holds type with a small glyph. So: a
  bake-off. `portfolio-design` writes `direction-03-amendment-02.md`
  (three candidate control grammars, pictorial, large enough to carry
  their source, at most three forms each, the same seven subjects);
  one engineer builds all three on a specimen route; one fresh
  reviewer reads every crop cold; the winner is rolled out. No fifth
  single design goes through design, build and review.
- Bake-off spec DONE (`9e9ad07`, `direction-03-amendment-02.md`,
  Fable 5.2 confirmed, 151k tokens, unrendered): A LABEL SIDE (records
  with printed labels, the tonearm as the place mark), B CRATE ROW
  (dividers, a sleeve, spine piles), C DESK SET (whole desk objects;
  kettle for `ABOUT` and cup for `CONTACT` are the design lead's own
  pairings, and four cups and a bamboo culm extend the scene); fixes
  F1 (one pinned band, H 172u) and F2 (16u from the viewport's top)
  hold whatever wins.
- Specimen DONE (`afad198`, GPT-6 Astra confirmed, 222k tokens):
  `/v4-bakeoff`, crops in `captures/d03b-crops/` (42 crops, six
  contact sheets, state strips, `checks.json` with every departure
  from the spec). Re-run with `node
  docs/redesign-v4/spikes/capture-d03b-bakeoff.cjs`.
- Scene after review 13 DONE (`007e2c8`, GPT-6 Astra confirmed, 211k
  tokens), evidence `captures/d03b-scene/`. CRATE whole with the top
  band clear; a smaller darker awning; wall core and halo inside
  their ceilings; creases removed, flat shadows, a two-tone kettle;
  plates re-rendered. Strict fails kept: CRATE sleeve-and-deck share
  9% (30), light canopy 1.66 × the disc (0.35), the visible pool's
  hull 0.63 (0.97; it still reads as a mat and the engineer says the
  amendment's construction cannot fix it), MAIN deck share 28.8%,
  DECK disc to plinth 0.83, the crate absent at V21, several G3 line
  and two-tone checks. Seen by the orchestrator: the platter record
  in MAIN is a blank jade ellipse (no grooves, no label); the lit
  wall is a hard rectangle; the look is flat cut paper more than ink;
  CRATE's left 45% is empty wall. Follow-up for the chrome owner:
  `--nd-glass` in `components/notes/tokens.css` is `#679E84`, the
  scene's is now `#4C7B64`.
- Bar at `afad198`, the orchestrator's runs: lint, tsc, 179 of 179
  unit tests, one build (20 routes, `/v4-bakeoff` among them).
- Bake-off cold read DONE (`b958038`, `reviews/14-furniture-bake-off.md`,
  GPT-6.1 Sol confirmed, 86k tokens, no scores): "Rank: A, C, B. Roll
  out none." Two of 21 crops pass: `a-1` (the tonearm choosing among
  labelled records) and `c-2` (the whole miniature desk as the way
  back), because they "show relationships or complete equipment,
  rather than attaching a generic object to text". H8 would not trip
  on A or C, would on B. Recorded as given.
- SECOND CHANGE OF APPROACH, from the orchestrator's audit in review
  14. (1) The cold protocol of reviews 13 and 14 was stricter than the
  rubric: its clause is "attributable to this site and to no
  reference", and a scored round's reviewer has the whole site open;
  shown cold, this site's own lantern is "generic cultural
  illustration". The gate "no rollout until the crop test passes
  cold" is withdrawn; the crop test is judged in a scored round. (2)
  Two findings hold under any protocol: a picture beside an ordinary
  text layout is "Own colours and fonts on conventional components";
  what passes is relation and containment (words in or on the object).
  (3) The gate had held the rollout through two design passes, two
  builds and three reviews while axes 1, 2, 4, 5 and 6 had no signal,
  because `/` is still the old site. So candidate A goes forward,
  reworked on the reviewer's direction, and the stage starts now.
- Amendment 03 DONE (`99dc168`, `direction-03-amendment-03.md`, Fable
  5.2 confirmed, 134k tokens, unrendered): one control grammar, three
  forms (Side, Arm, Plinth; together a Player). Every control is a
  record on a player seen from above, its words on the label or the
  plinth, the arm lowered on the one chosen. The miniature desk and
  the lantern are not taken. It supersedes `DESIGN.md` §2, §6, §7 and
  §12 in part; `DESIGN.md` is NOT yet edited (do it at R6, or when
  the grammar has survived a scored round). Its named risks: `top`
  plinths reading as panels; several parked arms as clutter.
- The stage on `/`, first integration, PARTIAL (`0c22f50`, GPT-6 Astra
  confirmed, 78k tokens; it stopped early). `/` mounts
  `components/feed/stage/needle-stage.tsx` over the ink scene with the
  URL as state (MAIN, CRATE, DECK, five tracks, ASK); lettering from
  the notes library; stylus leader and platter clock (`turn()` on the
  contract); ready questions with fact-only answers, no model call;
  the recruiter sheet without WebGL. Evidence `captures/d03c-stage/`
  (18 frames, `input-log.json`, `checks.json` with many tests marked
  unmeasured, not passed). Lint, tsc and 179 unit tests pass on the
  orchestrator's runs. NOT verified: the road and history by real
  inputs, timing and device tests, the `capture-v4` dry run. Open:
  no-script duplicates the stage; lettering overlaps and solid
  clearance fail; the first-paint ellipse is generic; runtime change
  of reduced motion is not picked up; `needle-state.test.ts` is not
  in the unit run. Seen by the orchestrator: MAIN and DECK read as
  real screens (DECK the strongest frame yet); the track shot is thin
  and crops the cartridge; ASK's platter is a blank jade disc.
- PERMISSION DENIAL, owner's to decide, not worked around: the stage
  engineer's deletion of the eleven replaced FEED TABLE stage modules
  (`feed-stage.tsx`, `machine.ts`, `url-state.ts`, `tape.ts`,
  `paint-dom.ts`, `stepper.ts`, `runs.ts`, `sheet-parts.tsx`,
  `stage-input.ts`, `feed-stage.module.css`, and the placeholder and
  loader if unused) was refused ("Irreversible Local Destruction").
  They stay in the tree, unreferenced by `/`. `scene-harness.tsx`
  still imports `stage/tape.ts`. No agent deletes files from here on;
  dead modules are left unreferenced and listed. Deleting
  `components/print/**` and `/v4-print` waits on the same decision.
- The player grammar DONE in the library (`fb7538f`, GPT-6 Astra
  confirmed, 101k tokens): `components/notes/player.tsx` (Side, Arm,
  Plinth, Player), all seven subjects, the recruiter sheet, the
  insert card, `/v4-bakeoff` cut to the one grammar. Evidence
  `captures/d03c/` (78 frames, `checks.json`); re-run with
  `spikes/capture-d03c-chrome.cjs`. Pass: containment, forms,
  relation, F1, F2, B-1, B-2, C-1, C-3, C-4, D-2, facts, tokens equal
  to the scene's. Strict fails kept: active light numeral 4.28:1
  (4.5), flat paint on the header's silk masks, capabilities to
  contact 246u (96), the specimen's fixed width. `FusedWord` and
  `RecordMark` are compatibility shims to remove once the stage no
  longer imports them. Seen by the orchestrator: plainly the site's
  own; the plinths are heavy; screen two is lopsided; on a 390 px
  phone the band is 438 px and the name is below the fold.
- Scene API for the stage DONE as a PARTIAL (`75356cf`, GPT-6 Astra
  confirmed, 183k tokens). Evidence `captures/d03d-scene/` (open
  `contact-scene.png` and `contact-stage.png`). In: grooves and label
  on every loaded record; five distinct track poses (T1 headshell
  307u, test 42 passes at 1920 and 3840); the Ask device; the sleeve
  turn with `anchors().cover`; `setMark`; the ink look as the only
  reachable look, no print geometry built. New optional contract
  members: `setAsk(on, { over, instant })`, `setQuestion(band)`,
  `setAnswering(on)`, `setBlankBand('cut'|'uncut')`,
  `turnSleeve(index, { cover, instant })`, `setMark(index)`. Strict
  fails kept: T2 to T5 headshells 156, 217, 89, 52u (300); track text
  zones and whole-or-absent; DECK E1, and E2 at 3440; MAIN deck share
  28.8%; the pool as a mat; Ask lacks the tinted view through the
  single, the 问 stroke reveal and the halo dimming. Dead modules
  left in place: `scene/lamp.ts`, `scene/sheet-strip.ts`, and old
  branches in `desk.ts`, `camera.ts`, `passes.ts`, `shaders.ts`.
  Lint, tsc and 179 unit tests pass on the orchestrator's runs.
- Assumption taken (the owner is not asked): at rest in MAIN and
  CRATE the platter carries a record, `jade`, with grooves and the
  printed label of the record in hand (壹 on a first visit), since
  §2 names "the platter's disc" in MAIN among jade's jobs and says
  the lit disc on the platter is the largest lit object "in every
  shot". The scene engineer had left the platter bare.
- Pass 2, the pages, DONE (`1003392`, GPT-6 Astra confirmed, 130k
  tokens). Evidence `captures/d03e-pages/` (66 frames, `checks.json`);
  re-run with `spikes/capture-d03e-pages.cjs`. Liner notes for all six
  records, the listing, about, Ask without a canvas, not-found, the
  library's cover painter `components/notes/covers.ts`
  (`prepareCovers()`, `paintCover(ctx, slug, px, theme, palette?)`),
  the phone band 438 → 284 px and out of the pinned position, the
  light active numeral on `rain` at 5.12:1. No old-paper node on any
  rebuilt route. Strict fails kept: F1, F2, D-2, 46, A03-4 (content
  under the fixed band; cover and chrome overlaps); test 44's blanket
  font check; summary contact 1105u below capabilities (96). Tests
  28, 30 and 47 unmeasured (scene side). Still importing
  `components/print/**`: `app/globals.css` (six CSS imports),
  `app/v4-print/**`, `scene/crate.ts`, `scene/scene-harness.tsx`,
  `stage/needle-stage.tsx`, and the dead old stage modules. Seen by
  the orchestrator: a project's first screen reads well; covers in
  3×3 cells look pixelated at 440 px; ProcGen's lower half is empty.
- The stage, second turn, DONE (`5b1b181`, GPT-6 Astra confirmed, 290k
  tokens). Evidence `captures/d03f-stage/` (`checks.json`, 254 logged
  inputs, `handoff-strip.png`, `ask-open-strip.png`). The scene's Ask,
  sleeve-turn and mark API wired (handoff mounted in the same tree,
  cover box within 0.00001 px); the record in hand on the platter at
  rest; the road by real inputs in normal and reduced motion, with
  history, deep links and invalid URLs; scripts-off fixed; the
  stage's tests in the unit run (`tests/unit/needle-stage.test.ts`);
  the capture script's busy guard exempts sequence frames and the
  development indicator is hidden. Strict fails kept: tests 22, 23;
  16u solid clearance in nine desktop captures; tests 12, 16, 24, 25
  incomplete; SSR first paint is the summary, not the spec's lead-in.
- THE OFFICIAL CAPTURE RUNS END TO END: `captures/d03f-dryrun/`, 165
  captured, 5 absent, 4 missing. Missing: `E1-loading-ready` and
  `SEQ-loading-end` (arrival starts during the still), `L2-lamp` and
  `L2-mask-V16-light` (8,185 desk-top pixels in the light mask).
  Absent: the two scrolled E6 frames with their T17 sheets (no
  `#element` hook on the pages) and `E7-covers` (no `[data-cover]`).
- Pages, short second turn, DONE (`ee05c99`, GPT-6 Astra confirmed,
  215k tokens). Evidence `captures/d03g-pages/` (open
  `covers-dark-comparison.png`). Covers at device pixels from 160 px
  up; the six compositions and lettering restored; capabilities and
  contact 96u apart (the sheet is now three screens, 2979u, a kept
  fail against two); F1 on visible rects: 0 of 931 states fail.
  Fails kept: 28, 30, 44, 46, 47, A03-4, F2 (6 states), C-3.
- Bar at `ee05c99`, the orchestrator's runs: lint, tsc, 184 of 184
  unit tests, one build (20 routes).
- Capture gaps closed (`d8afa49`, GPT-6 Astra confirmed, 244k tokens):
  `#element` on the project page's figure, `data-cover` on the listing,
  the loading still held at READY, L2 from the scene's slab masks. The
  full capture runs clean: `node docs/redesign-v4/capture-v4.cjs <name>`
  (about 8 minutes, dev server on `localhost:3000`). E12's second
  frame can be sampled early; if it comes out missing, re-run
  `--only=E12` at the same commit and note it in the folder's index.

### Round 3 (2026-11-22): the first scored round on Needle Drop

- `reviews/15-round-3.md`, `scores.md`, captures `captures/round-3/`
  at `d8afa49`. Two fresh reviewers by axis (stills: 1, 3, 6, 7 with
  H2, H3, H4, H5, H7, H8, H9; road: 2, 4, 5 with H1, H6, H10), both
  `claude-gpt-6.1-sol` confirmed, 149k and 170k tokens, site in view.
  Reuse the two briefs' shape for the next round (they are in this
  session's transcript; the file lists are in the review).
- Raw 8, 8, 8, 9, 8, 7, 8. Capped 6, 8, 7, 9, 3, 6, 6. Minimum 3.
  H2 fails (the top band clips objects and chrome at V21 and V32; the
  plate's pool is cut). H5 fails on one crop (the way-back plinth's
  text end). H6 fails. H1, H3, H4, H7, H8, H9, H10 pass. All three
  tripped caps audited against the captures and held.
- **OWNER INPUT NEEDED, AND IT NOW HOLDS A SCORE: H6.** 熊浩辰 is shown
  as his name (E1, E3, E8) and is not in `lib/portfolio/profile.ts`.
  Only he can add it (agents may not edit the fact files or the
  approvals). Until then axis 5 is capped at 3 whatever else is
  fixed. Do not remove the name: he asked for it. Carry on with every
  other finding; without H6 the minimum is 6.
- Amendment 04 DONE (`f26f82f`, `direction-03-amendment-04.md`, Fable
  5.2 confirmed, 155k tokens, unrendered). §1 words never leave their
  record (lead-in grooves across every plinth; `ESC` on the way
  back's label; canvas rows right-aligned to numerals at L+400; the
  `jade` rule as long as its line; no other divider). §2 the project
  page (neighbours on the first screen; the ring disc deleted, facts
  as upright rows; one gatefold per record, only Song of Maka's
  written). §3 a quiet field (band 128u with 64u Sides on every
  route; name block within 360 × 240u; MAIN pulled back to 20%
  objects; field 60% at V16 and 70% at V21 and V32). §4 brush and
  wash (the player tight, the room washed; flat fills, tide lines,
  dry breaks, boneless leaves; three proof regions in MAIN). §5 the
  sleeve opening into the notes. Build order by score: §1, §2 (e),
  §3, §4, §2's rows and gatefold, §5.
- **GPT-6 ASTRA IS OUT UNTIL 2026-11-25 12:13 (New York):** both Astra
  engineers died on its weekly limit at 15:26 on 2026-11-22. Their
  briefs as given are in `briefs/r3-stage-fixes.md` and
  `briefs/r3-pages-amendment-04.md`.
  Assumption taken (the owner is not asked): engineering goes to
  `portfolio-engineer` (Fable 5.2), which the override names as the
  engineer, ONE AT A TIME so the orchestrator and design are not
  starved of the same Fable budget. If Fable's limit hits as well,
  wait for the reset; do not substitute any other model. The reviewer
  must be `claude-gpt-6.1-sol`; whether it shares Astra's limit is
  not known. If it does, round 4 waits until the 25th: never score
  with another model.
- Round 3 engineering fixes, INTERRUPTED (`c094678`, GPT-6 Astra
  confirmed). Evidence `captures/r3fix-stage/` (`checks.json`). Done
  and passing by its checks: objects and chrome whole below the band
  at the three widths in five shots and both themes; the index in the
  band with equal margins; the plates' pool whole; the crate's
  hover, lift, title and click agreeing by pointer, arrows and
  numbers; the capture script clicks the sleeve it hovered. NOT done
  (its own checks fail): return labels; a flat ground behind
  lettering (in light the wall's edge still crosses the name); one
  `h1`; the `capture-v4` dry run (`captures/r3fix-dryrun/` is
  incomplete); covers from the library's painter.
- Amendment 04 §1 and §2 on the pages DONE (`4909a11`, Fable 5.2
  confirmed, 306k tokens). Evidence `captures/r3fix-pages/` (41
  frames, `checks.json`); re-run with `node
  docs/redesign-v4/spikes/capture-d03e-pages.cjs --r3fix`. The tree
  compiles again: lint, tsc and 185 unit tests pass on the
  orchestrator's runs. Lead-in grooves on every plinth (SVG, server
  rendered); `ESC` on the way back's label; no bare control on the
  DOM pages; rules trimmed to their line's ink; neighbours on a
  project's first screen; the ring disc gone, facts as upright rows;
  six gatefolds, each heading OUTCOMES with `outcomes[0]` (the
  engineer's reading of "the same rule"; the other reading would
  head a different track per record: for the design lead). Kept as a
  fail: §1 test 1, the window test (6,305 of 49,729 windows; sleeve-
  unit text and captions cannot pass it as written: needs a design
  ruling). The canvas-free Ask no longer takes a typed question. Seen
  by the orchestrator in three frames: a project's first screen and
  Song of Maka's gatefold read well; Tencent's gatefold is its cover
  again beside a quote; the grooves on plinths are faint.
- The stage on the compact band DONE (`9d035ed`, Fable 5.2 confirmed,
  449k tokens; brief `briefs/r4-stage-band.md`). Evidence
  `captures/r4-stage/` (`checks.json`), `captures/r4-dryrun/` (174
  captured, exit 0; lamp 1.25 dark, 0.92 light). Lint, tsc and 185
  unit tests pass on the orchestrator's runs. Band 128u with 64u
  Sides on every route; name block in its box; MAIN at 19.5%
  objects, field 65.0 / 70.9 / 76.6% at 1920 / 3440 / 3840 (1920's
  object share binds, held by `MAIN_PAD = 28` in `feed-scene.ts`);
  canvas rows right-aligned to numerals; `CUT A NEW QUESTION`,
  `LINER NOTES` and the weather tag as loose Sides; the typed
  question retired on the stage (L5 is three pressed questions,
  `E11-typed` became `E11-third`); return labels by level (one case
  unbuilt: desktop without WebGL); one `h1`; flat ground behind all
  lettering in 36 frames. Kept as a fail: amendment 04 §1 test 1 on
  captions (needs a design ruling). `/projects` has no `h1`.
  FAULT TO REVERSE: DECK and ASK were turned to 78° and square to the
  wall, outside amendment 01 E (50° to 62°); the table's supports no
  longer show (H2 risk at V21 and V32). E12's frames are 5.4 s apart
  (the rubric: about 2 s).
- DONE (4585b04, Fable 5.2 confirmed from the session log, 535k
  tokens; lint, tsc, 185 unit tests and one build pass on the
  orchestrator's runs): the scene's ink turn on
  `briefs/r4-scene-ink.md`. DECK and ASK back inside amendment 01 E
  (pitch 61.5, yaw 7; supports showing at the three widths); amendment
  04 §4 built in every shot (lamp 1.26 dark, 0.98 light); no bare
  control on MAIN, DECK, T1, ASK; E12 about 1.8 s; plates re-rendered.
  Kept as fails: E-1's area clause; §4 test 1 (1 to 4 px specks at
  dash ends); §1 test 1 on captions (56 of 887 DECK, 111 of 905 ASK);
  F-3 on `plate-phone-dark` (71.2% against 70%). Open: the kettle and
  cup still read as flat shapes; lantern halo steps and panel ribs are
  non-token hexes; the ribbed panel is not drawn in DECK and ASK; the
  day light leans right; at 3840 the stylus leader crosses the crate's
  cover; a fact row carrying a link in a track or Ask answer is still
  a bare control; §5 (the notes landing) NOT STARTED.
- ROUND 4 IS CAPTURED AND NOT SCORED. `captures/round-4/` at 4585b04:
  174 captured, 0 absent, 0 missing, exit 0. Both fresh
  `portfolio-reviewer` agents died on their first request: GPT-6.1 Sol
  shares Astra's weekly limit (HTTP 429, resets 2026-11-25 12:13 New
  York). No other model may score. The briefs are ready at a2c07b1
  (`briefs/round-review-stills.md`, `-road.md`, set for round 4).
  Building goes on unscored on round 3's findings and the measured
  fails (an assumption, recorded below).
  NEXT, after the limit resets: lint, tsc, unit, one build at HEAD;
  `node docs/redesign-v4/capture-v4.cjs round-4` again (it overwrites
  the folder with HEAD's frames); launch the two reviewers on the two
  brief files (prompt: "Your whole brief is the file <path>. Read it
  first and follow it exactly."); confirm both are
  `claude-gpt-6.1-sol` from the session log; write
  `reviews/16-round-4.md`, the row in `scores.md`, the cap audit.

- DONE (ef92f58, portfolio-design, Fable 5.2 confirmed):
  `direction-03-amendment-05.md` (captions tested on the T17 grid, the
  first wording's fail kept; regions a to c restated; ribbed panel
  absent in DECK and ASK accepted; day light accepted, L2 light target
  0.98; the crate hidden in DECK and ASK at every width) and
  `DESIGN.md` in line with amendments 01 to 05. No test in it has been
  run; DECK at V32 without the crate is unseen (fallback named in the
  amendment: the leader passes behind the crate).
- PARTIAL (f771305, Fable 5.2, cut off by the 5-hour Fable limit at
  about 18:45 New York; lint, tsc, 185 unit tests pass; no build, no
  official capture): on `briefs/r5-landing-ink.md`, item 1, the notes
  landing (amendment 04 §5), is built and passes its own script
  (`captures/r5-scene/checks.json`; one earlier wording of the
  no-blend test is listed as a fail); item 2 (the tea set's wash) was
  in progress; items 3 (token hexes) and 4 (specks) fail as left.
- IN PROGRESS (launched 20:35 New York, 2026-11-22):
  `portfolio-engineer`, alone in the tree, on the same brief file; its
  "Continuation" section holds the state and adds amendment 05's
  changes. It writes `captures/r5-scene/PROGRESS.md` after each item.
  If it is cut off: check tsc and lint, commit what compiles, append
  the state to the brief, relaunch. When it returns: confirm the model
  from the session log; lint, tsc, unit; open the landing strip, the
  tea crop in both themes, DECK at V32; commit; one build. Scoring
  still waits for 2026-11-25 (see ROUND 4 above).
  Not yet assigned: `/projects` has no `h1`; `app/globals.css` still
  imports print CSS; scene sleeves use the old painter; the gatefold
  heads OUTCOMES on all six; `CLAUDE.md` describes the old site (R6).

- ROUND 4 SCORED (28b3f88; supersedes "ROUND 4 IS CAPTURED AND NOT
  SCORED" above: the owner said on 2026-11-22 that the GPT limit had
  reset and that Astra and Sol may be used when needed, as when Fable
  runs out). Raw 8, 8, 9, 9, 9, 7, 10; capped the same but axis 5 at 3
  under H6 (the owner's, see below). H2 and H5 pass. Review
  `reviews/16-round-4.md`. The frames are 4585b04's: the landing and
  amendment 05 are not in them. Rounds with no axis improved: 0.
- IN PROGRESS: `portfolio-design` on `briefs/r5-design-amendment-06.md`
  (six rulings: ink edges, the quiet field, current place, the crate's
  cue, a composed element per project, the summary's name).
  NEXT, when the engineer and amendment 06 are both back: commit each;
  then two writers with disjoint files: `portfolio-engineer` (Fable)
  on `components/feed/scene/**` and the plates (amendment 06 §1, §2);
  `portfolio-engineer-astra` on `components/feed/stage/**`,
  `components/notes/**`, `app/**` (§3 to §6, `/projects` `h1`, the
  print CSS import). Add focus and scrollbar frames to the capture
  (`EX-focus-…`, `EX-scroll-…`) and to the stills brief (axis 3's 10).
  Then lint, tsc, unit, one build, `capture-v4.cjs round-5`, two fresh
  Sol reviewers, `reviews/17-round-5.md`.
- SEEN 2026-11-22 about 21:00 New York, not this session's doing, left
  untouched and unstaged: tracked files deleted in the working tree
  (`concepts/web-concept-*.png` ×5, `even-terminal-*.log` ×3). No agent
  log of this session names them. Never stage them; the owner decides.

- OWNER, 2026-11-22 about 21:20 New York: he added `chineseName:
  '熊浩辰'` to `lib/portfolio/profile.ts` (his edit, uncommitted in
  the working tree; commit it together with the fixture fix, never
  alter it). This answers H6 once the site reads the name from the
  file. What it broke, measured: tsc fails in two fixtures
  (`tests/unit/profile.test.ts:11`, `tests/unit/serializers.test.ts:63`,
  the new required field); `tests/unit/content-approval.test.ts` fails
  (the profile's hash in `content/portfolio-approvals.json` is stale).
  The fixtures are an engineer's to fix (Astra's brief). The approvals
  file is the owner's alone: he runs `npx tsx
  scripts/record-approvals.ts`; until then that one unit test stays
  red and is reported as red. Also for Astra: every hardcoded 熊浩辰
  (`components/feed/stage/headers.tsx`, `components/notes/chrome.tsx`,
  `summary-sheet.tsx`, `app/about/page.tsx`) reads
  `PROFILE.chineseName` and carries `data-fact="profile.chineseName"`.
  For the road reviewer's brief: L3 is no longer empty; say that the
  diff is the owner's own addition of that field.

- STATE at d231a27 (2026-11-22 about 23:00 New York). All of the
  following is committed; lint, tsc and 191 unit tests pass:
  e47c550 amendment 06 (six rulings on round 4; no test run);
  c425d44 the owner's `chineseName` and his re-recorded approvals
  (his own edits, committed as he left them; the unit suite is green
  again) with Astra's pages half of amendment 06 (GPT-6 Astra
  confirmed): fixtures, the name read from `PROFILE.chineseName` on
  the DOM pages, Silk deleted, one `[data-own]` element per record,
  `/projects` `h1`; kept fail: the print CSS import stays (8 px differ
  on the dark home without it);
  d231a27 the scene's continuation (Fable 5.2 confirmed): tea set as
  wash, token hexes, amendment 05 built, `captures/r5-dryrun/` clean;
  kept fails in its commit message.
- IN PROGRESS, two writers, disjoint files:
  `portfolio-engineer` (Fable) on `briefs/r6-scene-field.md`
  (`components/feed/scene/**`, `contract.ts`, plates: amendment 06 §1
  and §2, the ribs); evidence `captures/r6-scene/` with PROGRESS.md.
  `portfolio-engineer-astra` on `briefs/r6-stage-astra.md`
  (`components/feed/stage/**`, `components/notes/**`, `app/**`,
  `tests/unit/**`, `capture-v4/**`: the stage's name from the fact
  file, amendment 06 §3 and §4, focus and scroll frames in the
  official capture); evidence `captures/r6-stage/`.
  If either is cut off: check tsc and lint, commit what compiles,
  append the state to its brief, relaunch (Astra may take Fable's
  brief if Fable is out of usage; the owner allowed that).
  NEXT when both are back: confirm models; lint, tsc, unit; open MAIN
  both themes, ASK, the crate with its cue, the band in three states;
  commit each; one build; `node docs/redesign-v4/capture-v4.cjs
  round-5`; in `briefs/round-review-*.md` change round 4 to 5, add the
  new `EX-focus-…` and `EX-scroll-…` frames to the stills list, the
  `[data-own]` frames' IDs if the capture names them, and one factual
  line to the road brief: L3 is the owner's own addition of
  `chineseName`; two fresh Sol reviewers; `reviews/17-round-5.md`.
  Then R6 (CLAUDE.md, DESIGN.md §3, §5, §7, §8 per amendment 06).

- **State at ec99589 (2026-11-22, late):** both writers of the amendment 06 turn are back and committed, models confirmed from the session logs: d332f82 scene (Fable 5.2: brush skips via `scene/breaks.ts`, one steam stroke, dark steps, one leaf cluster, the question single lying flat, 问 16 px) and ec99589 stage (GPT-6 Astra: place Player in nine states, crate cue Player, stage name from `PROFILE.chineseName`, twelve `EX-focus-…` and `EX-scroll-…` frames in the official capture). Lint, tsc, 191 unit tests and the production build pass at ec99589. `captures/round-5/` is the official run of ec99589: 186 captured, 0 absent, 0 missing, 0 errors; lamp 1.20 dark, 0.98 light.
- **Round 5 is being scored** by two fresh `portfolio-reviewer` agents on `briefs/round-review-stills.md` and `briefs/round-review-road.md` (both set for round 5). NEXT: confirm each ran as `claude-gpt-6.1-sol` from its session log; audit any cap and any 9 or 10 against the frames; write `reviews/17-round-5.md` and the `scores.md` row; commit. If a reviewer dies on a limit, do not substitute a scorer: wait and relaunch.
- **New kept fails (never relabel):** a 1 to 3 px speck at the kettle spout's root in region b on every frame; tide coverage 35/43/21% against the ruling's 40 to 70%; the crate break's stagger 33u against 60u; amendment 04 §4 test 3 in its old streak form (superseded by 06 §1); the 70 legacy scroll-F2 samples (unclipped SVG bounds); an intermittent Enter miss in the crate, cause not established. Resolved: the tea join (69 of 70 columns).
- **Seen by the orchestrator, for the next scene turn:** in CRATE (dark) the steam stroke crosses the red lantern; the single's prop strip stays on the slab as a dark block in ASK; `plate-phone-dark` logged one FAIL line in the plate run, not chased; amendment 05 §2's "steam mask whole in box b" was not re-run after the steam moved.
- **Round 5 scored (ddb51b1):** 8, 9, 9, 9, 10, 8, 8, no cap; both reviewers `claude-gpt-6.1-sol`; `reviews/17-round-5.md` with the audit. One scored round with improvement (axes 2, 5, 6 up; 7 down from 10 to 8 on a literal reading of the V21 margins).
- **Now running:** `portfolio-design` on `briefs/r7-design-amendment-07.md`, writing `direction-03-amendment-07.md` (ink as one material over the whole picture; a quieter band in MAIN; V16 chrome pixels at V21; Arrive without debris; E9 header against the plate; focus mark, notes opening as a sleeve, first paint's place label). NEXT: confirm its model; read the amendment; commit it; brief two writers with disjoint files (scene: Fable; stage, pages, capture: Astra), adding what needs no ruling: E10 returning to E3's exact frame (weather), first paint to ready timed in the capture, the steam crossing the lantern in CRATE, the kept fails above; then checks, commits, build, `capture-v4.cjs round-6`, briefs to round 6 with one factual line that the scroll indicator stands at the lower right of scrolled pages, two fresh Sol reviewers, `reviews/18-round-6.md`.
- **State at 360b23a:** amendment 07 is committed (7a06b73; `portfolio-design`, Fable 5.2 confirmed). Two writers are running on it with disjoint files: `portfolio-engineer` (Fable 5.2) on `briefs/r7-scene-ink.md` (§1 one ink, §4 Arrive, the weather clock still outside MAIN, the plates; evidence `captures/r7-scene/` with `PROGRESS.md`) and `portfolio-engineer-astra` (GPT-6 Astra) on `briefs/r7-stage-astra.md` (§3 the c unit, §2 the band at rest, §6(c) first paint DESK, §5 the summary header, §6(a) focus ring, §6(b) notes from the sleeve, capture additions; evidence `captures/r7-stage/`, `captures/r7-dryrun/`). NEXT when both are back: confirm models from the session logs; lint, tsc, unit; open MAIN both themes at 100% and the six ink crops, the band in MAIN, E3 at V21, E9 first, a focus frame, the notes at step 6; commit each lane separately; one build; `node docs/redesign-v4/capture-v4.cjs round-6`; briefs to round 6 (round number, folder, one factual line that the scroll position indicator stands at the lower right of scrolled pages, the first-paint timing lines in L1); two fresh Sol reviewers; `reviews/18-round-6.md`. If cut off: check tsc and lint, commit what compiles, append the state to the brief, relaunch (Astra may take the scene brief if Fable is out of usage).
- **Open for the owner, not blocking:** amendment 07 says that if round 6 still reads as cel with §1 built and passing, the rule to reopen is "no gradient" inside floor washes alone, and that is his to allow.
- **State at f4baf0e (2026-11-23):** the first runs of the amendment 07 turn were both cut short. The scene engineer (Fable 5.2) hit the 5-hour limit before changing any file. The stage engineer (GPT-6 Astra) wrote its edits but its shell stopped executing (safety classifier timed out), so nothing was run in a browser: committed as a checkpoint, 05cdfc9, labelled not verified at runtime (tsc, lint, 193 unit tests pass; routes 200; known fail: the notes' cover does not travel in steps 1 to 3). The owner said the limit had reset and to resume. Both briefs carry a "Continuation" section and both writers are relaunched on them: scene from item 1; stage to verify first, then finish. NEXT is unchanged from the block above (when both are back).
- **State at e239c23 (2026-11-23):** the amendment 07 turn is in: 979a367 stage (GPT-6 Astra, verified in the browser: c unit, band at rest with a DESK Side, first paint DESK, summary header, focus rings, notes from the sleeve, first-paint timing in the capture) and b059b4d scene (Fable 5.2: one ink on every object via `scene/lines.ts`, Arrive rebuilt, the weather clock still outside MAIN, plates). Both models confirmed from the session logs. Lint, tsc, 194 unit tests and the build pass. `captures/round-6/` is the official run of b059b4d: 186 captured, 0 absent, 0 missing, 0 errors; lamp 1.37 dark, 1.01 light; first paint to ready 807 ms, to Arrive end 2813 ms; the return to MAIN is CLEAR.
- **Round 6 is being scored** by two fresh `portfolio-reviewer` agents on the two round briefs (set for round 6). NEXT: confirm both as `claude-gpt-6.1-sol`; audit caps and every 9 or 10 against the frames; `reviews/18-round-6.md`, the `scores.md` row; commit; then act on what is under 9.
- **Kept fails of this turn (never relabel):** amendment 07 §1 tests 1, 3, 4, 6 in part; the Arrive pixel law on 37 of 49 frames (antialiased fringe); the pose in mm at V21 (2 to 17 mm, cause not found; the band is now 128 px there); focus ring added-jade area in 20 of 160 cases; a weather-caption tile at x 800 to 1200 without a whole Side; place words' widths against 2c; amendment 01 C-3; sleeve-to-sleeve on `rule` 18.7%; off-token 1.57% in MAIN dark; `plate-phone-dark` F3 (74 against 70%); `weather.test.ts` stops at a roof assertion before its new case; `r7.head` JSON overwritten (numbers in `captures/r7-scene/PROGRESS.md`); one frame of the 3D sleeve's backing at the notes handoff (wants a synchronous hide in `feed-scene.ts`); the 70 legacy scroll-F2 samples. Open for the design lead: by day the kettle's shade stroke is `jadeDeep`, a new jade mass.
- **Round 6 scored (809be38):** 8, 9, 9, 9, 9, 8, 10, no cap; both reviewers `claude-gpt-6.1-sol`; `reviews/18-round-6.md` with the audit. Axis 7 rose to 10, axis 5 fell from 10 to 9 on an unchanged frame, axes 1 and 6 remain at 8 (axis 1 for three rounds, axis 6 for two). The approach changes for both.
- **Now running:** `portfolio-design` on `briefs/r8-design-amendment-08.md`, writing `direction-03-amendment-08.md`: fills painted as brush strokes instead of outlined polygons; dark as legible as light; first paint and Arrive's first frame as one picture; E9 at V21 composed; MAIN's chrome at rest ruled from scratch and the lit panel quietened; short items for 10s (hover legend, the exact return, Tencent's element). NEXT: confirm its model; read and commit the amendment; two writers with disjoint files as before (scene: Fable; stage, pages, capture: Astra), adding the synchronous hide of the 3D sleeve at the notes handoff (scene) and the kept fails; checks, commits, build, `capture-v4.cjs round-7`, briefs to round 7, two fresh Sol reviewers, `reviews/19-round-7.md`.
- **For the owner, not blocking:** the reviewer asks for "ink variation"; his own direction says "Flat ink objects". The loop keeps to flat; a graded wash would be his to allow.
- **State at 381947d (2026-11-23):** amendment 08 is committed (8551f34; `portfolio-design`, Fable 5.2 confirmed). Two writers are running on it with disjoint files: `portfolio-engineer` (Fable 5.2) on `briefs/r8-scene-strokes.md` (§1 a fill is a stroke, §2 night, §3 frame 0 and Arrive with the `plate-arrive-*` plates, §5 the lit band, leaves and halo, the synchronous sleeve hide, all plates; evidence `captures/r8-scene/` with `PROGRESS.md` and `r8-head.json`) and `portfolio-engineer-astra` (GPT-6 Astra) on `briefs/r8-stage-astra.md` (§5 MAIN without a band: the desk list and the corner; §6(a) the cue as legend; §6(b) the return is E3; §4 the tall screen; §6(c) Tencent's element; §3 first paint over the arrive plate; evidence `captures/r8-stage/`, `captures/r8-dryrun/`). NEXT when both are back: confirm models; lint, tsc, unit; open MAIN both themes at 100%, the six crops, E1 beside E2-0000, MAIN's list and corner, E9 at V21, Tencent's element; commit each lane; one build; `node docs/redesign-v4/capture-v4.cjs round-7`; briefs to round 7; two fresh Sol reviewers; `reviews/19-round-7.md`. If cut off: tsc and lint, commit what compiles as a labelled checkpoint, append a Continuation to the brief, relaunch.
- **Recorded assumptions (the design lead's calls, the owner may overrule):** MAIN at rest has no top band (the rubric's "uncluttered field" over his "livelier top line", in MAIN only); by night the wall is darker and the lit panel is off (his own open item "the lantern and the lit wall rivalling the player" over "the wall more saturated"). Still his alone: a graded wash inside a stroke, if round 7 still says toon.
- **Owner direction 05 (2026-11-23, 1b2372c):** he overruled amendment 08 §5's removal of the top band: "the top navigation bar should be aesthetic as well a unique view of a top menu/navigation bar that usual websites have not seen before." MAIN keeps a top navigation bar. `portfolio-design` is writing `direction-03-amendment-09.md` on `briefs/r9-design-top-bar.md`. The stage engineer (Astra) was already building 08 §5's desk list when he spoke and cannot be reached mid-run: when it returns, commit what is valid (§6(a), §6(b), §4, §6(c), §3 first paint), then relaunch it on amendment 09 with a Continuation in `briefs/r8-stage-astra.md` (the desk list and corner are replaced by the new bar; first paint's lettering follows the bar). The scene engineer's brief is not affected. His second flagged call (night wall darker, lit panel off) was not answered and stands as a recorded assumption.
- **State at e731b5c (2026-11-23):** committed since the owner's overrule: 78e346c the stage checkpoint for amendment 08 (Astra ran out of context, no report; holds the overruled desk list plus the cue legend, the return, the tall screen, Tencent's element, first paint in progress); 22cf74e the scene turn for amendment 08 (Fable 5.2: `scene/strokes.ts`, fills as strokes, six bone strokes, night in three values, frame 0 and Arrive, the lit band, `plate-arrive-*`, `setPlayed`); cb73e1f amendment 09 (`portfolio-design`, Fable 5.2: the top bar is one record too large for the screen, bands as places, the needle in the band you are in; one bar on every state, page and first paint). Lint, tsc and 197 unit tests pass at 22cf74e.
- **Now running:** `portfolio-engineer-astra` alone on `briefs/r9-stage-bar-astra.md` (the bar, removal of the desk list, corner and the old band of discs, Fit, first paint with the bar, 09's tests 1 to 5; evidence `captures/r9-stage/`, `captures/r9-dryrun/`; told to keep its context small). NEXT: confirm its model; lint, tsc, unit; open the bar in MAIN both themes, CRATE, a project page, V21, E1 beside E2's first frame; commit; one build; `node docs/redesign-v4/capture-v4.cjs round-7`; briefs to round 7; two fresh Sol reviewers; `reviews/19-round-7.md`. If it is cut off again: commit what compiles, append a Continuation, relaunch with a still smaller scope.
- **Recorded assumptions in amendment 09 the owner may overrule:** an opaque paper ground behind the bar (not the wall running to the top); weather and theme at the left with the destinations, the right third bare; `NIGHT` and `DAY` in one band. Still unanswered: night wall darker and the lit panel off by night.
- **State at add2014 (2026-11-23):** 20d49a0 is the bar of amendment 09 (GPT-6 Astra confirmed): one record too large for the screen on every state, page and first paint; lint, tsc, 197 unit tests and the build pass. `captures/round-7/` is the official run of 20d49a0: 186 captured, 0 absent, 0 missing, 0 errors; lamp 1.00 dark, 1.06 light; first paint to ready 1436 ms, to Arrive end 3433 ms; the return to MAIN matches E3.
- **Round 7 is being scored** by two fresh `portfolio-reviewer` agents on the two round briefs (set for round 7). NEXT: confirm both as `claude-gpt-6.1-sol`; audit caps and every 9 or 10 against the frames; `reviews/19-round-7.md`, the `scores.md` row; commit; then act on what is under 9.
- **Known before scoring:** the bar's arcs right of ABOUT read as slashes and the oversized-record reading is weak (engineer and orchestrator both saw it; the design lead predicted it), so the owner's "unique view of a top menu" likely needs another pass whatever the score. Kept fails of the bar: 09 test 1 (words drift up to 56 px between states), test 2 (rings leaving the left edge, off-token pixels), test 5 (loud ink 20.55% against 20%); first paint to frame 0 differs in up to 4.4% of pixels.
- **Round 7 scored (5fef1ba):** 9, 9, 9, 9, 10, 8, 9, no cap; both reviewers `claude-gpt-6.1-sol`; `reviews/19-round-7.md` with the audit. Six axes at 9 or above; axis 6 alone under, at 8 for the third round ("gouged woodcut shapes, not ink washes"; the contact slip runs off the frame; E9's first screen loose; serrated or doubled contours; dark supports). Axis 1 rose to 9 with the new bar; axis 7 fell from 10 to 9 on the bar's bare focus circle.
- **Recorded assumption (the owner may overrule; review 19, "The rule about flat"):** from round 8 a wash may grade between token hexes inside a stroke. His own words are "more ink like, sort of like chinese traditional painting"; "flat ink" was the option he chose against glass; the gradient ban is DESIGN.md's. The flat picture is kept at `20d49a0`.
- **Now running (relaunched 2026-11-23 after the first run hit the 5-hour limit before writing anything; the owner said the limit was lifted):** `portfolio-design` on `briefs/r10-design-amendment-10.md`, writing `direction-03-amendment-10.md` (the graded wash and brush endings; contour and night; the contact slip and E9's first screen; the bar read as a record with a groove-vocabulary focus mark; idle life). NEXT: confirm its model; read and commit; two writers with disjoint files (scene: Fable, ink; stage, pages, capture: Astra, the bar, contact, E9, and the capture's road walked with a non-default record), each told to keep context small; checks, commits, build, `capture-v4.cjs round-8`, briefs to round 8, two fresh Sol reviewers, `reviews/20-round-8.md`.
- **State at ae1b3a9 (2026-11-23):** amendment 10 is committed (2d9c16e; `portfolio-design`, Fable 5.2 confirmed, second launch). Two writers are running on it with disjoint files: `portfolio-engineer` (Fable 5.2) on `briefs/r10-scene-wash.md` (§1 the grade, the wet edge, tapers and lifts, the airbrush bound; §2 one contour, night bone strokes in ink, night supports; all plates incl. the summary plate for §3(b); evidence `captures/r10-scene/` with `PROGRESS.md`, `checks.txt`, `r10-head.json`) and `portfolio-engineer-astra` (GPT-6 Astra) on `briefs/r10-stage-astra.md` (§4 the bar's long rings, one gap, focus as a grooved record; §3(a) the contact card from under the bar; §3(b) E9's first screen; capture: `E8-mid`, `E3-idle-a/b`, the road walked with record 叁; evidence `captures/r10-stage/`, `captures/r10-dryrun/`). NEXT when both are back: confirm models; lint, tsc, unit; open MAIN both themes at 100% (wash or airbrush?), two crops, the bar in both themes (record or stripes?), the card mid and open, E9 first, a focus frame; commit each lane; one build; `node docs/redesign-v4/capture-v4.cjs round-8`; briefs to round 8 (add `E8-mid`, `E3-idle-a/b` to the lists with one factual line each); two fresh Sol reviewers; `reviews/20-round-8.md`. If cut off: tsc and lint, commit what compiles as a labelled checkpoint, append a Continuation, relaunch.
- **The design lead's calls in amendment 10 the owner may overrule:** night bone strokes in `ink` (reversing 08's `glass`); a `topShade` ground under night strokes; where each stroke lands; the contact card hanging from the bar. Still unanswered from before: night wall darker and the lit panel off by night; the bar's paper ground, weather and theme at the left, NIGHT and DAY in one band.
- **State at bceab72 (2026-11-23):** the amendment 10 turn is in: aaab2b7 scene (Fable 5.2: the wash grades, tapers and lifts, night bone strokes in ink, the band as the wall's wash lifting into paper), c7015a3 stage (GPT-6 Astra: the bar's long rings and one gap, focus as a grooved record, the contact card drawn from under the bar, E9's first screen, `E8-mid`, `E3-idle-a/b`, the road walked with record 叁), bceab72 scene follow-up (Fable 5.2: one contour per protected edge, the summary plate native at ratio 1, the airbrush bound's worst cases). All models confirmed from the session logs. Lint, tsc, 200 unit tests and the build pass. `captures/round-8/` is the official run of bceab72: 191 captured, 0 absent, 0 missing, 0 errors; lamp 1.19 light, 1.46 dark; first paint to ready 873 ms, to Arrive end 2879 ms.
- **Round 8 is being scored** by two fresh `portfolio-reviewer` agents on the two round briefs (set for round 8 at 347353d). NEXT: confirm both as `claude-gpt-6.1-sol`; audit caps and every 9 or 10 against the frames; `reviews/20-round-8.md`, the `scores.md` row; commit. If every axis is at 9 or above after caps: R6 (DESIGN.md brought in line with amendments 06 to 10 by `portfolio-design`; CLAUDE.md refreshed, 9,000 characters at most; unused packages; final lint, unit, build; final Handoff) and report to the owner; never push. If not: act on what is under 9.
- **Known going in:** the bar reads as diagonal stripes, not as a record (engineer and orchestrator both; the owner's "unique view of a top menu" is not secured). Kept fails of this turn are in the three commit messages; the night-feet test now passes mostly through a harness change.
- **Round 8 scored (c7a12ef):** raw 10, 10, 8, 9, 10, 7, 8; capped 6, 10, 7, 9, 10, 6, 6 under H2 (the summary's enlarged plate ends in a hard rectangle inside the frame at V21 and V32) and H5 (the bar's rim alone in a crop tile on DOM sheets); both reviewers `claude-gpt-6.1-sol`; `reviews/20-round-8.md`. Both caps are regressions of the amendment 10 stage turn. Axis 6 fell to 7 raw: the graded wash reads as "airbrushed internal bands" and "distorted cel", the sixth wording. Round 7 (9, 9, 9, 9, 10, 8, 9; picture at `20d49a0`) is the best capped result so far.
- **The approach changed (2026-11-23):** ink is no longer ruled one treatment at a time and tested by a full round. Now running in parallel: `portfolio-engineer-astra` on `briefs/r11-stage-caps-astra.md` (the two caps, the heading under the bar, the E5b cue; evidence `captures/r11-dryrun/`) and `portfolio-design` on `briefs/r11-design-bakeoff.md`, writing `direction-03-amendment-11.md` (three ink candidates different in kind, built as `/v4-scene?ink=a|b|c`; a probe protocol read cold by a fresh reviewer from crops; the bar's third attempt with part of the record seen). NEXT: commit both when back (confirm models); brief the scene engineer (Fable) to build the three candidates on the harness with a crop script; run the probe with a fresh `portfolio-reviewer` per the amendment (a probe is not a scored round; record it in `reviews/` as a probe); roll out the winner (scene) and the bar (stage); checks, build, `capture-v4.cjs round-9`, briefs to round 9, two fresh Sol reviewers, `reviews/21-round-9.md`.
- **State at afbb83a (2026-11-23):** 3ac6576 amendment 11 (`portfolio-design`, Fable 5.2 confirmed: ink candidates A line, B wash on paper, C silhouette on `/v4-scene?ink=0|a|b|c`; the probe protocol §2; the bar with the record's centre on screen §3). 6a6675c the stage fixes after round 8 (Astra confirmed): H2's finding cured as measured (the summary plate runs to the right edge, brushed left edge and foot); H5's only partly (16 ring-bearing tiles still fail on the 200 px grid), kept as a fail; headings clear of the bar; the cue follows the shot. Lint, tsc pass; 201 unit tests pass (one `phase-runner` test failed once while files were changing under it and passed alone).
- **Now running, disjoint files:** `portfolio-engineer` (Fable 5.2) on `briefs/r11-scene-bakeoff.md` (the switch, the capture `--r11 --ink=<s>` into `captures/r11-bakeoff/src-<s>/`, the gate, candidates in the order C, A, B; the default picture must not change) and `portfolio-engineer-astra` on `briefs/r11-stage-bar-astra.md` (amendment 11 §3; the tile rule on the real grid; probe captures in `captures/r12-bar-probe/`).
- **NEXT, the probes (not scored rounds):** when the scene sets exist, copy each `src-<s>` to `captures/r11-probe/set-<letter>/` under letters drawn at random, keep the key outside the repository (the scratchpad), move the `src-*` folders out of the repository too, and launch one fresh `portfolio-reviewer` with amendment 11 §2's four questions quoted, the two owner references, and nothing else (no history, no word list). Match its words to §2's lists myself; the control must lose or the probe is void. The bar's probe in the same sitting (`r12-bar-probe/`: "What is this? One sentence."). Record both in `reviews/21-probe-ink-and-bar.md`. Then: roll out the winner (scene engineer; plates), commit, build, `capture-v4.cjs round-9`, briefs to round 9, two fresh Sol reviewers. If two candidates win or none does twice, or the bar loses: the E3 pairs and the reviewer's words go to the owner (amendment 11, "Owner's decisions"); keep building what does not depend on his answer.
- **State at 3d94f8f (2026-11-23):** b214389 the bake-off harness with candidates C and A (Fable 5.2 confirmed); a5dcfc1 is the OWNER'S OWN commit "deletes" (his removal of the five concepts images and three even-terminal logs, the handoff file, and, because it took the whole working tree, the stage engineer's bar of amendment 11 §3, Astra confirmed); 8eea8f8 `reviews/21-probe-1-ink.md`. Lint, tsc and 201 unit tests pass at a5dcfc1. The tree is clean: the eight deletions are no longer pending.
- **Probe 1 (not a scored round):** key K = A, M = C, R = control. The control lost (valid); no candidate won (the clause "not met" six of six); C first beside the owner's pictures, lacking "richly broken, scratched and granular black surfaces" and "luminous depth through overlapping glass". C is kept; its changed form is C′.
- **Now running:** `portfolio-engineer` (Fable 5.2; the owner said the limit was lifted after a run died on "Fable limit, resets Nov 27") on "Continuation 2" of `briefs/r11-scene-bakeoff.md`: the fibre field, `ink=d` (C′), then `ink=b` if room; sets into `captures/r11-bakeoff/src-d`, `src-b`. And one fresh `portfolio-reviewer` on the bar's cold probe (`captures/r12-bar-probe/`, then the page, then fourteen tiles).
- **NEXT:** write the bar's probe into `reviews/22-probe-bar.md` (wins if it says record or vinyl and needle, stylus or arm unprompted, none of logo, icon, pipes, slashes, dividers, tabs, and attributes each tile; if it loses, both bars go to the owner and no fourth is ruled). When the scene sets exist: probe 2 with the control, C, C′ and B if built, new random letters, key in the scratchpad, a fresh reviewer, the same four questions; `reviews/23-probe-2-ink.md`. A winner is rolled out (scene; plates; Arrive; the other shots), then build, `capture-v4.cjs round-9`, briefs to round 9, two fresh Sol reviewers. A second empty probe goes to the owner with the E3 pairs and the words. If Fable is out again: Astra may take the scene brief (the owner allowed that).
- **State at 3b29326 (2026-11-23):** 8cd6aa8 the fibre field and candidate D (C′) on the harness (Fable 5.2 confirmed); 6b917bc `reviews/22-probe-bar.md`; e433902 `reviews/23-probe-2-ink.md`. Lint, tsc, 201 unit tests and the build pass. The site's default picture is still round 8's graded wash (`ink=0`); the bar in the tree is amendment 11 §3's (the record in the corner).
- **Both probes are empty and both decisions are now the owner's (amendment 11, "Owner's decisions"):** (1) **the ink**: twelve of twelve "not met" over two fresh reviewers; the control lost both times; beside his two pictures the silhouette family was first both times (C in probe 1, D in probe 2). The pictures are in `captures/r11-bakeoff/src-0|a|c|d/E3-light.png`, `E3-dark.png`; round 7's flat strokes at `20d49a0`. No further treatment is ruled without him. Candidate B was never built. (2) **the bar**: read cold as "a website navigation bar with a record-player drawing at the left", rings as "menu dividers", 6 of 14 tiles known alone; the design lead rules no fourth without his word; the third stays in the tree.
- **Now running, independent of his answers:** `node docs/redesign-v4/capture-v4.cjs round-9` on 3b29326, to confirm that round 8's two caps (H2, H5) are cleared and to score the third bar, the contact card and the rest as they stand. NEXT: check the frames (E9 at V21 and V32, the bar's tiles); two fresh Sol reviewers on the round briefs (set for round 9); `reviews/24-round-9.md`, the `scores.md` row; commit; report to the owner with both decisions. Axis 6 is expected to stay under 9 until he decides the ink. While waiting on him: the finish pass that does not depend on the picture (unused packages; CLAUDE.md refreshed to the present state, 9,000 characters at most; DESIGN.md brought in line with amendments 06 to 11 except §5, which waits for the ink).
- **Round 9 scored (4dfecd0):** raw 8, 10, 8, 9, 10, 7, 8; capped 6, 10, 7, 9, 10, 6, 6, the same capped scores as round 8: **the first scored round with no axis improved** (the stop rule is six in a row). Both caps are the third bar's: H2 (its record emblem is cut by the page's corner at V21 and V32, read literally) and H5 (its word tiles, read more strictly than in rounds 7 and 8). Round 8's two regressions are cured. Both reviewers `claude-gpt-6.1-sol`; `reviews/24-round-9.md`. Round 7 (9, 9, 9, 9, 10, 8, 9) is still the best capped result.
- **With the owner (asked twice, no answer yet; nothing below waits on him):** which ink picture the site keeps and whether the rubric's ink clause stands as worded (reviews 21, 23); which bar, or another idea (review 22).
- **Now running:** `portfolio-engineer-astra` on `briefs/r13-stage-bar-restore-astra.md`: the bar back to round 7's rings (amendment 09: no drawn record, nothing on the frame's edge), keeping zero word drift, the grooved focus mark, the card, the rim beside its last word and the tile rule on the 200 px grid; evidence `captures/r13-dryrun/`. NEXT: confirm its model; lint, tsc, unit; open E3 at V16 and V21 and the E3 and E9 crop sheets; commit. Then, unless the owner has answered: the finish pass that does not depend on his decisions (unused packages `@pmndrs/vanilla`, `postprocessing`, `three-mesh-bvh`, `client-only` if nothing imports them; CLAUDE.md refreshed to the present state, 9,000 characters at most; DESIGN.md brought in line with amendments 06 to 11 except the ink section, by `portfolio-design`), then a scored round 10 to confirm the caps are gone. Do not rule another ink treatment or another bar without his word.
- **PAUSED FOR THE OWNER (2026-11-23, at 3ee97ab).** He answered the open decisions in his own words (`owner-direction-06.md`: too busy; keep the ink shader; more minimal and modern after his Chinese references; bring back the jazz-bar lighting) and then instructed: "Ask clarifying questions before you generate a new prompt a fresh new round of rubrics and start implementing and creating the fixes again." This overrides the unattended rule not to ask him questions. The orchestrator has asked; **launch no designer, engineer or reviewer until he answers.** No image arrived with his message; he has been asked which references he means. State of the tree: e81b890 the bar back to round 7's rings (Astra confirmed); 9fd62de and after, CLAUDE.md refreshed (8,994 characters); the picture is still round 8's graded wash. `captures/round-10/` is a capture of that tree, taken before he spoke and **not to be scored** (he has rejected the picture as too busy). When he answers: record his answers in `owner-direction-07.md`; if he asks for a new rubric, draft revision 3 for his approval (the present `rubric.md` is frozen and is his); then one design ruling from his words, then build.

## Run C: direction 13 (START HERE; written 2026-11-24)

The owner tested the live site and gave a new direction; the conversation
that took it grew too large, so a new one builds it. This section is all
a new orchestrator needs with `owner-direction-13.md`, AGENTS.md "Active
task override — Redesign v4" and CLAUDE.md. Everything below "Run B" is
history. The prompt that starts the run is `NEXT-PROMPT.md`.

**Where things stand (at 7b0ff25, branch `redesign/v4`, nothing pushed):**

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
  nothing else. NOT TYPED YET. After it is typed the approvals no longer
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

- **C1. NOT STARTED.** Three agents in one message, disjoint files:
  `portfolio-design` on `briefs/r26-design-amendment-09.md` (writes
  `direction-04-amendment-09.md`); `portfolio-engineer-astra` on
  `briefs/r26-stage-about-text-and-speed-astra.md` (draft B, the about
  snapshot, `capture-v4/speed.cjs` as `--only=SPEED`, stale checks);
  `portfolio-engineer` on `briefs/r26-scene-speed-and-plain-points.md`
  (speed; nothing removed in any view; the three real stems out; the
  lantern's ribs out; plates; `--b5`, `--b6`).
- **C2. NOT STARTED.** When amendment 09 is in: commit it; write
  `briefs/r27-scene-*.md` and `briefs/r27-stage-*-astra.md` from its
  "Order" with his sentences quoted; launch both; relaunch each from its
  PROGRESS.md until done. SPEED before and after each scene run, numbers
  kept here.
- **C3. NOT STARTED. The jade bake-off** (amendment 08 section 1): brief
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

## Run B: direction 07, rubric 3 (history; written 2026-11-23; Run C above is the start)

The owner answered the clarifying questions (`owner-direction-07.md`, his words in full, with six images in `refs/owner/d07-*`). Everything above this section is the history of the run under rubric 2.3 (rounds 3 to 9, two probes); its kept fails stay kept, but its amendments 08 to 11 are superseded where direction 07 differs. The pause is over.

**What he decided, in short:** the result is too busy. Picture: the *line* candidate with a few ink strokes placed where they matter, minimal and modern after `owner-6-glass-pagoda-silhouette`; the bamboo screen back as a screen; a clean floor; objects spaced out, the record boxes off the ground, boxes and player smaller. Light: dark by default, real time, after `owner-8-red-lantern-interior` with objects glowing as `owner-1-glass-turntable`; the light theme stays, tuned second. Bar: no squiggly foot; a record at an angle that spins, one big pointer moving between the choices, simple, glass detail; Night/Day its own display; the tonearm not on every control; no `PICK A RECORD`. Nothing else cut; information rearranged and not repeated; ordinary components allowed in the site's material (an overlay's scrim is mist). Ask: a 问 gourd; clicking it lets a figure of glowing fragments rise (the manner of his Guide frames), with a camera move and a new interface. Pages: fine for now. Process: a new rubric without his approval (done), one checkpoint, then unattended.

**Done:** B0 `owner-direction-07.md`, `owner-direction-final.md` (a0fc423); rubric revision 3 in `rubric.md`, 2.3 kept as `rubric-2.3.md` (e219222); `NEXT-PROMPT.md` rewritten.

**Steps:**
- **B1 DONE (5de832b): the design ruling.** `docs/redesign-v4/direction-04.md` (`portfolio-design`, Fable 5.2 confirmed from the session log; 166 lines): four ink strokes and one clean line; the glass screen with bamboo and one clean floor; one long table with everything off the ground; the lantern as a real light; the bar as a turning record with one needle on a rail and a Night/Day window; no idle cue and a table of repeats to remove; mist for overlays; the gourd, its rise and its figure; the pages; the checkpoint set (twelve stills, five questions). Both engineer briefs are written and committed (3768fe7): `briefs/r15-scene-first-cut.md`, `briefs/r15-stage-first-cut.md`. **The owner asked that the engineers be started from a new conversation: `NEXT-PROMPT.md` is that prompt. Nothing was launched in the session that wrote it.**
- **B2 DONE (2026-11-23; scene 016e951 and 1292893, stage 5c4726a, 1ab6111 and 39fa26d): the first cut.** Launched on be99d38. Scene: `portfolio-engineer` on `briefs/r15-scene-first-cut.md`, first run (progress in `captures/b2-scene/PROGRESS.md`). Stage: `portfolio-engineer-astra` on `briefs/r15-stage-first-cut.md`, first run (progress in `captures/b2-stage/PROGRESS.md`; it is relaunched once after the scene is in). Neither model is confirmed until its session log is read on return. On each return: confirm the model from the session log; lint, tsc, unit; open the frames; commit that lane's own files only, fails kept; never stage `docs/agent-handoff.md`. As briefed: Launch both engineers on their brief files in one message. The scene brief is more than one turn: commit what compiles and relaunch from `captures/b2-scene/PROGRESS.md` until done; then relaunch the stage engineer for what waited on the scene and for the stills. Two writers, disjoint files: scene (Fable; Astra if Fable is out) and stage, pages, capture (Astra). Scope: what the checkpoint set needs, no more. Lint, tsc, unit; commit each lane; plates.
  - **Scene run 1 DONE as a PARTIAL (016e951; `portfolio-engineer`, `claude-fable-5-2` confirmed from the session log, 291k tokens).** All eight items exist on the harness (`/v4-scene`): `light.ts` (the lantern as the one shadow light, swaying and pushable; the disc as glass; the back-lit screen), `gourd.ts` (the gourd, the rise ready at 1,911 ms, 1,800 shards, scatter), one 1,780 mm table, the screen with two free panes and bamboo shadow, one 1.5u line and four strokes as the default picture, ASK's own pose, `contract.ts` additive (target `gourd`, event `ask`, `askReady()`, `pushLantern`, anchors `gourd*`, `gourdMouth`, `figure*`), ten plates. Evidence `captures/b2-scene/` (`PROGRESS.md` with the note for the stage, `checks.txt`). Orchestrator's runs on the shared tree: lint and tsc pass; unit 198 of 199 (run it from a capital-`C:` directory: `cmd.exe //c "cd /d C:UsersalexxDocumentsportfolio3.0 && npm run test:unit"`). Pass: L2 2.43, clipping 0 px, T 62.1% of the frame, gourd 1.265 kettles, the ASK pose, cut to ready. **Fails kept:** `scene/needle-devices.test.ts:17` (asserts ASK is DECK's pose); E13 pool centroid 8.6 px (24); plinth : T 0.259 (0.30 to 0.34); front sleeve : T 0.190 (0.20 to 0.24); kettle : plinth 0.348 (0.36); air 0.062, 0.046, 0.032 T (0.06); table ends 0.014, 0.033 T (0.03); CRATE's lifted cover not whole and the gourd cut; ASK cuts the crate; `make-plate.cjs` fails its assertion at line 128 (plates committed unverified; the summary plate's floor line slopes and its lit wall ends inside the band); one page error on a `components_notes` css chunk; the tea set built at 1.55 times in place of a smaller player (a departure from §3, left for the owner at the checkpoint); `/` and the vinyl road never exercised. Seen by the orchestrator in nine frames: MAIN dark is spare and reads at 320 px as a record player and records, but as a softly lit 3D illustration with a thin line more than as ink (the design lead's own doubt; for the owner); the lantern's light on the table is faint and the push pair barely differs; a brown patch on the floor at the frame's foot in MAIN and DECK; in DECK the crate is absent and two panes are cut by the top edge; the sleeve strip still carries `01` and the numeral square; in ASK the figure reads as rising from the gourd, the lantern is not visibly dimmed.
  - **Stage run 1 INTERRUPTED (5c4726a; `portfolio-engineer-astra`, `claude-gpt-6-astra` confirmed from the session log).** It died on a context overflow ("Prompt is too long") while wiring the scene's gourd events: no report, no `captures/b2-stage/PROGRESS.md`. Checkpointed so nothing is lost; **tsc FAILS at that commit** (`components/feed/stage/needle-stage.tsx(119,293)`, TS18047). In: the bar as a turning record, a row, a rail and one pointer; the Night/Day window with the weather under it; `components/notes/mist.tsx` (one layer on every route); the contact card on mist; the ASK rows with one answer open under 答, `ASK YOUR OWN`, `NOT AVAILABLE YET`; no idle cue; no Arm on any Player; NOTES neighbours previous and next; the records index in DECK and NOTES only; `capture-v4/b2.cjs` (DOM checks; `--checkpoint` writes C1 to C12 and `sheet.html` into `captures/b3-checkpoint/`, never run). Evidence `captures/b2-stage/` (`checks.txt`, 87 of 89 lines pass). **Fails kept:** tsc; the pointer is 28c tall against 64c (the owner: "one big pointer"); the mist dims the frame at night (mean luminance 0.0345 to 0.0275; it is to lighten it); the twelve stills do not exist. Seen by the orchestrator in six frames: a small record with a small tonearm, the rail close to invisible; the window reads as two panes; the mist over the contact card reads as a dark green shade hiding lantern and gourd; in ASK the bar's record and row are absent and the clearing has an oval edge that cuts the lantern; the answer under 答 reads well.
  - **Stage run 2 DONE (1ab6111; `claude-gpt-6-astra` confirmed from the session log, 163k tokens).** tsc restored; picks `gourd` (and the older `single`, `ask`) open ASK; the lantern's body is the scene's push and does not switch the theme; the questions write in on the scene's ask-ready event; the clearing from the anchors; the bar's rail at y 20c, words at y 88c, the record at (112c, 96c), one pointer 74c tall (82c at the desk); the bar above the mist in ASK; night contact lightens the frame (0.0328 to 0.0374). Orchestrator's runs on the shared tree: lint, tsc pass; unit 199 of 199. `captures/b2-stage/checks.txt`: 97 of 99 pass. **Fails kept:** `ASK Escape returns MAIN URL` fails in the full flow (three isolated reproductions pass; unresolved); ASK worst-pixel contrast 5.09 in the full run (8.44 in a targeted follow-up; the full run was not repeated); narrow wrapped layouts move the rail vertically; day contact is dense by the engineer's account (not opened); no `captures/b2-stage/PROGRESS.md` (the engineer declined to write one: this entry stands in for it); the twelve stills do not exist. Seen by the orchestrator: the bar reads as a record and one needle on a rail in both themes; the contact card is a flat straight-edged panel that cuts the lantern over a thin haze, a panel more than mist (the owner's question 5); in ASK an opaque writing field feathers into the scene and figure, gourd and lantern are whole. **How to run the stage's scripts:** DOM checks `node docs/redesign-v4/spikes/capture-d03c-chrome.cjs --b2`; the checkpoint set the same with `--checkpoint` (into `captures/b3-checkpoint/`, with `sheet.html`).
  - **Scene run 2 DONE (1292893; `claude-fable-5-2` confirmed from the session log, 277k tokens). The scene needs no third run for the checkpoint.** The vinyl road runs on `/` by real keys and clicks at night (MAIN after Arrive, crate, flight, T1 to T5, notes and back, the return, `/?ask=1`, a click on the gourd). The lantern hangs 200 mm higher with an even glow and a cone that tilts with it; no pool on the floor; CRATE holds the whole table and the highlighted sleeve lifts until its cover is whole; DECK draws the crate and holds the whole table on plain dark (the screen's light falls to nothing as the lens pitches down: the engineer's rule, not the spec's); ASK at MAIN's yaw, the lantern dimmed to 40%, the crate undrawn at rest; the cover's numeral square gone; plates re-rendered and `make-plate.cjs` passing after three recorded test changes. Orchestrator's runs with both lanes still: lint, tsc pass; unit 199 of 199. By the engineer's measure: L2 1.97 (2.6) by `capture-v4/lamp.cjs` on the slab masks (run 1's shortcut reads 3.09 and is kept as INFO: a change of method); clipping 0; E13 28.3 px (24); T 58.7%; cuts at V16, V21, V32 in four shots 12 of 12. **Fails kept:** T1 and T2 cut the gourd and the lantern (in T1 the lantern's foot shows behind the Night/Day window); plinth : T 0.259 (0.30 to 0.34); front sleeve : T 0.190 (0.20 to 0.24); kettle : plinth 0.343 (0.36); air 0.061, 0.047, 0.033 T (0.06); ends 0.011, 0.033 T (0.03); floor one hex 10 px (after the measure was refined); 18 line pixels moved in E13; `scene/weather.test.ts:84` by hand; `plates.json` F3 on six plates and the light name ground 95.9% (97); `01` before the strip's title is painted in `components/print/covers.ts:165` (owned by neither lane: for B4, with a plate re-render); the tea set at 1.55 times in place of a smaller player. Unmeasured: bamboo counts, the 1.3:1 at the corners, the count of ink forms over 6u, contrast under DOM text, held-frame stillness, 问's height. Seen by the orchestrator: MAIN is one clean dark floor with the wall glowing low; the lantern's light lies on the table as a rust-brown field from the plinth to the tea (the design lead's doubt "warm light on jade may muddy": the owner's question 2) and the push pair plainly differs; CRATE's lifted cover is whole; DECK settles clean (the flight's white marks clear within 8 s; checked by the orchestrator on `/?record=songofmaka`), the band's leader crosses the crate; MAIN still reads as a softly lit 3D illustration with a thin line more than as ink.
  - **Stage last run DONE (39fa26d; `claude-gpt-6-astra` confirmed from the session log, 114k tokens).** Dark when nothing is stored; unique keys on the contact rows; the checkpoint script corrected and run. Orchestrator's runs: lint, tsc pass; unit 199 of 199; **one production build passes at 39fa26d** (20 pages). The stage's full DOM run on the settled scene: 102 pass, 0 fail (the earlier Escape failure was not reproduced; its cause was never found). Kept: narrow layouts move the rail vertically; a theme change during Arrive made one C12 attempt time out (not investigated); day contact mist not opened.
- **B3 DONE (2026-11-23): THE OWNER ANSWERED THE CHECKPOINT; his words are in `owner-direction-08.md` (6a5a29e). The run is unattended again: do not ask him questions.** As it stood while waiting: The twelve stills and `sheet.html` are in `captures/b3-checkpoint/` (local), all opened by the orchestrator; he has been shown the sheet, the live routes, what was built and left out, every kept fail above, and the five questions of direction-04 §10. When he answers: record his words in `owner-direction-08.md`, then B4. Carried into B4 whatever he says: `01` on the sleeve strips (`components/print/covers.ts:165`, owned by neither lane; assign it and re-render the plates); T1 and T2 cutting the gourd and the lantern; the §3 ratio fails; the tea set at 1.55 times; the contact card as a panel that cuts the lantern; the leader crossing the crate in DECK; the light theme (the window covers the last letter of `NIGHT`; the floor shadow); the unmeasured tests of §1, §2 and §4; `scene/weather.test.ts:84`; rain and the awning; `capture-v4.cjs` for rubric 3; CLAUDE.md still describes the site as of round 9 (refresh it after his answer, when the design is final). As first written: Show the owner the checkpoint set that direction-04 lists (stills in `captures/b3-checkpoint/` and the live routes), with at most five questions. Launch nothing until he answers. Record his answer in `owner-direction-08.md`.
- **B4 IN PROGRESS (started 2026-11-23, at d89907e). START HERE.** What he said (`owner-direction-08.md` has his words): the header stands (only "make the needle more realistic"); the table's layout stands ("right place, enough air"); mist "works". To change: the rain ("does not feel realistic": more detailed ASCII or another kind); CRATE ("the covers should be directly facing the viewer"); the bamboo ("too cartoonish"); the two free panes ("two weird silk screens ... strange": they go); the table ("retrofuturist", "more creative"); the awning (the lantern's light shows on it though it blocks the lantern; the build "smoother, with more blueprint lines"); the figure ("doesn't have a form", not like the Guide frames, "more aesthetic"); strokes "a bit more"; "more, smaller lighting sources", warm, "more cinematic", perhaps "a reflective pool that the table is standing on". Frames of the rain and awning he saw: `captures/b4-owner-08/` (the orchestrator's; the lantern's glow prints through the awning as an orange blot).
  - **The design ruling DONE (3c74125): `direction-04-amendment-01.md`** (`portfolio-design`, `claude-fable-5-2` confirmed from the session log, 170k tokens; 178 lines; nothing in it is rendered). It wins over direction 04 where it says "Replaced". §1 the table as the player's valve amplifier, a 1970s console (28 mm top over a shadow gap, a capsule body with one band of detail: grille, a glass window with five valves, two knobs, a jade inlay; two bent-bar sleds; length and every object's place untouched). §2 a ladder of small warm lamps (five valves, a tea warmer, a pilot lamp, four far lamps behind the glass; the wall dimmer) and five built things for "cinematic"; L2 2.4 to 2.8. §3 the whole floor a reflecting pool with no edge in any frame (a mirrored second draw; Fallback: lights only). §4 the two free panes gone; bamboo as soft leaf shadow, 12 to 22% cover. §5 six strokes. §6 CRATE square to the lens, the chosen sleeve always in front, browsing as a ring (Fallback: the built order, squared). §7 rain as streaks and rings in three layers, no glyphs. §8 the awning opaque, the lantern in view under raised eaves, a drafted build of six beats in 2,600 ms. §9 the figure as a closed body of 9,000 small fragments with a head, neck and shoulders on a tail, the field dimmed in ASK. §10 the bar's pointer as a tangential arm with a cartridge. §11 what stands and the five open points (the tea set at 1.55 times stands and the built ratios become the rule; DECK without a wall stands; the leader passes behind the crate; the contact card clears the lantern by 32c; T1 and T2 whole or out). Its own most-at-risk list: the mirrored draw, the figure reading as a figure, the lamps against H3 and "busy". For the round briefs: the pool is the owner's (direction 08), so "one clean ground" is one sheet of water.
  - **The capture set for rubric 3 DONE (f52b2ae; `claude-gpt-6-astra` confirmed from the session log, 189k tokens).** `node docs/redesign-v4/capture-v4.cjs <name>` now gives E1 to E13 and L1 to L5 for revision 3: E11 as four frames per theme (rest; rising, clock-held at 1,000 ms and busy-exempt; ready; answered), E13 as the lantern's two swing ends with the centroid shift in the index (29.07 px), L2 by H3's method on the scene's `slab` and `slab-lit` masks (1.972 dark, 1.000 light; cap 3:1), L5, and index diagnostics for H11 and the dark default. `components/print/covers.ts` no longer prints the two-digit number before a strip's title (plates not yet re-rendered). Orchestrator's runs on the shared tree: lint, tsc pass; unit 199 of 199. Dry run `captures/b4-dryrun-final/` (a tooling run taken while the scene was changing, NOT a snapshot to score): 228 captured, 5 absent, 6 missing, exit 3. **Fails kept:** six `EX-focus` frames missing (no focus marker found on the crate, a summary row and a project link, both themes); five absent (four `EX-scroll` frames whose device direction 04 removed, and `T17-E7-covers`); the bar's rail on narrow layouts moves vertically at 767 px and 390 px (not redesigned); a theme change during Arrive leaves the stage busy while the scene is not (cause not fixed; evidence in `captures/b4-diagnostics/`).
  - **Scene run 1 on the amendment DONE as a PARTIAL (d1651e0; `claude-fable-5-2` confirmed from the session log, 341k tokens).** Built: §4 (panes gone, bamboo as 54 soft sprays), §1 with §5 (the console table: top, capsule body, grille, a window with five valves, two knobs, jade inlay, two sleds; six strokes), §2 (`scene/lamps.ts`: valves, tea warmer, pilot lamp, four far lamps; rim and highlights), §3 (the pool as a mirrored second draw, the first choice; a baked frame 5.2 ms median), §9 (10,500 fragments, a haloed head, neck, shoulders, a shaded torso on a tail; the field dimmed in ASK); `contract.ts` additive (`setAskHover`, `setAskWriting`, anchors `figureHead*`); plates re-rendered. Orchestrator's runs on the shared tree: lint, tsc pass; unit 201 of 201. By the engineer: L2 dark 2.56, light 1.00; clipping 0; E13 33.5 px; the eye test 92.5%; ASK ready about 1,900 ms. **NOT built:** §6 CRATE, §7 rain (still the glyph rain he rejected), §8 the awning, T1 and T2. **Fails kept:** bamboo cover 10.2% (12 to 22); the figure's core cover at the limit (83 to 88% against 85); T1 and T2 cut the gourd and the lantern; six fitted plates fail `make-plate.cjs`'s own check; E13's reflection test passes by the letter only; three departures in the figure (leans 102 mm right; jade and glass swapped in the shading; ready at 1,860 ms). Seen by the orchestrator in five frames: a low retro console with five red valves, on loops over a dark floor with faint mirrored line work (a gloss floor more than plainly water); the far lamps read as orange blots on the wall, one just under the name block; the bamboo is so faint it is close to gone (direction 07: "why did the bamboo screen just disappear"); the top's light is orange-brown; the figure reads as a figure, shoulders flat and boxy; in light the valves read as a row of red zeros.
  - **Stage run 1 on the amendment DONE (0be995b; `claude-gpt-6-astra` confirmed from the session log, 200k tokens).** The pointer redrawn as a tonearm in five parts with every other box of the bar unmoved; CRATE's keys, wheel, numbers and clicks against a six-record ring; `setAskHover` wired; the contact card 80 px clear of the lantern; the leader masked inside the crate's box in DECK; lettering rects handed to the scene; visible focus restored on the crate, summary rows and project links (it was really absent) and the capture's focus test corrected; `capture-v4/b4.cjs`, `square.cjs`, the rain still, six awning frames, 320 px copies. Orchestrator's runs: lint, tsc pass; unit 201 of 201. The stage's amendment checks 77 of 83 (`node docs/redesign-v4/spikes/capture-d03c-chrome.cjs --b4`). **Fails kept:** CRATE's cover square and front-sleeve agreement wait on the scene's ring, `crateFront` and `cover*` anchors; the `DAY` word on the window's back pane in dark is 4.15:1 (7:1); `setAskWriting` is not connected; the narrow rail; five absent capture frames. **For the scene lane:** a theme change during Arrive leaves the stage busy because `createFeedScene.rebuild()` in `scene/feed-scene.ts` disposes a busy inner scene and creates one that is not, with no ready or busy event, so Arrive is never replayed. Seen by the orchestrator: at 200% the pointer reads as a thin tonearm, its warm point a dot standing apart below the cartridge; **the contact card now lies over the record player, the gourd and the tea** (it clears the lantern as ruled, but hides the subject: to be moved to a place that clears both, e.g. the empty wall at the upper right); the leader stops at the crate and resumes beyond it.
  - **Scene run 2 on the amendment DONE (0312960; `claude-fable-5-2` confirmed from the session log, 304k tokens).** CRATE square to the lens (the chosen cover 440.0 px a side, the chosen sleeve always in front, `setHighlight` turning a ring, neighbours drawn only where a frame holds them whole, the road on `/` passing); rain as streaks in three depth layers with rings, splashes and drips and no glyph; the awning opaque, 200 mm higher so the lantern shows under it, a 2,600 ms build of 63 segments and a 1,500 ms removal; T1 and T2 draw no gourd or lantern; bamboo lowered onto the lit band; far lamps as four small points; the pool at 0.30 at MAIN's angle; `contract.ts` additive (`crateFront`, `cover*` anchors, `info().hidden`); plates. Orchestrator's runs: lint, tsc pass; unit 201 of 201. The engineer's last full block: 72 pass, 2 fail. **Fails kept:** bamboo cover 10.6% (12) and near tone 1.24:1 (1.45); frame at V16 23.40 ms median in the full block (16.7), 9.2 alone, not bisected; six fitted plates fail `make-plate.cjs`'s own check; `weather.test.ts` cycle timings by hand; the awning has no cloth wipe, no outer-face test, no anchors or `awning` solid, no waterline; CRATE departs from §6 in three numbers and is still the pulled-back pose in rain; the figure's shoulders unchanged. Seen by the orchestrator in four final frames: CRATE is one cover flat and square with five strips behind it; rain reads as rain with rings on the water and a dark scalloped canopy over a lit table (a few warm streaks stand inside the canopy); the build reads as drafting; in MAIN the bamboo is back as soft sprays, the far lamps are small points and the table's mirror image shows.
  - **Scene run 3 on the amendment DONE (c757b2b; `claude-fable-5-2` confirmed from the session log, 300k tokens). The scene lane is in.** The theme-change lock fixed in the wrapper (busy events held during a rebuild and ended with the matching one; the check fails with the fix removed); bamboo cover 12.3%, near tone 1.39:1; the awning's cloth wipe, unlit outer faces with a mask and test, `awningMin/Max`, the `awning` solid, pole waterlines, no streak through the canopy, whole at V16, V21, V32 under the bar; CRATE in rain square with the awning out; waterlines at sleds and post; the figure's shoulders sloped into arms (neck : head 0.59, core cover 95%); plates. Orchestrator's runs: lint, tsc pass; unit 201 of 201. Last full block 88 pass, 2 fail; the road on `/` passes every step. **Fails kept:** frame at V16 26.30 ms median in the full block, **measured while a game (`ACShadows.exe`) held the GPU at 95 to 97%**: under partial load the medians were 11.0 to 15.8 ms in four states; a clean measure is owed (`node docs/redesign-v4/spikes/capture-d03c-stage.cjs --b4 --only=cost`, with the game closed, which is the owner's to close: do not touch his process); the awning's wipe changes 23.5% of the canopy in its worst 100 ms against a 12% rule (the amendment's two rulings conflict; left as built); six fitted plates fail `make-plate.cjs`'s F3; the figure's cover test now measures arm and chest as separate runs (a change of measure); the pool in clear weather reads as a gloss floor or still water at V16 and as dark ground at 320 px. Seen by the orchestrator: the figure reads as a figure with head, neck, shoulders and arms; the light theme holds in five states (valves faint, the figure with less form than at night); rain on `/` stands clear of the name block.
  - **Stage run 2 on the amendment DONE (20d0682; `claude-gpt-6-astra` confirmed from the session log, 168k tokens). Both lanes of the amendment are in.** CRATE's title, front sleeve and cover agree after every input and the cover is a 440 px square at V16, V21, V32; the contact card clear of both player and lantern (at V16 lower right, still over the gourd, the tea and the right of the table; on the upper wall at V21 and V32); the answer writes in over 900 ms with `setAskWriting`; `DAY` 12.36:1 on a small ink ground, `NIGHT` 7.37:1; the stylus joined to the cartridge; rain off all fifteen text lines. Orchestrator's runs: lint, tsc pass; unit 201 of 201; **one production build passes at 20d0682** (20 pages). The stage's amendment checks 125 of 125.
  - **ROUND 11 CAPTURED (rubric revision 3's first scored round): `captures/round-11/` at b36dc7f**, `node docs/redesign-v4/capture-v4.cjs round-11`, 527 s, 243 captured, 5 absent (four `EX-scroll` frames whose device direction 04 removed; `T17-E7-covers`), 0 missing, no console error, no unmatched fact string; exit 4 is the absent five. L2 dark 2.49, light 1.00 (cap 3:1); E13 shift 33.97 px; first paint to ready 876 ms. Taken while the owner's game held part of the GPU (frames correct, timing figures not clean). Opened by the orchestrator: E3 at V16 and V32 dark, E11-4.
  - **Assumption taken for the scoring (the owner is not asked): the rubric is NOT edited.** Its "Owner's sources" were fixed at direction 07; direction 08 is later. Both round briefs (`briefs/round-review-stills.md`, `round-review-road.md`, b36dc7f) tell the reviewers to read only the quoted section "His words" of `owner-direction-08.md` as owner's sources too, changing no anchor, scale or cap. If a reviewer still caps the pool, the console or the lamps against the rubric's older wording, record it as given and say so in the audit.
  - **Owner, in session, 2026-11-23, after being told a clean frame-time measure was still owed:** "Frame time not important right now, I just want to see the visuals first." So: the frame-cost measure is PARKED (do not spend a run on it, do not ask him to close his game); visuals come first in every fix round. He was pointed to the live routes on `http://localhost:3000` and to `captures/round-11/contact-sheet.png` and its key frames. Anything he says after looking outranks the reviewers' findings.
  - **ROUND 11 SCORED (c03dc69): `reviews/25-round-11.md`, the rubric 3 table in `scores.md`.** Both reviewers `claude-gpt-6.1-sol` confirmed from the session log. Raw 8, 9, 8, 9, 10, 7, 8; **capped 7, 9, 8, 9, 10, 7, 8; minimum 7.** One cap: H11, on the brushed, wavy left and lower edge of the recruiter page's picture (a leftover of round 8; upheld on the frame). Ten caps pass (H2, H3 at 2.49, H5, H8, H10 among them; the pool was taken as the owner's). Under 9: axis 1 (the bamboo reads as a repeated pattern, busier than owner-6; rain adds to it), axis 3 and axis 7 (that one edge), axis 6 (page content collides with the bar on scrolled pages, upheld on three frames; the bamboo neither spare nor a screen; the lantern "a flat orange polygonal mass" and the record "opaque mint bands" beside owner-8 and owner-1; dark detail lost on the front sleeve and the sleds). **Audit: the road reviewer's one anchor-breaking defect, "wrong platter after return", is REFUTED** by a 5x crop of E10 (the label reads Tencent Games); its 9 on axis 2 is kept as given, no fix is sent, and the capture gains label crops so the clause can be read. This is scored round 1 of the count toward "six in a row with no axis improved" under rubric 3 (nothing to compare with yet).
  - **OWNER DIRECTION 09, ANSWERED (85e1a05): the pause is over and the run is unattended again.** `owner-direction-09.md` has his words, two images (`refs/owner/d09-1-vinyl-insert-liner-sheets.png`, `d09-2-jade-vinyl-material.png`), the nine questions with his answers, and a tenth point. In short: ONE project view (choosing a record flies the disc to the platter and that record's sleeve fills half the screen, "the cover first, then it turns or slides to show the insert"; the insert tells the whole project one part at a time, the needle on a band turns it to that part, with an easy index inside it, and a long part scrolls; the other half shows the player and the crate, and "the right side's view of the crate should be the user to click on to view all of the projects"; dark sheet at night, cream by day; "the classic ATLUS UI inspiration from Metaphor and Persona (the camera movement, the different interactions of UI and the objects, etc.)"); ABOUT as the tea's surface growing over the left half, "ensure the view is aesthetic for the right half"; the plain pages kept as fallback and restyled to match; MATERIAL not colour ("keep everything we have, but ... make the materials feel more realistic and translucent matte glass or jade stone rather than blender default graybox objects with lighting and shaders on it"; the disc keeps a faint inner light); BAMBOO: "I also like the new bamboo direction, make the bamboo leaves more realistic", "a few real stems in front, shadows behind" (this overrules round 11's finding that it is too patterned and voids amendment 02 §2); WATER: "make the ground feel more like the tablet is directly on a water surface". Assumptions taken are listed at the end of that file.
  - **Amendment 02 (aa73d70) is HELD and will not be built from as written**: its §2 (bamboo cut to one stand), its record as glass (in §3) and its §5 (slits in the pool) are overtaken; §1 the bar's ground on scrolled content, §3's lantern and table-top light, §4 dark detail, §6 the figure's finer fragments, §7 the contact card above the tea, §8, §9 carry into amendment 03.
  - **OWNER DIRECTION 10 (d7fd8e5), given while amendment 03 was being written:** `owner-direction-10.md` has both messages in full and three images (`refs/owner/d10-1` to `d10-3`). (1) CONTACT: "Add a visible SD card slot in the gourd. When the user clicks on the contact, the camera zooms into the gourd (i dont want any resolution loss here of the object gourd), the SD card pops out, and it expands (full resolution), and shows all of the five links"; the card need not be a literal SD card ("it could look like a nintendo cartridge or something") but must carry "5 distinct looking links/buttons/ui" and a distinct quit. This overtakes amendment 02 §7 and whatever amendment 03 carries of it. (2) THE FIGURE: "the gourd figure should resemble a panda, since my last name is Xiong, and panda fits the scene and is a type of bear": this overtakes the human head and shoulders of amendment 01 §9. He said "Ask any clarifying questions if needed": five were put to him in the session with defaults (the assumptions at the end of that file: a typographic label with no invented artwork; the site's own marks, no third-party logos; contact from the bar and from the slot, the rest of the gourd still Ask; mist behind the grown card; a panda's head and upper body in fragments, not a cartoon). **Not blocking:** the work goes on with the defaults; append any answer he gives to that file and correct course.
  - **He answered the five on direction 10 (ca27648): "1B, 2A, 3A (highlight it differently), 4A, 5A (But can move around and sit lazily like a panda)".** A line drawing from the site's own world on the card's label; the site's own marks, no third-party logos; contact from the bar and from the slot, the slot highlighted differently from the gourd's Ask highlight; mist behind the card; the panda as head and upper body, not a cartoon, moving around and sitting lazily.
  - **Round 11's direct fixes DONE (86361ea; `claude-gpt-6-astra` confirmed).** The summary plate's wavy edge (the H11 trip) straight; the answer by whole words; `/projects` rows aligned; record names on the index; capture label crops and SEQ frames into About and `/projects`. Lint, tsc pass; unit 203 of 203. Kept: one hot-reload exception on a `components_notes` css chunk (cause unknown); in `captures/b4-stage/index-deck-dark.png` focus on a placeholder numeral while the label reads Song of Maka (unchecked).
  - **THE BUILD DOCUMENTS (both `portfolio-design`, `claude-fable-5-2` confirmed; neither rendered): `direction-04-amendment-03.md` (1fe2494) and `direction-04-amendment-04.md` (6a4ce09; it wins over 03 where they differ).** 03: §1 the sleeve view at `/?record=<slug>` (sleeve to the lens, the cover alone 900 to 1,400 ms, the insert sliding out over it with an L of the cover in view; head, a five-emblem index, one part open with its own scroll, neighbours in the foot; the needle on a band turns the part and the lens steps through one arc; the crate in the right half goes to CRATE; `F`, DECK's DOM column and the notes opening retired); §2 the tea view at `/?about=1` (the cup's round from above over the left half, the tea set under the lantern at the right); §3 the plain pages as the same sheet and round; §4 jade for disc and gourd and a named material for each of eleven objects; §5 real leaf shapes on twigs in the shadows and three real culms; §5b water (broken light paths, a wavering mirror, a slow swell, waterlines, two floating leaves); §6 what carries from amendment 02 (the bar's ground on scrolled plain pages, the lantern's shape and the top's light, dark detail, finer fragments); §7 evidence. 04: the slot as an ink collar on the gourd's lower bulb; `?contact=1`, one dolly to the gourd, the card out and handed to the DOM, "no resolution loss" as seven demands; one landscape cartridge with five controls of five forms and a warm EJECT; mist behind with clearings; the DOM fallback; the panda in two tones by marking. Amendment 02 (aa73d70) is superseded as a build document.
  - **OWNER DIRECTION 11 (7d16a27; 2026-11-24), on seeing the sleeve view live:** "It should be flipped, like a book, not taken out. Also the vinyl is being clipped with the vinyl cover, try to make it more realistic. Its glitching and clipping." So amendment 03 §1's slide and its L of cover are overtaken: the cover turns open on its spine and the text is inside it. And the disc must leave its sleeve and fly to the platter without passing through the cover. The orchestrator captured the opening as built: `captures/b5-owner-11/sleeve-open-sheet.png` (frame 1: the disc cuts through the cover's right edge, and a second disc lies on the platter; frame 3: white square specks hang over the table; frame 5: the blank insert slides out sideways). **`direction-04-amendment-05.md` is IN (0c4d9e9; `portfolio-design`, `claude-fable-5-2` confirmed; 53 lines, unrendered):** a gatefold with its spine at the left, the cover lifting at its fore edge, swinging to 156 degrees and settling at 150 off the frame's left edge, the needle dropping as it opens; the stage's contract kept (`insertMin`/`insertMax` are the inside page; `sleeve*` equal `insert*`); the disc drawn straight out of the sleeve's mouth until 20 mm clear, turned flat, carried and lowered, 15 mm from everything, one disc on screen, the specks gone; fallback for the hinge: a flat turn narrowing onto the spine. The build documents are now amendments 03, 04 and 05 (05 wins over 03 §1; 04 wins over 03 on contact and the figure).
  - **He also asked (2026-11-24): "can you shut down the previews thats not being used, my GPU is running out slowly."** Done once: a capture script hung since 14:49 on 2026-11-23 (`docs/redesign-v4/spikes/capture-b1.cjs`, an earlier session's, with a headless Chromium of seven processes) was stopped with `taskkill /PID <node pid> /T /F`. Left alone: the one live capture of a running agent, his game, his own browser, the dev server, other projects' servers. **Standing instruction from this:** tell every agent to close its Playwright browsers when a capture ends and to run one capture at a time; after each agent returns, list headless browsers whose launching script is gone or hours old and stop only those (PowerShell: `Get-CimInstance Win32_Process`, name chrome or chromium, command line holding `ms-playwright` or `--use-angle=d3d11`, with its parent's command line). Never touch a process that is not a capture of this repo.
  - **OWNER DIRECTION 12 (d4ba7e5; 2026-11-24), on seeing the tea view live:** "The cup's visuals are also quite weak. I was hoping for the camera to move on top of the cup, and with no scroll. Edit the text to make it more concise and personable and change it to a more creative technologist, product designer direction." Three things: (1) the camera goes over the cup and looks down (the scene had taken amendment 03 §2's Fallback); (2) the cup must have real material and depth; no scroll; (3) the about text rewritten. **`direction-04-amendment-06.md` is IN (`portfolio-design`, `claude-fable-5-2` confirmed; 59 lines, unrendered):** the lens rests on top of the cup at 75 degrees; the real celadon cup lifted to the lens over the left half; the right half from above; a text box of 480c by 470c with NO scroll and a budget of **90 words, 530 characters, three paragraphs** for the owner's new text (both drafts shown to him fit: A is 84 words and 493 characters, B 62 and 363); until his text is in, type steps to 17c and then pages whole paragraphs, the fit test kept as a fail. **Owed:** its §1 to §3 and §5 to the scene engineer's NEXT run (it overtakes item G of scene run 2), its §4 and §5's DOM to the stage engineer's NEXT run. The build documents are now amendments 03, 04, 05 and 06 (06 wins over 03 §2).
  - **THE ABOUT TEXT IS WITH THE OWNER, AND NO AGENT EDITS IT.** `PROFILE.about` is in `lib/portfolio/profile.ts`, a fact file bound to his approvals; his standing rule and rubric H6 forbid an agent's edit. The orchestrator showed him two shorter drafts in the session, built only from facts already in the file, and asked him to choose or rewrite and to put the text in himself (as he did with `chineseName`) or to say in so many words that an agent may type exactly the text he approved, after which he re-records his approvals (`scripts/record-approvals.ts`, owner-only). Append his choice to `owner-direction-12.md`. Until then the site shows the present text and the view is built to the amendment's length budget.
  - **RUNNING NOW:** (a) DONE: amendment 04 corrected in place (`claude-fable-5-2` confirmed; 104 lines): §1 the slot is not outlined, on hover or focus its card slides out and turns `rain` with the tag `CONTACT`, against the gourd's whole contour in `jade` with `ASK`; §6 the held panda moves by its seat on the tail through four lazy poses in a fixed order (slumped, on one arm, looking up, rolled; 8 to 11 s each; 2,400 ms moves), sits up for an answer, turns only its head to a hovered row. **Its tests name frames the capture must gain: `E8-slot-hover`, `E8-gourd-hover`, `E11-hold-a` to `-d`, `E11-hold-move`: put these in the stage engineer's next run (the brief's item 6 does not list them by name).** Both engineers were told to re-read 04 at their contact and panda items. (b) `portfolio-engineer` on `briefs/r20-scene-amendments-03-04.md`: **run 1 DONE as a PARTIAL (30ad801; `claude-fable-5-2` confirmed, 510k tokens):** items 1 to 7 built (shots `SLEEVE`, `TEA`, `CONTACT`; jade family; water; bamboo shadows at 17.8% and three real stems; the panda with four lazy poses; the slot, the camera and the card), items 8 (other materials) and 9 (lantern, top's light, dark detail, rain counts) not started, plates re-rendered with `plate-about-*`. Lint, tsc pass; unit 220 of 220 on the shared tree. Its note for the stage (`captures/b5-scene/PROGRESS.md`): all four sections LANDED. **Seen by the orchestrator and owed to scene run 2, after direction 11:** the three real stems read as bright cartoon canes (03 §5's Fallback: leaves lose the line, softer, darker, lit by the lantern); the disc and gourd are flat pale mint, plastic more than stone (the owner: "translucent matte glass or jade stone rather than blender default graybox objects"): more depth; the water's light is saturated red blobs reading as paint; the gourd's slot under 问 reads as a mouth (04 §1's Fallback: narrower and lower); the tea round reads as a plate or porthole. The panda reads as a panda. Kept fails are in the commit message. **Scene run 2 DONE (f1c60e2; `claude-fable-5-2` confirmed, 330k tokens):** the sleeve as a hinged gatefold that opens like a book (cover alone, fore edge lifts, swings, settles at 130 degrees by Fallback, the page inside; closing 700 ms; a record change about 2,600 ms); the disc slid level out of the raised sleeve, turned flat, carried and lowered, a record on the platter going home first; the causes of what the owner saw removed (the early tilt, the platter mat tinted like a second disc, `devices.flight`'s specks); jade with a cloud and depth; the slot as a small frame; darker stems by night; dimmer, warmer light on the water; the tea round with a lip. Lint, tsc pass; unit 226 of 226; `--b5` 62 pass, 2 fail (one-disc in one 20 ms sample; the `components_notes` css chunk page error); the road passes 14 of 14. Seen by the orchestrator: the opening reads as a book; the swap shows nothing passing through anything; the disc's cloud reads as blotches in flight. Not started: item H (other materials, the lantern, the top's light, dark detail); L2 dark is 1.43 (aim 2.2 to 2.7). **Scene run 3 DONE (f13143c; `claude-fable-5-2` confirmed, 350k tokens):** the tea view from on top of the cup (the lens rests at 71 degrees, square to the table; the real cup lifted to the lens; the right half from above); the three contact faults fixed in `feed-scene.ts`; a material code per object; the disc's cloud softened. Lint, tsc pass; unit 226 of 226; `--b5` 94 pass, 0 fail in its last block; L2 dark 2.45 by the scene's masks (the 1.43 of run 2 was the lamp script without masks: a measuring fault). Seen by the orchestrator: the camera is plainly above the table; a pale celadon bowl with a dark flat middle; the table's end lit orange from above; the player and crate drop out at once as the cup lands. Kept: the one-disc sample fail comes and goes; the plates' F-1 assertion; no light, V21 or V32 tea frame opened by anyone. **Scene run 4 DONE (0c0344c; `claude-fable-5-2` confirmed, 368k tokens):** the lantern ribbed with a glow core; the front cover readable at night; the sleds as steel resting on the water with waterlines, a mirror band, a third leaf with a ring; the tea view's cup opening over the player; the rest of the materials; all fourteen plates pass after two recorded changes to `make-plate.cjs`'s F3 and a rule that stems a plate's edge would cut are not drawn in it. Lint, tsc pass; unit 226 of 226; `--b5` 102 pass, 1 fail (the lantern's ribs: 4 crossings, 7 asked); L2 dark 2.54. Seen by the orchestrator: MAIN reads as a table on still water more than before. Kept: the rain over its ruled counts with streaks through the canopy; a stroke and a dot beside the cup for 300 ms in the tea view's opening; many script tests unrun; the one-disc cure unproven. **Scene run 5 RUNNING (short, then round 12):** the rain's counts and nothing through the canopy; the tea opening's stroke and dot; CRATE, the sleeve view and contact opened in dark; the lantern's ribs; plates and a full `--b5`. (c) `portfolio-engineer-astra` on `briefs/r20-stage-amendments-03-04-astra.md`: **run 1 DONE as item 1 of 6 (b32f90e; `claude-gpt-6-astra` confirmed, 154k tokens):** `components/notes/project-insert.tsx`, `insert-emblems.tsx` (five one-ink emblems: record, gourd, arm, lantern, kettle and cup), `/projects/<slug>` as the insert printed whole, 13 unit tests with six frozen fact snapshots (never update them). Fallback taken: the night sheet is `#1B2A24` (9.18:1), day `#FAF7EE`; the scene uses the same. Checked by the orchestrator while the scene was mid-edit: the stage lane lints clean, every tsc error was in `scene/light.ts` and `scene/shaders.ts` (half-saved), the new unit file 13 of 13, the full run 215 of 216 (the scene's own assertions). Kept: the scrolled project page's text still runs under the bar. **Run 2 DONE as item 2 (4f23339; `claude-gpt-6-astra` confirmed, 166k tokens):** the sleeve view's DOM on `/?record=<slug>` wired to the scene's `SLEEVE` shot (`components/feed/stage/sleeve-insert.tsx`: head, emblem index as tabs, one part with its own scroll, foot, `BAR n/5`, keys, focus, `&track` replaced in place); `F`, DECK's old column and the notes opening have no entry point left; `components/notes/project-route.ts`; `--b5` 26 checks pass. Orchestrator's runs on the shared tree: lint, tsc pass; unit 219 of 219. Seen: it reads as a sleeve with a dark insert over a cream cover, the right half holding crate, player, lantern and a pale jade gourd. Weak: the cover's left strip shows cut halves of two letters; index numerals sit against the row above's name; red dashes on the water (the scene's, mid-build) read as red marks or fish, not light: FOR THE SCENE ENGINEER'S NEXT RUN. Kept: two capture start-ups timed out at 30 s (cause unknown). **Run 3 DONE as item 3 (6f62f5e; `claude-gpt-6-astra` confirmed, 163k tokens):** the tea view's text on `/?about=1` wired to `TEA` (`components/notes/about-sheet.tsx`, `write-words.ts`), `/about` as the round in CSS, the about facts frozen in a snapshot and matching; lane lint clean, no tsc error, unit 222 of 222. Seen: the round with his name, role and about text reads well beside the tea set; the box's lower edge cuts its last line through the letters. **Run 4 DONE, item 4 mostly (9eaf959; `claude-gpt-6-astra` confirmed, 178k tokens):** `components/notes/contact-card.tsx`: one cartridge in DOM and inline SVG, five controls in five forms, a red EJECT, `?contact=1`, the handoff from the scene's card, the slot's tag, the card on plain pages; lane lint clean, no tsc error, unit 224 of 224. Seen: it reads as a game cartridge beside a large gourd with an empty slot; no mist visible behind it; the Instagram shutter shows an unexplained sprig. **Five fails kept:** a key during the flight does not cut to the handoff; a theme switch does not keep CONTACT at rest; 6.42:1 on the label in dark; 4.73:1 on the LinkedIn tab in light; the return to the sleeve view is slow to restore `insertHome`. **Three of them are the scene's, in `scene/feed-scene.ts`, OWED TO THE SCENE ENGINEER'S NEXT RUN:** `setContact` returns at once when the state is unchanged and ignores `instant`; the theme's replay does not force the saved contact call instant; the return through `SLEEVE` replays its opening. **Run 5 DONE as a checkpoint (bc414df; `claude-gpt-6-astra` confirmed, 222k tokens):** the about text in a box that never scrolls (type ladder, then whole-paragraph pages; the fact file's text is 205 words against a budget of 90, so `T-fit` is a kept fail until the owner replaces it); the card's close, EJECT, portrait stack and 7:1 everywhere from existing tokens, an empty Instagram window, mist seen; the bar's ground on scrolled plain pages; the summary's hex; the bar's record in jade steps; index rows grouped; whole-line boxes; the window's words uncovered. Lane lint clean, no tsc error, unit 226 of 226; focused checks 70 pass, 4 fail (`T-fit` and the scene's three contact faults). **THE ONE DRY RUN ABORTED** in the old About sequence (it waits for `/about`; the bar now goes to `/?about=1`): no manifest; 211 of 294 registered IDs have no file. **The capture cannot yet produce a round.** Seen by the orchestrator: the contact card on mist; the page beside the opened cover; on Tencent Games THE WORK shows an empty black bar where its NDA note and three discs should be; the bar's record shows a dark wedge like a slice cut out. **Run 6 DONE (4560e02; `claude-gpt-6-astra` confirmed, 265k tokens): THE CAPTURE RUNS END TO END AGAIN.** `capture-v4` migrated to the sleeve view, the tea view and the cartridge (`capture-v4/amendments.cjs`), with the amendments' sequences, crops, 320 px copies, L1 to L5, T17 and the contact sheet. `captures/b5-dryrun-3/`: 700 s, 328 captured, 23 absent (eighteen frames of six sequences retired by direction 09, four scroll-gutter frames, `T17-E7-covers`), 1 missing (a hydration error during a scene compile; a narrow retry captured it), exit 3. Run 5's "collapsed" Tencent element was a frame taken after scrolling: all six show whole. The bar's record has a lighter sheen. Its "L2 FAIL 2.42 exceeds 2:1" was a stale threshold (2:1 is rubric 2.3's; the measurement stands and is inside the 3:1 cap); the stale line was in CLAUDE.md, corrected by the orchestrator (bceac28). **Run 7 RUNNING (short; no full capture):** the stale 2:1 wherever else it lives; a cut line at the foot of the insert's part; the eleven-object material sheet and the comparison sheets beside the owner's pictures; the `/about` 18c step, scroll padding, `E6-…-scrolled` on a part that scrolls; the three contact checks re-measured; a full `--b5`.
  - **ROUND 12 SCORED (8700907): `reviews/26-round-12.md`; START HERE.** Both reviewers `claude-gpt-6.1-sol` confirmed. Raw 8, 10, 9, 9, 9, 7, 10; **capped 7, 10, 9, 9, 9, 7, 10; minimum 7.** Against round 11 (7, 9, 8, 9, 10, 7, 8): axes 2, 3 and 7 improved, axis 5 fell by one, 1 and 6 unchanged: a round WITH improvement, so the no-improvement count is 0. One cap: H11, a second tonearm in the chrome (THE WORK's emblem in the insert and on the plain page). Under 9: axis 1 (E3's field busier than owner-6: branches, orange far lamps, reflection marks) and axis 6 (jade opaque beside his photograph; the tea view's oversized rim and small text, its right half empty; the recruiter page's text flush against its panels; the figure's flat fragments, lost in light). Audit: H11 upheld; "interrupted answers" is the capture photographing an answer during its write-in (unverified, not a pass); E9's flush text, the jade and Song of Maka's blank interior upheld on the frames.
  - **`direction-04-amendment-07.md` is IN (f8c68e3; `portfolio-design`, `claude-fable-5-2` confirmed; 86 lines, unrendered):** §1 jade by a different construction (what lies under the body seen through milk: a clear ring showing the mat, an overhang showing the lit plinth, a lit rim band; light through the gourd; saturation down to 0.65 of the token's at most, the hue kept); §2 the tea view's text on the round's axis with the name at MAIN's size, a dimmer ring, graded tea, the right half at 64 degrees and closer; §3 the figure in three fragment sizes and depth layers with a halo and thrown light, a positive print by day; §4 E3's field quieter with nothing removed in kind and an edge-energy ceiling at 320 px; §5 each record's cover at the head of part 壹 and its picture on the opened cover's inside strip; §6 THE WORK's emblem as the sled table from the front; §7 the project list as six sleeves dealt from the crate, and scrollbar, empty and error states. The build documents are amendments 03 to 07 (a later one wins).
  - **Round 12's direct fixes DONE (47ca46a; `claude-gpt-6-astra` confirmed):** `/summary`'s panels padded; the capture waits for an answer's write-in (all three answers are complete and equal their fact strings: round 12's "interrupted answers" is settled as a capture fault); the NYU cover's title legible; no blank page at a record change. Lane lint clean, no tsc error, unit 226 of 226 on the orchestrator's run (the engineer saw a phase-runner integrity test fail twice while scene files were changing).
  - **Amendment 07 BUILT in both lanes.** Scene: 96e754e and e72556a (`claude-fable-5-2` confirmed both times): jade as a body seen through; the bamboo plainly back on the wall (his words over the amendment's ceiling: the field's edge energy is 0.84 of round 12's against 0.55, a kept fail); seven far lamps as soft glows; each cover's art on its inside strip; the tea view at 64 degrees with far water; the figure in layers with a halo and thrown light. Stage: 28f8a2d (`claude-gpt-6-astra` confirmed): THE WORK's emblem as the sled table (H11's cause removed); the tea text with the name at full size; each record's cover at the head of part 壹; states in the site's material; the field measure; better sheets. Lint, tsc pass; unit 235 of 235; **one build passes at e72556a**. Kept: the jade's narrow misses; the NYU and Shanghai Noir strips showing enlarged pieces of their art's lettering; `T-fit`; §7's deal not built; **the print shader is near the compiler's link limit** (it failed to link three times in scene run 2 and blanked the shared dev server for about ten minutes in all; ready on `/` still measures 793 ms).
  - **PAUSED FOR THE OWNER ON ONE SET OF CHANGES (2026-11-24): owner direction 13. START HERE.** `owner-direction-13.md` has his ten points in full and five images (`refs/owner/d13-1` to `d13-5`): the water too dark; the cup empty with a pouring animation, a layered-glass liquid and the about text cut and re-arranged; the panda as an abstract ink-stroke panda of particles; the lantern without ribs; more short bamboo on the screen and the three real stems removed; the contact card redesigned as skeuomorphic with no fog; no object removed in the crate, gourd and other views; a clean transition from the projects page into the scene; the name block on the desk redesigned after three references. **He said: "Ask any clarifying questions ... before implementing these changes now or next." Ten questions were put to him in the session (as text: no choice-dialog tool exists here). DESIGN OR BUILD NOTHING OF DIRECTION 13 UNTIL HE ANSWERS.** When he answers: append his answers to that file; one design ruling (`portfolio-design`, amendment 09) for all ten points, replacing what the file lists under "What this overtakes"; then both engineers; no scored round until it is built (round 14 would score a picture he has already changed). **Held from amendment 08:** §3 mist (contact), §5 the stems' leaves. **Not held:** §1 the jade bake-off, §2 the light theme, §4 the sheet's turn, and the two engineers' running direct fixes (the H2 plate edge, the gate, shader headroom): commit them when they return.
  - **ROUND 13 SCORED (ded87e7): `reviews/27-round-13.md`.** Both reviewers `claude-gpt-6.1-sol` confirmed. Raw 8, 10, 9, 8, 9, 7, 8; **capped 6, 10, 9, 8, 9, 6, 6; minimum 6. No axis improved on round 12 (7, 10, 9, 9, 9, 7, 10) and four fell: the no-improvement count is 1 of 6.** H11 is cleared. H2 trips: the summary plate's water is lighter than the page since the scene's wall mirror, so its lower edge shows at V21 and V32 (upheld on the frame; the third cap from that page after a scene change: rounds 8, 11, 13). Axis 4 fell to 8 on the mist read as "an essentially opaque green masking panel" (the frame is identical to round 12's, which passed: a difference between reviewers, recorded as given). Axis 7 fell from 10 to 8 on the recruiter page's cream panels (also accepted in round 12). Under 9 raw: axis 1 (the light theme's field loud), axis 6 (jade "opaque shaded solids" for the fourth build; kettle and cup flat in light), axis 4 (mist; Projects as a document), axis 7. The reviewer's "detached floating oval" in CRATE is not confirmed.
  - **CHANGE OF APPROACH (in the review):** (1) a cap gate, `--only=GATE`, run before every scored capture, and the orchestrator opens E9 at V21 and V32 itself before releasing a round; (2) the jade by bake-off: three candidates different in kind on `/v4-scene?jade=0|a|b|c`, photographed beside `refs/owner/d09-2`, read cold by a fresh `portfolio-reviewer` under random letters (key in the scratchpad), the winner kept; a probe is not a scored round; (3) the light theme tuned now; (4) shader headroom before anything is added (the print shader failed to link three times and blanked the dev server).
  - **`direction-04-amendment-08.md` is IN (41a434e; `portfolio-design`, `claude-fable-5-2` confirmed; 69 lines, unrendered; a first attempt died on an API stream timeout with nothing saved and was relaunched).** §1 three jade candidates beside the present build as control: A Film (a thin tinted sheet coloured by what lies under it), B Stone (opaque carved nephrite, matte skin, a glow where it thins), C Frost (a frosted top with a clear striped rim); the probe sheet `JADE-bakeoff.png` with four columns under shuffled letters beside `d09-2`, four cold questions, the best passing column kept (`0` may win). §2 the light theme (wall and water one graded field; quieter canes; the lamp's printed light re-toned by day). §3 mist as four level veils that only lighten, solid only as a plate under lettering on the mist. §4 the sheet's turn as a DOM leaf hinged on the gutter, 420 ms. §5 the water's mirror and the stems' leaves. **For the gate:** the design lead saw the recruiter plate's LEFT edge standing as an upright step at about x 744 as well as the level edge: the gate must test upright edges too.
  - **RUNNING NOW, disjoint files:** `portfolio-engineer-astra` on `briefs/r25-stage-round-13-fixes-astra.md` and `portfolio-engineer` on `briefs/r25-scene-headroom-and-plates.md` (both have uncommitted edits in the tree). **Measured by the orchestrator at the owner's question whether he could test the preview: `/` in a fresh headless profile took 50 s to reach ready** (the capture's 793 ms is first paint to ready on a warm cache): the scene's headroom item must bring a first visit down.
  - **NEXT:** confirm each model, run lint, tsc and unit, open the frames, commit each lane. When amendment 08 is in: brief the scene engineer to fill candidates a, b, c and capture `captures/b7-jade/src-*`; copy the sets to `captures/b7-jade-probe/set-<random letter>/` (key outside the repo), launch one fresh `portfolio-reviewer` with the amendment's cold questions and `d09-2` only; record it in `reviews/28-probe-jade.md`; the winner becomes the build. Then the light theme, the mist, the sheet's turn (scene and stage briefs from the amendment's "Order"), GATE, lint, tsc, unit, one build, `capture-v4.cjs round-14 --allow-absent`, E9 at V21 and V32 opened by the orchestrator, the two round briefs set to ROUND 14, two fresh reviewers, the audit, `reviews/29-round-14.md`. Stops: every axis at 9 or above after caps; a permission denial; six scored rounds in a row with no axis improved. **Still with the owner:** the about text (no agent edits `lib/portfolio/profile.ts`); the tea lens at 64 degrees; the jade's saturation.
  - Earlier: round 13 captured (2026-11-24).
  - Earlier: **round 12 captured (2026-11-24).** Both lanes in: scene run 5 (452f421: rain at its ruled counts, nothing through the canopy, the tea opening clean, seven ribs on the lantern) and stage run 7 (9c5b6fb: whole-line insert, comparison and material sheets, contact checks passing; `--b5` 133 of 134, the one fail `T-fit`). Lint, tsc pass; unit 226 of 226; **one build passes at 452f421**. `captures/round-12/` at 452f421: `node docs/redesign-v4/capture-v4.cjs round-12 --allow-absent`, 627 s, **333 captured, 25 absent, 0 missing, exit 0**, no console error, no unmatched fact string; L2 dark 2.47, light 1.00; E13 shift 44 px; first paint to ready 757 ms. The 25 absent: eighteen frames of six sequences retired by direction 09, four scroll-gutter frames, `T17-E7-covers`, Song of Maka's scrolled frame and its sheet. Opened by the orchestrator: E5c, E8-about, E11-3. Round briefs at 6e657cb (the reviewers read the quoted sections of directions 08 to 12; a new return part asks where the site falls short of his words). **RUNNING: two fresh `portfolio-reviewer` agents.** NEXT: confirm each as `claude-gpt-6.1-sol` from its session log before using a score; audit every tripped cap and every 9 or 10 against the frames; `reviews/26-round-12.md`; the rubric 3 table in `scores.md`; commit; then fixes by lane from the ranked defects (a design ruling only where one is needed) and round 13. This is the second scored round under rubric 3: compare with round 11's capped 7, 9, 8, 9, 10, 7, 8 for the no-improvement count.
  - **ROUND 12 IS NEXT, WHEN SCENE RUN 4 AND STAGE RUN 7 ARE BOTH IN AND COMMITTED:** with nothing else running: lint, tsc, unit; ONE build (`NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me npm run build`); list and stop leftover capture browsers; `node docs/redesign-v4/capture-v4.cjs round-12` (about 12 minutes; absent IDs as in `b5-dryrun-3`); check the manifest and open E3, E5c, E8-about, E8 contact, E11-3; rewrite the two round briefs for ROUND 12 from the run's INDEX (owner's sources: the quoted words of directions 08, 09, 10, 11 and 12; E5c, E5d and E6 are one view, the sleeve; the retired sequences are absent by his direction 09; the about text is over its length budget pending his own rewrite, so the tea view pages; name the comparison sheets); two fresh `portfolio-reviewer` agents confirmed as `claude-gpt-6.1-sol`; the audit; `reviews/26-round-12.md`; the `scores.md` row. **Still with the owner:** which about text (drafts A and B shown to him fit the 90-word budget) and who types it into `lib/portfolio/profile.ts`; no agent edits that file without his explicit word, and he re-records approvals.
  - Earlier plan, kept for reference: on each return confirm the model from the session log, run lint, tsc and unit (capital-`C:` directory; 203 then), open the frames it names, commit that lane only with every fail kept, relaunch it from where it stopped until its items are done. When both lanes are in: lint, tsc, unit, ONE build, rewrite `briefs/round-review-stills.md` and `round-review-road.md` for ROUND 12 (the reviewers read the quoted words of directions 08, 09 AND 10 as owner's sources; E5c, E5d and E6 are one view by his answer; the new frames of 03 §7 and 04 §7), `node docs/redesign-v4/capture-v4.cjs round-12`, two fresh `portfolio-reviewer` agents confirmed as `claude-gpt-6.1-sol`, the audit, `reviews/26-round-12.md`, the `scores.md` row. Stops: every axis at 9 or above after caps; a permission denial (that step only); six scored rounds in a row with no axis improved. Parked by the owner: frame cost. Never score with another model; never push. He is looking at the live site and adds directions as he goes: each new message is recorded verbatim in an owner-direction file before anything else.
  - The plan as first written:
- **B4 onward, unattended:** finish the build; update `capture-v4.cjs` for rubric 3 (E11 as four frames of the gourd, E13 the light pair) and the two round briefs (rubric 3's axes, caps H1 to H11, the owner's pictures named as files to open); a full capture; two fresh Sol reviewers; audit; `reviews/`, `scores.md` (a new table: rubric 3 scores are not comparable with rounds 3 to 9); loop to every axis at 9 or above. Then the finish pass: DESIGN.md rewritten from the built site, unused packages, the earlier site's unmounted modules, final checks, final Handoff. Never push.

**State of the tree at the start of Run B:** the bar is round 7's rings (e81b890); the picture is round 8's graded wash; `/v4-scene?ink=a|c|d` holds the bake-off candidates (A, line, is the owner's pick to start from); CLAUDE.md describes the site as of round 9. Lint, tsc, 201 unit tests and the build pass.

## History: the run under rubric 2.3

- For the capture owner before R5: hide the Next.js development
  indicator (the `N` badge) in every capture; the reviewer counted it
  as a device with no source.

### Assumptions taken in the automated run (the owner is not asked)

- Scorer out (2026-11-22 to 11-25): engineering continues on
  `portfolio-engineer` (Fable 5.2), one at a time, against review 15's
  ranked defects and the amendments' measured fails; nothing is scored
  or called passed by a builder or by the orchestrator; the round
  counter does not advance.
- R1, cycle without fog: CLEAR 20 s the first time then 40 s, RAIN
  COMING 3 s, RAIN 30 s, CLEARING 4 s.
- R1, "off the letters only": the stage sends one tight rect per line
  of text through `setKeepOut`; the scene keeps rain 4u off them (was
  16u off whole blocks), so rain runs between lines.
- R1, a fresh deck: a designed empty state (a cue line in B8's second
  level, all five bands listed, none playing), not band 壹 pressed on
  arrival: dropping the needle is the navigation, so the visitor does it.
- R1, long titles: fitted to one line down to 0.70 of the title size,
  else a balanced two-line setting.
- R1, the contract: the scene engineer owns `contract.ts` this round
  and removes `Anchors.fog`, weather `fog`/`FOG`, `FeedLook.fog`,
  `FeedLook.rain`, `setHead`, `HeadVariant` and `brushFont` (no words
  on the wall; headers a and c deleted); it adds a `cartridge` solid
  for the track legend.
- R2 is split into turns so each can be committed: `direction-03.md`,
  the reviewer's attack, then one pass that answers it and writes
  `DESIGN.md` (the listed order had `DESIGN.md` before the attack; it
  is moved after, so it is not written twice).
- Where `direction-03.md` differs from the R1 briefs it governs the
  rollout (R4): band 壹 in play on a fresh deck (R1 builds the empty
  state), keep-out 8u (R1: 4u), RAIN COMING and CLEARING 6 s (R1: 3 and
  4 s), the stage engineer owns `contract.ts`.

Waiting on the owner, none blocking: the OpenAI key and spending cap, his
approval of the drafted ready questions, the five resume disagreements,
the final track names and content.

## State (2026-11-21, spike round 4c is built, committed and captured; the owner then finalized the direction; the automated run above is NOT started)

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
   Scene 3c DONE (4b06aa5, Fable 5.2 confirmed, about 416k tokens; lint,
   tsc, 179 tests and the build pass): `weather.ts` (cycle CLEAR 20 s
   then 40, FOG 25, RAIN COMING 3, RAIN 30, CLEARING 4; `W` holds), fog,
   rain in the `rain` token `#C3F1DD`, floor and awning ripples, the
   awning sequence, `setWeather`, `setHead`, the wall name for variant
   c. Evidence `captures/d02-motion-r3c/`. Fails kept: body contrast on
   the wall flank (6.7:1 clear, 4.8:1 under fog, target 7:1; A8 test 15);
   fog outline against test 19's any-pixel limit.
   Spot check DONE (`reviews/10-spike-round-3-spot-check.md`, 20c8da5,
   GPT-6.1 Sol confirmed, no numbers given): of the owner's eleven
   requests three are met (more effects, more interface elements, rain's
   vocabulary and colour) and eight partly. Ranked changes are in the
   review.
   Round 3d, a tuning pass, DONE (stage 9df9d19, GPT-6 Astra confirmed,
   about 238k tokens; scene 5400fb0, Fable 5.2 confirmed, about 284k;
   lint, tsc, 179 tests and one build pass). Results follow the two
   briefs, which are kept here as given. Where a fix departed from the
   amendment, the brief won.
   Scene 3d (`portfolio-engineer`; owns `components/feed/scene/**`,
   `app/v4-scene/**`, `contract.ts`, `spikes/capture-d02-motion.cjs`;
   evidence to `captures/d02-motion-r3d/`):
   1. The awning reads as a canopy: in MAIN, CRATE and the track shots
      four flat solid panes in a tone distinct from flank and core, ribs
      slightly darker, jade front edge, panes stay filled once set, one
      joint detail from rail to rib, 1.3 to 1.8 s, the reverse on
      CLEARING. In DECK, ASK and T3 nothing inside the text zone or the
      plinth box; outside them only the jade front edge, or nothing.
   2. No rain line, ripple, drip or canopy line inside any shot's text
      zone, nor in the bottom chrome strip (block y 1000 to 1080) within
      420u of either edge; no two live floor ripples overlapping.
   3. Rain lines 2.5u wide; something of the rain visible in T1.
   4. Fog with varied, ragged, torn, overlapping shapes with islets and
      holes, as in the video frame; A5's ceilings kept.
   5. Variant c's wall name readable: 0.60 of the local wall, 8u blur,
      moved clear of the panel edge, lantern and deck.
   6. `Anchors.solids?: Array<{ name, left, top, right, bottom }>` in CSS
      px: the lantern with mast and arm, crate with sleeves, deck, tea
      set, and the canopy while out; updated on shot change, awning step
      and resize.
   Stage 3d (`portfolio-engineer-astra`; owns the spike's stage files,
   `app/v4-lettering/**`, `spikes/capture-d02-lettering.cjs`; reads
   `anchors().solids` by feature detection, never edits the contract;
   evidence to `captures/d02-lettering-r3d/`, scene stills taken last):
   1. No collisions in any header on the real scene: no unintended
      overlap of lettering rects; nothing within 16u of a `solids` box.
      Known: b's cue over the name, role line on the sleeve, lantern
      across `Contact`, 壹 crowding the title; c at 1920 (name against
      `ABOUT`, navigation over the name, `RECORDS` against the index);
      a's `RECORDS` against the index. The cue stays at the crate.
   2. Navigation is never cropped by the frame (12u or more inside);
      cropping only on the display name, 12% of the cap height at most.
   3. Behind silk as in reference 3: one or two irregular soft areas per
      group, 20 to 35% of its box, no character more than half soft,
      blur 0.035 em (6u at most), flat 70% text and 30% ground, 3:1; the
      ribbed panel's edge is a boundary where it crosses; hairline only
      on a boundary from the panel.
   4. Track headings: the Chinese character in front and whole; the
      English name tucks behind it by 10% of its width at most.
   5. Call `scene.arrive?.()` on `ready`; `scene.burst?.()` at the 渝
      stamp.
   6. Weather tag, legend and a's name block 24u clear of each other.
   Results, scene: canopy solid with four panes, ribs, jade edge and
   joints (deploy 1467 ms, fold 767 ms; none drawn in DECK, ASK, T3);
   rain 2.5u and present in T1 (not physical there: a marked shortcut);
   fog is a torn noise field (coverage 23 to 25%); wall name at 0.62 of
   the wall, contrast 1.16:1 median; `Anchors.solids` published. Fail
   kept: in MAIN the canopy covers the top of Z1 (70,910 px). Overhead
   shots show no rain marks at 16:9.
   Results, stage: zero lettering overlaps and 16u from every solid in
   18 frames; navigation 24u inside the frame, name uncropped; silk as
   two patches (22 to 32% soft); track tuck under 5%; new
   `header-layout.ts`. Fail kept: `arrive()` runs 31 ms after
   `ready` (the handle reaches React late; the fix is on the caller's
   side). Evidence: `captures/d02-motion-r3d/` and
   `captures/d02-lettering-r3d/` (re-run by the orchestrator after the
   scene landed; solids present).
   Orchestrator's view of the frames, not caught by the numbers: the
   soft patch removes the four dots of 熊, which then reads as 能, in
   headers a and b; in RAIN the canopy is a solid, so the top line drops
   to about y 280 and b's and c's name blocks move to the floor (nobody
   has watched whether that move is animated); in DECK a ripple ring
   overprints `Projects`, the weather tag straddles the plinth's edge
   and the record index sits on the plinth's top edge; the wall name is
   faint and its top is hidden by the canopy in RAIN; rain is sparse.
   Owner verdict on 3d DONE: `owner-direction-04.md` (93431d5). Read
   it, all of it. Header b with a new English face and the same Chinese
   face; the canopy as a roof like his two new references
   (`refs/owner/d04-*`), arriving as blueprint, wireframe, then object;
   rain the same colour but stylized (ASCII or similar); the accent kept
   in a darker red; fog to pass over the name, its 3d look rejected; the
   first 20 s clear; all six Chinese additions approved. His answer 3
   (does the header hold its place under the roof) arrived cut short;
   the default built is that it holds its place.
   Round 4 spec DONE: `direction-02-amendment-02.md` (79f993c, Fable 5.2
   confirmed, about 117k tokens, sections B1 to B7, unapproved).
   Scene 4a DONE (404de8b, Fable 5.2 confirmed, about 245k; lint, tsc,
   179 tests pass): `roof.ts` replaces the canopy (arrival 4804 ms in
   three phases, reverse 3200 ms, a press cuts to the end pose); `warm`
   is `#BE2A1F` with `?lantern=token|lit`; `setKeepOut` on the
   contract; 山城 on the wall (360 mm, not 620); header b by default.
   Evidence `captures/d02-motion-r4a/`. Two tests failed under their
   first rule and were narrowed by the engineer (roof-edge pixels near
   lettering; red rim lines on the lantern mast); the strict fails are
   kept in `checks.json`. Gave way: the near eave tips, the footprint
   (20 mm past the table on the left), the lit stack (invisible in
   MAIN), posts cut where they pass lettering.
   Stage 4 DONE (d0ad6d6, GPT-6 Astra confirmed, about 197k; lint, tsc,
   179 tests pass): `?face=1|2|3` (Archivo condensed 800, Marcellus,
   Fraunces), 熊 keeps its four dots, header rects 0 px apart across
   weather, `setKeepOut` called with 10 rects, deck-shot index moved off
   the plinth, 晴 雾 雨 唱片 联系 placed. Evidence
   `captures/d02-lettering-r4/` (re-run by the orchestrator on the final
   scene). Fails kept: B7 test 2 as written (seven ink blobs in the
   bottom third of 熊, four of them the dots); roof solids within 16u of
   lettering in MAIN (56 to 60) and T1 (25).
   Lint and one build pass at d0ad6d6.
   Orchestrator's view of the frames: in MAIN the roof does not read as
   the owner's references; the camera looks down on it, so it is one
   dark plane cut by the frame, a jade band and long posts, with the
   upper tier out of frame, the lit slabs hidden and no red band; the
   jade band is chopped where it meets the name; the blueprint and
   wireframe phases are hairlines that barely show in the strip; DECK's
   left column is crowded (index row, record title twice, the way back)
   with ripples and a broken hairline in it; the weather tag has a gap
   after the Chinese character. Face 2 (Marcellus) sits best with the
   Chinese face to the orchestrator's eye; the owner picks.
   Owner follow-up DONE (`owner-direction-04.md`, last section,
   85e50f6): try Autarchist Variable for the sans (Adobe kit
   `https://use.typekit.net/yoe5igz.css`, family `autarchist-vf`,
   weight 100 to 800, supplied by him in session); the roof's arrival is
   fine but the camera must pull back so the whole roof is seen; 山城
   off the wall (it stays in the confirmed set, placed nowhere); his
   answer 3 was about the deck column lacking hierarchy.
   Spec B8 DONE (be4825e, Fable 5.2 confirmed, about 68k): a five-level
   reading order for the record column.
   Scene 4b DONE (c03e994, Fable 5.2 confirmed, about 176k; lint, tsc,
   179 tests pass): a fitted pose per roofed shot (`shots.ts`), travel
   from the blueprint's first step to 3018 ms and back on the fold; the
   roof draws whole behind lettering; footprint and posts back to B2;
   山城 removed. Evidence `captures/d02-motion-r4b/`. Fails kept: the
   player is not the largest lit thing in any fitted shot (the roof's
   lit slabs are); the reverse's strict raw-clock rule. T1's fitted pose
   sinks under the table top, loses the record's face and puts a lit
   slab behind the text column (contrast 1.0:1). Coded but not captured:
   a shot change or press mid-travel.
   Stage 4b DONE (4b7b3f4, GPT-6 Astra confirmed, about 180k; lint, tsc,
   179 tests pass): `?face=4` Autarchist from the kit, now the default,
   loaded only on the spike pages (faces 1 to 3 still switch); B8 built
   in DECK, T1 and ASK (one title, a stacked band list with names, one
   jade rule, own rows); weather tag gaps even; header rects pinned to
   their CLEAR place while the camera moves (0 px over the travel; the
   cue follows the crate). Evidence `captures/d02-lettering-r4b/`
   (re-run by the orchestrator on the final scene). Fails kept: MAIN has
   two jade rules (B8 test 3, strict); a fresh DECK has no band pressed
   (test 4); roof solids within 16u of lettering in MAIN (10) and T1
   (32).
   Lint and one build pass at 4b7b3f4.
   Orchestrator's view of the frames: MAIN in rain is the first frame
   that looks like the owner's roof references; DECK's column now reads
   in order, though the record index numerals are very small and the
   title wraps to two lines in Autarchist; T1 in rain is broken (the
   heading is lost on the lit slab, the camera is under the table);
   rain lines cross in front of the roof and a ripple sits on its upper
   plane.
   Owner follow-up after 4b DONE (`owner-direction-04.md`, 008d9f0):
   "I just need an umbrella, not an entire pagoda. Just 1 layer of
   awning, same details as the rest of the other objects. The rain
   should be everywhere"; the small headers' weight is liked, the main
   header is too bold; then the rain and fog pass; then stop, finalize
   the direction and continue implementation from a new prompt.
   Stage 4c DONE (782e034, GPT-6 Astra confirmed, about 190k; lint, tsc,
   179 tests pass): Autarchist levels at 500, 450, 400 with `?wght=`;
   the deck title on one line at 0.85 (NYU Welcome 2022, Shanghai Noir
   and ProcGen Dungeon still wrap); deck index glyphs 21 to 24u with
   44u targets; fog over the name from `anchors().fog` (31% of the
   name and 40% of a character at most, on a test shape).
   Scene 4c DONE (0b7ab4e, Fable 5.2 confirmed, about 300k; lint, tsc,
   179 tests pass): one shallow canopy on four posts in the desk's
   tones (`roof.ts`), same three-phase arrival; pull-back 1042 mm in
   MAIN and 1206 in CRATE; track shots keep their pose and draw no
   awning; rain across the whole frame in six shots, dry only under the
   awning and within 16u of lettering rects; `?rain=1` GLYPH (default,
   18 streams) and `?rain=2` DIAN; `?fog=2` CONTOURS (default, 3
   islands, 15% of the frame) and `?fog=1` BANDS; `Anchors.fog`.
   Evidence `captures/d02-motion-r4c/` and `captures/d02-lettering-r4c/`
   (the latter re-run by the orchestrator on the final scene).
   Lint and one build pass at 0b7ab4e.
   Fails kept: in CRATE the lantern is a larger lit thing than the
   player; fog opacity reads 0.141 against 0.135 on a few pixels in both
   fogs; the title wraps at `?wght=600`; a fresh DECK has no band
   pressed; 19 solid clearances under 16u in MAIN RAIN (the awning
   behind the name).
   Orchestrator's view of the frames: the awning is a plain flat slab
   on posts and passes behind the name block in MAIN; it has faint pale
   smudges on its top plane; glyph rain reads as dashed lines more than
   as ASCII at this size and is sparse (one constant,
   `RAIN.glyph.cap`); in DECK rain streams run through the text column
   between items; contour fog is thin outlines with a very faint fill;
   T1 in rain is repaired, but its legend overprints the cartridge at
   the foot; the 500 weight header and the deck column read well.
   Tokens since direction 04: design 117k + 68k, scene 245k + 176k +
   300k (Fable); stage 197k + 180k + 190k (Astra).
   Owner verdict on 4c DONE (`owner-direction-04.md`, 6592d1d and
   ed357c7): keep improving to 9 on every axis; review 10's open items
   stay in scope; ASCII rain larger and denser; rain everywhere, off the
   letters only; the flat canopy with more detail; reframe so it clears
   the name, and reframe anything that looks better; fog removed; the
   lantern dark red with a reddish-orange glow; the run fully
   unattended. Never watched live by any agent: all motion.
   NEXT: the "Automated run" at the top of this file. Steps 3 to 7
   below are the older outline of the same work; the Automated run
   governs where they differ.
   Not in 3d, still open from review 10 and the engineers: Arrive, Arm
   cursor, Track to track and Ask read as weak or generic devices; the
   jade model disc does not exist; the wall is more saturated and sparser
   than reference 2; the lantern and lit wall rival the player; sleeves
   are brighter than the platter; the DECK disc is 572u; T1 is a weak
   shot; the name block sits inward at 3440 (the spec's ruling 6); the
   light theme is untuned; nobody has watched the motion live.
   Tokens in round 3: design about 300k, scene 3a 400k, 3b 440k, 3c 416k,
   reviewer 100k; the owner was first quoted 600 to 800k for the build.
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
