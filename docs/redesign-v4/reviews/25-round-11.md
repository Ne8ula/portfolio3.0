# Review 25 — Round 11 (2026-11-23): the first scored round under rubric revision 3

Rubric revision 3. Not comparable with rounds 3 to 9 (revision 2.3).
Captures `captures/round-11/` (243 captured, 5 absent, 0 missing, no
console error, no unmatched fact string; exit 4 is the five absent: four
`EX-scroll` frames whose device direction 04 removed, and
`T17-E7-covers`), taken at `b36dc7f`; the product code is that of
`20d0682`. The picture is direction 04 with amendment 01 (the owner's
checkpoint answer, direction 08): the console table, the small warm
lamps, the pool, the bamboo as leaf shadow, CRATE square to the lens,
rain as streaks and rings, the drafted awning, the figure with a head,
the tonearm pointer. Split by axis between two fresh `portfolio-reviewer`
agents on the two round briefs (at `b36dc7f`), each with the whole site
in view, the references and the owner's pictures, neither given a
builder's claim. Each was told to read the quoted section "His words" of
`owner-direction-08.md` as owner's sources later than the rubric's
(the rubric itself is not edited; an assumption recorded in RESUME.md).
Models confirmed from the session log: both `claude-gpt-6.1-sol` (stills
half 183 model fields, about 148k tokens, 75 images and four text files;
road half 190 model fields, about 178k tokens, 65 images and nine text
files; Read, Grep and Glob only). Condensed; the reviewers' wording is
kept where quoted.

## Scores

| Axis | Raw | Capped | Cap |
|---|---|---|---|
| 1 Impact | 8 | 7 | H11 |
| 2 UI flow | 9 | 9 | none |
| 3 UI uniqueness | 8 | 8 | none |
| 4 Interaction | 9 | 9 | none |
| 5 Projects | 10 | 10 | none |
| 6 Aesthetics | 7 | 7 | H11 (no effect: raw 7) |
| 7 Consistency | 8 | 8 | none |

Minimum 7. Three axes at 9 or above (2, 4, 5); four below (1, 3, 6, 7).

## Hard caps

- **H11 FAILS** (stills), on one clause: "a wavering or squiggly edge on
  any chrome". "E9 first dark/light, hero illustration's left boundary
  near x750, and lower boundary near y920, have deliberate wavering
  edges." Its other four clauses pass (no idle cue, one pointer, no
  strokes on every face, the boxes off the ground). Caps axes 1 and 6
  at 7.
- H1, H2, H3, H4, H5, H6, H7, H8, H9, H10 pass. H2: "desk present;
  modeled thickness, fronts, supports and reflected ground contact
  visible ... no newly clipped object/chrome". H3: L2 dark 2.49:1, light
  1.00:1 against 3:1; the masks measure what the method says. H5: "no
  furniture-bearing crop fails". H6: every answer sentence traced to
  `PROFILE` verbatim. H8's idiom: "a jade-glass, minimal-ink
  record-player interface in a Chongqing tea setting". H10: the gourd
  and its figure, not a chat panel.

## What each axis lacks, in the reviewers' words

- **1 Impact (8).** "the frame is as spare: nothing in it a viewer would
  call busy": not met. "E3 dark/light background leaf repetition;
  EX-rain-main adds numerous long streaks and overlapping ripple
  outlines." Met: one idea ("A glowing turntable on a tea table"), the
  320 px read, the spacing, name and role, E1 and E2, V21 and V32.
- **3 UI uniqueness (8).** "chrome edges are clean": not met, the same
  E9 edges. Everything else of the 9 anchor is met: one idiom, each
  device traceable, the bar as one record and one pointer, Night/Day
  apart, mist not a shade, the crop test.
- **6 Aesthetics (7).** Not met: "Every required capture stands as a
  still" ("EX-focus-project-link, top center, title collides with
  CONTACT/ASK and record navigation; EX-focus-summary-row, top band,
  covers sit behind navigation text"); "calls nothing in E3 busy" (the
  bamboo's repetition); "the bamboo screen stands behind the desk as a
  screen" ("separated stems and leaf fans against a wall-like field, not
  a clearly legible screen structure"); "No finish defect at 100%"; the
  light theme defect-free (E9's frame). Partly met: "glass and records
  glowing as in owner-1" ("reads as opaque mint bands rather than
  owner-1's luminous glass depth"); the lantern "a flat orange polygonal
  mass" beside owner-8. Met: the palette, the ink line with a few
  strokes, the floor as one clean ground ("the pool is expressly allowed
  by the owner's later words"), one light direction, nothing clipped,
  two type scales.
- **7 Consistency (8).** "Uniform edge treatment across views": not met,
  "E9 mask versus E6/E8 clean boundaries".
- **2 UI flow (9).** The 10 anchor's "E10 restores the exact prior state
  (same record selected)" marked not met (see the audit: refuted).
- **4 Interaction (9).** The 10 anchor's "no step in E1–E10 falling back
  to a generic page transition" is "not established": no ordered frames
  of the moves into About and the project index.
- **5 Projects (10).** Both anchors met in full.

## Ranked defects

Stills:
1. Header and content collide on scrolled pages (`EX-focus-project-link`,
   `EX-focus-summary-row`, top band). "Show navigation on clear ground,
   with focused content wholly below it."
2. The wavering frame of the recruiter page's picture (E9, both themes).
   "Show a clean edge or genuinely edgeless mist."
3. A patterned field, not a spare one (E3's background; rain adds to
   it). "Show fewer, quieter bamboo forms surrounding the record
   subject."
4. Flat luminous materials (E3's lantern and record; E11's lantern).
   "Show shaped lantern luminosity and glass-like record depth, not flat
   orange/mint masses."
5. Dark detail collapses (E3's standing sleeve, the supports and their
   reflection). "Show legible sleeve art and separated support
   silhouettes without sacrificing darkness."

Road (one defect it calls anchor-breaking, four weaknesses):
1. "Wrong platter after return": REFUTED in the audit below.
2. Contact is "predominantly a panel reveal rather than an object
   transformation".
3. Mid-answer words are "sliced horizontally" (`SEQ-ask-answer-half`).
4. The records index asks the visitor to decode numerals.
5. On `/projects` Chu Yu Hong's wrapped role pushes its date and line
   below its neighbours' rows.

## What must not change

The record-led composition; the spacing of sleeves, player, gourd and
tea; jade's role in selection; the grooved DOM panels; the Chinese
indices with the condensed display face and the technical labels; the
mist; the wide-field composition; the reflective ground; the figure's
head and shoulders and its taper into the gourd (its "coarse fragments
need refinement, not removal"); the named hover response; the direct
PROJECTS and CONTACT routes; the labelled returns; the four-input road;
the sleeve-to-notes move; the looping label; the six comparison columns
and their distinct covers.

## The orchestrator's audit (frames opened; nothing relabelled)

- **H11 holds.** `E9-summary-first-V16-dark.png`: the plate's left edge
  is a brushed, wavy mask from about x 745 to 760 down the whole
  picture. It is round 8's "brushed left edge" (kept then as a cure for
  H2) and it is exactly what direction 07 removed. Cap upheld.
- **Stills defect 1 holds.** `EX-focus-project-link-V16-dark.png`: on
  the scrolled project page the h1 "Song of Maka" runs through
  `CONTACT`, `ASK` and the records index, and the cover runs under the
  record and the place block. `EX-focus-summary-row-V16-dark.png`: the
  six covers and their tabs stand behind the bar's words.
  `E6-tencentgames-scrolled-V16-dark.png` shows the same (body text
  through the rail). Cause: direction 04 §5 gave the bar "no ground of
  its own"; on a scrolled DOM page content passes behind it. The road
  reviewer opened that last frame and did not charge it; by rule 5 it
  is charged once, on axis 6.
- **Road defect 1 is refuted.** The reviewer: "E10's platter label reads
  Song of Maka, whereas E5c's reads Tencent Games." A 5× crop of
  `E10-back-main-V16-dark.png` at the platter reads "TENCENT GAMES ·
  ALEX XIONG"; the same crop of `E3-main-V16-dark.png` reads "SONG OF
  MAKA · ALEX XIONG". The record on the platter after the return is the
  one that was played. The label is about 60 px across in the frame and
  was misread. The score stays 9 as given (the orchestrator never raises
  a score); no fix is sent for it; the capture should carry a 100% crop
  of the platter label in E10 from round 12 on so the clause can be
  judged.
- **The 10 on axis 5** rests on `E7-projects` (six columns with title,
  role, date and one line on one screen: confirmed) and on each project
  page having a composed element of its own
  (`E6-tencentgames-scrolled`: three numbered discs beside the NDA note:
  confirmed, though the frame's top shows the bar collision above).
- **The 9s on axes 2 and 4** rest on the logged road (L1: four inputs,
  crate, key 3, click, F, each with its frame and URL: confirmed in
  `L1-input-log.md`) and on E11's four frames (opened: E11-4).
- **Not audited:** the T17 crop sheets behind H5's pass; the light-theme
  frames behind H9's pass; the SEQ halves.

## Kept fails carried into the next round (not from the reviewers)

The contact card over the gourd and the tea at V16; the pool reading as
a gloss floor in clear weather; six fitted plates failing
`make-plate.cjs`'s F3; the bar's rail on narrow layouts; frame cost
without a clean measure (parked by the owner: "Frame time not important
right now, I just want to see the visuals first"); DESIGN.md and
CLAUDE.md describing the site before direction 04.

## Next

A design ruling for what needs one (the bar over scrolled content; the
bamboo as a spare screen that is neither "a few leaves", "cartoonish"
nor a pattern; the lantern's and the record's glow; dark detail on the
sleeve and supports; the contact card's place; the recruiter picture's
edge), then both engineers, then round 12 with two fresh reviewers.
