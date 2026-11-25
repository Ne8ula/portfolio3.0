# Redesign v4 "Needle Drop": SPEC, the one current build spec

Folded from `direction-04.md` and its amendments 01 and 03 to 12 (02
is superseded and not folded), under the owner's words in
`owner-direction-07.md` to `-21.md`. Ordered by him in
`owner-direction-19.md`, item 2, cleared in `-21.md`. Written by
`portfolio-design` on Fable 5.2 (`claude-fable-5-2`), 2026-11-24. A
document only: it rules nothing new and claims neither QA nor his
approval. The old files stay as history. This is the spec, not the
state: what is built, failed or scored is `RESUME.md`'s.

**How to read it.**
- Every rule ends with its source: `[04 §4]` direction 04; `[A09 §3]`
  amendment 09, section 3; `[D18]` his own sentence in owner direction
  18, quoted exactly. A later amendment wins over an earlier one; his
  words win over all. Rules ended are in §20, once.
- **Tests are cited, not copied.** Each section ends with "Tests:" and
  the source paragraphs that hold its script lines and reviewer
  questions; they are in force as written there, but for any
  millisecond line (§1.8).
- **Amendment 02 is not folded.** Where amendment 03 §6 says a part of
  02 "carries", SPEC says so and names the part; its body is in 02.
- A **Fallback** is taken by the engineer without asking when the first
  choice fails its test, a step at a time, by the script's numbers and
  never by eye. [A01 head; A11 §6]

**STATUS OF THIS FILE: COMPLETE.** Sections done: 1 to 20. It runs
past the 450 lines aimed at, because the rules in force need it.

## Sections

1. The system: units, tokens, facts, lanes, holds, speed
2. The picture: line, fill, strokes
3. The room: wall, bamboo, far lamps
4. The water
5. The table and its objects, with their materials
6. The light
7. The jade: disc and gourd
8. The bar
9. MAIN and the name block
10. CRATE
11. SLEEVE and the inside page
12. TEA
13. ASK, the gourd and the figure
14. CONTACT and the cartridge
15. Weather: rain and the awning
16. The plain routes and the plates
17. Every object in every view; the widths
18. Reduced motion
19. Unsettled
20. Left out

## 1. The system

### 1.1 Units and figures
- **u** is the scene's unit, **c** the DOM's, **mm** the scene's world.
  Figures are for V16 (1,920u by 1,080u), dark, unless said. [04 head;
  A01 head; A12 head]
- Scene-anchored DOM takes its place from the scene's anchors on whole
  device pixels and its type from c. [A10 §3]
- **T** is the table top's near edge on screen in MAIN. [04 §3]
- **W** is the gourd's lower bulb at its widest; **H** the figure's
  head height, 165u as built. [A04 head; A09 §3]
- **k**: on the cartridge, a thousandth of the shell's width in its
  own plane (at rest 1k prints as 0.96u at the face's middle); on the
  tea tile, its face is 600k by 400k. A face's DOM element is laid out
  with 1k as 1c. [A11 head; A12 head]
- **S**, the subject: the boxes of crate, player and lantern, joined
  and grown 48u. **F**, the field: the frame less every object's box
  grown 16u and every DOM rect grown 16c. [A07 §4]
- V16, V21, V32 are the three widths, all 1,080 high; 1366 by 768 is
  tested too. [A09 §7; A06 §6]

### 1.2 Tokens
- The names in use: `ink`, `row`, `bed`, `glass`, `glow`, `warm`,
  `jade`, `jadeDeep`, `rule`, `sheet`, `top`, `topShade`, `rain`,
  `letter`; "pale" is the name block's token. [04; A03 head]
- No third hue; no hex changes; only mixes between ladder tokens.
  [04 §4; A07 head]
- A lit pixel lies between its token and that token moved toward
  `glow` (lantern) or `glass` (screen, disc), with smooth falloff: no
  step or band. [04 §4]
- Two hexes are written in the sources: night `topShade` `#1B2A24`,
  day `glass` `#D5E6D6`. [A06 §2]

### 1.3 Facts and words
- Every fact on screen is DOM text from `lib/portfolio/profile.ts` or
  the catalogue, whole and unmodified, with its `data-fact`. The
  canvas never draws a letter. [A03 §1; A10 §3; A12 §1]
- The about text is draft B, typed exactly into `PROFILE.about`:
  his answer "4B". [D13]
- Interface words state no fact and carry no `data-fact`: `ENTER PLAY
  · ARROWS NEXT`, `ASK YOUR OWN`, `NOT AVAILABLE YET` [04 Assumed];
  `EJECT`, `ESC`, `COPY`, `COPIED`, the tags `ASK`, `CONTACT`, `ABOUT`
  [A04; A03 §2]; `ROLE`, `SKILLS`, `NOW`, `ARROWS OR SCROLL · SIP`,
  `BACK TO THE DESK`, `BACK TO THE CRATE`, the name block's line
  [A09 §2, §9; A12].
- Chinese on screen stays 熊浩辰 and 壹 to 陆 from his confirmed set,
  with the bar's own words and the 渝 seal as built. [A07 Assumed;
  A12 §2]
- Lettering: the worst pixel under each DOM text rect gives 7:1 for
  body and 4.5:1 for labels. [04 §4]
- Whole words govern every write-in: words arrive whole, never by
  letter, fade or opacity. [A03 §6; A10 §3]

### 1.4 Stack and the print fragment
- Imperative three.js, the light inside the print pass; no React Three
  Fiber, no post-processing package, no new package. [04 §4; A05 head]
- **Nothing adds a term, a branch, a uniform or a material to the
  print fragment.** It stands at 1,428 slots by night and 872 by day;
  a changed count is a failed build to be undone, not a fail to keep.
  Everything new is geometry in a family that exists, a vertex stage,
  the figure's particle program, a small program of its own (the focus
  pass, and none else), DOM or CSS. [A12 head; A10 §6; A09 §10]
- A build that needs a term in the print fragment takes that section's
  Fallback instead. [A09 §10]
- Every scene change is linked in a new profile before it is saved.
  [A09 Order]

### 1.5 The two lanes
- **Scene engineer:** `components/feed/scene/**`,
  `components/feed/contract.ts`, the plates, the scene spikes. **Stage
  engineer:** `components/feed/stage/**`, `components/notes/**`,
  `app/**`, `tests/unit/**`, the capture scripts. [A09 Order]
- `contract.ts` takes additions only; the scene engineer writes each
  into PROGRESS's note for the stage before building it. Where two
  rulings name one thing, one name is kept and every name that answers
  goes on answering. [A01 Order; A10 Order; A11 §4]
- Each script test is one line in the lane's `checks.txt`, fails kept
  and never relabelled. [A08 Order]
- After any scene change `make-plate.cjs` is run on every plate, then
  the gate. [A01 Order; A09 Order]
- Most valuable first in each lane; a cut loses the end. [A01 Order]

### 1.6 The holds
- **H2:** a form drawn to run off the frame's edge in the same way at
  V16, V21 and V32 is a bleed; §17 has the law. [A09 §7]
- **H3:** L2 on the table top under 3:1 (§6.2); no region over 0.1% of
  the frame within 5/255 of clipping but the lantern's core. [04 §4]
- **H8:** nothing is a hanging sheet, a printout or a page: each view's
  own thing is a thing a stranger names. [A03 head; A05 head]
- **H11:** no idle cue, one pointer, no wavering edge, strokes on one
  face of the table and one of the player, the boxes off the ground.
  [A01 head]
- No frame-wide bloom, vignette, grain, letterbox, flare, aberration
  or lens blur. Blur stands only as the focus pass in CONTACT and TEA
  and as the page's blur behind the cartridge on the plain routes, by
  his answer "9A (Like blurred out of focus)". [A01 §2; A09 §6;
  A12 §1; D13]

### 1.7 Not clickable
- Nothing is removed from a view to make room (§17). An object that is
  not the view's own shows the arrow, never the hand; no tag, traced
  contour or lift; out of the tab order (`inert` in the accessible
  mirror); never a dim, a veil or a grey. [A09 §7]
- A click or tap on one does nothing in the scene and turns the bar's
  sub line `jade` for 400 ms; no word of the bar moves. Escape, back
  and the bar are the ways out; the view's own object keeps its own
  close (the gourd in ASK and CONTACT, the played record). [A09 §7]

### 1.8 Speed
- "I have AC Shadows running. So ignore the ms requirement needed, or
  use Modal's setup to test the ms." [D16] No frame-time, stall or
  time-to-ready rule is in force and no millisecond test is ruled; the
  beats in ms below are what to build to. [D16; A12 §1, Order]
- **Nothing is rendered while nothing moves:** the frame counter
  (`frames()`) does not advance. [A09 §10]
- What may move at rest, and nothing else. MAIN: the record, the
  water's swell and rings, the kettle's two wisps, weather. CRATE and
  SLEEVE: the record and the swell. TEA: nothing, 4 s after the
  opening or the last sip. ASK: the figure. CONTACT at ready: nothing.
  Everywhere: nothing while the tab is hidden, on a plain route, or
  under reduced motion at rest. The swell is frozen at one phase in
  TEA, ASK and CONTACT. [A09 §10; A12 §1] (See §19, U1.)
- A Fallback whose only trigger is a frame over 16.7 ms has no trigger
  in force. [D16]

### 1.9 Carried from amendment 02, by reference
Amendment 02 is not folded; these parts of it carry by amendment 03's
word and their bodies are in that file. [A03 §6]
- §1, the bar's ground on the four plain pages (§8).
- §2: the wall's sill only (§3.1).
- §3: the lantern's points other than its ribs, its shadows and the
  top's light (§6.1, §6.2).
- §4, dark detail: the cover's print (§5.3) and the sleds' (a) to (e),
  of which (d) and (e) are the water's (§4).
- §8, a plate's edges (§16).
- §9: whole words (§1.3), the names on the records index (§8), the
  `/projects` rows.

## 2. The picture: line, fill, strokes

- **Line.** One line on each silhouette edge and crease: 1.5u, one
  weight, no tooth, no wobble, no taper; straight where the geometry is
  straight, a true curve where it is curved. `ink` by day, `row` by
  night. It does not answer to the light and does not thicken with
  nearness. [04 §1; A04 §2]
- The jade stone carries no ink contour (§7). [A08 §1]
- **Fill.** Each object's own token, lit as §6 rules. Nothing is laid
  on a face by hand: no wash, tide line, dry streak, bone stroke, band
  or second tone. [04 §1]
- **Strokes.** `ink`, brushed, still: 12 to 20u at the widest, a blunt
  landing, a last third that runs dry in three or more gaps of bare
  ground. [04 §1; A01 §5]
  1. The lantern's post and arm: one bent stroke. [04 §1]
  2. Under the player: along the plinth's near foot where it meets the
     table, landing at the near-left corner, dry before 80% of the
     edge. [04 §1]
  3. Under the crate: its near foot, the same way. [04 §1]
  4. In the table's shadow gap under the top's near edge, landing at
     the left, dry by 70%. [A01 §5]
  5. The gourd's flank: ended (§20). "the gourd if the lantern is
     shining right on top, shouldnt have a drop shadow like that."
     Answer: "1C". [D18]
  6. The kettle: its handle is the stroke, one arc from lug to lug,
     landing at the near lug, dry over the crown. [A01 §5]
- **Not marked:** the table's body, sleds and top face; the player's
  other faces; the crate's other faces; cup, tray, sleeves, platter,
  arm, water, wall, awning. A shot shows whichever strokes are in its
  frame; no shot adds one. [04 §1; A01 §5]
- **By night** a stroke stands on a lit face (half its length at 2:1 or
  more against what is beside it). If it does not, move the light, not
  the stroke's colour. [04 §1]
- **Round the player:** within 40u outside its box no leaf, lamp or
  dash; a shadow cast on the top there is 1.5:1 or less with a 6 mm
  ramp. [A07 §4]
- **The measure of spare** (on the 320 px copy, luma; `E` the mean
  Sobel magnitude, `b` the share of pixels over 10/255): in F, `b` 5%
  or less and `E` 0.55 or less of round 12's; `E` in S three times `E`
  in F or more; at V21 and V32 too; by day the same on the light copy.
  The ceiling stays and his bamboo is not traded for it. [A07 §4;
  A08 §2; A09 §11]
- **A held frame:** only what §1.8 lists changes. [A09 §10]
- Tests: [04 §1 Tests], [A01 §5 Tests], [A07 §4 The measure, Tests].

## 3. The room: wall, bamboo, far lamps

### 3.1 The wall
- The screen is the whole back wall: frosted jade glass from the floor
  line to above the frame's top, running off both sides in the same way
  at V16, V21 and V32 (a bleed, never an edge inside the frame).
  [04 §2]
- Behind the table stands the back wall alone: no free pane, and
  nothing in their place. [A01 §4]
- Its sill: a level rail 40 mm high with a 1u `glass` line on top, its
  foot the waterline. [A03 §5]
- Its light is §6.3's. Nothing real stands at the right: wall, water
  and shadow. "Remove the 3D bamboo on the right side, the scene feels
  too busy especially when its raining." [D13; A09 §5]

### 3.2 Bamboo, as shadow on the glass
- "Add more short bamboos on the screen, keep the ones already here."
  Answer: "7A". [D13] Every present shadow is kept as it is. [A09 §5]
- **Blade.** Lance-shaped and lopsided: widest at 30 to 35% from its
  base, the base rounded into a stalk 4 to 8 mm, the last 35% a long
  point; 70 to 160 mm; 7:1 to 11:1; bent 5 to 15° along its midrib.
  One in four is turned toward the lens (drawn at 40 to 70% of its
  length); one in six has its tip folded. [A03 §5]
- **Twig, branch, culm.** Leaves stand alternately along a twig 80 to
  200 mm long, three to seven to a twig, 15 to 40 mm apart, the end
  leaf the longest, each 20 to 50° off the twig and drooping 10 to 30°:
  never rays from one point. Two or three branches leave a culm's node,
  300 to 700 mm long, arching, each with two to five twigs. Tall culm
  shadows: five to eight, 20 to 45 mm wide, no two gaps within 15% of
  each other, each leaning 2 to 6° differently, a node two close lines
  every 180 to 300 mm. [A03 §5]
- **No repeat.** Every twig is grown from its own seed and none is
  drawn twice in a frame; within 600 mm no two twigs share count,
  lengths and angles. Five to seven masses with bare glass 250 mm wide
  or more between them. Overlapping shadows darken, to 1.6:1 at most.
  [A03 §5]
- **Softness and tone by depth** behind the glass: each spray has a
  depth of 20 to 400 mm; its edge is a ramp of 6 mm + 0.12 × depth; its
  tone 1.45:1 on the wall at 20 mm, falling to 1.1:1 at 400. One hue:
  the wall's own, moved toward `bed`. [A01 §4; A03 §5]
- **Tone against the wall:** 1.10:1 or less across S's width between
  the bar's foot and the waterline, 1.22:1 or less elsewhere. By day
  1.10:1 or less, 1.05:1 across S's width. [A07 §4; A08 §2]
- **Short bamboo.** Ten to fourteen young culms at V16 in three or
  four groves of three to five, each grove rising from the wall's
  foot. Height 120 to 240u; cane 0.5 to 0.7 of the tall canes' width,
  two to four nodes showing; one or two sprays of three to five leaves
  at the top third, in the blade above. Nearer the glass, so one step
  sharper and darker: 1.18 to 1.25:1 against the wall, edge ramp half
  the tall ones'; across S's width 1.10:1. One grove stands where the
  real stems stood (its tops at y 250u or lower), one left of the
  crate, the rest by the engineer's eye; no two groves within 200u; no
  two culms in a grove equal in height within 12%. At V21 and V32 one
  grove more for each 480u of wall added. [A09 §5]
- **Cover:** leaf shadows over 28% of the wall in view at most.
  [A09 §5]
- **Bare:** no bamboo behind the name block, the bar's row or the
  window + 48c, nor within half a lantern's height of the lantern; no
  short grove behind a DOM text rect grown 24c. [A03 §5; A09 §5]
- **Cost and sway.** The bamboo target is printed once for a size and
  a theme and not again; the sway is an offset of the print pass's
  read of it, 2u at most over 6 to 9 s. Reduced motion: still.
  [A09 §5; A01 §4]
- **Fallback.** The short groves named weeds, grass or reeds: a third
  node and the canes to 0.8 of the tall ones' width. The field
  measured busier than round 13's (§2's `E` in F): the groves in S's
  width go first, never under ten culms. The offset stepping visibly:
  the shadows still. [A09 §5]

### 3.3 Far lamps
- "Add more, smaller lighting sources, also warm lighting like the
  lantern." [D08] Seven to nine in view behind the back pane, each 3
  to 5u with a ramp to 9u, `warm`, 0.30 of the lantern's core at most
  and the farthest 0.15. On one loose line 40 to 110u above the
  waterline, sagging 20u at most, no two gaps within 15% of each other,
  none within 32u of an object's box, the name block or the lantern's
  halo. One far row of lights over water, not dots in the air.
  [A01 §2; A07 §4]
- They light nothing but themselves and their mirror on the water
  (§4). None by day. [A01 §2; A08 §2]
- **Fallback** (§2's `b` over its ceiling, in this order): the wall's
  shadows across S's width to 1.06:1; the lamps to seven at 3u. Never
  fewer than seven lamps, never the cover under 14%. [A07 §4]
- Tests: [04 §2 Tests], [A01 §4 Tests], [A03 §5 Tests], [A07 §4
  Tests], [A09 §5 Tests].

## 4. The water

- **Closed.** "Water is perfect." [D18] The water as built is accepted
  and is never touched by any run. What follows is the record of the
  rules it answers to; none is an order to change it.
- "Also make the ground feel more like the tablet is directly on a
  water surface." [D09] "Water is too dark, I can barely see the
  reflections and ripples, the desks did not fully reflect." Answer:
  "1B (ensure the lighting is also properly reflected)". [D13] "The
  water reflection feels too cartoonish, just make it realistic
  please." [D17]
- **Extent.** The whole floor is the pool: still, shallow water from
  the wall's foot to the lens, running off the left, right and bottom
  edges at V16, V21 and V32 and in every shot. No rim, bank, step,
  tile, island or shore: no edge can end inside a frame. Its line
  against the wall is the level floor line. [A01 §3]
- **Tone, W.** The water takes the wall's light. Along the far
  waterline W is 0.75 to 0.85 of the wall's mean in the 100u above it;
  it falls evenly to 0.40 to 0.50 of that at the frame's foot; hue 140°
  to 170°, saturation 0.20 or more (`glass` carried toward `jade`,
  never grey). The step across the waterline, clear of objects, is
  1.35:1 or less. Never above the wall's mean: it is still night.
  [A09 §1]
- **By day** one field, graded: the wall keeps its day green from the
  top down to 200u above the waterline, then grades to `sheet` over
  those 200u; the water is `sheet` at the waterline, grading 8% toward
  the wall's green by the frame's foot. Across the waterline, away from
  objects: 1.04:1 or less and no step of hue; no line is drawn along
  it. [A08 §2; A09 §11]
- **The table's whole mirror.** Every mirrored fragment prints at 0.70
  of its own lit tone carried 25% toward W, with no fade by depth: the
  image runs to its own end or to the frame's foot. The valve window's
  five lights are in that image as lights, 1.5:1 or more over W. A cut
  by the foot is the same at V16, V21 and V32: a bleed. [A09 §1]
- **The mirror is tone only:** no line of any token is drawn in a
  reflection. [A07 §4]
- **No cast shadow on the water** in either theme. [A01 §3]
- **It moves, slowly:** the swell travels 20 to 30 mm a second with a
  period of 5 to 7 s; frozen at one phase in TEA, ASK and CONTACT and
  under reduced motion, still wavering in shape. [A03 §5b; A09 §10]
- **Things stand in it.** At each sled's lower bar, the post's foot and
  each awning pole: a `glass` waterline 1.5u hugging the form and
  running 40 mm past each end, a 4 mm band under it, then the form's
  own mirror. The sleds' lower bars show 60% of their height above the
  line: the table rests on the surface. [A03 §5b; A09 §1]
- **Rings.** Round each sled where it enters the water, each floating
  leaf and each awning pole: three rings at 30, 70 and 130 mm, 1u,
  flattened by the lens's pitch; lighter than W on the lantern's arc
  (1.25, 1.15, 1.08:1) and darker by as much on the far arc; travelling
  outward 20 mm a second, a new one every 2.5 to 3.5 s; 30 at most, one
  instanced draw. [A09 §1]
- **Things float on it:** two fallen bamboo leaves in `jadeDeep`, no
  outline, each 160u or more from every object's box; by day in the
  wall's green at 1.5:1 or less on the water. [A03 §5b; A07 §4;
  A08 §2]
- **Lights lie on it as light:** the lantern's, the valves' (by the
  mirror image itself) and each far lamp's at its mirror point (as far
  under its waterline as it stands over it). No reflection of the
  disc's top. [A09 §1]
- **The broken surface.** Amendment 09 §1's construction (lens-shaped
  level gaps, marks on open water, the lantern's column as dashes, the
  far lamps' two dashes) was ended by [D17]; no amendment rules its
  replacement. What was built after it is what [D18] accepts.
- No dash, gap or mark over 1.25:1 inside a DOM text rect + 16c.
  [A03 §5b]
- Rain's rings: §15.
- Tests: [A09 §1 Tests], less the lines [D17] ended; not to be run to
  change the water.

## 5. The table and its objects, with their materials

### 5.1 The set and its places
- The set: table, crate with its sleeves, player, gourd, tea (tray,
  kettle, cup, and the tile of §12), lantern on its post. [04 §3;
  A12 §1]
- One long low table carries everything but the lantern. Left to
  right: crate, player, gourd, tea. Nothing of the set touches the
  ground but the table's sleds and the lantern's post. [04 §3; A01 §1]
- The lantern's post stands behind the table so the lantern hangs over
  the gap between player and gourd: the disc lies in the inner half of
  its pool. [04 §3]
- **Sizes and air** are the built figures, each within 5%: T 58.7% of
  the frame's width; plinth 0.259 T; front sleeve 0.190 T; kettle
  0.343 of the plinth; gourd 1.265 kettles; air 0.061, 0.047, 0.033 T.
  The tea set stands at 1.55 times. No object moves: "Right place,
  enough air". [A01 §11; D08]
- The crate at the table's end (0.011 T): if its foot would cross the
  top's rounded corner, the top grows at that end by the shortfall,
  50 mm at most; nothing on it moves. [A01 §11]
- Objects take 20% of the frame at most; the name block stands 48c or
  more from every object. [04 §3]

### 5.2 The table: the player's amplifier, built as a console
- "Desk is too simple and minimal, make it retrofuturist, and modern
  in that way." [D08] Not a stock sci-fi desk: no neon edge strip,
  underglow, hologram, hex panel, screen, cable, lettering or numeral
  anywhere on it. [A01 §1]
- **Kept exactly:** length 1,780, the top's depth and height, and
  every object's place on it. [A01 §1]
- **Top.** One slab 28 thick, its four plan corners rounded to r 40,
  both long edges chamfered 45° × 14 on the underside so the edge
  shows 14. `top`. It carries nothing but the objects. [A01 §1]
- **Shadow gap.** 12 high under the top, inset 60 all round, unlit.
  [A01 §1]
- **Body.** One closed capsule under the gap, 132 high, inset from the
  top's edge 70 at front and back and 110 at each end, its plan ends
  full half-rounds. `topShade`. Back face and underside closed and
  plain. Its front face carries one band of detail at mid-height, 64
  high at most, left to right: under the crate a **grille** (nine
  upright slots 4 × 64 at 12 pitch); under the player a **window** (a
  `glass` strip 560 × 40 with half-round ends, centred on the plinth)
  with **five valves** behind it (upright capsules 18 × 30 at 96
  pitch); under the tea **two knobs** (discs 30 across, 12 proud, 70
  apart, each with one tick 8 × 2 at a different angle); and one
  `jade` **inlay** 3 high joining grille, window and knobs. [A01 §1]
- **Supports.** Two sleds, one 180 in from each end of the body: each
  a closed loop of flat bar 40 × 14 standing across the table's depth,
  as deep as the body, from the body's underside to the ground, outer
  corners r 44. `ink`. [A01 §1]
- **Fallback.** The band under 60u high in MAIN: the body to 150. The
  320 px copy reading the front as busy: the grille and the knobs go;
  window, valves, inlay and sleds are the table. [A01 §1]

### 5.3 Materials
- Four terms in the print pass, set per material: **wrap** (the shade
  side's floor as a share of the lit side), **shadow** (a shadow cast
  on it is its own darker token with a ramp, never `ink`), **edge**,
  **sheen** (one shape, or none). No hue outside each object's own
  ladder. [A03 §4]

| Object | Named | Shade floor, shadow | Edge | Sheen | Grain |
|---|---|---|---|---|---|
| Table top | smoked frosted glass | 0.35; shadows its own darker token, ramped | its 14 mm edge a `glass` line, brightest toward the wall | each object's foot mirrored 20 to 30 mm into it at 0.15, ramping out; no spot | none |
| Table body | satin lacquer | 0.25 | 1u `glass` on its upper curve | one band 30 mm wide at 1.15:1 along the upper curve | none |
| Window, valves | clear glass over lit valves | as built | as built | one level glint line 1u across the window; each valve brighter at its core than its skin | none |
| Sleds, post | blackened steel | 0.15 | a crisp 1u line: `glass` toward the wall, `warm` toward the lantern | none | none |
| Plinth | a block of frosted glass | 0.4; 15% darker toward its base | every silhouette edge toward wall or lantern lit 2u | the disc's light 30 mm into its top | none |
| Arm | satin aluminium; the headshell matte black | 0.2 | none | one line along the tube | none |
| Kettle | cast iron | 0.15 | none | one broad dull patch on the shoulder at 1.15:1; the warmer's light under it | pebble 2 to 3u at 1.05:1, lit side only |
| Cup | glazed celadon | 0.5 | the rim 1.2:1 lighter | one crisp spot 3u: the only hard highlight in the scene | none |
| Tray | honed slate | 0.2 | a 1u chamfer line toward the lantern | none | none |
| Crate | a box of frosted glass | 0.4; the sleeves' feet seen through its lip at 40% | `glass` 1.5u | none | none |
| Sleeves, inside page | printed card, paper | flat print | a 1u pale line on spine and mouth | none | none |

  [A03 §4]
- The cover's print: 0.45 to 0.55 in MAIN, 0.75 to 0.9 in CRATE, 0.9
  to 1 at the lens in SLEEVE. [A03 §6]
- No mark on any face of the table or player but the foot mirrors; no
  grain but the kettle's. [A03 §4]
- **Fallback.** The foot mirrors reading as a wet top: they go, the
  edge line stays. The kettle's grain shimmering: none. [A03 §4]
- Disc and gourd: §7. Lantern: §6.1. Cup in the tea view: §12.

### 5.4 The disc and its sleeve at rest
- One record is out of its sleeve at a time, and it is the only disc
  in the scene; at rest it is on the platter (§11.4). [A05 §3]
- The arm stays on the deck with its stylus leader. The label turns
  with title and author. [04 §5, §6]
- Tests: [A01 §1 Tests], [A01 §11 "Tests replaced"], [A03 §4 Tests].

## 6. The light

"Dark by default. Light theme stays but is tuned second. The current
lighting feels baked in, real time lighting might make it look like
the jazz bar image please." [D07]

### 6.1 The lantern, the key
- A point light at its body, colour `glow`, and the only light that
  casts shadows (one map; a shadow's edge soft over 4 to 12u). A soft
  halo of 1.2 × its height at most. [04 §4]
- It sways ±1.5° on its hook, period 7 s; a click on it pushes it to
  ±7°, damped over 5 s; pool, highlights and shadows follow every
  frame. The tassel switches the theme. Reduced motion: it hangs
  still; the light is still computed. [04 §4] (See §19, U1.)
- **No line on the paper at all:** "Also the lines on the lantern make
  it less realistic." [D13] No rib, seam, hoop or contour inside the
  silhouette. [A09 §4]
- *Silhouette:* 48 segments round and 24 high or more, no chord over
  0.5 px off the curve at CONTACT's pose. *Paper lit from inside:* a
  core 0.35 of the width, centred 0.08 of the height under the middle,
  `glow`; from it one cosine to `warm` at 0.6 of the radius and on to
  `warm` carried 45% toward `bed` at the limb; toward each pole the
  same fall, reaching the limb's tone 0.15 of the height from the cap.
  *One soft crescent* on the side away from the post, 1.10:1, no edge.
  Caps, cord and tassel, the halo in the air and the light on the post
  as built. By day, unlit: three tones in its red on 15% ramps, no
  line. [A09 §4]
- **Fallback.** Named a ball, a balloon or a sun: the poles' fall
  deepens to 60% toward `bed`, then two paper folds as tone only,
  1.06:1 on 8u ramps, never a line. Banding in the cosine: four tones
  on 12% ramps. [A09 §4]
- Of amendment 02 §3, the lantern's points other than its ribs, its
  shadows and the top's light carry with their tests. [A03 §6; A09
  head]

### 6.2 The pool of light on the top
- Toward `glow`, falling within 0.16 T; **L2 2.2 to 2.7 by night**,
  under the cap of 3:1; by day 1.2 to 1.4:1. [A03 §4, §6; A08 §2]
- A lit pixel is never darker than the same pixel unlit: warm light,
  never brown paint. The even far glow is 1.15 or less. [A01 §2]
- A cast shadow on the top is half or less of the lit value beside it
  (round the player: §2); the body's ends, the far sled and every
  underside fall to `bed`, which is not black; the line stays. [A01
  §2; 04 §4]
- **The eye lands on the player.** Of the frame's brightest 1% of
  pixels (chrome left out) 80% lie in the box from the lantern's top
  to the plinth's foot, widened by 0.1 T each side. [A01 §2]

### 6.3 The screen, the fill
- Lit from behind, peak 0.3 of the lantern's core, brightest low
  behind the table; within 1.5:1 of `bed` where it meets the left and
  right frame edges and at the top corners. It lights itself and adds
  the one even ambient term; no shadows. [04 §4; A01 §2]
- The table is the place of highest contrast; the wall is dimmer than
  the lit top. [A01 §2]

### 6.4 The small warm lamps
| Source | Where and size | Peak (lantern's core = 1) | What it lights |
|---|---|---|---|
| Valves, five | behind the table's window | 0.45 each | the window, the shadow gap within 160 mm, their mirror |
| Tea warmer | a slot 56 × 8 mm in the tray's near face, under the kettle | 0.35 | the tray's edge and the kettle's belly within 110 mm |
| Pilot lamp | a disc 6 mm on the plinth's top, near right corner | 0.5 | the plinth within 30 mm |
| Far lamps | §3.3 | 0.30 at most | themselves and their mirror |

  [A01 §2; A07 §4]
- All small lamps are `warm` to `glow`, steady (no flicker, no pulse),
  cast no shadow and carry no halo wider than 0.6 of themselves. None
  is brighter, larger or redder than the lantern. [A01 §2]
- **Fallback.** L2 over its range or the lamps reading as busy at
  320 px: the far lamps by §3.3's ladder, then the pilot lamp goes.
  The valves and the warmer stay. [A01 §2; A07 §4]

### 6.5 What "cinematic" is built from
- "Make the scene more cinematic". [D08] Built things only (§1.6).
- **A rim from the wall.** Each object's edge toward the screen takes
  a `glass` rim 2 to 4u wide (kettle, gourd, the back sleeves, the
  plinth's and the top's far edges). [A01 §2]
- **One small `glow` highlight** each on the kettle's shoulder and the
  deck arm's tube; they move as the lantern swings. [A01 §2]

### 6.6 By day
- The day has a key: the lamp's printed light is re-toned, `sheet`,
  no `warm`, no `glow`, on the lantern's bearing, its fall-off
  stretched three times so it lies as a grade across the top: the top
  1.2 to 1.35:1 from its lit end to its far end. The lantern is unlit.
  [A08 §2]
- *Rounded bodies* (kettle, cup, gourd, lantern): lit 1.0, half-tone
  0.84, shade 0.68 of the lit mean on ramps 15% of the body's width,
  the shade limb lifted to 0.78 over its last tenth. *Boxes* (player,
  crate, tray): the face away from the key 0.75 of the top face.
  *Cast shadows* on the top, away from the key: 1.25 to 1.4:1 in the
  top's darker token, 0.5 to 0.7 of the object's height long, ramp
  6 mm at the foot to 30 mm at the tip. [A08 §2]
- *Kettle:* its lit mean 0.8 of the tray's; a `sheet` band 3u wide
  over 20° on its shoulder at 1.2:1; knob and bail `ink`. *Cup:* a
  `sheet` hair on the lip's lit arc, the inner wall lit on the
  opposite side, its shadow on the tray 1.3:1; empty at rest. [A08 §2;
  A09 §11]
- Day constants: valves and warmer at half, pilot on, far lamps off.
  [A01 §2]
- Of the pixels over 0.45 saturation outside DOM rects, 75% or more
  lie in the boxes of crate, player, lantern, gourd and tea. [A08 §2]
- **Fallback.** The re-toned key reading as a lit pool under an unlit
  lantern, or L2 over the gate: its strength down until L2 is 1.15:1;
  if the fall-off is not a constant, the key stays off and each object
  takes the three tones by bearing as flat constants. The graded wall
  reading as a blank page with no room: the grade starts 120u above
  the waterline and the step may stand 1.08:1. [A08 §2]
- Tests: [04 §4 Tests], [A01 §2 Tests], [A08 §2 Tests], [A09 §4
  Tests].

## 7. The jade: disc and gourd

"both the gourd and the vinyl disk itself should feel like the second
image for the material." Answer 7: "C. I think its the inherent
material being lacking, keep everything we have, but I think we need
to make the materials feel more realistic and translucent matte glass
or jade stone rather than blender default graybox objects with
lighting and shaders on it." Answer 8: "B". [D09]

### 7.1 The bake-off: owed, and what decides it
- Three candidates, `jade=a|b|c`, are variants of the one function,
  each linking alone and holding §1.4's count; amendment 07 §1's
  construction is `jade=0`, the control (§7.3). One candidate covers
  disc and gourd both. [A08 §1; A09 §11]
- **Common to all.** Every stone pixel within 6° of the `jade` token's
  hue; the body's saturation 0.65 of the token's or more; only mixes
  of `jade`, `jadeDeep`, `glass`, `rain` and the tone under the stone;
  the band under the stylus 1.12 to 1.2:1 over its neighbours; label,
  arm, strokes, 问, collar and stopper as built; **no ink contour
  round the stone** (tone parts it from the ground; where it cannot, a
  `jadeDeep` line at half strength on that arc only); the same law by
  day with the day's tokens; in the air and in its sleeve the disc is
  the candidate's body tone, flat. The bar's record and the plates are
  not touched until a winner is kept. [A08 §1]
- **The sheet.** `JADE-bakeoff.png`: four columns, `0`, `a`, `b`, `c`
  in an order shuffled by a printed seed and headed only P, Q, R, S,
  and a fifth, `d09-2`, headed PHOTOGRAPH. Rows, same boxes, 200%: the
  disc in MAIN, V16 dark; the disc in the sleeve view; the gourd in
  MAIN; disc and gourd, V16 light. The key goes to
  `JADE-bakeoff.key.txt`, which the reviewer is not given. [A08 §1]
- **Asked,** of a fresh read-only reviewer told nothing: "What is each
  made of? Can you see anything through or inside any of them? Rank
  the four by nearness to the photograph. Which looks painted?"
  [A08 §1]
- **Kept:** the highest-ranked column that passes (named jade, stone,
  glass (frosted, milky, tinted or coloured), or translucent vinyl,
  resin or acrylic, and not the one named painted). If that is `0`, the
  present build stays. If none passes, the highest-ranked column not
  named painted is kept and the jade stays a kept fail. A tie goes to
  the smaller shader. Then the plates, and `--b6`'s jade lines
  rewritten to the kept numbers. The sheet and its key are kept for
  him: the choice is the run's, and his to overturn. [A08 §1]
- The gourd throws no green patch on the table and carries no black
  flank stroke: answer "1C"; its shadow is short and under it. [D18;
  A12 Order]

### 7.2 The candidates
**B** is amendment 07's body tone: `jade` carried toward night's
`glass` until its mean reads hue within 4° of the token's, saturation
0.65 to 0.78 and value 0.66 to 0.76 of the token's. [A07 §1]
- **A, "Film": transmission.** *Disc top:* `mix(under, jade, k)` and
  nothing else: k 0.38 on the grooved bands, 0.20 on clear stone (the
  ring to 1.30 label radii and the four gaps). No fall of tone, fans,
  streaks, cloud, rim lightening or groove rings (hair lines at 1.03:1
  or none). The mat becomes pale felt, `rain` carried toward
  `jadeDeep` until the grooved mean lands on B, and 0.80 of the disc's
  radius; over the outer fifth the plinth's own lit top at 0.55 to
  0.7 B, warmer on the lantern's side (`glow` 20% at most); the mat's
  edge a 2 mm step. The arm's shadow lies on the mat: it multiplies
  `under` before the mix, 4 mm off the arm along the lantern's
  bearing. *Rim:* `jadeDeep` at 0.6 B with a 1u lip at 1.25 B on the
  lantern's arc only. *On the plinth:* `jade` at 1.15:1 over the
  plinth's tone for 30 mm. *Gourd:* a hollow thin shell; k 0.30 where
  the wall faces the lens rising to 0.9 at the limb over a 6 to 10u
  ramp in `jadeDeep`; behind it two flat tones meeting at one level
  line where the table's far edge passes behind the gourd, drawn 3u
  higher inside it than outside; inside the wall away from the lantern
  a crescent at 1.2:1. **Fallback:** the mat stays 0.93 and only its
  tone changes; the gourd takes `bed` above the line and the top's
  token under it. [A08 §1]
- **B, "Stone": scattering.** Nothing is seen through it: no `under`,
  refracted lookup, fans, streaks, clear ring or grooves. *Top:* B on
  one cosine from 1.0 B at the lantern's edge to 0.72 B at the far
  edge. From 0.62 of the radius to the rim, on a smoothstep 60 mm wide
  and never a line, the body goes to the token at full saturation: to
  1.35 B on the arc away from the lantern, 1.12 B on the lantern's
  arc; the rim's side is the top's outermost tone. *Inner cloud:* two
  broad lobes fixed to the disc and turning with it, `cos(2θ)` under a
  radial window, 1.10:1, the dark lobe toward `jadeDeep`. *Bands:* the
  four gaps incised, 1.5u at 0.85 B; the well round the label 0.9 B
  behind a 4 mm ramp. *On the plinth:* the dark contact shadow, lifted
  1.1:1 in `jade` within 20 mm. *Gourd:* one continuous law: lit side
  on a wrap of (n·L + 0.5) / 1.5; the shade side 0.6 of the lit mean
  and 1.3 times its saturation; the far limb rising to 0.8 over an 8u
  ramp; neck, waist and stalk the token at 1.2:1 all round; one darker
  vein across the lower bulb at 1.08:1; no sheen patch. **Fallback:**
  the lobes read as a stain or strobe: 1.05:1, then none. [A08 §1]
- **C, "Frost": diffusion at the surface.** *Top:* one frosted tone,
  `jade` carried toward `rain` to a value 0.85 to 0.92 of the token's
  with saturation held at 0.65 to 0.70; the whole top inside 1.2:1.
  The mat's edge shows as a 14 mm ramp at 1.10:1, the arm's shadow 0.9
  behind a 20 mm ramp; gaps 1.06:1; no grooves, fans, streaks, cloud
  or fall-off. The ring round the label is the one polished window
  (0.75 of the frost, 2 mm edge). *Rim, the only clear glass,* in
  stripes across its height: a `rain` lip 1u at 1.4 times the frost, a
  `jadeDeep` core at 0.45, and in its lowest third the plinth's tone
  seen through; under 4u of rim, the lip and the core only. One glint
  on the lip, 8° of arc on the lantern's bearing. *Caustic:* on the
  plinth beyond the disc away from the lantern, a crescent 6 to 10 mm
  wide over 100° of bearing, `jade` 30% toward `rain` at 1.3:1, its
  inner edge sharp behind a 2 mm dark gap, its outer a 12 mm ramp.
  *Gourd:* a frosted bottle: lit to shade 1.2:1 on a wrap, pale; round
  the limb a 3u clear band, a `jadeDeep` line with a `rain` hair line
  inside it on the lantern's side; the neck under the stopper
  polished, deep green with one upright `rain` glint 1.5u. **Fallback,**
  if it will not link: the lowest stripe goes, then the bearing
  window. [A08 §1]

### 7.3 The control, `jade=0`
- Two layers per pixel: what lies under the stone, and milk over it:
  `mix(under, body, milk)`, `under` computed, never sampled. [A07 §1]
- **Disc.** Body B. Milk 0.75 on the grooved bands, 0.45 on clear
  stone (the ring from the label to 1.30 label radii and the four band
  gaps, 1.5u each); there `under` is the mat, 0.74 to 0.82 B at 0.9 of
  the token's saturation or more; the ring's outer boundary a 2 mm
  ramp; gaps 1.12:1 at most; grooves 1.03:1, only where their pitch is
  3u or more. The mat is 0.93 of the disc's radius; in the outer 7%
  `under` is the plinth top's own printed tone at milk 0.55: 1.15 to
  1.3 B on the lantern's side (`glow` 15% at most), 0.85 to 0.95 B on
  the far side. The rim's side 3u or more at the near edge in MAIN,
  `jade` carried 35% toward `rain`: 1.3 to 1.5 B at the near edge and
  away from the lantern, 1.1 B on the lantern's side. B falls from 1.0
  at the lantern's edge to 0.8 at the far edge. Sheen: two opposite
  fans fixed in the room on the lantern's bearing, each 70 to 90° wide,
  1.10 to 1.15:1, each with three to five radial streaks 2 to 6° wide
  at 1.05:1 more. The arm's shadow 0.85 B with a 10 mm ramp. The unlit
  body holds 0.45 B; the playing band 1.12 to 1.2:1 over the others;
  the glow on the plinth 30 mm. Ceilings: no pixel of the top over
  1.35 B; its 5th to 95th percentile inside 1.6 to 2.1:1; 8% or more
  of the stone at 0.9 of the token's saturation and 0.95 of its value
  or more. [A07 §1]
- **Gourd.** Lit side, the milky body on a wrap of (n·L + 0.4) / 1.4;
  through it, `exp(−2ρ · max(0, −n·L) / 40 mm)` in `jade` at full
  saturation carried 25% at most toward `jadeDeep`: the darkest band
  at the terminator, 0.55 of the lit mean and never under; the far
  limb at 0.7 to 0.8, saturated; neck, waist and stalk (ρ under
  15 mm) 1.15 to 1.25:1 over the bulbs' middles; the shade side's
  saturation 1.15 times the lit side's or more, never grey, never
  `ink`. One soft sheen patch on the upper bulb toward the lantern,
  1.25:1 at most. [A07 §1; A03 §4]
- **Fallback** of the control: [A07 §1 Fallback], a step at a time.
- Tests: [A08 §1 Tests], [A07 §1 Tests] for `jade=0`.

## 8. The bar

"I like the vinyl header angle, but make it so that there is one big
pointer swapping the different selections, instead of spawning a small
vinyl pointer for each option. and make the vinyl spin on the header."
[D07] "The current header design feels nice. However, make the needle
more realistic." [D08]

- **One form** on every state and route; no word of it moves; nothing
  of it is cut by an edge at any width. It has no ground of its own in
  the scene: its words stand on the page. No band, arc, ring, groove,
  divider, dot or stylus per option. [04 §5; A01 §10]
- **Record.** At the left, whole at every width: an ellipse 128c × 48c
  centred at (112c, 56c) with 3c of edge beneath. Three flat jade
  steps (a darker middle ring, the body, a lighter edge ring) and one
  fixed sheen wedge 50° wide as one lighter step; grooves in `rule`, a
  `sheet` label with one off-centre tick. Label and tick turn once in
  4 s, always; the sheen does not. It is the `DESK` choice. [04 §5;
  A03 §4; A07 head]
- **Row.** The place block, 16c right of the record; then `PROJECTS
  唱片`, `ABOUT`, `CONTACT 联系`, `ASK 问`. The records index follows
  where a record is open; its names are how a record is changed from
  the sleeve view. [04 §5; A03 §6]
- **Place block and sub line** by view: `DECK` with `BACK TO THE CRATE
  ESC`; `ABOUT` with `ARROWS OR SCROLL · SIP`; `CONTACT` with `BACK TO
  THE DESK  ESC`; ASK in the same form. [A03 §1; A09 §2; A04 §2]
- **Rail.** One straight 1c line in `rule` at y 20c, from over the
  record's centre to the last choice's right end. [04 §5]
- **Pointer: one in any document,** the arm of a linear-tracking deck,
  side view, flat tints, hard edges, no blur or shadow; its box 74c
  tall, 82c at the desk. [A01 §10]
  1. **Carriage,** a glass block 20c × 12c, with a pivot disc 3c
     across on its lower edge, `rule`.
  2. **Arm tube,** 3c thick at the pivot tapering to 2c, `sheet` with
     a 1c `rule` line along its underside, at 14°.
  3. **Headshell,** a level plate 16c × 3c at the tube's end, `sheet`,
     with a finger lift at its outer end: a 1.5c line rising 6c in a
     quarter arc.
  4. **Cartridge,** a body 12c × 9c under the plate, `glass`, one 1c
     `rule` seam at a third of its height, its lower front corner
     chamfered 3c.
  5. **Stylus,** a cantilever 1c × 5c at 25° down and forward, ending
     in a `warm` point 2c across: the only warm in the bar and the
     point that marks the choice.
  [04 §5; A01 §10]
- **Travel.** The point rests 6c above the cap line, centred on the
  current place's word; at the desk it rests on the record's outer
  groove within 1c. On hover or focus of a choice it slides there
  along the rail in 320 ms whatever the distance; 400 ms after the
  pointer leaves, it slides back. Sideways only; nothing else in the
  bar moves. [04 §5; A01 §10]
- **The window.** At the right end, 48c from the edge and 96c or more
  from the row: two panes 56c × 72c overlapping by 40% on a 12c
  diagonal, `NIGHT` in `topShade`, `DAY` in `glass`, the overlap one
  step deeper, each with its word at label scale; the present theme's
  pane in front. A click (and the keys) slides the front pane behind
  in 280 ms. Weather is its caption, `W 晴` or `W 雨`, under the panes;
  a click or `W` holds it. [04 §5]
- **Glass in the chrome** is these three and no other: record,
  carriage, window. Flat tints, straight or true-arc hard edges; no
  blur, rounded corner, shadow, or text on glass but the window's two
  words. [04 §5]
- **No needle elsewhere.** No Arm node outside the bar on any route;
  no emblem or name-block mark has an arm, a needle or a point.
  [04 §9; A07 §6; A12 §2]
- **On the plain pages** the bar stands on the band of amendment 02
  §1, which carries whole (band, foot, when, scroll padding, sticky
  line, fallback, tests); in the scene nothing scrolls under the bar
  and no band is drawn over the canvas. [A03 §6]
- **Fallback.** The pointer's parts closing into a blot at 100%: the
  finger lift and the seam go; shell, cartridge and cantilever stay.
  [A01 §10]
- Tests: [04 §5 Tests], [A01 §10 Tests].

## 9. MAIN and the name block

### 9.1 MAIN
- `/`: the whole table, the record turning, the name block upper
  left. The camera holds the whole table. [04 §3]
- **No idle cue:** "Pick a Record should not be there". [D07] No node
  with the cue's text or role in any state; hover names the action
  (the jade outline and a mono tag). No state gains a caption in
  exchange. [04 §6]
- **Nothing said twice.** On any sleeve: `01` before the strip's
  title, the cover's numeral square and the strip's title where the
  cover is in view go; the strip's numeral stays, and the strip's
  title only where the sleeve in front hides the cover. In ASK the h1
  is kept for assistive technology only. In the five views the name
  block gives way to the place block. [04 §6; A01 §6; A09 §9]
- **Named hovers:** a scene object takes the jade outline and its tag;
  the gourd reads `ASK`, the cup and the kettle `ABOUT`; the slot reads
  `CONTACT` and answers by its card, with no outline (§14.1). [04 §8;
  A03 §2; A04 §7]

### 9.2 The name block
"Can we redesign the main desk page Alex Xiong, 熊浩辰, Creative
Technologist text display, it feels boring." Answers: "11D (not too
large, the desk is still the main focus, I just want it to be more
design-focused rather than listing the three texts)", "12B (make it
sound personable and not AI jargon, make it introductory, like Hi!
Welcome to my portfolio or something like that, or something on theme,
like welcome to my project player, or something)". [D13] "The image
attached also feels off, can you do a redesign, maybe add some more
details, motion graphics (small but creative ones), etc." Answer:
"5D". [D18]

- **The idea:** a sleeve's paper strip and its label. DOM; MAIN and
  the first paint. [A12 §2]
- **Box:** x 48c, top 164c, 360c by 308c (5.3% of the frame; 48c or
  more from every object, 24u from the crate's box); no ruled frame:
  four crop marks at its corners (two 8c arms each, 1c, `rule`).
  [A12 §2]
- **The greeting,** first, across the top: 18c on 24c, body face.
  **Line A, the default: `Hi! Welcome to my project player.`** In
  `labels.ts`, no `data-fact`. His to change by one string; the other
  candidates: B `Hi! Welcome to my portfolio.`, C `Hi! Glad you
  dropped in. The record's on.` [A09 §9; A12 §2]
- **The strip,** at the left, y 32c to 308c, 60c wide, flat `sheet`
  paper (one hex): on it `chineseName` upright in `ink`, 44c on 52c in
  the Chinese face, and at its foot the 渝 seal, 24c, `warm`. The seal
  is his to strike. [A12 §2, Assumed]
- **The name,** right of the strip by 12c: `name` as the h1, display
  face 500, 84c on 78c on a measure of 288c so it breaks at its own
  space (one node, one `data-fact`, no break typed in). [A12 §2]
- **The lantern,** 30c by 40c, hangs on a 1c cord from the block's top
  edge in the notch right of the first line: without ribs, a `warm`
  body with a hard-edged `glow` core by night (two flat tones, no
  blur), a cap and a tassel; by day `warm`, unlit. [A12 §2]
- **The rule:** `jade`, 288c by 3c, 10c under the name; on its right
  end stands the cup, 28c, a line drawing in `letter`. [A12 §2]
- **The role:** the label `ROLE` (12c, the label face) and
  `targetRole` at 22c on 26c on one line. **The skills:** the label
  `SKILLS`, then the four `capabilities` as four tags two by two, each
  140c by 28c with one cut corner in a 1c `rule` outline, type
  max(15c, 11 px); they share no rule and make no grid. [A12 §2]
- Every fact whole with its `data-fact`, no case transform; emblems
  `aria-hidden`, never under or over a glyph. The wall under the block
  carries no shadow over 1.06:1. [A12 §2; A09 §9]
- **Four small motions, and nothing else** (CSS `transform` and stroke
  offsets only; none is a word, an arrow, a pulse on a control or a
  thing that points; no loop shorter than 7 s; at any instant the
  moving ink is 1.5% of the box or less): [A12 §2]
  - *(a) It arrives once, with `ready`, in 1,200 ms:* the greeting by
    whole words (0 to 500); the strip drops into place from 24c above
    (200 to 480, whole); the seal is stamped (a cut from 1.3 to 1 at
    500 to 620); the rule is drawn from its left end (500 to 980); the
    cup is set on its end (980); the four tags are set down 60 ms
    apart from 900, each a 6c drop. The first paint shows the arrived
    state.
  - *(b) The lantern sways with the real one:* ±1.5° on a 7 s period
    about its cord's top, on the scene's own angle where the handle
    gives it (else its own clock); a click on the real lantern swings
    this one with it, damped over the same 5 s; its core is lit or
    unlit with the theme.
  - *(c) A glint runs the rule:* a 28c length of the rule printing
    `rain` crosses it left to right in 900 ms once every 12 s. A tone
    of the rule's own pixels: no glow, no head, no shape.
  - *(d) A wisp over the cup:* one stroke drawn upward in 1,600 ms and
    drawn out again, every 9 s; at once when the real cup or kettle is
    hovered or `ABOUT` takes focus.
- Reduced motion: all four at their end state, still. Tab hidden:
  paused. `/summary` and `/` without WebGL: the same block whole, (b)
  to (d) on their own clocks. Day: the same on the day's tokens (`ink`
  on day `sheet`). V21, V32: its V16 place and size. [A12 §2]
- **Fallback.** Named busy, or looked at before the player: (c) goes,
  then (d), the lantern's sway staying; then the tags lose their
  outlines and stand by spacing; then the crop marks go. The strip
  named a banner, a bookmark or too bright: 48c wide with 36c
  characters; then `topShade` paper under `letter` characters. The
  seal questioned by him: the strip's foot bare. "Xiong" over its
  measure: the h1 at 80c. A tag's word wrapping: the tags in one
  column of four, the box growing down to 24u over the crate at most.
  [A12 §2]
- Tests: [04 §6 Tests], [A12 §2 Tests].

## 10. CRATE

"I dont like the crate view, since the covers should be directly
facing the viewer." [D08]

- `/?view=crate`. **Pose.** The lens stands on the crate's own axis:
  yaw 0 to the covers within 2°, 6° down (0 to 10), the crate's centre
  at 46 to 50% of the frame's width and 60% of its height. The chosen
  cover is a true square on screen (opposite edges equal within 2%,
  corners 90° within 1.5°), 440u a side at V16 and never under 400.
  [A01 §6]
- **Stack.** Every sleeve stands parallel to the lens plane. The
  chosen sleeve is always the front one: it rises 110 mm, until the
  crate's lip covers none of it, and tilts upright to be square to the
  lens. Behind it each sleeve steps up 30 mm and right 22 mm: five
  numeral strips along the top and five slivers of cover at the right,
  all facing. [A01 §6]
- **Browse.** Next (Right, Down, wheel): the front sleeve lifts clear
  (180 ms), passes over the stack and drops in at the back (by 460),
  each other sleeve steps one place forward (240 ms each, 40 apart)
  and the new front rises and squares (by 520). Previous: the reverse.
  Hover on a strip: the jade outline; a click on it, or 1 to 6: the
  sleeves in front of it go to the back as one group in 600 ms or
  less. Enter or a click on the front cover plays it. The order is a
  ring; the return to MAIN keeps the record last played in front.
  [A01 §6]
- **In the DOM,** left column: the h1 (the title once) and the one
  label line `ENTER PLAY · ARROWS NEXT`. No DOM cover plate, tab, hint
  Player or index in the bar. [04 §6; A01 §6]
- **Also in frame:** the table's left end with its grille, the water,
  the wall; crate and player whole at V16 (the lens trucks left until
  the player is 24u inside the right side); lantern, gourd and tea by
  §17. [A01 §6; A09 §7]
- **The platter** holds the record last played; the disc rules are
  §11.4. [A05 §3]
- **PROJECTS chosen from the scene: the deal.** The lens goes to the
  crate, the six sleeves leave it in order, 80 ms apart, and deal into
  one row facing the lens, landing within 1 px on the six cover boxes
  of `/projects` (700 ms); the route changes on that matched frame and
  the columns' words write in; Back deals them home in 500 ms. Reduced
  motion or no scene: the route as built. Fallback, a seam at the
  hand-over: the sleeves deal to 60% and the page's covers rise the
  rest. [A07 §7; A09 §8]
- **Fallback.** The ring breaking the flight, the handoff or the
  opening: the order stays as built and the chosen sleeve lifts a
  whole sleeve's height, squared to the same lens; the cover 360u or
  more. [A01 §6]
- Tests: [A01 §6 Tests], [A09 §7 Tests].

## 11. SLEEVE and the inside page

"once a project is selected, the vinyl cover takes up half of the
screen, with the user seeing the vinyl player, the crate, and half of
the vinyl cover talking about the different parts of the project."
[D09] "It should be flipped, like a book, not taken out. Also the
vinyl is being clipped with the vinyl cover, try to make it more
realistic. Its glitching and clipping." [D11]

### 11.1 The view, URL, history, focus
- One shot, `sleeve`, at `/?record=<slug>`, part 1; `&track=1..5` is
  the part (replaced in place, so one Back leaves the project);
  opening a record pushes one entry. The place block reads `DECK` with
  `BACK TO THE CRATE ESC`. `F` does nothing and has no label. [A03 §1]
- `/projects/<slug>` is never entered from the scene; a click on a
  project anywhere with WebGL goes to `/?record=<slug>`, without it to
  `/projects/<slug>`. [A03 §1]
- **Focus.** On landing: the open index row. Order: return, index
  (arrow keys rove), text box (focusable while it scrolls), its links,
  foot, the crate (a button named for all records), the bar. [A03 §1]
- **Inputs:** two (the crate, the record). [A03 §1]

### 11.2 The gatefold
- A gatefold sleeve: the front cover and a back panel that is also
  the record's pocket, joined at a spine. Nothing is ever pulled out
  of it but the record. The project's text is printed on **the inside
  page**, the inner face of the back panel. [A05 §1]
- The spine is the left edge, 3 mm; the cover is hinged on it and
  turns toward the reader and to the left. The pocket's mouth is the
  back panel's right edge. Both panels are 776u square at the lens,
  square to it within 1° and fixed to the camera rig: the closed
  sleeve lands on the page's box, x 136 to 912, y 260 to 1,036, and
  the back panel stays there until the sleeve is closed. [A05 §1;
  A03 §1]
- **Open,** the cover rests at theta 150 (140 to 160, its head and
  foot edges splaying 8u or more each between the spine and the
  frame's left edge). It runs off the frame's left edge at V16, V21
  and V32 alike; in frame, x 0 to 136, is a strip of its inside face.
  Nothing of the sleeve shows above y 260. [A05 §1]
- **The inside page** is the sheet's flat hex, edge to edge, with the
  1u pale line on its three free edges and the 3 mm mouth at the
  right. No shade, shadow or line falls inside the page's box at rest.
  [A05 §1]
- **The cover's inside strip** prints that cover's own picture layer,
  its lettering and tab left out, in the cover's ink at 0.55 on the
  cover's ground, scaled 1.6 times and placed so the picture's densest
  140u falls in the strip. At the fold: a 1u pale line on the spine
  and a gutter shade on the cover's side only, 10 mm wide, a ramp from
  `ink` at 40% to nothing. Fallback: the strip keeps its ground and
  carries the record's numeral from the cover's own tab (壹 to 陆, the
  cover's ink, 96u tall, in the strip's upper third) with the tab's
  dot. [A07 §5; A05 §1]
- **R,** the remainder, runs from x 960 to the frame's right edge.
  Its picture is MAIN's own, moved: MAIN's lens with its height, pitch
  and field of view, dollied to 1.07 (the plinth 355 to 375u wide) and
  trucked until the crate's left edge is 40u or more inside R; the
  table whole at the right as §17 rules; wall, leaf shadows and water
  as in MAIN, with MAIN's waterline. [A03 §1; A09 §7]
- **V21, V32:** the page keeps its u size and its place under the bar
  at the frame's left; R is everything right of it and MAIN's
  composition is centred in R with the crate 64u or more from the
  page; type stays in c. Light: the same build. [A03 §1; A05 §1]

### 11.3 Beats
t = 0 at Enter or the click in CRATE; ease cubic 0.65, 0, 0.35, 1
unless said; P is §11.4's. From MAIN or a direct load: the same beats
from MAIN's pose. [A03 §1; A05 §1]
- 0 to 900: the one camera move from CRATE's pose to `sleeve`.
- 0 to 1,100: the disc, by §11.4.
- 460 to 900: the emptied sleeve leaves the crate, comes to the lens
  and lands closed and square on the page's box, overshooting 12u,
  settling in the last 80; the crate's five step forward as CRATE's
  ring does.
- **900 to 1,400, the cover alone.**
- 1,100 to 1,680: the arm lifts, crosses and lowers on band 1.
- **1,400 to 1,560, the lift:** the fore edge comes up toward the lens
  to theta 12, ease 0.2, 0, 0, 1; a hard-edged shadow of that edge
  opens on the page beneath.
- **1,560 to 1,900, the swing:** theta 12 to 156, ease 0.5, 0, 0.2, 1.
- **1,900 to 2,020, the settle:** 156 back to 150, ease out.
- 2,020 to 2,400: the index's five emblems draw on from top to bottom
  (200 each, 60 apart), the leader runs from the stylus to the open
  emblem (200), head and part write in by whole words.
- **The camera answering.** (a) The whole gatefold draws back from the
  lens along its axis by k as the cover rises (0 at 1,400, k at 1,700)
  and comes forward as it falls (0 again by 1,980); k is the least
  distance that keeps every pixel of the cover under the bar's foot
  (y 160u) in every frame, and 120 mm at most. (b) R's lens sways 1°
  toward the arc's middle and back, 1,560 to 2,020. [A05 §1]
- **Shading in the turn.** Each face of the cover is one flat tint per
  frame: its print carried toward `ink` by 35% × sin(theta) on the
  front face until it is edge-on, and by the same on the inside face
  from then on, falling to 0 at rest but for the gutter shade. The
  fore edge's shadow on the page is `ink` at 40%, hard-edged, as wide
  as 0.15 of the cover's overhang, gone by theta 150. The cover is a
  rigid card; its spine edge lies on the page's left edge in every
  frame. [A05 §1]
- **Closing** (Escape, the crate in R, `BACK TO THE CRATE` or DESK):
  the words go in one cut; the cover turns shut, the beats reversed
  with no overshoot, in 300; the arm lifts and parks in the same 300;
  the closed sleeve goes home to the crate, 300 to 700, with the
  camera; the disc stays on the platter. 700 in all. [A05 §1]
- **The next record** (Left, Right, a foot link or the bar's records
  index): the same closing, then §11.4's change, the new sleeve to the
  lens, its cover alone for 300, its turn; 2,600 at most. No frame
  shows the page's ground with no word on it. [A05 §1; A03 §1; A07 §7]
- **Any key or click** from 0 on cuts to the end state: the page open,
  one disc turning on the platter, the needle on band 1. [A05 §1]
- **Fallback.** The hinge in true perspective sending the cover under
  the bar's words with k at 120 mm, or the pull back reading as a
  pump, or the swing as a lurch: **the flat turn** (no draw back; the
  cover stays in the page's plane and narrows onto the spine, its
  width × |cos theta|, its fore edge 6% taller than its spine edge for
  the lift, showing its front until theta 90 and its inside from
  there, resting flat at 180; the same beats, tints and shadow). The
  strip at rest reading as a second panel: rest at theta 125 to 130
  (splay 20u or more). The sway cutting any object in R: no sway.
  [A05 §1]

### 11.4 The disc
- If the picked record is the one on the platter, nothing flies. If
  another record is on the platter it goes home first, in P = 560 ms,
  and every beat is P later; otherwise P = 0. In no frame are two
  discs in view. [A05 §3]
- **The order** (ms after the platter is free). 0 to 180, picked up:
  the sleeve rises in its own plane until its foot is 20 mm or more
  above the crate's lip. 180 to 460, drawn: the disc slides out of the
  right mouth along the sleeve's own plane, midway in the pocket's
  thickness, no tilt and no spin (0.5° at most), until its trailing
  edge is 20 mm past the mouth; ease 0.3, 0, 0.2, 1. 460 to 640,
  turned flat, about its own diameter along the line of the draw, to
  level with the label up, rising 30 mm. 640 to 960, carried: level,
  on one shallow arc, to 40 mm above the mat with its hole over the
  spindle. 960 to 1,100, lowered: straight down the spindle, never
  below the mat, a 2 mm settle; then it starts to turn, at speed
  within 300. [A05 §3]
- **Clearances.** Inside the pocket the disc touches neither card,
  and the part still inside is not drawn: one clipping plane at the
  mouth on the disc's material. From the moment it is clear, no point
  of the disc comes within 15 mm of the sleeve, the crate, a
  neighbouring sleeve, the plinth or the arm, but for the spindle and
  the mat at the end. The sleeve does not leave for the lens until the
  disc is 20 mm clear (460). [A05 §3]
- **The arm** is up and parked before any disc moves and stays there
  until the disc is down; a disc is lifted only after the arm has
  parked. [A05 §3]
- **Going home:** the arm parks (0 to 200); the old sleeve stands in
  the crate in its picked-up pose; the old disc is lifted 40 mm,
  carried, turned upright and slid into the mouth, the order reversed
  at 0.6 of its times; the sleeve sits back. [A05 §3]
- **No specks:** nothing is emitted when a disc flies or lands.
  [A05 §3]
- **Fallback.** A clipping plane not surviving the print pass: the
  pocket gets real depth, its cards 6 mm apart and the disc midway. No
  room for a level draw: the pocket's mouth is the sleeve's head and
  the disc is drawn straight up. A change over 2,600 or reading as a
  wait: going home at 0.4 of the times; never two discs. The still
  disc on the platter in CRATE confusing the pick: the platter is bare
  in CRATE, the disc going home as the crate fans and coming back on
  the return to MAIN. [A05 §3]

### 11.5 The inside page's layout
DOM box 3u inside the sheet's edge, padding 40c. [A03 §1]
- **Head,** on every part: h1 title 52c with the 渝 seal and a 3c
  `jade` rule; one row 16c: kind, status, date; role 16c (may wrap to
  two lines); the link or links 16c, each with the small disc glyph.
- **Index,** a column 184c wide at the right edge: five rows 88c
  high, each a button: emblem 56c, numeral 22c, the band's name 12c
  caps: `WHAT IT IS`, `THE PROBLEM`, `THE WORK`, `OUTCOMES`, `MADE
  WITH`. The open row: emblem and numeral `jade`, name pale; the
  others the next darker jade token and the label token.
- **Part,** left of the index: a text box (488c wide at V16, never
  over 68 characters a line), body 19c on 30c, with no second heading:
  a 2c `jade` rule runs from the open row along the box's top.
- **Foot,** 36c: previous record at the left and next at the right
  (numeral and title), `BAR 3/5` under the index.
- **Scrolling inside a part.** A part taller than its box scrolls
  inside the box only (wheel over the page, Space, PageUp, PageDown, a
  drag): clipped at the box's straight top and bottom with no line and
  no fade; a 2c `jade` thumb on the box's right edge while it
  overflows. Head, index and foot never move. The wheel over R steps
  the needle one band. [A03 §1]
- **Canvas and DOM.** Canvas: the sleeve with its cover print, the
  page's body, edge line and shadow, the leader, everything in R. DOM:
  the page's face as one box of the sheet's flat hex placed from
  `insertMin` and `insertMax` (the canvas draws the same hex under it,
  unlit), and on it every word, the emblems, the rules and the thumb.
  **Sheet hex by theme** (answer 3: "B"): night, the grooved panels'
  ground with pale words and `jade` marks; day, the covers' cream with
  `ink` words and the day jade. The link row and the index stand on
  the grooved ground; the text box is flat. [A03 §1; D09]
- Fallback: the panels' ground under 7:1: the next darker token of
  the same ladder. [A03 §1]

### 11.6 The five parts and their emblems
- Every node of `/projects/<slug>`, unmodified, with its `data-fact`;
  nothing is cut. Head: title, seal, kind, status, date, role, links.
  壹 `WHAT IT IS`: the one line, then the Summary. 贰 `THE PROBLEM`:
  Context. 叁 `THE WORK`: Contributions whole, with that project's
  composed element (on Tencent Games the NDA note and its three
  numbered discs). 肆 `OUTCOMES`: Outcomes. 伍 `MADE WITH`: Tools &
  links, every link again. All five parts are in the DOM at once (tabs
  and tab panels). [A03 §1]
- **Part 壹 opens with the cover:** under the 2c rule, the record's
  cover from the DOM painter, as `/projects` paints it, tab and numeral
  included, 208c square, flush left, a 1c pale line round it,
  `aria-hidden`. Beside it, 24c off, the one line at 24c on 34c in the
  256c left over, top-aligned. 24c under the pair, the Summary on the
  full measure. Fallback, the pair crowding the line under four words
  a line: the cover to 176c. [A07 §5]
- **Emblems: five, one per part, the same on every project:** 壹 the
  record, 贰 the gourd (no character on it), 叁 the sled table seen
  from the front (slab, body and two sleds as one solid silhouette,
  its valve window knocked out as five upright ticks), 肆 the lantern,
  伍 the kettle and cup. Each a solid one-ink silhouette with two or
  three knocked-out lines in the sheet's hex, hard-edged, on a 56c
  square; inline SVG in the DOM from one file, used by the scene view
  and the plain pages alike; no lettering, no numeral. Fallback for
  叁, named a bed or a bench with no table: the crate with three
  sleeves standing. [A03 §1; A07 §6]

### 11.7 Needle, band and the leaf
- Up, Down, 1 to 5, a click on an index row or on a band of the disc:
  the arm lifts, moves and lowers on that band (0 to 240); the open
  row changes and the leader re-aims with the stylus. The leader runs
  from the open emblem's right edge to the stylus and passes behind
  the crate (not drawn inside the crate's screen box grown by 6c).
  [A03 §1; A01 §11]
- **The camera answers:** part n sets the lens's yaw about the player
  to (n − 3) × 1.5° from `sleeve`'s in 420 ms. Fallback, the arc
  cutting anything at either end: no arc. [A03 §1]
- **The body is a leaf, hinged on the gutter** (answer 4: "B"; all
  DOM). Head, index and foot never move. On a part change the outgoing
  body, with its lettering, on its own ground in the page's hex, swings
  about the page's left edge toward the viewer and into the fold; the
  incoming body already lies flat beneath it. Going back, the reverse.
  Nothing fades, slides or wipes. [A08 §4; D09]
- **Beats,** ms from the needle's touch on the band (or 240 after the
  input if the arm is slower). 0: the incoming body is mounted beneath,
  the outgoing becomes the leaf, `inert` and `aria-hidden`; the part's
  name is announced once. 0 to 60: the free edge lifts 4°. 60 to 360:
  4° to 88° on an ease-in-out, under a perspective of 3,000c from the
  leaf's middle. 360 to 420: edge-on, the leaf is removed. Back: the
  same times, 88° to 0°. A jump of n parts turns n leaves 70 ms apart,
  420 ms each; the ones between carry only their band's numeral and
  name at 64c, flush left at the top. [A08 §4]
- **Tone.** The leaf's ground is the page's hex to 45°, then the
  page's darker neighbour token, in one step. On the page beneath,
  just right of the free edge, the leaf's shadow: one upright strip of
  that darker token, 24c wide times the sine of the angle, hard-edged,
  under the lettering and never over it; 7:1 on both hexes. No
  opacity, blur or gradient at any frame. [A08 §4]
- **Input.** A second choice during a turn cuts the first to its end
  and starts its own; any key does the same. Focus stays on the band.
  A scrolled body turns as it stands; the incoming one starts at its
  top. `/projects/<slug>` takes the same leaf. [A08 §4]
- **Fallback.** Lettering shimmering under the 3D transform, or the
  leaf's edge growing over the head: no perspective, the leaf's width
  goes by the cosine of the angle alone. The leaf's hex standing as a
  patch: a 1c line of the page's border token on its free edge.
  Several leaves strobing: one leaf whatever the jump. [A08 §4]

### 11.8 The stage's contract
- `insertMin` / `insertMax` keep their names, type and resting values
  and report the resting box at every moment. `insertHome()` is true
  only while the cover rests open with the page in its box. `busy` is
  true from the call until the settle ends at 2,020 (plus P).
  `info().sleeve.phase` keeps its six strings; `'slide'` now names the
  turn. `sheetHex`, `part()`, `setBand`, `setLeader`, the targets and
  `hidden` as built. `sleeve*` report the back panel at rest
  (`sleeveMin` = `insertMin`, `sleeveMax` = `insertMax`). The stage
  waits on `busy`. [A05 §2]

### 11.9 From `/projects` into the scene
"There should be a clean transition between the project's page to any
of the 3D scene, especially a transition between the project's page
to taking the vinyl out." Answer: "10A". [D13]
- Beats, ms from the click or Enter on a record in `/projects`. 0: the
  six columns' words go, whole. 0 to 240: the five other covers drop
  under the page's foot, 30 ms apart; the RECORDS head goes with them.
  0 to 500: the chosen cover, the painter's own output, travels and
  grows by `width`, `height` and position (never a scale of a raster)
  to `coverBox`, the screen box of that sleeve at the sleeve view's
  first beat; it is held in a layer of the root layout that outlives
  the route. 300: the route becomes `/?record=<slug>` beneath it and
  the stage mounts under the cover. [A09 §8]
- **While the scene loads:** the cover stands in `coverBox` on the
  page's ground and a DOM disc in the bar's own record form stands 18%
  out of the cover's mouth and turns, 33 turns a minute. No spinner,
  bar, plate or word. [A09 §8]
- **Handover.** On the scene's `ready` it starts in the sleeve view's
  first beat with the disc 18% out at the DOM disc's angle; the sleeve
  mesh's four corners within 1 px of the cover's; for its first 200 ms
  the mesh's faces are their flat tokens; the DOM cover and disc are
  removed in that one frame. Then §11.3. [A09 §8]
- **Back** from that record (Back, or PROJECTS from any scene view):
  §10's deal. Other doors of `/projects` (DESK, ABOUT, CONTACT, ASK)
  take the first paint's own road. Prefetch of the scene's code on the
  first pointer move over the row; no canvas and no GL on `/projects`
  before a click. [A09 §8]
- **Fallback.** No `ready` in 8 s, no WebGL, or reduced motion: the
  cover travels instead to the cover's box on `/projects/<slug>` and
  the liner notes write in (reduced motion: the route, cut). A seam at
  the handover: the DOM cover stays as the sleeve's face until the
  gatefold has opened 20°, then goes. The persistent layer disturbing
  `/projects`' own back: the cover is re-made on the new route from
  the same painter at the same box. [A09 §8]
- Tests: [A03 §1 Tests] less the squares and the slide, [A05 §4],
  [A07 §5 Tests], [A08 §4 Tests], [A09 §8 Tests]; frames [A03 §7] as
  [A05 §4] amends them.

## 12. TEA

"The cup should be empty now, the about page should add a new pouring
animation, and then expand on the teacup. The actual teacup about me
is too many texts and feels static. The liquid should feel like those
multilayered glass effects in minecraft". Answers: "2A (make the
interaction feel like the user is drinking the tea slowly, also fix
the steam, it's weird)", "3A", "4B". [D13] "and with no scroll."
[D12] "The cup animation is not what im expecting, do a redesign but
in similar interaction flow to make it look better and polished like
the gourd cartridge flow (which is a great example). Can we also
change it so that the camera zooms into the teacup with the similar
blur effect as the cartridge as well. This means make the cup more
detailed as well." "The teapot pour directly clips into the cup,
please fix that." Answers: "2A (Maybe add more details to the teacup
or around the teacup, like tea leaves, or the porcelain pattern
restructures itself molecule-ly/particle-ly, into the information
etc.)", "3A (but based on the answers and design decisions you choose
for 2A, plan accordingly)". [D18]

### 12.1 Where, and at rest
- Shot `tea` at `/?about=1`; the place block reads `ABOUT`, its sub
  line `ARROWS OR SCROLL · SIP`; the pointer stands on ABOUT. Entered
  by ABOUT in the bar, or by a click on the cup or the kettle (hover:
  the jade outline and the tag `ABOUT`). [A03 §2; A09 §2]
- **At rest** (MAIN and every other view): the cup stands empty on
  the tray, its inner wall and floor in the glaze with the lip's
  shadow; no tea, no steam from it. [A09 §2]
- **The tile** is the tea set's third piece: a slab of the cup's own
  glazed celadon, face 600k by 400k, 105 mm by 70 mm by 9 mm, corners
  r 12k, a 6k chamfer round its face, an unglazed foot edge. At rest
  it lies flat on the tray beside the cup, painted with one spray of
  leaves. Opening the view stands it up; closing lays it down. It is
  never a card held at the lens and never level DOM beside the cup.
  [A12 §1]

### 12.2 The view
- The cup stays on its tray; nothing is lifted to the lens. The lens
  comes close from the table's front, **pitched down 30°** (24° to
  36°), so the cup's mouth prints as an ellipse half as tall as it is
  wide and its wall, lip and foot are seen. [A12 §1]
- *The cup:* its lip's outer ellipse 400u wide (360 to 440), middle
  near (1,330u, 690u), the whole cup inside x 1,100 to 1,560u and
  y 540 to 940u, its foot on the tray with 80u or more of tray seen
  before it. [A12 §1]
- *The tile:* stood on the tray left of the cup, leaned back 24° from
  plumb (18° to 30°) on a strut of its own, turned 16° as seen toward
  the lantern (10° to 22°; its right sidewall prints 14u or more); its
  face's four corners inside x 150 to 1,010u and y 300 to 800u, 1k
  printing 0.90u or more at its middle; 60u or more clear of the cup's
  silhouette; its top 24c or more under the bar's foot. [A12 §1]
- *The kettle:* home on the tray behind and right of the cup, soft,
  running off the frame's right edge at V16 and whole at V21 and V32.
  Behind the tile: the gourd and the lantern's glow, soft. The frame's
  foot is tray and table top. One spot in the world at every width:
  V21 and V32 add field round the same three; at 1366 by 768 the same
  in u. [A12 §1]
- **The blur is the contact view's focus pass, re-used:** sharp are
  the cup, the tile and the tray within 40u of their feet; the kettle,
  the gourd, the lantern, the wall and the table beyond are soft. Edge
  energy with the pass off: the cup 0.9, the tile 0.9, the wall 0.35
  or less. [A12 §1]

### 12.3 The cup, the tea and the leaves
- **The cup** (geometry and vertex tones). A wall 2.2 mm thick, seen
  as a band at the lip; a rolled lip (r 1.1 mm) that carries the
  scene's one crisp highlight, on the lantern's side; a slight flare
  in its upper third; a turned foot ring 3 mm high, set in 4 mm,
  unglazed (the tray's own darker step) with the glaze's edge 1 mm
  above it; the glaze pooled in the foot's groove and thin on the lip
  as a grade between two neighbouring ladder tokens; no crackle. Round
  the outside of its wall, one painted band of leaf dabs, `jadeDeep`
  under the glaze, 14 mm high, broken twice. Its shadow is short and
  to the right on the tray. No maker's mark, no seal, no letter.
  [A12 §1]
- **The tea.** The surface is an ellipse with a meniscus 1u lighter
  where it meets the wall; on its far side the lantern's reflection as
  two or three level dashes, `warm` toward `glow`; two tea leaves turn
  on it for 3 s after the pour and after each sip, then lie still, and
  at 肆 lie on the cup's floor. A small heap of dry leaves (nine to
  twelve dabs' worth, `jadeDeep` and `ink`) lies on the tray by the
  tile's foot. [A12 §1]
- **The layers:** three panes as three nested ellipses stepping down
  the inner wall, each inner one smaller and lower in the cup, each a
  tone deeper, the outer frame line of each kept. Night: `jade`
  carried 62, 76 and 88% toward `topShade`, the field `topShade`; each
  step 1.12 to 1.25:1; each pane's frame 1.5u, `jade` carried 35%
  toward `topShade`. Day: `glass`, then `glass` carried 30 and 60%
  toward `jade`, the field `jade`. `tea().bands` and `level` as built.
  [A12 §1; A09 §2]
- **Steam.** Never a cream slash. A wisp is a ribbon 1 to 2.5u wide,
  pointed at both ends, one bend, its tone what lies behind it carried
  35% toward `rain` (1.35:1 at most, never the lightest thing in the
  frame), rising 20 mm a second, living 2.5 to 3.5 s, crossing no DOM
  rect grown 16c and no lantern. MAIN: two from the kettle's spout, 50
  to 80 mm. Tea view: three from the tea between 12 and 2 o'clock,
  gone within 140u of the lip, for 4 s after the pour and after each
  sip and then none; none at 肆. [A09 §2; A12 head]

### 12.4 Opening, in ms from the input
- 0 to 900: the lens dollies in, the focus pass on from 300. [A12 §1]
- **The pour, never through the wall.** 0 to 250 the kettle lifts
  45 mm; 250 to 450 it swings until its spout's tip stands over the
  mouth, 30 to 40 mm above the lip and a quarter of the mouth's radius
  in from the lip on the kettle's side; 450 to 600 it tips 38°. 600 to
  1,300, the stream: three beads, then one rope along a true falling
  arc from the tip, 3.5 mm thick at the spout and 2 mm where it lands
  (never under 2u), `jade` carried 40% toward `rain`; it lands within
  0.3 of the mouth's radius of the tea's middle; where it passes the
  lip's level it is 6 mm or more inside the lip's inner edge; no point
  of it and no bead is ever nearer than 4 mm to the wall's outside or
  inside the wall's solid. A dimple and a ring every 250 ms where it
  lands; two or three beads jump 6 mm at most, never over the lip; the
  level rises to 0.85. It ends by thinning into four or five beads
  over 120 ms. 1,300 to 1,450 the kettle rights; by 1,700 it is home,
  its shadow closing under it. [A12 §1]
- 1,300 to 1,700 **the tile stands up:** it tips up on its far edge,
  its strut swings out, one rock of 1.5°. 1,700 to 2,300 the spray
  restructures (§12.5). 2,300 to 2,600 layer 壹's words, by whole
  words. **Ready at 2,600** (`VIEW_MS.teaOpen`; the stage waits on
  `busy` and `roundHome()`). Any key or click jumps to the end. A
  direct load: the same once the scene is ready. [A12 §1; A06 §1]

### 12.5 The tile's pattern and its words
- **About 900 leaf dabs** (each one pointed brush dab 2 to 5k long,
  `jadeDeep` under the glaze; one instanced draw in the figure's
  particle program, each dab's two places and its delay as attributes,
  moved in the vertex stage from a clock). *Spray* (at rest, lying
  flat, and at 肆): one bamboo spray across the face, about 55% of it
  bare glaze. *Rows* (1,700 to 2,300, and in every sip): each dab
  leaves its place on its own delay (0 to 350 ms by its index), slides
  over the glaze on a shallow arc, never more than 3 mm off the face,
  and settles into one row of dabs for each line of words, as long as
  that line (the stage sends the lines' boxes in k once per layer).
  *Frame:* as each word arrives the dabs under it draw down to nothing
  by scale in 80 ms (never by opacity) and come up again in a border
  band 26k wide round the face and as the one rule under the name.
  Leaving a layer runs it back. A row is a bar of dabs, not glyphs.
  [A12 §1]
- **The words** (all four layers in the DOM, the three not shown
  `inert` and `visibility: hidden`): one element, 600c by 400c, placed
  by one `matrix3d` from the tile's four corners (`teaTileTL`, `TR`,
  `BR`, `BL`; §14.6's solver and rules whole: no other transform,
  filter, opacity, background or border; printed em 13 CSS px or more
  for body and 11 for labels at 1366 by 768 too; stems sharp within 2
  device px). `ink` words in both themes on the pale glaze (by night
  `sheet` carried toward `glass`, by day `sheet`), the worst pixel
  under a text rect grown 8c 7:1 (4.5:1 labels), evenness 1.30:1 with
  no step over 1.06. The column is 520c wide inside the border, flush
  left. [A12 §1]
- **壹:** `chineseName` 26c; `name` as the h1, 64c; the rule (dabs,
  180k); `targetRole` 20c on 26c; `about[0]` 24c on 34c. **贰:** the
  label `SKILLS`; the four `capabilities` as four tags two by two, each
  250c by 44c in a 1.5c `jadeDeep` frame, 20c type; `about[1]` 22c on
  32c. **叁:** the label `NOW`; `about[2]` 26c on 38c. **肆:** the
  spray whole again, the cup empty with its leaves, and `BACK TO THE
  DESK` in the label style at the face's foot. 壹 贰 叁 and the ring
  stand in one row at the face's foot inside the border, 16c on
  targets 44 CSS px or more as printed, the open one `jadeDeep`. No
  paragraph is over five lines; nothing scrolls. [A12 §1]

### 12.6 The sip, the inputs, the return
- **Stepping down is a sip, 1,100 ms** (`setTeaLayer`). 0 to 150: the
  words go, whole, and the dabs start for the next rows. 100 to 450:
  the cup is picked up: it rises 24 mm toward the lens and tips 14° to
  it about its near lip, the tea running to that lip and baring a
  crescent of wet wall at the far side. 450 to 700: the level falls
  one pane; a 1.5u `jadeDeep` tide line stays where it stood for 2 s.
  700 to 950: the cup levels and is set down, its shadow closing, one
  ring on the tea, the two leaves turning. 950 to 1,150: the next
  words. At 肆 the last pane gives way to the cup's floor. [A12 §1;
  A09 §2]
- **Input:** Down, Right, Space, PageDown, Enter, a click on the
  tile, or the wheel (one step a gesture, locked 600 ms; no scroll
  bar, nothing scrolls); Up, Left, PageUp or wheel up pours a layer
  back from the kettle's own tilt, no lift (600 ms). A step at 肆 is
  the return. [A09 §2; A12 §1]
- **Return, 800:** the words go, the tile lies down in the first 400
  with its spray whole, the cup is empty by 300, the lens goes home
  with the same record in front. [A12 §1; A03 §2]
- **Still:** 4 s after the opening or the last sip `frames()` does
  not advance. [A12 §1]
- **Contract.** Additions: `teaTileTL`, `TR`, `BR`, `BL` with
  `teaTileMin`/`Max`; `teaTile?(): { up, home, turn, lean, light,
  rung, dabs, phase: 'spray' | 'rows' | 'frame' }`; `setTeaLines?(
  layer, boxes)`; `info().tea.pour`; the lantern's angle for the
  stage; `tea-box.ts`. `roundCentre`, `roundRadius`, `fieldRadius` and
  `fieldHex` go on answering (the cup's mouth; the tile's face hex).
  [A12 Order]

### 12.7 Fallback
- *No room for the tile flat on the tray:* it lies on the table top
  against the tray's near left edge; none there: it stands at rest,
  leaned on the kettle's side of the tray, and only turns to the lens
  on opening. *The tile through the cup, the kettle or the gourd, or
  its face under 0.90u a k:* the lens 4° lower, then the tile 520k by
  360k with the type one step down to the floors. *Lit glaze under
  7:1 or uneven:* §14.6's ladder (the turn and lean inside the limits;
  then the face printed flat at its token, `rung` 1). *`matrix3d` text
  soft:* §14.6's (a 2D `matrix()`; the turn to 10°; never square to
  the frame). *The dabs named noise, insects or dirt:* 400 dabs; then
  rows only for 壹 and a plain travel to the border after; then the
  spray dissolves to the border in one move, the border and the spray
  staying. *The rows not matching the lines:* rows of fixed length in
  the layer's own block, three, five and three. *The stream's
  clearance not met at the kettle's home:* the kettle's swing longer,
  then its home 20 mm further from the cup; never a shorter clearance.
  *The sip's lift named a jump:* the tip alone, 7°, the cup's foot on
  the tray. *The panes named a target still:* two panes, then the
  frame lines go. [A12 §1]
- Tests: [A12 §1 Tests].

## 13. ASK, the gourd and the figure

"the user clicks on the 问 ? chinese gourd ... imagine a genie (like
from Aladdin) coming out of the gourd ... with the appropriate camera
angle moves, etc, and new interface." [D07] "Also the gourd figure
should resemble a panda, since my last name is Xiong, and panda fits
the scene and is a type of bear." [D10] "The Panda feels off. It
should be an abstract panda with the particles comprising the ink
strokes like the second reference image here:". Answers: "5A", "6A
(Idle look)". [D13]

### 13.1 The gourd
- It stands on the table between player and tea: two bulbs, an `ink`
  stopper and stand, a cord at the waist as line; the stone is §7's.
  问 on the upper bulb in the Chinese face, 24 px or taller in MAIN,
  in `ink` at 4.5:1 or more on the stone. No drawing on it, no second
  gourd, no other glyph. At rest it does not pulse or move. [04 §8;
  A03 §4]
- **One gourd, two targets, two kinds of highlight.** The slot's
  target (§14.1) opens contact and its tag reads `CONTACT`; every
  other point of the gourd opens ASK and its tag reads `ASK`. The
  gourd answers by its whole contour traced in the `jade` line,
  nothing moving; the slot by its card coming out and turning `rain`,
  no line drawn; never both at once. In ASK the slot shows and is
  inert; in CONTACT the whole gourd closes; Escape undoes either.
  [A04 §1, §7]
- Its shadow: §7.1's last line. [D18]

### 13.2 Opening and closing
- **Opens** on a click or Enter on the gourd, on `ASK 问`, or on a
  load of `/?ask=1`. Beats in ms, overlapping; any key or click cuts
  to ready. [04 §8]
  1. 0 to 250: the stopper lifts and hangs by its cord; the bar's
     pointer slides to `ASK 问`; the URL becomes `/?ask=1`. 0 to 600:
     the lantern dims to 40% and the wall's light falls to 25%, so the
     ground behind the figure is within 1.6:1 of `bed`. [04 §8;
     A01 §9]
  2. 150 to 1,350: the camera travels in one eased move, no cut, to
     the ASK pose: lower and nearer, level or up to 5° upward, the
     gourd's mouth at 60% of the frame's width and 72% of its height.
     [04 §8]
  3. 0 to 2,150: the figure's strokes are laid (§13.4). [A09 §3]
  4. 1,900 to 2,300: the questions write in, a row every 80 ms, on
     their plate (§13.3). Ready at 2,300. [04 §8; A09 §11]
- **Closes** on Escape, `BACK TO THE DESK` or a click on the gourd:
  the strokes are un-laid end to start into the mouth in 600, ears
  first; the stopper drops, the lantern returns, the camera travels
  back, the URL returns to `/`. [04 §8; A09 §3, §7]
- `/?ask=1` loaded directly shows ready with no rise. Without WebGL
  the rows and answers stand with no figure. Reduced motion: one cut
  to ready; the figure laid and still. [04 §8; A09 §3]
- The player's corner and the table's left end stay under the
  questions' side; the kettle and cup whole (§17). [A09 §7]

### 13.3 The interface
- DOM in the left column; not a chat panel. The ready questions as
  numbered rows. The chosen row's numeral turns `jade` and its answer
  opens beneath it under 答, body text, 60 characters wide at most;
  one row open at a time; the others keep their places below. Answers
  are the fact files' own strings, unchanged, with their `data-fact`.
  [04 §8]
- **Unavailable.** One last row, quiet: `ASK YOUR OWN`. Chosen, the
  figure's strokes break into spatter and are laid again, the head
  last, and the row's label line reads `NOT AVAILABLE YET`. Nothing
  else is promised. [04 §8; A09 §3]
- **Behind the words: the plate only.** No veil and no band. The
  mist's hex (`topShade` by night, `sheet` by day) at full strength
  under the questions' and the answer's text rects grown 16c, with a
  64c feather of the same hex round it; 14% of the frame or less; it
  and its words arrive together. The left three fifths of the room are
  seen. Fallback, the plate standing as a dark patch on a lighter wall
  (over 1.12:1 against the wall beside it): its feather to 120c; never
  a larger plate. [A08 §3; A09 §11; 04 §7]
- An answer with nothing to show: the record emblem with a blank
  label over one line of label type. [A07 §7]

### 13.4 The figure: a panda of a few brush strokes
- Ten marks and nothing else; the face is not drawn: it is what lies
  between the marks; no filled mass. By night the marks glow on the dark room, by day
  they are ink on the pale wall. [A09 §3]
- **The marks,** in H from the head's centre, x toward the lantern.
  *Ears:* blots 0.34 by 0.30 H at (−0.46, +0.42) and 0.38 by 0.32 H at
  (+0.40, +0.46). *Patches:* 0.20 by 0.32 H at (−0.26, −0.02) leaning
  25°, and 0.30 by 0.24 H at (+0.14, −0.04) leaning −30°, tops toward
  the centre line. *Nose:* 0.16 by 0.09 H at (−0.10, −0.38); *mouth:*
  0.14 by 0.08 H at (+0.02, −0.47). *The back:* from (+1.0, +0.35)
  over and down to (+1.5, −1.3), 0.30 H wide at its start. *The arm,*
  the heaviest: from (+0.9, +0.1) down to (+0.1, −1.1), 0.45 H wide.
  *The haunch:* a short arc from (+0.5, −1.5) to (+1.4, −1.7), 0.22 H.
  *The tail:* one long stroke from the gourd's mouth up to the arm's
  foot, 0.25 H wide at the arm thinning to the mouth, one S-curve.
  *Spatter:* 8 to 14 dots of 0.02 to 0.06 H within 0.4 H of a stroke's
  end. No outline, no eye, no fill between marks. [A09 §3]
- **Particles as a dry-brush stroke.** A stroke is a path with a
  width; across the width run 12 to 20 bristle tracks; each particle
  is an oblong 2 to 4u wide and three to six times as long, lying
  along its track. Where the brush lands (the first 35% of the length)
  cover is 95% and the tracks close into a solid; from there tracks
  end one by one, the outer first, until 5 to 7 separate hair lines
  carry the last 30%. A blot is a solid core with 12 to 20 short
  tracks of 0.05 to 0.10 H leaving it on one side. No more particles
  than the figure had before this ruling; one instanced draw; all idle
  motion in the vertex stage from a clock, no buffer written per
  frame. [A09 §3]
- **Tone.** Night: wet cores `rain` carried 30% toward `jade`, hair
  lines `jade`, spatter `jade` at 0.7, and one halo 0.3 H wide round
  the strokes at 0.2 of the core. Day: every particle `ink`, grey made
  by cover alone, no halo. It throws no light on the room. [A09 §3]
- **Rise: the strokes are laid,** each from its start to its end,
  fast then slow, a knot of loose particles 0.1 H across at its
  travelling tip: the tail up from the mouth 0 to 500; the arm 350 to
  800; the back 650 to 1,150; the haunch 1,000 to 1,300; nose and
  mouth 1,300 to 1,500; the patches 1,500 to 1,800; the ears 1,800 to
  2,150; spatter at each stroke's end. [A09 §3]
- **Idle.** Every 6 to 9 s one body stroke, in the order back, arm,
  haunch, tail, is laid again along its own path in 1,200 ms, its
  particles lifting 0.05 H ahead of the wave and settling behind it;
  every stroke's path sways 0.04 H at most on its own period of 7 to
  13 s; ears, patches, nose and mouth ride one head, which drifts 2°
  either way over 6 s. [A09 §3]
- **A question hovered:** in 400 ms the head's six marks move 0.10 H
  toward the questions and tilt 6°, the near ear and patch narrow to
  0.7 of their width and the far ones widen to 1.1, the back's start
  follows 0.05 H; the clock stops while it is hovered. **Answer:** the
  three body strokes are laid again together from the gourd up in
  500 ms, the head holds, the halo lifts 1.15:1 while the words write.
  [A09 §3]
- **His later sentence, not yet ruled by an amendment:** "Also make
  the Panda AI more lively and brushstroke-like, currently the
  particles are stiff, make it feel like each particle is moving, make
  it have depth, act like 3D." [D18] Until it is ruled, the form above
  stands. [A12 Order]
- **Never:** a likeness of any film's, game's or brand's character or
  panda; blossom trees, reticles, crosses, hatch marks, a grid floor,
  a horizon, a caption bar; a name for it; any use of it outside ASK
  (no logo, favicon, loader, cursor, or place on the card). It rises
  from the gourd on its tail and it answers. [A01 §9; A04 §6]
- **Fallback,** while the 320 px answer is not a panda: the patches
  and the nose 1.2 times; then one dry arc over the crown from ear to
  ear and down the cheek on the lantern's side, at 20% cover; then
  amendment 04 §6's form under the strokes at 30% cover. Named a skull
  or a mask: the patches to 70% cover. The redraw named a glitch: one
  stroke every 12 s, then the sway alone. [A09 §3]
- Tests: [04 §8 Tests] less the shard count, [A09 §3 Tests], [A08 §3
  Tests] for the plate in ASK.

## 14. CONTACT and the cartridge

"Add a visible SD card slot in the gourd. When the user clicks on the
contact, the camera zooms into the gourd (i dont want any resolution
loss here of the object gourd), the SD card pops out, and it expands
(full resolution), and shows all of the five links)." [D10] "Redesign
the Contacts UI, it looks way too messy. It should have a
Skeuomorphism feeling. The Fog behind it feels cheap and fake."
Answers: "8A", "9A (Like blurred out of focus)". [D13] "The
skeuomorphism could be much stronger. The cartridge could have the
same shader as the other objects as well." [D15]

### 14.1 The slot
- **Where.** On the lower bulb's front, level, its centre 12° round
  from the meridian that faces MAIN's lens, toward the lantern, and
  0.46 of the lower bulb's height above its foot. Clear of the cord by
  0.14 W. [A04 §1]
- **Form.** A moulded collar in the stopper's token (`ink`): 0.50 W ×
  0.13 W, its ends full half-rounds (24 segments or more each), proud
  of the stone by 0.012 W with a chamfered edge, bent to the bulb's
  curve; geometry, never a decal. In it the slot, 0.44 W × 0.045 W,
  `bed`. [A04 §1]
- **At rest** the card is seated, its grip edge 0.01 W proud: one
  `jade` stripe 0.42 W × 0.035 W carrying the gourd's own inner light
  at the gourd's level (never brighter than the disc). No pulse,
  blink, lettering, numeral or icon on gourd, collar or edge. Nothing
  depends on finding the slot: `CONTACT 联系` in the bar is the road.
  [A04 §1]
- **Hover.** The slot's target is the collar's screen box grown to
  56c × 44c or more; it takes the pointer before the gourd does. No
  outline is drawn. The card slides 0.10 W out of the slot in 160 ms
  (one settle of 0.01 W), and its grip stripe and the upper face now
  showing turn from `jade` to flat `rain`; the collar's lower lip
  takes a `rain` edge 0.01 W deep; the tag reads `CONTACT`. Pointer
  off: it seats in 120 ms. A click presses it home in the move's first
  100 ms. Reduced motion: out and `rain` in one cut. If the two hover
  frames cannot be told apart: 0.16 W out. [A04 §1]
- **Focus:** the tab stop after the gourd; the same answer as hover
  for as long as focus stays, with the square focus ring round the
  slot's target only, never round the gourd; Enter opens. [A04 §1]
- **Fallback.** No jade pixel of it surviving in the 320 px copy: the
  card stands 0.03 W proud and the stripe is 0.05 W high. The collar
  read as a mouth, a coin slot or a face with 问: it narrows to 0.40 W
  and drops to 0.38 of the bulb's height. [A04 §1]

### 14.2 The move
- **Opens** on `CONTACT 联系`, on a click or Enter on the slot, or on
  a load of `/?contact=1` (ready at once, no move). The URL gains
  `?contact=1` by pushState, so back closes it; `data-shot="CONTACT"`.
  It opens from any scene state and closes back to that state; from
  ASK the figure drains first (its 600 ms). The pointer slides to
  `CONTACT 联系`; no other box of the bar moves. [A04 §2]
- **The pose.** A dolly along one eased path, no cut, no lens change,
  never a crop or a scale of a drawn frame. The gourd stands 600u tall
  (4.1 times MAIN), its slot's centre at 77% of the frame's width and
  66% of its height, the lens within 8° of the slot's normal and 8°
  down; the stopper's top 24c or more under the bar's foot. [A04 §2]
- **Beats,** ms, overlapping; any key or click cuts to ready. (1) 0 to
  200: the pointer travels; the card sinks 0.01 W and the stripe
  brightens by half. (2) 100 to 1,000: the camera (cubic 0.65, 0,
  0.35, 1); 0 to 600 the lantern falls to 70% and the wall to 60%; the
  focus pass pulls with the dolly, 400 to 1,000. (3) 850 to 1,100: the
  card pops: out by 55% of its depth along the slot's axis, 6% past
  and back. (4) 1,100 on: it leaves the slot, tips up 90° about its
  grip edge in the first 250 and crosses the room, an object lit by
  the lantern as it passes, its keys flush with its face. It reaches
  its full size by 1,400, upright and 60u above the table; from 1,400
  it only falls and tips: the heel touches at 1,560 as its shadow
  closes under it; it tips back to 26° by 1,700 with one rock of 1.5°.
  (5) 1,700 to 2,000: the keys rise, 壹 to 伍, 45 ms apart, each from
  flush in 120 ms with one settle of 2k. **Ready and still at 2,000.**
  [A04 §2; A09 §6; A10 §2; A11 §1, head]
- **One mesh from the slot to rest and back,** lit all the way: no
  blend to flat tokens, no DOM card, no swap. [A10 §2]
- **Words arrive** with no word in flight: the label's stand whole at
  1,700; each key's numeral, mark and word stand whole as its rise
  ends; never a fade or an opacity. On a resize or a theme change the
  words are hidden (`visibility`) until the next print's anchors
  arrive. [A10 §3]
- **Close,** 900 ms: the slider, Escape, the bar, back, or the gourd.
  The words go whole at 0, the slider runs its track and the keys drop
  flush (0 to 120); the object is run back, flies home and seats
  0.01 W past flush and returns, the stripe dimming (120 to 620);
  camera and light return (250 to 900); the URL and the pointer
  return. A click on the room does nothing. [A04 §2; A10 §2; A09 §6]
- **"No resolution loss", the gourd at this pose.** (a) Lathe: 128
  radial segments and 96 profile points or more, so no chord is off
  the curve by 0.25 device px at V32 and DPR 2. (b) 问: one texel is
  0.5 device px or less here (a glyph cell 1,024 texels tall or more,
  mipmapped, anisotropy at the card's maximum); its edge ramp 1.5
  device px or less. (c) Line: 1.5u on screen in every frame of the
  move. (d) Any stroke's edge and dry gaps: computed per pixel, or a
  map of 2 texels per device px here. (e) The stone: evaluated per
  pixel; any map it uses holds 2 texels per device px here. (f) The
  lantern's shadow on and from the gourd: no stair over 2 device px
  (the shadow frustum refitted to this shot). (g) Targets: the canvas
  at CSS size × min(DPR, 2) and every aux target at full size while
  the shot is CONTACT; no CSS transform on the canvas; no resolution
  drop during the move. [A04 §2]
- **Inert:** crate, player, tea, lantern (no push), every scene tag,
  and weather (held). **Live:** the object; the gourd (it closes); the
  bar (another choice closes contact, then goes) and the Night/Day
  window (the object re-tones in place). [A04 §4; A09 §7]
- **Fallback.** The dolly bulging the gourd (its width at the pose
  over 1.06 times its true proportion): stop at 480u and narrow the
  lens for the rest. [A04 §2]

### 14.3 Behind it: the room out of focus
- No mist, veil, plate or dim layer; nothing is laid over the scene.
  A **focus pass** of its own (a small program, not the print
  fragment): the printed frame is taken down to a quarter size,
  blurred once each way with nine taps, and mixed back by depth: sharp
  (k 0) within 120 mm of the gourd's depth; fully soft (k 1) from
  600 mm; between, one smoothstep. Soft means a spread of 14 to 18u:
  the wall's shadows melt into tone and each far lamp becomes a disc
  24 to 32u across. [A09 §6]
- Sharp: the gourd, its stand and the table top under it; the object
  and the table within 40u of its heel. [A09 §6; A11 §1]
- At ready the scene is still and nothing is rendered until an input.
  [A09 §6]
- **Fallback.** The pass seaming at the gourd's edge: one DOM layer
  with `backdrop-filter: blur(14c)` and a mask clear of the gourd's
  box grown 24c on an 80c ramp, put on at ready only. That failing: no
  blur, the wall to 45%, and a kept fail against his 9A. [A09 §6]

### 14.4 The object
- A stranger says: a dark cartridge with a paper label, five metal
  keys with paper legends, a red slider and a jade strip. One mesh
  family; straight edges true, every curve 12 segments or more;
  triangles 4,000 or fewer in six draws or fewer (keys and pips
  instanced). Lengths in k; x and y from the shell's top left.
  [A10 §1, §6; A11 §2]
- *Shell:* 1,000k by 680k by 96k thick, a 12k chamfer at 45° round its
  front face, corners r 20k; the upper right corner cut 45° by 72k,
  its one keying mark; the right edge clean from the cut corner to the
  foot. No triangle, notch or rib. [A10 §1; A11 §2, §5]
- *Label window,* x 64 to 936, y 44 to 292: sunk 16k, upright walls, a
  flat floor. *Key bed,* x 58 to 942, y 310 to 482: a tray sunk 24k.
  [A10 §1; A11 §2]
- *Five keys of one make:* footprints y 316 to 476; x from 64, 215,
  366, 517, 788; widths 148, 148, 148, 268, 148k; 3k slits; each
  standing 44k proud of the face (68k from the bed's floor), with
  upright skirts, a 6k chamfer, corners r 6k and a flat top 140k by
  152k (260k wide on 肆). *Pips:* five lozenges 28k by 8k, domed 2k,
  one centred under each key at y 492 to 500. [A10 §1; A11 §2]
- *Eject:* the track x 4 to 60, y 132 to 268, sunk 10k; in it a slider
  48k by 64k standing 14k proud, three grooves 2k wide across its top;
  the track opens through the left sidewall, where the slider stands
  10k proud of the wall. [A10 §1; A11 §2]
- *Bar:* 840k by 28k, half-round, 10k proud, at y 586 to 614; the
  stripe on the lower edge (the one seen in the slot) stands. [A11 §5]
- **Materials, each one the pass already has.** Shell, bed and track:
  by night the table body's satin lacquer (`topShade`), by day the
  headshell's matte black moulding (`ink`). The label's floor and each
  key's flat top: the sleeves' printed card, `sheet` in both themes,
  matte, no sheen. Each key's chamfer and skirts: the arm's satin
  aluminium. Bar and pips: the gourd's stone (the bake-off's winner
  follows). Slider: the tassel's `warm`. [A10 §1; A11 §3]
- `warm`: the slider and nothing else. Jade as stone: the bar and the
  five pips. Jade as selection: a pip lit. No other green on it, and
  no `glow` but what the lantern lays there. [A10 §1]
- **Never on it:** a third-party logo or its colours; a mascot, a
  character, the panda or any artwork but the gourd's line; a barcode,
  a serial, a capacity, a version, a date, a maker's mark or any
  lettering that is not a fact from the fact files or one of `EJECT`,
  `ESC`, `COPY`, `COPIED`; Chinese beyond 熊浩辰 and 壹 to 伍; a
  gradient, blur or opacity under a word. [A04 §3; A09 §6]
- **Fallback.** A material id that cannot be had without a new branch:
  its nearest neighbour (aluminium becomes the printed card; the stone
  becomes flat `jade`). The shell not passing the slot at 96k: 72k,
  the turn to 24°. A key through the shell's back or the bed's floor
  seen through: the bed 20k. The slider on the sidewall named a fault
  or a tear: the track closed. The bar named a handle, a slot or a
  light: 14k tall, at y 600. The lower band named empty: the shell
  640k tall with the bar at y 580 and every anchor re-read. [A10 §1;
  A11 §2, §5]

### 14.5 Pose, grounding, light
- **It stands on the table, set down and leaned back:** its back lower
  edge on the table top in front of the plinth's near face, its back
  resting on the plinth's upper near edge. One spot in the world at
  every width. [A11 §1]
- **Rest pose** (`cartridge()` reports the angles). Turned 20° as
  seen, toward the lantern (its right edge the far one; 14° to 26°),
  so the left sidewall prints 31u wide (24u or more). Leaned back 26°
  from plumb (18° to 32°), so the underside prints 20u or more as a
  dark wedge from the face's lower edge down to the heel. No roll: the
  heel's line prints within 1° of the table's own lines there. The
  face prints about 900u by 620u; all four corners inside x 70 to
  1,170u and y 300 to 1,056u; the heel's line 24u to 70u above the
  frame's foot, table top seen under it; its nearest point 120u or
  more clear of the gourd's box; its top 24c or more under the bar's
  foot. The gourd is 600u, untouched, sharp, whole. [A11 §1]
- **Grounded.** It casts the lantern's shadow on the table as the
  gourd does (the table's own darker token, ramped, never `ink`; none
  on the water). Along the heel, for 0.8 of its length or more, the
  table within 10u is 0.6 or less of the table's tone 120u along the
  same strip. [A11 §1]
- It is nearer the lens than everything else inside its mask, meets no
  mesh, and no streak, wisp or particle prints over it: anything that
  would gives way inside its mask grown 16u. [A10 §2; A11 §1]
- **Light: the same pass, seen.** Nothing is painted: no gradient, no
  drawn highlight, no shadow as geometry. Lit: the face, the key tops
  and the label, grading from the far upper right to the near lower
  left; brightest, the chamfers along the top and the right and the
  cut corner. Shade: the left sidewall, the underside, every left and
  lower skirt, the bed beside them. Rim: `glass`, 2 to 4u, on the top
  edge and the right silhouette. `cartridge().light` (the cosine of
  the lantern's incidence at the face's middle) is 0.25 or more at
  rest: the engineer takes, inside the limits, the turn and lean that
  give the most. [A11 §3]
- **Seen, both themes, words hidden:** the top chamfer's mean 1.5
  times the shell face's or more; the left sidewall's 0.6 of it or
  less; the shell's face 1.15:1 or more from its upper right to its
  lower left, with no step; the label's floor 1.08:1 or more end to
  end when the rung is 0; the legends' mean 4:1 or more over the
  shell's face; a key's shadowed bed 0.35 of its legend or less; the
  outline 1.6:1 against the soft room at 0.8 of its points or more.
  [A11 §3]
- **In the bed:** each key lays the lantern's shadow on the bed's
  floor at its lower left, 8u or more where the face is lit; the
  window's upper and right walls lay a band on the label's floor, kept
  inside the floor's outer 40k. At the pose each key shows its left
  skirt 14u and its lower skirt 11u; on the 320 px copy the sidewall
  is 5 px or more and each key shows 2 px of skirt at its left.
  [A11 §2]
- **Fallback, pose.** The table before the plinth too shallow, or the
  object through any mesh: lean down by 4° steps to 18°, then the
  shell 72k thick, then a strut of its own behind it (`ink`, unseen
  from the lens) with the heel moved; none of these standing: held at
  the lens at the same turn and lean, no shadow, a kept fail said in
  the round's brief. Named crooked, falling or a door ajar: the turn
  to 14°, never under 10°. **No Fallback returns to a face square to
  the frame.** [A11 §1, head]
- **Fallback, light.** `light` under 0.25 at the limits: the lantern's
  level in the contact view from 0.70 to 0.85, then 1.00 (L2 re-read
  under its cap; the gourd re-read whole). The three tones failing on
  the lacquer by night: the table slab's `top`. Failing by day: the
  lacquer by day as well, `EJECT` in `ink`. `light` at 0 or under
  whatever is done: the pose stands and the paper takes §14.6's
  contrast rung (2). [A11 §3]

### 14.6 The words, on turned, lit faces
- Every word is DOM text from `lib/portfolio/profile.ts`, whole,
  unmodified, with its `data-fact`, placed by a CSS transform and
  never a picture: no `img`, `canvas`, `url(` or SVG text in
  `[data-contact-card]`, which stays the `role="dialog"`. No
  `background`, `border`, `box-shadow`, `filter` or `opacity` on any
  element of it. [A10 §3; A11 §4]
- *On the label:* `chineseName` 44c over `name` 64c at the left, a
  rule 240c by 4c in `jadeDeep` under them, the gourd's line drawing
  150c tall at the right (no 问 on it, `aria-hidden`). *On each
  legend, in the same three places:* its numeral 30c at the top left,
  its drawn mark 56c in the middle (two linked rings; three bamboo
  blades; an envelope's flap; two sheets overlapped; a sheet with a
  turned corner), its word 22c at the foot: 壹 `LinkedIn`, 贰
  `Instagram`, 叁 `Email`, 伍 `RÉSUMÉ · PDF`; 肆 carries
  `PROFILE.email` in the mono face at 17c with the tag `COPY`
  (`COPIED` for 1,200 ms, `aria-live`). `EJECT`, 13c in the label
  face, on the shell under the track. [A09 §6; A10 §3; A04 §3]
- **Placing.** Each face is one element laid out flat at the face's
  own size with 1k as 1c (label 872c by 248c; a legend 140c by 152c,
  260c on 肆), `transform-origin: 0 0`, and one `matrix3d` per face:
  the homography from that box to its four points (one small solver,
  unit-tested: corners within 0.25 px). No other transform. Links are
  the `<a>`s inside; a target is 44 CSS px or more on its shorter
  printed side. The dialog stays on `cardMin`/`cardMax`,
  untransformed. In a press the key's four points are read each frame.
  [A11 §4]
- **The least a word may print at.** A face's printed scale on its
  lesser axis is 0.86 or more. A word's em prints 13 CSS px or more
  (names, the five words), 11 or more (the address, `COPY`, `COPIED`,
  `EJECT`), at 1366 by 768 too. Sharp: a stem's edge rises from 10% to
  90% within 2 device px. [A11 §4]
- **Contrast.** Words, numerals and marks on the paper are `ink` in
  both themes. Night: `EJECT` in `letter` on the lacquer; day: in
  `sheet` on the moulding. At rest and under hover the worst pixel
  under each text rect grown 8c gives 7:1 (names, the five words, the
  address) and 4.5:1 (numerals, `COPY`, `EJECT`); a pressed legend may
  stand at 4.5:1 for its own frames. Evenness 1.30:1 under any one
  text rect, with no step over 1.06 between neighbouring pixels;
  across a whole face up to 1.8:1. Text rects stand 12k inside a
  legend and 40k inside the label's floor. [A10 §3; A11 §4]
- **Contract.** `cardTL` to `cardBL`, `cardMin`/`cardMax`;
  `cartMin`/`cartMax`, `cartLabelMin`/`Max`, `cartKey1Min`/`Max` to
  `cartKey5Min`/`Max`, `cartSliderMin`/`Max`, `cartEjectMin`/`Max`,
  each the box round its four points `…TL`, `TR`, `BR`, `BL`;
  `cartridge?(): { home, keys, lean, rung, triangles, draws, turn,
  light, place }` (`place` `'table'` or `'lens'`; `lean` −26);
  `setCartridgeKey?(n: 1 | 2 | 3 | 4 | 5 | 'eject', state: 'rest' |
  'hover' | 'down')`; the event `{ type: 'cartridge'; home }` at 1,700
  and at the close's start; the anchors `slot` and `card`. [A04 Order;
  A10 Order; A11 §4]
- **Fallback, contrast, in order.** (1) §14.5's light ladder. (2) The
  failing faces alone print flat `sheet` (`rung` 1): legends first,
  the label only if it fails too; the pose, the depths, the shell's
  light and both shadows stand, and the round's brief names it a kept
  fail. Never dark keys in a dark shell. [A11 §4]
- **Fallback, words on the turn.** (1) `matrix3d` text soft,
  shimmering or failing the stem test: one 2D `matrix()` per face
  fitted to the four points (corners within 1.5 px). (2) Still
  failing, or words named laid over: the turn to 14°, then 10° with
  the lean at 18°; never square. (3) A word over its box: its measure,
  then one type step down to the floors. (4) Words trailing the canvas
  in a press: they stand still for its frames. [A11 §4]

### 14.7 Hover, focus, press, the ways out
- **Hover or focus:** that key's pip goes in one cut from the stone at
  rest to flat `rain`; the pointer is the hand; under focus the square
  ring stands round the key's box grown 4c (DOM). One print of the
  pip's rect. No word changes hue and nothing else moves. [A10 §4]
- **Press: 40k of travel,** from 44k to 4k proud, 70 ms down, 110 ms
  up, held while the button is held. *By pointer:* the link acts on
  the click as any `<a>` does. *By Enter, Space or `1` to `5`:* down
  70, held 90, the link acts at 160, up 110. Seen with the pips
  hidden: the pressed key's left skirt goes from 14u to 2u or less and
  its lower skirt from 11u to 1u; its top moves 16u up and to the
  right into its socket; its shadow on the bed goes. The key's words
  ride with its points. 肆 copies and shows `COPIED`; a link does not
  close the view. [A10 §4; A11 §2]
- **The slider and the ways out** (a click on it, Enter on it, Escape,
  the bar, back, the gourd): it runs 72k down its track in 120 ms,
  then the close. Tab runs 壹 to 伍 then the slider and is held
  inside; focus in on open and back on close. Targets 44 CSS px or
  more at every viewport. [A10 §4; A09 §6]
- **Still at rest; a press renders only its own frames.** At ready
  `frames()` stands. A hover or a focus prints once. A press prints
  whole frames for its own frames, 20 at most, and stops. Reduced
  motion: down in one cut and up in one cut 160 ms on, the pip as
  above: two prints. [A10 §4; A11 §6]
- **The mesh** is built on the first `setContact` or in the idle after
  `ready`, never before it. [A10 §6]
- **Fallback.** The press still told by its pip alone: the keys to
  52k proud and the travel 48k. The words trailing: they stand still
  and only the key moves. [A11 §2; A10 §4]
- **Never given up:** a `data-fact` word or its contrast; a turn of
  10° or more with 16u of sidewall; five keys and a slider; the gourd
  sharp and whole, the room soft; stillness at ready; the fragment's
  count. **Given up first, in this order:** the landing's rock; the
  track through the sidewall; the bed's shadows moving in a press; the
  stack's plates. [A11 §6]

### 14.8 On the plain routes
- The same object opened from `CONTACT 联系` on `/about`, `/projects`,
  `/summary`, a project sheet loaded directly, and `/` without WebGL;
  `?contact=1` on these routes too, by the one handler. It comes down
  from behind the bar's foot beneath `CONTACT 联系` in 300 ms to stand
  centred in the page's column, its top 24c under the bar's foot;
  close: back up under it in 240 ms. `ESC` is printed beside `EJECT`
  here. The page behind takes `filter: blur(10c)`, is `inert`, and no
  layer is drawn between. [A04 §5; A09 §6]
- **A picture printed by the scene.** `/v4-scene` prints the object
  alone, at §14.5's turn and lean with its light, on a clear ground
  (no table, no cast shadow outside its own mask):
  `public/v4/plate-cartridge-<night|day>-<up|down>.png`, 2 px to the
  k, the shell's box grown 24k, alpha 0 along all four borders; `down`
  has all five keys pressed and their pips `rain`. The scene's lane
  writes each face's four corners, as fractions of the plate, into
  `components/feed/scene/cartridge-box.ts` (no three.js); the stage
  lays the same DOM words and targets over the `up` plate by §14.6's
  path. Hover, focus and press: the `down` plate shown clipped to the
  box round that key's bed (the same 70, 90 and 110 ms, as cuts). The
  plates are fetched when contact first opens on a plain route and
  never on `/`'s first visit; 180 KB a plate at most. [A10 §5; A11 §5]
- **The stack,** under 1,100 CSS px of width or c under 0.7: a second
  arrangement printed the same way
  (`plate-cartridge-stack-<night|day>-<up|down>.png`), turned 10° and
  leaned 18°, never square: a portrait shell 520k by 880k with the cut
  corner; the track level along the top (x 24 to 160, y 14 to 54); the
  label x 24 to 496, y 68 to 216; five keys in one column, each 472k
  by 104k, 8k apart, from y 236; each pip at its key's right end; the
  bar at the foot. Shown min(100vw − 32 px, 520 px) wide, so a key is
  56 px high or more at 320 px; on a key the numeral, the mark and the
  word run in one line at max(22c, 16 px), the address at max(17c,
  12 px). [A10 §5; A11 §5]
- **Fallback.** The query disturbing a page's own back behaviour: the
  plain pages keep the card with no route, and only `/` takes the
  query. The clipped `down` plate showing a seam: the press is the pip
  alone. A plate's words off their faces by over 1.5 px: the plate
  re-printed, never the words moved by hand. A plate over its weight:
  1.5 px to the k. [A04 §5; A10 §5; A11 §5]
- Tests: [A04 §1 Tests], [A04 §2 Tests] less the handoff, [A09 §6
  Tests] less the CSS body, [A10 §3 to §6 Tests] as [A11 §1 to §5
  Tests] amend them.

## 15. Weather: rain and the awning

### 15.1 Rain
"The reain does not feel realistic. Change it, either make the ASCII
more detailed, or use a different type of rain." [D08]
- Weather cycles in MAIN only; the window's `W 晴` or `W 雨` shows it
  and a click or `W` holds it. [04 §5; A12 §3]
- **Streaks and rings, no glyphs.** A streak is a straight line in
  `rain`, all at one slant, 7° from upright, falling toward the lower
  right; the lower end full, the upper 40% thinning to nothing; no
  gap, no dot. No glyph texture or node in rain. [A01 §7]
- **Counts.** 60 streaks in frame at most, each 1u by 40 to 120u at
  1.2:1 or less on its ground; none inside the awning's box, none over
  a DOM rect grown 16c; 12 rings alive at most, on open water only,
  1.2:1 or less, with §4's rings round the awning's poles in their
  place. [A09 §5]
- Streaks are tested against depth: objects and the awning hide them.
  A streak within 500 mm of the lit lantern takes `glow` in
  proportion, wholly at 150 mm. No two streaks start within 80 ms
  inside 20u of each other (no columns). [A01 §7]
- **A ring on the water:** an ellipse line 1u in `rain`, growing to
  45 mm in 650 ms and mixing into the water as it grows, none
  crossing. [A01 §7; A03 §5] **On the table** (only
  while no awning stands): a 5 mm dot and a ring to 18 mm in 220 ms,
  on the top only. **On the awning:** 10 to 16 such splashes alive on
  its roof, riding the moved cloth or not drawn, and from each point
  of the valance a drip every 0.6 to 1.6 s, a 30 mm streak falling to
  the water, with its ring. Under the awning's footprint: no streak,
  splash or ring. [A01 §7; A12 §3]
- **Start and stop.** The awning's build starts with the rain; the
  rain stops over 1,500 ms. Day: tone constants only. Reduced motion:
  one held still of streaks and rings, swapped in a cut. [A01 §7]
- **Fallback.** Depth-testing costing a pass: streaks are clipped by
  the objects' screen boxes from the anchors instead. [A01 §7]

### 15.2 The awning
"When it's raining, the tent is blocking the lantern, but the light
still shows on the tent. Make the tent building animation smoother,
with more blueprint lines." [D08] "For the awning, take a look at this
cloth physics and try to add it (it doesnt have be text/typography, it
can just be lines or whatever you feel fits best)". Answer: "4B (and
yes)". [D18]
- **Only in rain.** Form: roof, scalloped valance with its red edge,
  four poles standing in the water with waterline, rings and
  reflection. [A01 §8; A12 §3; A09 §1]
- **Occlusion.** The awning is opaque. The lantern's body, halo and
  tassel are tested against depth: where roof or valance is nearer the
  lens, none of them shows. No `warm` or `glow` on the awning's outer
  faces; they take the wall's rim on the far edge and nothing else.
  [A01 §8]
- **What the lantern lights when it is up:** everything under the
  roof as in clear weather, the roof's underside and the valance's
  inner face where the lens sees them, the poles' inner sides, and the
  rain outside within 500 mm. A dark roof over a lit room. [A01 §8]
- **The lantern stays in view.** The eaves rise (180 to 240 mm by
  estimate) until, in MAIN, the whole shade and tassel show under the
  valance's lowest point with 16u clear, and the post's arm is 60 mm
  or more under the roof. Fallback, the raised roof within 32c of the
  bar's row or window, or cut, at any of V16, V21, V32: the height
  stays and shade, halo and tassel are hidden wholly behind the
  valance; nothing peeks. [A01 §8]
- **Build, 2,600 ms.** `jade` lines 1u, each drawn on by a moving pen
  end and never appearing whole; every move eased in and out (cubic
  0.65, 0, 0.35, 1); no step shorter than 160 ms. [A01 §8]
  1. 0 to 450, the ground: a cross tick 40 mm at each pole's foot,
     then a dashed footprint (30 on, 20 off) joining them, drawn round
     from the near left.
  2. 300 to 1,000, the poles: four centre lines rise from foot to
     eave, 70 ms apart, each leaving two level ticks at its thirds.
  3. 800 to 1,450, the eaves: the eave rectangle in one pen path, then
     the ridge and the four hips.
  4. 1,200 to 1,800, the roof: seven rafters across each slope in
     view, far to near, 50 ms apart; then the valance's scallops as
     one path, front then sides, over a dashed chord.
  5. 1,600 to 2,000: two dimension lines with end ticks and extension
     lines and no figures, one under the front eave, one beside the
     near right pole.
  6. 1,900 to 2,600, the cloth: the roof's fill wipes from ridge to
     eaves behind a moving line (500 ms), the valance drops from the
     eave (300), its red edge is drawn last (200); the outline takes
     the line's own token at 2,300. (What becomes of the construction
     lines: §19, U2.)
- At its fullest the drawing holds 44 line segments or more. Occlusion
  and light follow the cloth, never the lines. [A01 §8]
- **The weave: the drafting lines stay.** Over the fill's last 400 ms
  they settle from `jade` to the quiet line (`row` by night, `ink`
  carried halfway toward the cloth by day) and remain: 22 lines on the
  roof running its whole length, evenly spaced from the back edge to
  the eave, and 3 on the valance following its scalloped hem, each 1u
  on screen, 1.25 to 1.5:1 against the cloth; never `jade` at rest.
  The red edge on the hem stands. Geometry in the line family that
  drafts them. [A12 §3]
- **Cloth.** The roof is one sheet held along its back edge and at
  the four pole heads; the valance is a strip sewn to the eave with a
  free hem. Still, it already sags: the roof's eave dips 35 mm at the
  middle of each span between poles and the sheet's middle 50 mm below
  its edges. The poles, the frame's back edge and the seam do not
  move. [A12 §3]
- **How it moves** (one function of place and clock, in the vertex
  stage for the cloth's mesh and for its lines alike; the surface's
  normal from the same function so the print pass lights the folds).
  *A slow billow:* the whole sheet lifts and falls 25 mm on a 5 to 6 s
  swell that travels its length from the weather side. *Ripples:* 8 mm
  high, 300 mm long, running the same way at 400 mm a second,
  strongest at the eave and nothing at the back edge and the pole
  heads. *The hem:* nothing at the seam and 14 mm at the free hem, on
  a 1.3 s flutter with a different phase at each scallop. *Gusts:*
  every 6 to 10 s all three grow to 1.8 times for 1.2 s and ease back,
  the rain's slant leaning 3° further with them if its slant is
  already a value in the vertex stage. *When the rain stops:* the
  three ease to nothing over 2 s, the sag staying, before the awning
  goes. It moves only while rain is drawn; in a view that holds still
  at rest it holds at its phase with the frame. [A12 §3]
- **Cost.** The roof 48 by 12 quads, the valance 48 by 4, the 25 lines
  48 segments each: 2,000 triangles or fewer added, no draw added but
  the lines' one. [A12 §3]
- **Removal, 1,500 ms:** the cloth wipes from eaves to ridge (450);
  the lines stand as the drawing (250); roof lines, then poles from
  top to foot, then ground marks retract (800). [A01 §8]
- **Fallback, the cloth.** The normal not to be had without a term:
  the cloth lit as built and the lines alone carry the bend. The
  contour of the moved roof tearing or shimmering: the billow at half,
  then the ripples off, the hem's flutter and the sag staying. The
  lines named scratches, wires or a grid: 14 on the roof at 1.25:1.
  The lines crawling at V16: 1.5u, 14 lines. The roof's dip showing
  the lantern cut or a pole through the cloth: the sag 20 mm. If the
  page he names shows its lines running across the cloth rather than
  along it, the 22 lines turn to run from the back edge to the eave
  and everything else stands. [A12 §3, Not checked]
- Tests: [A01 §7 Tests] less the layer counts, [A01 §8 Tests], [A09
  §5 Tests], [A12 §3 Tests].

## 16. The plain routes and the plates

Answer 6 (keep them as the fallback, restyled to match): "A". [D09]

- **When.** A direct load of the path; and any scene URL when WebGL
  is unavailable: `/?record=<slug>` shows `/projects/<slug>`,
  `/?about=1` shows `/about`, `/` shows `/summary`. No canvas on the
  four pages. The bar as §8, on its band. [A03 §3]
- **`/projects/<slug>`: the inside page printed whole.** Left, the
  cover from the DOM painter with its numeral tab, sticking at the
  band's line. Right, one sheet in the page's hex and padding: §11.5's
  head; a row of the five emblems as anchors on the grooved ground;
  then the five parts one under another, all open, each headed by its
  emblem 56c, numeral and band name with the 2c `jade` rule, holding
  what §11.6 maps to it (the same components); the neighbours as the
  foot. The page scrolls; no script is needed to read it. It takes no
  second cover on part 壹, and it takes §11.7's leaf. [A03 §3; A07 §5;
  A08 §4]
- **`/about`** (no canvas, no script, the page scrolls). Two plates a
  theme, printed by the scene on a clear ground:
  `plate-tea-tile-<night|day>.png` (the tile standing at §12.2's pose,
  border dabs on, no words) and `plate-tea-cup-<night|day>.png` (the
  cup full with its band, its leaves and its foot's shade). The tile's
  plate stands three times down the page with 壹, 贰 and 叁 printed on
  it by the same `matrix3d` path from `tea-box.ts` (written by
  `make-plate.cjs`); the cup's plate stands once, right of the first.
  180 KB a plate at most. [A12 §1]
- **`/summary`** keeps its form; its panels and project rows take the
  page's hex by theme; it carries §9.2's name block whole. [A03 §3;
  A12 §2]
- **`/projects`** stands as built: six compared on a single screen.
  Its click is §11.9; its deal home is §10. [A03 §3; A09 §8]
- **Contact** on these routes: §14.8.
- **A Player** is a Plinth and a Side with no Arm; hover and focus are
  the Side's `jade` rim and the square outline. [04 §9]
- **Empty, error and scrollbar, in the site's material.** *Scrollbar,*
  on every surface that scrolls and on the window: a 1c groove in
  `rule` with the 2c `jade` thumb, no arrows, no track fill. *Empty*
  (a part or an answer with nothing to show): the record emblem with a
  blank label over one line of label type. *Error and not found:* the
  lantern emblem in outline only, unlit, over one line and `BACK TO
  THE DESK`. Interface words only, no fact, no new picture. [A07 §7]
- **The first paint** of `/` shows the name block's arrived state;
  the canvas takes over in place. [A12 §2; A09 §8]
- **The plates** follow the scene: after any scene change
  `make-plate.cjs` is run on every plate (it gains the alpha test for
  the cartridge's plates), then the gate. Amendment 02 §8's rule for a
  plate's edges carries. [A01 Order; A10 Order; A03 §6]
- Tests: [A03 §3 Tests] less `/about`'s round, [04 §9 Tests].

## 17. Every object in every view; the widths

"None of the objects should be deleted when the user clicks on the
vinyl crate, or the gourd, etc. The rest of the objects should stay in
the scene, just render it unclickable unless the user presses ESC, or
navigates from the top bar." [D13]

- **Every object is drawn in every view,** where it stands, with its
  light: crate, player, lantern and post, gourd, tray, kettle, cup,
  the table whole. Never "not drawn". A thing may be hidden by another
  thing (the opened sleeve, the lifted cup, the cartridge): that is
  not a cut. How "not clickable" shows: §1.7. [A09 §7]
- **The bleed law.** (a) The frame's foot and top cut alike at V16,
  V21 and V32: anything may leave by them. (b) The long things (slab,
  water, wall, awning) may leave by a side at any width. (c) **An
  object on the table is never cut by a side alone at one width and
  not at another:** at each of V16, V21 and V32 its box is whole and
  16u or more inside the side, or wholly out, or 90% or more behind
  the view's own thing, or cut by the same side at 0.35 to 0.65 of its
  width at all three. (d) To hold (c) a view's lens may truck 80u and
  yaw 3° at most from its built pose at that width; the view's subject
  keeps its size in u and its place against the DOM beside it. Wholly
  out at V16 and whole at V32 is field added, not a clip. [A09 §7]
- **By view.** *CRATE:* crate and player whole at V16; lantern, gourd
  and tea whole or wholly out at each width. *SLEEVE:* the table whole
  at the right at V32; at V16 crate and player whole, the rest by (c).
  *TEA:* §12.2 (its kettle is amendment 12's own line). *ASK:* the
  player's corner and the table's left end stay under the questions'
  side; the kettle and cup whole. *CONTACT:* the gourd as posed; the
  kettle and cup whole or wholly out, the lantern by (c), all of it
  soft. [A09 §7; A12 §1]
- **Fallback.** An object that (d) cannot bring to (c) at one width:
  the subject's own truck gives way by 40u more; still cut: it is cut
  at 0.5 at all three widths by moving the lens at the other two.
  [A09 §7]
- **Ultrawide** adds field round the same composition: the wall, the
  water and the bamboo run on (one grove more for each 480u of wall);
  a view's left-hand DOM thing keeps its u size and its place under
  the bar at the frame's left; a scene object (the cartridge, the cup
  and its tile) keeps one spot in the world. [A03 §1; A09 §5; A11 §1;
  A12 §1]
- **1366 by 768:** the same in u; type floors as §12.5 and §14.6.
  [A11 §4; A12 §1]
- **Narrow:** under 1,100 CSS px of width or c under 0.7 the contact
  object is §14.8's stack; name-block and tag type never under
  max(15c, 11 px). [A10 §5; A12 §2]
- Tests: [A09 §7 Tests].

## 18. Reduced motion

Reduced motion is an instant-swap path everywhere; the light is still
computed. [04 §4]
- The bar's pointer cuts. [04 §5]
- The lantern hangs still. [04 §4]
- Bamboo: still. The water: frozen at one phase, still wavering in
  shape. [A01 §4; A03 §5b]
- Rain: one held still of streaks and rings, swapped in a cut. The
  awning: a cut both ways; the sag and one held phase of the billow,
  the lines bent and still. [A01 §7, §8; A12 §3]
- CRATE: cuts. [A01 §6]
- SLEEVE: every move a cut to its end state, words whole; the leaf's
  body is replaced at once. [A03 §1; A05 §1; A08 §4]
- From `/projects`: the route, cut. [A09 §8]
- TEA: one cut, the cup full, the tile up, the dabs in their frame,
  the words whole. [A12 §1]
- ASK: one cut to ready; the figure laid, still. [A09 §3]
- CONTACT: one cut each way, the keys up; the slot's hover out and
  `rain` in one cut; a press down in one cut and up in one cut 160 ms
  on. [A04 §1; A10 §2, §4]
- The name block: all four motions at their end state, still.
  [A12 §2]
- At rest under reduced motion nothing is rendered. [A09 §10]

## 19. Unsettled

Two rules in force that contradict, with no later file settling them.
Not chosen here.
- **U1.** [A09 §10] "What may move at rest, and nothing else. MAIN:
  the record, §1's swell and rings, the kettle's two wisps, weather."
  against [04 §4] the lantern swaying ±1.5° on a 7 s period, which
  [A12 §2] counts on ("sways with the real one"), and [A09 §5] the
  bamboo's sway over 6 to 9 s.
- **U2.** [A01 §8] step 6, "the construction lines (footprint, ticks,
  rafters, chord, dimensions) retract in the order drawn, 200 ms
  each", against [A12 §3] "Those lines no longer go when the cloth
  fills ... and remain as the cloth's weave" (22 along the roof, 3 on
  the valance): whether the ground marks, pole ticks and dimension
  lines still retract, and how seven rafters a slope become 22 lines
  along the roof, is not said.
- **U3.** [A09 §7 (c)] an object on the table is never cut by a side
  at one width and not at another, against [A12 §1] the kettle
  "running off the frame's right edge at V16 and whole at V21 and V32
  (09 §7)". Amendment 12 is the later, and cites the rule it departs
  from.

## 20. Left out

One line per rule superseded or ended. The files they stand in stay as
history.

**Direction 04**
- [04 §1] four strokes, 8 to 14u, and their test: ended by [A01 §5].
- [04 §2] two free panes and their overlaps: ended by [A01 §4].
- [04 §2] bamboo's five culms, forty leaves, 25 to 45%: ended by
  [A01 §4], then [A03 §5].
- [04 §2] the floor one hex `bed`, no reflection: ended by [A01 §3].
- [04 §3] the slab table and its legs, the size ratios, the CRATE
  shot: ended by [A01 §1, §6, §11].
- [04 §3, §6, §9] DECK's DOM column, NOTES over the canvas, the track
  shots T1 to T5, the scroll gutter: ended by [A03 §1].
- [04 §4] "three things glow and no fourth": ended by [A01 §2].
- [04 §4] the screen within 1.3:1 of `bed`: ended by [A01 §2].
- [04 §4] the disc's glow (brighter rim, a light of half the disc's
  width, one warm highlight): ended by [A03 §4], then [A07 §1].
- [04 §4] L2 at 2.6 or less: ended by [A03 §6].
- [04 §4] by day the screen as the key: ended by [A08 §2].
- [04 §5] the pointer's plain arm and head, 64c: ended by [A01 §10].
- [04 §5] the record's `jadeDeep` body and 1.5c rim: ended by
  [A03 §4].
- [04 §6] the records index only in DECK and NOTES; CONTACT's place
  block unchanged: ended by [A03 §1], [A04 §2].
- [04 §7] the mist's Form and Motion: ended by [A08 §3].
- [04 §7] mist behind the contact card and the gourd's interface:
  ended by [A09 §6, §11] and "The Fog behind it feels cheap and fake."
  [D13]
- [04 §8] the gourd's `top` and `sheet` body, 问 in `letter` by night:
  ended by [A03 §4].
- [04 §8] the figure of glass shards, "Held", its Never list: ended
  by [A01 §9].
- [04 §8] closing on a click on the mist: ended by [A09 §6, §7].
- [04 §9] the contact card on mist, where it stood: ended by [A04].
- [04 §10] the checkpoint set and its five questions: answered in
  [D08].

**Amendment 01**
- [A01 §2] the disc's row, peak 0.7: ended by [A03 §4].
- [A01 §2] four far lamps, 36 to 80u; eleven or twelve emitters:
  ended by [A07 §4].
- [A01 §2] the pool at 2.4 to 2.8 falling by 0.22 T: ended by
  [A03 §6].
- [A01 §2] the pool darkest at the frame's foot, its bottom 12% within
  1.3:1 of `bed`: ended by [A09 §1].
- [A01 §2] the `glow` point on the gourd's upper bulb: ended by
  [A03 §4].
- [A01 §3] still water, the mirror's k by angle and its fade by
  height, the mirrored draw: ended by [A03 §5b], then [A09 §1].
- [A01 §4] the slender leaf, sprays, culms and counts: ended by
  [A03 §5]; each spray's own sway: ended by [A09 §5].
- [A01 §5] stroke (5) down the gourd's flank: ended by [D18], "1C".
- [A01 §6] neighbours "not drawn" in CRATE: ended by [A09 §7].
- [A01 §7] the three layers of streak, their table and start order;
  40 to 70 rings: ended by [A03 §5], then [A09 §5].
- [A01 §8] the stiff roof and valance: ended by [A12 §3].
- [A01 §9] the figure with head, neck and shoulders, 9,000 squares,
  its motes and its light on the room: ended by [A04 §6], then
  [A09 §3].
- [A01 §11] DECK showing no wall; T1 and T2; the card clearing the
  lantern: ended by [A03 §1], [A04 head].

**Amendment 03**
- [A03 §1] the two squares, the L of the cover, the loose insert and
  its slide: ended by [A05 §1] and "It should be flipped, like a book,
  not taken out." [D11]
- [A03 §1] a part's words going in one cut and writing in: ended by
  [A08 §4].
- [A03 §1] emblem 叁 as the cartridge and stylus: ended by [A07 §6].
- [A03 §1] "the tea, then the gourd, are not drawn in `sleeve`":
  ended by [A09 §7].
- [A03 §2] the round, its text box, R's picture, its beats, the leader
  from round to cup: ended by [A06], then [A07 §2], [A09 §2],
  [A12 §1].
- [A03 §3] `/about`'s CSS round and `plate-about-*`: ended by
  [A06 §4], then [A09 §2], [A12 §1].
- [A03 §4] the disc's and the gourd's rows: ended by [A07 §1].
- [A03 §4] the lantern as paper over ribs: ended by [A09 §4].
- [A03 §5] the three real stems: ended by [A09 §5] and his point 9
  [D13]; its rain counts: ended by [A09 §5].
- [A03 §5b] the dashes, the gaps showing `bed`, the floor within 2/255
  of `bed`: ended by [A09 §1], then [D17].
- [A03 §6] amendment 02 §6 (the fragments) and §7 (the card over the
  tea): ended by [A09 §3], [A04 head].

**Amendment 04**
- [A04 §2] the handoff to a DOM card, flat fields on the mesh, objects
  "not drawn" at the pose: ended by [A10 §2], [A09 §7].
- [A04 §3] the card's six different forms: ended by [A09 §6] and "it
  looks way too messy" [D13].
- [A04 §4] the mist and its two clearings: ended by [A09 §6].
- [A04 §5] the DOM object and its DOM stack on the plain routes: ended
  by [A10 §5].
- [A04 §6] the filled two-tone panda, its halo, four poses, clock,
  moves and room: ended by [A07 §3] in tone, then [A09 §3] whole.

**Amendments 05 to 08**
- [A05 §1] the cover's inside face flat, with no art: ended by
  [A07 §5].
- [A06] the lens on top of the cup at 75°, the cup lifted to the lens,
  the text box, the length budget, ladder, pages and T-fit: ended by
  [A07 §2], [A09 §2], then [A12 §1].
- [A07 §1] the gourd's `jade` core in its shadow: ended by [D18],
  "1C"; the same patch as candidate C's caustic by the gourd: ended
  likewise.
- [A07 §2] the tea view's text, ring, liquid and right half: ended by
  [A09 §2], then [A12 §1].
- [A07 §3] three sizes, three depths, the halo and five thrown
  lights: ended by [A09 §3].
- [A07 §4] the stems' lit leaves; dashes under valves, disc and far
  lamps; the mirror at 1.25:1 gone 150 mm down; leaves on `bed`: ended
  by [A08 §5], [A09 §1, §5].
- [A08 §2] the canes, the stems' leaves and mirror by day, the cup's
  tea at rest: ended by [A09 §11].
- [A08 §3] the veils and bands; all of it in contact: ended by
  [A09 §6, §11].
- [A08 §5] its water and the stems' leaves: ended by [A09 §1, §5].

**Amendments 09 to 11**
- [A09 §1] the lens-shaped gaps, the marks on open water, the
  lantern's column of 6 to 10 dashes, the far lamps' two dashes: ended
  by "The water reflection feels too cartoonish, just make it
  realistic please." [D17]; any further change to the water: ended by
  "Water is perfect." [D18]
- [A09 §2] the lens at 64°, the cup lifted and seen straight down, the
  words on the tea, the bands as level rings, `/about`'s three panes:
  ended by [A12 §1].
- [A09 §6] the cartridge as DOM and inline SVG with CSS depth, its CSS
  press: ended by [A10] and [D15].
- [A09 §9] the name block's box, table of cells and placed emblems,
  "nothing of it is lit, moves or glows": ended by [A12 §2] and "5D"
  [D18].
- [A09 §10] a frame within 16.7 ms, none over 33 ms, ready within
  3,000 ms, the order of what costs most and what is given up first:
  ended by [D16].
- [A10 §1] the 72k shell, the 6k and 10k depths, keys 36k proud, `ink`
  shell by night, the ribs, notches and triangle: ended by [A11 §2,
  §3, §5].
- [A10 §2] the rest pose held at the lens, leaning 12° toward it, no
  yaw: ended by [A11 §1].
- [A10 §3] level rectangles, evenness 1.10:1, `transform` none at
  rest: ended by [A11 §4].
- [A10 §4] 28k of travel; [A10 §6] the cast shadow given up first:
  ended by [A11 §2, §6].
- [A10], [A11], [A12] every millisecond test and every Fallback
  triggered only by frame time: ended by [D16].

