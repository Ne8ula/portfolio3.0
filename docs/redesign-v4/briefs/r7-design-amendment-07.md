# Brief: design ruling after round 5 — amendment 07 (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

Round 5 scored 8, 9, 9, 9, 10, 8, 8 with no cap. Three axes are under 9
(1 Impact, 6 Aesthetics, 7 Consistency) and three more can reach 10
(2, 3, 4). Write `docs/redesign-v4/direction-03-amendment-07.md`: rulings
an engineer can build without asking, each with a script test and a
reviewer test, in the form of amendments 04 to 06. 110 lines at most.

## Read first

- `docs/redesign-v4/reviews/17-round-5.md` (the findings, quoted, and my
  audit). This is the problem statement.
- `docs/redesign-v4/rubric.md`: axes 1, 3, 6, 7 in full; axis 2's and
  axis 4's 10 anchors; "Owner's sources". Its words decide.
- `docs/redesign-v4/direction-03-amendment-04.md` §3, §4, §5;
  `direction-03-amendment-06.md` §1 to §4 (what you ruled last time).
- `DESIGN.md` §2, §3 (the tokens and what is forbidden).
- Frames, all in `docs/redesign-v4/captures/round-5/`, V16 unless said:
  `E3-main-V16-light`, `E3-main-V16-dark`, `E3-main-V21-dark`,
  `E2-arrive-1000-V16-dark`, `E9-summary-first-V16-dark`,
  `SEQ-open-notes-half-V16-dark`, `EX-focus-band-V16-dark`,
  `EX-scroll-summary-V16-dark`, `E5a-crate-V16-dark`; and in
  `docs/redesign-v4/captures/r6-scene/`: `MAIN-region-a-light`,
  `MAIN-region-b-light`, `MAIN-region-b-dark`. References in
  `docs/redesign-v4/refs/`: `robin-a`, `robin-3440x1440`, `hirotos-a`.
  Open no more than 18 images.

## The rulings wanted, in order of score at stake

1. **Ink as one material over the whole picture (axis 6, the main one).**
   The reviewer names the treatment "flat cel-ink with irregular contours"
   and fails "an ink treatment a viewer would place with Chinese ink
   painting": "desk supports, kettle and floor, remain largely solid
   vector-like fills. The isolated bamboo gesture and shadow skips do not
   make the overall material read as Chinese ink painting"; wanted: "a
   coherent wash/dry-brush material treatment across the actual player,
   tea set, supports and ground—not just ornamental brush strokes." This
   is the third wording of one complaint (round 3 halftone, round 4 "comb"
   and "ribbons", round 5 vector-like), so trimming the last ruling again
   will not do: amendment 04 §4's split ("The player and its records are
   drawn tight; the room is washed") is what is being rejected. Rule a
   treatment that changes how every surface is drawn, the table, legs,
   plinth and tea set included, and say what, concretely, a viewer of
   Chinese ink painting recognises that this picture lacks (for example:
   a brush contour whose weight swells and thins and breaks; wash laid in
   two or three overlapping steps whose edges do not follow the geometry;
   flying white inside a large dark mass; ground left bare). Give
   numbers. Hold: the nine token hexes only, no gradient, opacity, blur or
   noise in a fill (DESIGN §2, §3); no repeating mark that reads as a
   comb, halftone or line screen (amendment 06 §1's test stands); record
   labels, sleeve titles and 问 stay legible; the lamp ratio stays under
   1.6 (now 1.20 dark, 0.98 light); nothing moves in a held frame;
   "edges and materials hold at 200% on E3 V21". If the token rule itself
   is what makes it read as vector, say so plainly and rule the smallest
   change to it, with its cost.
2. **A band that does not compete with the player in MAIN (axis 1).**
   "E3 V16 dark/light, upper band, repeats numerous miniature turntables
   above the actual turntable"; wanted: "quieter, less pictorial global
   navigation, leaving the real player as the sole instrument-shaped
   focus." Today the band holds four Sides with an Arm, the place Player
   (plinth, Side, Arm), the weather Side with an Arm, the theme pair with
   an Arm and nine numerals. Hold what carries scores: "Current place is
   always shown" and the labelled return (axis 2); the crop test, "any
   400×300 crop containing interface furniture ... is attributable to
   this site and to no reference" (axis 3, H5); 44 px targets; "the
   record-derived controls" are on the reviewers' do-not-change list, so
   quieten, do not replace the grammar. Rule the band at rest in MAIN and
   say whether other shots and the pages differ.
3. **Chrome at V16 pixels on V21 (axis 7).** "at V21 and V32 the chrome
   keeps its V16 margins": at 3440×1440 the unit is 1.33 px, so margins
   are 64 px and the band 171 px. Rule the unit above 1080 px of height,
   what scales with the scene and what does not (the name block, the
   captions and leaders anchored to scene objects, the DOM pages), and
   the tests at V21.
4. **Arrive as one ink event (axis 6).** E2-arrive-1000: "large
   disconnected cream square flecks and long hanging strokes". Rule what
   the two seconds show instead, within reduced motion's instant swap.
5. **E9's first screen (axis 6).** "places the role directly on the
   irregular wall/floor boundary"; the `THE DECK NEEDS WEBGL` note sits on
   the plate's top edge; 熊浩辰 stands at about 140 px beside a small desk
   (owner: "The name does not cover the table or the screen"). Rule the
   header against the plate.
6. **For 10s.** (a) Axis 3: "EX-focus-band/project-link/summary-row
   retain ordinary rectangular outlines": a focus mark in the idiom that
   is no less visible. (b) Axis 4: the notes opening is "a rectangular
   document panel sliding/resizing across the scene"; wanted "a legible
   sleeve operation rather than an expanding page rectangle"; amendment 04
   §5 was built as written and did not read. (c) Axis 2: E1's band says
   `SUMMARY` and E2's `DESK`; rule the first paint's place label.

## Rules

- You write the one amendment file and nothing else: no code, no other
  document. Do not edit the rubric, the fact files or earlier amendments.
- Quote the rubric or the owner where a ruling leans on them; never
  invent a fact, a number of projects or imagery.
- End the amendment with "Not checked" and "Assumed", honestly: you have
  no render of what you rule.
- Where two rulings pull against each other (the band's weight against
  the crop test; ink on the player against legible labels) say which wins
  and why.

## Report (short)

Model; the file; each ruling in one line; what you think is most likely
to fail in the build; what you did not open.
