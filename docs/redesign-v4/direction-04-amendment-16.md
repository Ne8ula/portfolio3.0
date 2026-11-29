# Amendment 16 · The tea view: a breath across the cup

Written by the Fable 5.2 design session (`claude-fable-5-2`) under owner direction 25. November 29, 2026 · Design ruling only: scores, QA and owner approval are outside it. At 1920 × 1080, 1u is 1 px; mm are the scene's. It overtakes the lettering, poses and flight of the R40 reading (`components/feed/scene/tea-reading.ts`) and DESIGN.md §9 and §11's tea lines. The inputs, the three passages, the pour, the DOM transcript and `&tile=0` stand.
[His words](owner-direction-25.md) · [Brief](briefs/r44-tea-design.md) · [Round 17](reviews/32-round-17.md)

## 1. What is wrong, frame by frame

- `EX-tea-V16-dark`: 熊浩辰, name, role and paragraph stacked flush left on one face in YaHei, bold Georgia and Arial; the cone is 870 px wide.
- `EX-tea-V16-light`: the kettle a flat pale mass over a third of the frame; no foot, bead or glaze on the cup.
- `EX-tea-V21-dark`, `-V32-dark`: the added field holds a cut gourd and an orange slab cut by the frame's foot.
- `EX-tea-1366`: body x-height near 12 px; the step row and a `Scroll to sip.` chip stand on the tray.
- `EX-tea-320`: a white cone with a label.
- `EX-materials-200-tea`: a two-tone wall; text lines arc up where the lip arcs down.
- `EX-tea-lip-200`: the rim steps in 2 px stairs; the lip is a flat band.
- `SEQ-tea-open-0600` to `-2000`: leaves rise as a grey dust cloud into the cup's flank; no direction, no front.
- `SEQ-tea-sip-0400`: the words turn to grainy bars where they stand: a dissolve.
- `SEQ-tea-layer-2`: `SKILLS` in serif over a row over 52-character lines; the kettle's underside a black disc over 45% of the frame.
- `SEQ-tea-layer-3`: `NOW` over a paragraph; the row covers the cup's foot; the belly shows facets.
- `SEQ-tea-layer-4`: an empty cone, a zigzag pile, a hint chip.
- `SEQ-tea-close-0000` to `-0800`: two names on screen at 0 ms; a grey smudge at 400; no leaf goes home.
- His model, `E8-contact-V16-dark`: every word on a part of one object, in the site's faces, the room soft behind.

## 2. The picture

**A passage is landings, not a block.** A landing is one whole leaf at rest and the words its flecks wrote beside it: one string, or one sentence of an about paragraph. Sentences are split and lines broken by computation, at spaces only; no fact text is typed into scene code.

- **Three sizes** (rendered at 1920 × 1080). *Name:* cap height 60 to 72u. *Call* (the role, a capability, a sentence of 45 characters or fewer): x-height 20 to 26u, 18 characters a line at most. *Body* (a longer sentence): x-height 15 to 17u, 34 characters a line at most, balanced: the last line holds two words or more and is 45% of the longest or more.
- **Floors.** The smallest x-height of any word: 14 px at 1920 × 1080, 10 px at 1366 × 768. The longest line: 34 characters.
- **Blown, not set.** Each line of a landing starts 28 to 44u downwind (right) of the line above. No two landings share a left edge within 48u; landings stand 40u or more apart. No heading: `SKILLS` and `NOW` are not drawn.
- **Facing.** Every lettered surface is seen 35° or more off its own plane: a rendered "o" is never flatter than 0.57.
- **Hex.** On celadon and on the kettle by day, the theme's `ink`; on slate and on the kettle by night, the theme's `sheet`. The worst pixel in each word's box gives 7:1. The slate is dark stone in both themes, no lighter under words than night's `top`.
- **One pose a passage at every aspect.** The landings are the same in u at 16:9, 21:9 and 32:9, and 0.711 of it at 1366 × 768; all lie in a column 1,500u wide centred on the frame, below 190u, 24u clear of the step row. Wider frames add table, gourd and water. Both themes carry one arrangement.

| Passage | Pose | Landings, in reading order (which is downwind) | Leaves at rest |
|---|---|---|---|
| 壹 CUP | pitch 36 to 42°; the cup left of centre, its lip 600 to 660u wide; the free slate to its right; the kettle behind, soft, 20% of the frame or less | 1 熊浩辰, an upright column on the wall's left, the 渝 seal under it · 2 `Alex Xiong`, one line along the wall's latitude, in its upper half · 3 `Creative Technologist`, call, on the slate at the foot's right · 4 `about[0]`, body, on the slate, receding toward the kettle | one afloat on the tea; one heading 3 and 4 each; six still on the pile |
| 贰 TRAY | pitch 62 to 68° over the free slate; the cup's mouth whole at the left; the kettle's disc 30% of the frame or less | 1 to 4 the capabilities, one line each, each turned differently within ±8°, fanned along the kettle's foot where the wind left them · 5 `about[1]`, first sentence, call · 6 its second sentence, body | one heading each landing; one on the lid; two still on the pile |
| 叁 POT | pitch 12 to 16°; the kettle whole (body, lid, knob, bail, spout) 32u or more inside the frame and the bar, its body 760u wide at most | 1 `about[2]`, first sentence, body, upper left on the belly along its latitude · 2 its second sentence, call, lower right on the belly | one on the lid, one at the spout's root, the rest on the slate |
| ○ DRAIN | the built `pile` pose, the lip 660u at most | none | all nine on their pile |

Every leaf rests 12u or more clear of any glyph.

## 3. The wind

**It is the visitor's breath.** A sip is a blow across hot tea, then the drink. It comes from the lens, low at the frame's lower left, and runs into the picture toward the kettle (+x, −z). `PREVIOUS` and the return are the in-draught: the same path flown back.

**It carries** the travelling leaves, whole (three by 壹, seven by 贰, all nine by 叁), and 4,608 flecks: slivers 2 to 6u long, each lying along its own velocity within 30°, in the leaf's shade tone or the letter hex it leaves or joins. No letter flies. A letter is laid and lifted grain by grain, each grain there or gone.

A sip, 1,500 to 1,900 ms (times for 1,700):

- **0 to 250, the breath:** one ripple crosses the tea from the near lip; the steam leans 20 to 35° downwind.
- **150 to 650, the lift:** one front crosses the standing passage, upwind to downwind. Behind it the grains leave the letters and the leaves rise and roll.
- **300 to 1,300, the flight:** one stream. The lens leaves at 250 to 350 and travels with its head, landing 150 to 250 before the last word. From 500 to 1,100 the tea falls a third and leaves one tide ring on the inner wall.
- **900 to 1,600, the landing:** a front crosses the new passage in reading order. At each landing the leaf touches first (slides 8 to 14u, rocks once), then its words fill outward from it in 180 to 260 ms; landings start 90 to 140 ms apart.
- **1,600 to 1,700:** the last leaf settles; `data-busy` clears; nothing is rendered after.

- **Opening,** 2,600 to 3,200 ms: the pour as built, then the first gust lifts the pile to 壹.
- **`PREVIOUS`,** 1,100 to 1,400 ms: the lift front runs in reverse reading order, the leaves lead back, the kettle nods and the level rises a third.
- **The return and the drain,** 900 to 1,200 ms: the in-draught takes every word and drops the nine leaves on their pile; the fourth step empties the cup in 500 to 700 ms first. MAIN's name appears only when the last word has left.
- **A reversal:** the opposite input in flight turns every fleck and leaf from where it is, on a curve, its speed through zero inside 160 to 240 ms; nothing moves more than 24u between frames; the turned flight lasts the share already flown, 300 ms at least. Any other input lands the change.
- **One gust, not a crossfade:** one front, one stream, whole leaves rolling in it, and no letter pixel between its ground and its hex (§7, items 10 to 12).

## 4. Type

- 熊浩辰: ZCOOL XiaoWei 400, an upright column. 渝: the same face, a `warm` seal 28 to 34u, not a fact.
- `Alex Xiong`: Autarchist 500. Capabilities and call sentences: Autarchist 450. `Creative Technologist` and body sentences: Autarchist 400.
- Interface words (the step row, the bar's label line): IBM Plex Mono 500, capitals, 0.08em, 12c with a 12 px floor; the row's numerals ZCOOL XiaoWei 400 at 28c.

No other face, no synthesized bold, no case change to a fact. The canvases are drawn only after `document.fonts.load` resolves for each face and weight. Mono capitals at 0.08em is the one label style; nothing in the canvas uses it.

## 5. The objects

**"More detailed" means a frame at 200% shows each of these.**

- **The cup.** A bowl-form tasting cup, not a cone: one continuous curve of 24 stations or more, 128 segments. Its lip (r 46.5 mm at 56.19 mm) and 2.2 mm wall stand, so the pour's numbers stand; the tea's disc follows the new wall. *Rim:* a rounded bead where the glaze thins to a pale line 1 to 2u wide. *Foot:* a turned ring r 22 to 24 mm, 4.5 mm high, its lowest 1.5 mm unglazed in `row`, an undercut shadow above it, a contact shade on the slate. *Glaze:* celadon between the tokens `tea.ts` names, pooled a quarter toward `jadeDeep` in a band 3 to 5 mm above the ring and in the well; one hard point of `sheet`, the only one. *Inside:* one tide ring per sip taken. *Mark:* the 渝 seal, 7 mm, fired on the wall. MAIN's cup is the same form.
- **The leaves.** Rolled dry leaves 10 to 14 mm long: a smooth lance outline (no corner but tip and stem), one midrib, a twist of 40 to 120°, three tones at most from `jadeDeep`, `row` and `top` with an `ink` rib. No olive or brown: those are outside the palette. A leaf's shadow is the ground's own darker tone, joined to the leaf.
- **The kettle.** A smooth profile of 24 stations or more, a tapered curved spout, a lid seam, two lugs under the bail; its pebble within 1.06:1 under words.
- **Tones.** No hex literal in `tea-reading.ts`: every fill grades between two `inks.ts` tokens.

## 6. Reduced motion, no WebGL, the plain sheet

Reduced motion: one cut to each settled arrangement (leaves landed, words whole, level and tide rings set); no fleck is ever drawn. No WebGL: as now. `/about` keeps its layout: a sheet is where a heading over text is right. Every `public/v4/plate-*.png` is re-made from the new cup, kettle and leaves.

## 7. Acceptance

New captures: `EX-tea-L{1,2,3,4}-{V16,V21,V32}-{dark,light}`, `EX-tea-1366-L{1,2,3}`, `EX-tea-type-200` (each passage's smallest words at 200%), and `SEQ-tea-sip`, `SEQ-tea-prev`, `SEQ-tea-turn` every 100 ms. New on the handle: `tea().landings`, per landing its fact key, lines, box and x-height in CSS px.

1. `tea-reading.ts` contains no `Georgia`, `Arial`, `YaHei`, `SKILLS`, `NOW` or hex literal; `document.fonts.check` is true for Autarchist 400, 450, 500 and XiaoWei before `data-ready`.
2. Per fact key, the landings' lines joined by spaces equal the text of the DOM node with that `data-fact`.
3. Smallest x-height 14 px in `EX-tea-L1` to `L3-V16`, 10 px in `EX-tea-1366-L1` to `L3`; no line over 34 characters, no call line over 18 (handle; `EX-tea-type-200`).
4. Landings number 4, 6 and 2; left edges 48u apart, boxes 40u apart, each later line 28 to 44u right of the one above (handle).
5. No "o" flatter than 0.57 (`EX-tea-type-200`).
6. 7:1 at the worst pixel of every word box, both themes (`EX-tea-L*`).
7. Boxes in u agree within 2u across V16, V21, V32 and, scaled, 1366; all inside the 1,500u column, 24u clear of the row; no object, backdrop or plate edge ends inside a frame.
8. §2's shares of lip and kettle hold (`EX-tea-L1` to `L3`).
9. `SEQ-tea-sip`: the flecks' centroid moves right in every frame pair; `SEQ-tea-prev`: left.
10. In every flight frame the leaving passage's standing words lie on one side of its bared ones; arriving words complete in reading order; each leaf lands before its words.
11. In every frame, pixels inside a word box are ground or letter hex within 8/255, a 1 px edge apart.
12. At 30, 50 and 70% of a flight: one fleck body 2.5:1 or longer; three whole leaves airborne.
13. `SEQ-tea-turn`: no jump over 24u between frames; no cut.
14. No frame is rendered from 300 ms after `data-busy` clears, at each step.
15. `SEQ-tea-open-reduced-0000` equals `EX-tea-L1-V16-dark` within 2/255.
16. `EX-tea-lip-200`, `EX-materials-200-tea`: no rim step over 1 px; bead line, foot ring, undercut, contact shade, pooled band, one hard point, seal; tide rings equal sips.
17. Leaves at 200%: no corner but tip and stem; three tones; no detached shadow.
18. `info().tea.pour.wall` above 0; MAIN's cup and the plates show the new form; plate edges within 2/255.
19. No `.tea-reading-hint`; no `[data-tea-previous]` at 壹; the row's words compute to Plex Mono 500, capitals, 0.08em.
20. The tea shader links in both themes; the print fragment and the water are untouched.

## 8. Order

Two lanes: the scene first, the row and the captures beside it.

**Scene lane**

1. Faces, hexes, headings out; fonts awaited. "I agree the fonts off"
2. Landings, sizes, stagger, the four poses, `tea().landings`. "the text placement feels super normal with a header and normal text below, it should be more creative"
3. The gust: fronts, grains, one stream, leaves that land, the in-draught, the turn. "like a blow of wind bringing the tea leaves to different places"; "even the animation, transitions"
4. The cup, then MAIN's cup and the pour check. "This means make the cup more detailed as well."
5. Leaves and kettle. "make it look better and polished like the gourd cartridge flow"
6. Plates re-made; both themes linked. "fix the tea view first"

**Stage lane**

1. The step row: its two hint lines go (idle cues that tell the visitor what to do, H11); `↑ PREVIOUS` is absent at 壹, not struck through; `BACK TO THE DESK` in capitals; every word in the label style; the row clears the landings. The numerals, `SIP ↓` and `READ AS A SHEET` stay as the flow's inputs. "I agree the fonts off"
2. The captures and measures of §7. "even the animation, transitions"
3. The transcript's parity check (item 2). "fix the tea view first"

## 9. Open choice

The cup's wall, behind `?cup=a|b`, default `a`. His direction 18 offers both; direction 25 names only leaves.

- **A.** Plain celadon as §5.
- **B.** A, with one ring of 12 to 16 brushed leaf strokes under the lip in `jadeDeep`. On opening the ring breaks into flecks that write the wall's two landings ("the porcelain pattern restructures itself molecule-ly/particle-ly, into the information") and returns on the drain.
