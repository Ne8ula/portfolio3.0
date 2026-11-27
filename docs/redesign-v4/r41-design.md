# R41 design order for the signature, awning, panda, projected ASK and night rain

This is the pre-build design order. The camera studies and subsequent review led to two grounded pillars, seven roof bays and four linked stepped frets. The frets also cast the near shadow in ASK. Both fields of the longest approved answer fit together at laptop size. The [implementation record](briefs/r41-desk.md) and its native captures document the final dimensions and behavior.

> **Implementation evidence.** The coordinator recovered the four original owner images and rendered both tagged R39 and checkpoint R40 with the same RTX 5080, camera, clear weather, DPR and viewports. The original marked crop matches a region beginning at (688, 509) in the 1920 × 1080 frame with scale 0.855. Its upper mark is the physical intersection at y=540.52; its lower mark crosses the shoulder of the R40 blend near y=562. The native evidence and source images are in [captures/r41](captures/r41). These measurements supersede the preliminary missing-image notes below. The longest answer by text length is ProcGenDungeon, question 1; NYU Welcome, question 2 also tests the nine-field layout. The owner brief governs acceptance.

Design lane's order for `briefs/r41-desk.md`, written 2026-11-27 on `redesign/v5-jazz-bar`. It rules geometry, motion and the stage/scene contract; it changes no code. The brief's six review axes stay the rubric; section 8 gives each its measurable companion.

**Units.** `u` and `c` as DESIGN.md section 4; figures are for 1920 x 1080 (V16) unless said; mm are the scene's world. **Seed** marks a value derived from source constants and stored captures that the scene engineer must confirm on the live camera before building on it. Everything else is a ruling.

**Read for this order.** The brief, AGENTS.md (Redesign v4 override), DESIGN.md, `briefs/r40-tea-landscape.md`, `contract.ts`, `landscape-signature.tsx/.css`, `light.ts` (wall, pool, R40's join and crests), `roof.ts`, `weather.ts`, `gourd.ts`, `shots.ts`, `ask-sheet.tsx`, `ask.css`, `ask-data.ts`, the fact files (read only), and the stored captures `captures/r39-combined-homepage/visits-final/` and `captures/r40/letter/`.

**Not available to this lane.** No shell: the branch was not compared with `71d7078` or `4b8bd7a` by Git, and nothing was rendered. R39 and R40 are compared from their stored captures only. The owner's three R41 pictures and the crop with two red marks are not on disk (section 10).

## 1. What stays

- Profile and project copy, every `data-fact`, the approval record, the R40 tea reading, crate to record to deck, the compact `/summary` nameplate.
- The ten figure marks and their names (`FigureMark`); the gourd; the questions, answers and links of `ask-data.ts`.
- The accepted water: `WATER2` and `waterPassFrag` return to their R39 text (section 2.2) and take nothing new.
- Clear weather in every view; reduced motion as one cut to the end state.

## 2. MAIN: one waterline, the signature seated on it

### 2.1 The origin

W is the line where the screen plane (`SCREEN.z` -1200 in the wall's axes, yaw 15 degrees) meets the water (`FLOOR_Y` 270). MAIN's lens stands square to the screen, so W is level on the frame. The scene already projects it as `anchors().objects.waterline`; R40 measured it at:

| Viewport | W, px from the top |
| --- | ---: |
| 1920 x 1080 | 540.52 |
| 1366 x 768 | 384.37 |
| 1024 x 768 | 319.78 |
| 768 x 1024 | 239.84 |
| 3440 x 1440 | 720.69 |
| 3840 x 1080 | 540.51 |

W is the single origin for the upright names, the first reflected marks, the day tint's peak and the wall's foot. Nothing else may draw a level edge within 90u under it.

### 2.2 The two edges, and the fix

Reading from source and `captures/r40/letter/waterline.json` (night, x 800):

| Edge | Where | What draws it |
| --- | --- | --- |
| A, the true one | W, row 540.5 | R39: the wall seen directly beside its mirror at `poolK` 0.80. One tonal step. |
| B, the competing one | from row 545, spread over the next 25 rows or more | R40's `uMainWaterJoin` in `ground()`: it lifts the mirror to 1.0 at the wall's foot and restores the water's tone over 180 mm toward the lens. Rows 527 to 544 read one flat RGB (52, 85, 69); the fall starts at 545. |
| Marks beside B | 2 to 81u under W, x under 425u | R40's `shoreGlints`: seven level crests added to the water pass. |

So R40 erased A and made a soft shoulder below it, while the DOM reflections still begin at A. The names stand on a line that is no longer drawn, and the visible edge sits under their first reflected marks. In `main/dark-768x1024.png` both show as a pale band with a second darkening under it.

**Ruling.** Remove B at its source: delete `uMainWaterJoin` (uniform, the `atWall` branch, its wiring in `passes.ts`) and `shoreCrest` / `shoreGlints` with their call. The dark mirror branch of `ground()` and all of `water2Main` are R39's text again. No replacement device: the meeting is the R39 step.

**To confirm with the owner's crop** (section 10): that his two red marks are A and B. The test is one toggle: with the join off, one of the two marked edges must be gone.

### 2.3 Day water

By day R39 draws no line at W (owner direction 17). The owner now asks a slight light-blue tint, strongest at the screen.

- New token `water`: day `#C4DDEA`, night `#0A1310` (equal to `bed`, unused). It is a hue outside DESIGN.md section 2 by the owner's R41 word (decision D1).
- Applied only in the pool branch of `ground()` by day: the pool's colour is carried toward `water` by 0.55 at W, falling smoothly to 0.20 at 600 mm toward the lens, then held at 0.20 to the frame's foot. Seed result at W: about (205, 225, 225) under a wall of (213, 230, 214).
- Nothing above W, no object pixel and no DOM pixel takes it. The table's mirror in the water is water and takes it.
- Day-only shader text. The night print program gets smaller (2.2), the day program grows; compile and link both themes before saving.
- The token goes into `tokens.css` and `inks.ts` together; re-run `make-plate.cjs`.

### 2.4 The signature

Origin O = (48c, W). All heights are above W.

| Part | Face and size | Place |
| --- | --- | --- |
| 熊 | XiaoWei 400, 82c | Box left at 48c. Its lowest ink (the four dots) on W. |
| Alex Xiong | Autarchist 500, 40c | A's left ink 16c right of 熊's box. Baseline on W. |
| Creative Technologist | Autarchist 400, `max(13px, 20c)` | Above the name. The left ink of C on the left ink of A's foot, within 1 px. 6c (4 px or more) clear between its lowest ink and the name's cap line. Its top ink no higher than 熊's. |
| 渝 seal | XiaoWei 400, glyph `max(17px, 19c)`; outer frame square, `max(24px, 28c)`, R40's cinnabar frame drawn inside that measure | Left outer edge 12c (9 px or more) right of the g's rightmost ink. |

- **Seal height.** With Hc the rendered cap height of the name: the seal's centre stands on the cap band's centre, raised only as far as needed to keep its foot 1 px or more above W, and never more than 0.15 Hc. Expected lift: 1 px at V16, 3 px at 1366 x 768. Priority when they conflict: foot clear of W, then 渝 at 17 px, then the centre.
- **The g.** The baseline is on W, so the g's tail hangs about 0.21 em under it. It stays upright, steady and whole; no reflected mark comes within 2c of it; its own first reflected mark starts at its foot (decision D2).
- **Rendered ink, not boxes.** The stage measures each name's lowest ink after `document.fonts.ready` (canvas `measureText` actual bounding box, or a Range rect) and places each block so that ink row equals the row above W. Before measurement, and on the server's first paint, a per-face constant stands in. The block follows `waterline` on every frame the lens moves, the rain pull-back included.
- **Steady.** 熊, the name, the role, the seal and the first 12c of each reflection do not move.

### 2.5 The reflections

R40's two drawings are kept: 熊's 160c deep with its swaths to 0.96, the name's 51c deep at 0.62 by night and 0.52 by day. Re-registered only:

- Both begin at W: the first reflected ink row is the row after the upright ink's last row.
- Contact marks stand under the feet: 熊's four dots; both feet of A, the l, both legs of X, the i and the n at least. Under each, no blank row. Between them the breaks are deliberate.
- Only the groups starting 14c or more under W drift: 2 px at most, 9 to 12 s, as built. Reduced motion and a hidden page still them.

### 2.6 Bamboo

Target: R39's density, placement, depth and contrast in both themes, on a matched pair (same lens, theme, clear weather held, viewport, reduced motion so the sway stands at one phase).

Check in this order; each is a toggle and a diff, not a guess:

1. **The name keep-out.** `bamPassFrag` thins the bamboo within 48 to 130u of `uKeep`. The signature moved from the upper left to the waterline, so the clearing moved onto the left-hand stems. Ruling: the clearing follows the glyphs, their tight rects grown 24u with a 40u ramp, and the old upper-left clearing is released.
2. **The join.** It relit the first 180 mm of water, where the stems' mirror images stand. Section 2.2 removes it.
3. **Order of passes.** Whether anything R40 added for the tea reading draws over or before the bamboo target in MAIN.

Contrast under the lettering after (1): the role 7:1 or more on its worst pixel, the two names 4.5:1 or more. If the role fails, grow its own rect's clearing, not the block's.

## 3. The rain awning

Rebuilt as a glazed lattice canopy. The cloth, its weave, the sag, the scalloped valance and the red hem go (decision D3).

### 3.1 Form (mm, seeds)

| Part | Size | Note |
| --- | --- | --- |
| Plan | as `roofPlan`: about 1,900 x 555 | unchanged footprint |
| Roof | one plane, low at the lens side: underside 1,380 at the near eave, 1,500 at the wall side (12 degrees) | shows its top to MAIN's rain lens and clears the figure: 1,433 over the gourd against ear tops near 1,345 |
| Perimeter | beam 14 wide x 24 deep, `ink` | reads 12 to 16u in MAIN's rain pose |
| Pillars | four, 14 square, `ink`, at the plan's corners inset 20 | far pair first |
| Foot | plate 40 x 40 x 6 at the water, the 1u waterline, the pole's ring and its mirror image | visibly grounded |
| Head | two stacked plates, 34 x 6 and 24 x 6, under the beam | no brace, no bracket, no wire |
| Lattice | bars 8 x 12; five bays of 380 | each reads as one stroke 3 to 5u wide |
| Panes | 25, set 3 under the bars' tops | translucent tints, below |

**One bay** (380 x 567 on the slope) is the motif, and section 5 borrows it: the bay's frame; an inner rectangle inset 70; four short stubs joining them in a pinwheel, at one third of the left side, two thirds of the right, one third of the top, two thirds of the foot. Stepped and interlocking, nothing diagonal, nothing curved.

**Panes.** What is behind stays recognisable: 70% or more of its edge energy. Night: the inner pane lifts what is behind 1.16 to 1.20:1 toward `glass`, the four ring panes 1.08 to 1.12:1. Day: 1.06 to 1.10:1 darker toward `top`. By night each pane takes a 1u `glass` line inside its two edges toward the lantern.

**Detail at joints.** A 1u break where a stub laps a frame bar; the head plates; the foot plate. Seen at the desk's close views, quiet in MAIN.

### 3.2 Cameras

- **MAIN's rain pose.** The fit holds the whole awning as it does now. T, the table's near edge, stays 0.48 of the frame's width or more. No pillar within 48c of the signature's ink or its reflections at 768 x 1024, 1024 x 768, 1366 x 768, V16, V21 and V32. Any two parallel lattice lines 10u apart or more (7 px at 1366 x 768).
- **ASK in rain (`ASK-R`).** In the dry pose the roof would lie behind the bar's words. So, as MAIN does, ASK draws back in rain: same yaw, pitch and x; the figure's top at 300u (dry: 225u) (decision D4). Then, across the figure's box grown 80u each side, the roof's whole projection lies between the bar's foot plus 8u and the ear tops less 32u.
- **Pillars in ASK.** No pillar's centre line within 120u of the figure's box, 40u of the kettle's box or 28u of the reading field; none within 24u of a frame edge at 16:9. Their feet are below ASK's frame; MAIN shows them grounded. If the far right pillar fails, lengthen the roof's right overhang, not the pillar's inset.

### 3.3 The build, 2,600 ms, and back in 1,500

| Beat | ms | What is drawn |
| --- | --- | --- |
| Ground | 0 to 450 | a cross tick at each foot, the dashed footprint |
| Pillars | 300 to 1,000 | four centre lines from foot to head, far pair first, 70 ms apart |
| Perimeter | 800 to 1,450 | the four beams, round from the near left |
| Lattice | 1,200 to 1,900 | bay frames, then inner rectangles, then stubs, from the near eave back; no move under 160 ms |
| Panes | 1,900 to 2,400 | each pane's tint comes on whole, bay by bay from the near eave; the ring before the centre |
| Hand-over | 2,300 to 2,600 | `jade` construction lines give way to the object's own line; joints appear |

- **Every construction line is a member's own centre line.** No hip, diagonal, dimension line or extension line: the two dimension lines of the present build are deleted. So a frame in which the finished awning clears the panda is clear at every earlier frame.
- A build or removal in flight runs on in any view that shows the awning as an object. `W` holds the weather in ASK as in MAIN (decision D6). The cycle itself still advances in MAIN only.

## 4. The panda

### 4.1 Anatomy, in head heights H (163 mm; about 114 px at 1366 x 768)

| Part | Mark | Order |
| --- | --- | --- |
| Ears | `ear-far`, `ear-near` | Round: no longer than 1.25 times their width, 0.30 H across or more, at ten and two o'clock, 0.12 H of open ground between each and its eye patch. |
| Eye patches | `patch-far`, `patch-near` | Teardrops about 0.30 x 0.22 H, their lower ends turned outward 35 to 40 degrees, 0.10 H or more of ground between them. |
| Muzzle | `nose`, `mouth` | The nose a rounded wedge about 0.16 x 0.10 H; the mouth 0.14 H wide under it, hair lines only. |
| Shoulders | `back`, `arm` | `back` rounds over the far shoulder from behind the far ear; `arm` makes the near shoulder and foreleg. |
| Paws | the ends of `arm` and `haunch` | Each stroke ends in a rounded knot about 0.24 H across with three or four short toe flecks. No new mark. |

Open ground is the drawing: 70% or more of the face's ellipse (1.12 x 1 H) and 55% or more of the figure's hull carry no particle.

### 4.2 Particles only

- Delete the three unseen solids that hide ink: `brushCoversRay` for the ear's core and the arm's core, and the head ellipsoid that cuts the `back` stroke.
- The figure's particles do not hide one another: no depth write among them. Overlapping flecks both show, laid far to near; overlap deepens the ink by day and lifts it by night, capped at the core tone.
- No fill, disc, halo or silhouette tone behind the figure on the wall. The day thinning of the bamboo behind the face stays as a soft clearing; if a 4x crop shows its edge (steeper than 1 code a pixel), widen its ramp.
- A blot's core is short marks with ground between them, not a solid: no patch larger than 0.05 H square is fully covered.
- Every fleck tapers to 1 px or less at both ends; no rectangle at a 4x crop.

### 4.3 Motion inside a stroke

- Each stroke has one direction: a blot's `dir`, a stroke's tangent. Every particle of it moves along that direction on its own short path: amplitude 0.03 to 0.05 H where wet, 0.05 to 0.09 H where dry, period 2.6 to 5.4 s by its own chance. Never more than 0.10 H.
- The mark holds: its half-coverage outline moves 0.04 H or less.
- At 1366 x 768, over any 2 s of a held pose, 60% or more of the particles of each ear, each eye patch and the near shoulder move 2 px or more.
- On a turn, each particle follows its mark with its own lag: a delay of 0 to 180 ms and a settling time of 110 to 260 ms. The vertex stage keeps no state, so the scene feeds it the pose twice, a fast follower and a slow one, and each particle mixes the two by its chance.

### 4.4 Attention

- The head's yaw, pitch and lean are springs with a kept velocity; a new target changes the target only. Toward a question: about 9 rad/s, damping 0.8, one overshoot of 8% at most, settled near 500 ms. Back to rest when the pointer and focus leave: about 5 rad/s, damping 1, near 900 ms.
- The target is a point (section 6, `setAskLook`): the hovered or focused row's middle; with an answer open, the answer block's middle.
- Crossing five rows in 400 ms: one continuous sweep to the last, no stop on the way. Leaving mid-turn: the turn peaks within 80 ms and eases home. In both, no head particle moves more than 0.03 H between two frames at 60 Hz.
- Reduced motion: formed, whole and still; springs cut to their targets.

## 5. ASK as projected light

The mist behind the questions is removed. The questions and answers stand on the screen itself, in a field of light the scene draws on the wall. The DOM words carry no plate, blur or opacity.

### 5.1 The field (u at V16, dry pose; seeds)

| State | Lit quad on the wall (TL, TR, BR, BL) | Text block |
| --- | --- | --- |
| Questions | (316, 184) (904, 172) (880, 716) (292, 728) | x 348 to 852, y 208 to 692 |
| Answer | (268, 180) (904, 168) (880, 856) (244, 868) | x 300 to 868, y 208 to 836 |

- It leans as cast light does (its top 24u right of its foot). Its top and left edges are the nearer, sharper ones (penumbra 6u); its foot and right edge soften to 28u.
- It lies on the wall, so the crate, the player and the lantern's post stand before it and hide it where they overlap. Its right edge stays 28u or more left of the post; the figure's box is never inside it.
- The scene owns its place and gives the stage each state's text rectangle (section 6). In `ASK-R` and at other aspects the stage reads the boxes, never these figures.

### 5.2 Tone

| | Surround (the wall in ASK) | Reading core, flat | Peak, at the top left edge | Words |
| --- | --- | --- | --- | --- |
| Night | as built: the wall at 25% | about `#263E32`, relative luminance 0.040 or less | the wall's MAIN tone, about `#345545` | `letter`, 7:1 or more |
| Day | carried toward `top` | toward `sheet` | `sheet` | `ink`, 12:1 or more |

- Field to surround: 1.4:1 or more in both themes. By night the core cannot go lighter and keep 7:1 under pale words (decision D7).
- Inside the text block grown 16c the tone varies 1.06:1 or less and no shadow enters.

### 5.3 Shadows

Four, and no more. No bird, no lettering, no sepia.

| Shadow | Where | Edge | Against the field |
| --- | --- | --- | --- |
| Near lattice edge: one bay's frame bar and two stubs | the left margin, 70u wide | penumbra 2 to 3u | 1.35:1 or more |
| Far lattice: an inner rectangle's corner | the top margin, 50u deep | 6 to 8u | 1.20 to 1.30:1 |
| Bamboo sprig, middle distance | the top right corner | 8u | about 1.18:1 |
| Bamboo branch, far | beyond it, lower right margin | 22u | about 1.08:1 |

The lattice is section 3.1's bay, drawn from the same numbers. It is the projection's own and stands in clear weather with the awning stowed. Outside the field the wall's bamboo stays as it is in ASK.

### 5.4 The reading

| Step | ms | What happens |
| --- | --- | --- |
| The panda | 0 to 2,160 | As built. The field is dark, the words hidden. |
| The light opens | 2,160 to 2,860 | The field arrives from its top left corner behind a soft front 120u wide, its shadows with it. Each question appears whole once the front has passed its rect. `ask` phase `lit` at 2,860. |
| Attention | 240 | A slot of light 6u wide and one row tall, between two bars of the near lattice shadow, 14u left of the numerals, slides to the hovered or focused row (a spring; it keeps its speed between rows). The panda turns. No word moves or changes tone. |
| Select | 0 to 520, then 900 | The other rows leave in one cut. The question stands as the heading. The quad opens to the answer state; the near lattice strip narrows from 70u to 36u with the left edge; the sprigs draw back to the top right corner. The answer writes in by whole words over 900 ms while the figure's wave climbs. |
| Back | 400 | `BACK TO THE QUESTIONS`, a mono label 44 px tall at the block's foot. Escape steps answer, questions, desk. The field closes to the questions state; focus returns to the row left (decision D5). |

- Any key or click during a step cuts it to its end.
- Focus is the square `jade` ring. Rows stay buttons; the answer is a labelled region; focus moves to its heading on select.
- Touch: a tap selects; the slot of light jumps to the pressed row on pointer down.
- Reduced motion: field, shadows and words stand at once; the slot jumps.
- Under 768 px wide the sheet stays as built.

### 5.5 The longest answer

The longest is "What did Alex do on it?" for a record with a role and eight contributions (two records have eight). Type: answers at `max(14px, 19c)` on 1.5; 16c after the first field, 6c between the fields after it (a list).

Fit ladder at 1366 x 768, both themes; take the first rung that fits and record it:

1. As ruled above.
2. 答 on the heading's line.
3. The answer scrolls inside its block (1c groove, 2c `jade` thumb), the back control outside the scroller. This rung needs the owner's word (decision D8).

## 6. Night rain

Night only; the day's rain and all clear weather are unchanged.

| Layer | In frame | Size | On its ground |
| --- | ---: | --- | --- |
| Far | 44 to 56 | 1u x 60 to 110u | 1.30:1 |
| Mid | 18 to 24 | 1.5u x 90 to 140u | 1.55:1 |
| Near | 3 to 5 | 2u x 140 to 200u | 1.35:1 |
| Catches | 6 at most | the part of a streak inside a lit zone | 2.0 to 2.4:1 |

- 84 streaks at most; the gain is in tone and width, not number. One slant, 7 degrees, as built.
- **Catches.** A streak's stretch within 420 mm of the lit lantern goes toward `glow`; within 160 mm before the canopy's near eave it takes `rain` whole. Only that stretch brightens.
- Rings: 12 alive at most, as built; 1.35:1 by night.
- **Kept clear.** No mid or near streak, ring or splash within 16c of any text rect (as built), and none inside: the signature with its reflections (48c left of O to 400c right, 100c above W to 170c under it), the figure's head box grown 0.3 H, the ASK text block grown 16c. A far streak in the first two is 1.2:1 or less; no streak of any layer enters the third.
- Reduced motion: one held still in the new tones.
- The test is a laptop still: at 1366 x 768, night, MAIN's rain pose, 12 or more streaks 60 px long or more stand 1.5:1 or more on their ground outside every object's box.

## 7. Stage and scene contract (`contract.ts`, additions only)

| Addition | Direction | Meaning |
| --- | --- | --- |
| `anchors().objects.waterlineA`, `waterlineB` | scene to stage | W at x 48c and x 420c, fresh on every frame the lens moves. `waterline` stays. The stage places each name at W's height under it. |
| `setAskField?(state, options?)`; `state`: `'closed' \| 'questions' \| 'answer'`; `options`: `{ active?: AnchorBox \| null; instant?: boolean }` | stage to scene | The field's state, and the hovered or focused row's rect for the slot of light. |
| `anchors().objects.askTextMin/Max`, `askAnswerMin/Max` | scene to stage | The largest level rectangle inside each state's quiet core, clear of the post, the player, the crate and the bar. |
| `ask` event phase `'lit'` | scene to stage | The field stands open; the stage shows the questions by it. |
| `setAskLook?(at: { x: number; y: number } \| null)` | stage to scene | The point the figure attends, CSS px of the canvas; null: rest. `setAskHover` stays and is answered as before when this is absent. |
| `setWeather` and the `weather` event in ASK | both | As in MAIN. `solids` gives `roof-post` and `roof-eave` in ASK. |
| `info().figure`: `occluders` (0), `depthWrite` (false), `open` (the two shares of 4.1) | scene, tests | Proof of 4.2 without a readback. |
| `/v4-scene`: `?figure=0`, `?tint=0`, `?field=q\|a` | harness | The A/B pairs of section 8. |

Removed, not replaced: `uMainWaterJoin`; the `Mist` in ASK and its `--mist-*` properties; `ROOF`'s `hem`, `swag`, `cuts` and `CLOTH` once nothing reads them.

**Lanes.** Scene: `light.ts`, `passes.ts`, `roof.ts`, `weather.ts`, `cloth.ts`, `gourd.ts`, `shots.ts`, `feed-scene.ts`, `inks.ts`, `contract.ts`, the plates. Stage: `landscape-signature.*`, `ask-sheet.tsx`, `ask.css`, `needle-stage.tsx`, `tokens.css`, the unit tests beside them. `tokens.css` and `inks.ts` change in one step.

**Order.** Section 2.2 first (it restores the reference). Then 2.3 to 2.6; then the awning with `ASK-R`; then the panda; then the field, which needs both; then the rain.

## 8. Pass criteria, by the brief's six axes

Each is read from native captures on the local hardware renderer, both themes, at 1920 x 1080 and 1366 x 768 unless said.

**1. Waterline, contacts, seal**
- Night, x 800 and x 910: RGB two rows above and two rows below W equals a fresh R39 capture's within 1 code. From 3 rows to 90u under W the fall is 1 code a row or less. The largest row step within 40u of W is at W.
- `waterlineA` and `waterlineB` differ by 0.5 px or less; each is within 0.5 px of the rendered edge.
- Under each contact foot of 2.5: no blank row between upright and reflected ink at V16; one at most at 1366 x 768.
- Role above the name; C to A within 1 px; seal by 2.4's rule; 12c to the g; nothing upright under W but the g's tail.
- Over 10 s the upright block and the first 12c under W are pixel-identical; lower groups move, 2 px at most; none under reduced motion.
- Holds at 768 x 1024, 1024 x 768, V21 and V32.

**2. Bamboo and water colour**
- Matched R39 and R41 pairs, both themes, V16 and 1366 x 768: bamboo cover of the wall in view within 1.5 points; each culm's x at W within 2 px; the wall-to-bamboo luminance ratio in three probe boxes (x 180 to 420, y 300 to 520; x 1150 to 1500, y 250 to 500; x 1600 to 1880, y 300 to 520) within 0.02; the mirror image under W within 0.03. The glyphs' clearing of 2.6 is the one exception.
- Day, `?tint=0` against the build: zero codes differ on any wall, object or DOM pixel. In the pool, blue less red rises 6 codes or more 3 rows under W and 2 or more at the frame's foot.

**3. Awning**
- Four pillars, each with foot plate, waterline and mirror image in MAIN's rain pose; no wire, bracket, valance or cloth.
- The bay's pattern is countable in MAIN's rain pose at 1366 x 768: five bays, an inner rectangle and four stubs in each.
- 3.2's clearances at every listed width. In rainy ASK, held and at every 100 ms of the build and of the removal, no awning pixel inside the figure's box grown 32u.
- The beats of 3.3 in order on the recording.

**4. Panda**
- `?figure=0` against the build: outside the particles' own pixels nothing differs but the figure's light on the water and the day clearing. `occluders` 0, `depthWrite` false.
- 4.1's two open shares; no covered patch over 0.05 H square.
- 4.3's 2 px test in each ear, each patch and the near shoulder, from a 2 s close recording of a held pose.
- 4.4's two tests from recorded input; reduced motion byte-identical across two captures 2 s apart.
- A fresh reader names the animal from a 1366 x 768 still without being told.

**5. Projected ASK**
- No mist element in ASK. The field of 5.1 and 5.2 in clear weather and in rain; 1.4:1 to the surround.
- Words: 7:1 or more on the worst pixel under every text rect by night, 12:1 by day; 1.06:1 or less variation inside the block.
- The four shadows, each within its edge and contrast band; the near one measurably sharper than the far ones.
- A question and the longest answer transcribed whole from 1366 x 768 in both themes, with the rung taken.
- Keyboard: Tab order, the ring on every control, Enter selects, Escape steps back. Touch selects. Focus returns on back. The panda's box is whole in every state.

**6. Night rain and what is preserved**
- Section 6's laptop test; the counts and tones; zero marks in the three clear zones; clear weather pixel-identical to before in MAIN.
- The R40 tea sequence, the `/summary` nameplate and crate to record to deck pass their R40 checks unchanged.
- Lint, `npx tsc --noEmit`, units and the build with the site URL. The owner-only approval hash is reported apart.

## 9. Owner decisions

| | Decision | This order assumes |
| --- | --- | --- |
| D1 | Day water's light blue is a new hue against "no third hue". The hex is proposed, not his. | `#C4DDEA`, 0.55 at W to 0.20 |
| D2 | The g's tail under the waterline. | Kept upright and whole. The other course, the tail's foot on W, leaves air under every other letter. |
| D3 | The glass lattice replaces the cloth awning of direction 18 (cloth physics, woven lines, red hem). | Replaced, by R41's item 2 |
| D4 | ASK draws back in rain, so the panda stands about 14% smaller there. | Yes. The other course is a roof about 1.7 m high. |
| D5 | An answer replaces the list instead of opening under its row; Escape steps back one level. | Yes |
| D6 | `W` works in ASK and a build finishes there. | Yes |
| D7 | By night the field is a modest light (1.4 to 1.5:1), not a bright panel. | Yes. Brighter needs dark words on a pale ground, which reads as a sheet. |
| D8 | If the longest answer does not fit at 1366 x 768 after rung 2, it scrolls. | Ask before shipping rung 3 |

## 10. Comparisons that wait for the originals

| Picture | What it must settle |
| --- | --- |
| The crop with two red marks | That the two edges are A and B of 2.2. |
| First reference (awning) | The roof's pitch and direction, the panes' tint, the bay's proportions and stub positions, the pillar's section, whether "open" means unglazed cells. |
| Second (ASK placement) | The field's bounds against 5.1, and which side of the lantern's post it stops. |
| Third (light) | The field's shape and lean, the count and softness of shadows against 5.3. |

Until they arrive, sections 3 and 5 are built from his words; a mismatch found later changes seeds, not the contract.

## 11. Handoff

Design lane only: this file is the one path written. No code, test, token, plate, approval or loop file was touched; nothing was committed. Not verified here: the branch against `71d7078`, any render, the Next.js guide (no code was written). This is a design order, not a review and not an approval. Next role: the orchestrator, to put D1 to D8 to the owner and brief the scene lane with section 2.2.
