# Redesign v4 — direction 03: Needle Drop, the build spec

2026-11-21 · design lead · for the scene and stage engineers and the reviewer. This file is the single build spec for the whole site. It replaces `direction-02.md` and both amendments; `owner-direction-final.md` outranks it and `rubric.md` (revision 2.3) scores it. Nothing in it has been checked against a render: numbers are starting values "to be fitted", and the last list of §14 names every unchecked point.

Units: mm in the scene (X right, Y up, Z to the front; P = platter centre, R = record radius 151). On screen, u = min(vh/1080, vw/1500) CSS px. V16, V21, V32 as the rubric. There is no "block" any more (§13, ruling 1): every screen measure is from a viewport edge or from a scene anchor. Tokens are named as §2. "Lum" is relative luminance.

## 1. Idea and idiom

**The idea (nine words):** a turntable in a jade tea room at night.

**The idiom (one sentence, H8):** every piece of interface is a marking that belongs to a record, its sleeve or the player (side and track numbers, band lists, label rings, run-out engravings, liner notes), drawn in ink-painting tones with one red seal, in a Chongqing tea room whose wall, rain and lantern are the only weather and light, and the language model is one more record on the desk.

Every chrome device and its source. A device with no row here is not built.

| Device | Where | Source |
|---|---|---|
| Top line as a record label's side A (`A1`–`A4` marks, fused 联系 and 问) | every page | records |
| Records index 唱片 `RECORDS` 壹–玖 | every page | records; Chongqing (the numerals) |
| Band list 壹–伍, the band in play enlarged in place | DECK, tracks, liner notes | the player (bands of a disc) |
| Stylus leader: one jade line from the stylus tip to the row it plays | DECK, tracks | the player |
| Place rail `DESK · CRATE · DECK · TRACK` and the way back | every non-home state | the player (the road a record takes) |
| Now-playing line, title and author in turn | record on deck, liner notes | records (the label) |
| Name block: 熊浩辰 behind silk over `ALEX XIONG`, one jade rule | MAIN, about, summary | ink painting; Chongqing |
| 渝 seal, `warm` | beside a record's title | ink painting (the seal) |
| Key legend and weather tag 晴 / 雨 | foot of the frame | the player (legends on the plinth); Chongqing (rain) |
| Theme control `NIGHT · DAY` and the lantern's tassel | top line; scene | Chongqing (the lantern) |
| Liner-notes sheet: cover, disc drawn half out as the section index | `/projects/<slug>` | records (sleeve back) |
| Crate laid flat | `/projects`, summary | records |
| Insert card | contact | records (the card in a sleeve) |
| Jade single 问, answers under 答, `PRESSED` / `IMPROVISED` labels | Ask | the language model; records |
| Lead-in ring | loading | records (the lead-in groove) |
| Scroll thumb as a square stylus on a `rule` groove; focus as a square jade outline | DOM pages | the player |

**Never on screen, in any capture:** a printing desk, hanging sheet, print bridge, pin-feed paper, sprocket holes, perforations, tear lines, punch-card furniture, a line screen or halftone dot. Also none of the standard kit: no glass panel, rounded corner, pill, drop shadow, corner bracket, terminal boot text, square-bracket legend (contra's device) or solid label chip (collectui's). The old `components/print/` sheet edge (`.sheet-edge`, `FormPerf`, `Bail`, `Stub`) is not reused.

## 2. Scene and palette

**Objects.** As built in round 4c unless said; sizes in `desk.ts`, `deck.ts`, `crate.ts`.

| Object | Arrangement | Change from 4c |
|---|---|---|
| Tea table | spine, lacquer slab, two brackets, foot with contact shadow, crate shelf on hangers | none |
| Deck | centre of the slab, nothing within 60 mm | none |
| Crate | on the shelf, nine sleeves: six records, three blanks 柒 捌 玖 | sleeves toned down (below) |
| Lantern | on its mast over the deck; tassel is the theme control | body `warm`; smaller in frame than the platter (below) |
| Tea tray, pot, cup, three steam strokes | front right of the slab | none |
| Jade single | new: a 7-inch disc (r 89), label 问, upright in a low ink cradle on the slab between deck and tray, facing the camera | §4, §10 |
| Glass wall, ribbed panel | wall to wall, past every frame edge it meets; base line the only horizon | retoned and denser (below); no words on it |
| Awning | in rain only | §5 |

The floor is the `bed` token, not a plane; the desk is freestanding and grounded by its foot, contact shadow and the lantern's wash.

**Tokens.** One set of names for the shader ink table, the cover painter and CSS (`--nd-<name>`); the same hex in all three, per theme. Dark and light values are today's `inks.ts` except the three marked new.

| Token | Job | Dark | Light |
|---|---|---|---|
| `bed` | field, floor, page ground | `#0A1310` | `#EAE5D6` |
| `ink` | object bodies, line | `#040807` | `#13251E` |
| `letter` (new name) | all lettering | `#CFCBB8` | `#13251E` |
| `sheet` | paper: sleeves, label, steam, cup, insert card | `#CFCBB8` | `#FAF7EE` |
| `row` | sleeves in shade, quiet rows, steps ahead on the place rail | `#435A4D` | `#DDE5D9` |
| `rule` | hairlines, scroll groove | `#1B2A24` | `#9DB6A5` |
| `top`, `topShade` | slab, plinth, awning cloth; their shade | `#2F4439`, `#1B2A24` | `#C3D6C7`, `#9DB6A5` |
| `jade` | "this one, now" (below) | `#58D9A0` | `#0E9F6E` |
| `jadeDeep` | wall flank, jade in shade, the single at rest | `#0F7F5A` | `#0A6B4B` |
| `glass` (new) | the wall's lit core and mid | start `#679E84` | start `#D5E6D6` |
| `warm` | the accent | `#BE2A1F` | `#BE2A1F` |
| `glow` (new name for `LANTERN_LIT`) | the lantern's light, in the glaze and the floor wash only | `#F0622E` | not drawn |
| `rain` | rain glyphs, landings, drips | `#C3F1DD` | `#085E41` |

Hues: jade family, red, and neutrals. `glow` is the red's light: it never fills an object, a letter or a DOM element (test: zero `glow` pixels in the DOM layer; in the scene only inside the glaze mask and the wash).

**Jade's job (H7).** Jade means "this one, now", and only that: the disc on the platter, the band under the stylus, the stylus leader, the current numeral and the current place, the one rule under the level-1 line of a view, hover and focus. Each page and theme has at least these: MAIN, the platter's disc, the name's rule, the current top-line mark; liner notes, the title's rule, the band in view on the drawn disc, the scroll thumb; summary, the name's rule, the disc in the still, the current-section mark. The wall no longer uses `jade`: it uses `glass` and `jadeDeep`, so jade is not spent on background.

**Accent.** `warm` `#BE2A1F`: 渝 seal, now-playing dot, the lantern's body, cap and tassel, the stylus head, the label's centre ring, the awning's piping, and the thin second outline on desk, deck, crate and kettle. Nowhere else; never text other than 渝.

**Lantern and glow (H3).** Body flat `warm`, not emissive. Its light is the glaze: a two-step flat halo in `glow` from the blurred silhouette mask, ending within half the shade's shorter side, plus the floor wash under the desk. Dark theme only. L2 target 1.6:1 or less on the slab top in both themes (cap 2:1), and no slab region clipped.

**Who is brightest.** In every shot and theme the lit disc on the platter is the largest lit object and the highest-lum area over 1% of the frame. Rules that make it so:
- `glass` core lum is 0.55 × the disc's or less; core plus mid cover 24% of the frame or less in MAIN. There is no floor on lit glass (§13, ruling 3).
- The lantern's shade and halo together cover less frame area than the disc in MAIN, CRATE and their rain poses. Fit by pose first, then by shade size (start r 64, was 80).
- Sleeves in the crate print their paper in `row`, not `sheet`: the crate box's median lum is at or under the disc's. Only the one raised sleeve in CRATE prints in `sheet`.

**The wall, toward reference 2.** Less saturated: `glass` holds HSL saturation at 30% or less (today's wall is `jade`, about 63%). Denser and softer: 22 to 30 leaf sprigs in the frame at V16 in three depth layers (edge blur 2u, 8u, 22u; 0.55, 0.70, 0.85 × the local wall), sprigs small (60 to 140 mm), drawn from at least six shapes, none repeated within 600 mm unless mirrored or turned 20° or more; two or three thin stalks in the far layer. Leaves are never lighter than the wall. Sway ±6 mm at 4 steps/s, ±14 mm at 6 in rain. The ribbed panel keeps 24 ribs or fewer in MAIN, each a brush line.

**Ink treatment (axis 6: Chinese ink painting, not halftone).** The old selective line screen is off everywhere. The look is five things:
1. **Brush line.** Weight 1.0 to 3.2 px, swelling and tapering over 200u or more, to nothing at free ends; one dry break (a gap of 6 to 20u with two or three hair strokes) per 600u of long line. No wobble.
2. **Flat wash with a tide line.** Each tone is flat; where a wash ends on open ground its edge carries a line one step darker, 2u wide, as wet ink dries.
3. **Boneless leaves.** Bamboo is tone without outline.
4. **Empty field.** In MAIN at least 35% of the frame is `bed` or unbroken flank.
5. **Seal and tooth.** One red seal; a paper tooth of 2% lum or less, static, in both themes.

Test: no 100u × 100u region holds eight or more parallel lines of equal pitch and equal weight (the ribs pass by varying 30% or more in weight), and no dot lattice exists anywhere.

## 3. Shots

One shot per state, recorded in `scene/shots.ts` as C, T, up and FOV in mm with the measured boxes. I give intent and tests; the scene engineer fits every pose against a render. Under the owner's reframing licence any pose may move if it looks better and still passes its tests. Text zones are measured from the viewport's left edge (L+) or right edge (R−); the top band (y 0 to 100u) and foot band (y 1000u to 1080u) belong to chrome in every shot and hold no hardware.

| Shot · state | Subject and framing intent | Text zone | Tests at V16 |
|---|---|---|---|
| MAIN · `/` | The whole desk, three-quarter from the front left, 20° to 26° down; the deck is the centre of the picture, the wall runs behind | name block: L+48 to L+600, y 150 to 480, on the flank | deck box 30 to 33% of frame width, centre at 48 to 58% x; platter minor ÷ major 0.36 or more; whole desk and contact shadow in frame; the jade single wholly visible, not overlapped by pot or deck; core inside x 660 to 1320 |
| MAIN-R · rain | MAIN pulled back until the whole awning shows | as MAIN | §5 |
| CRATE · `?view=crate` | The crate near and frontal, the raised sleeve the largest thing; the deck behind at the right, the lantern small or cut out of frame by the pose | L+48 to L+860, y 110 to 970 | raised cover 440u or more; the disc on the platter still in frame; lantern rule of §2 |
| CRATE-R · rain | CRATE pulled back; the awning's edge clears the title | as CRATE | §5 |
| DECK · `?record=` | The lantern's view: straight down on the deck. Lantern and mast are not drawn; their glow stays | L+48 to L+640, y 110 to 970, on slab and floor | disc 650 ± 10u (was 572u); plinth, arm and counterweight whole, inside y 40 to 1040; parked arm points toward the text; no other object partly in frame |
| T1 壹 GROOVE | The stylus in the groove, close and low: headshell and cantilever sharp in the right foreground, the label an ellipse beyond, the far rim cutting the wall | L+48 to L+700, y 110 to 930, on the flank | headshell whole, 300u or wider, left edge right of 55% x, clear of the foot band; record spans 50% of frame width or more; no deck part in the zone |
| T2 贰 GLASS | The wall and its bamboo, the arm an ink silhouette on the right edge of the lit core | L+48 to L+700, on the flank | core 35% of the frame or more, all right of the zone; arm silhouette whole from pivot to stylus |
| T3 叁 OVERHEAD | A quarter of the disc from above, band arcs wide, the stylus on band 叁 | L+48 to L+780 | P in the lower right; arcs 64u or wider; stylus in frame; the record leaves the frame by 40u or more |
| T4 肆 LANTERN | From the platter's height looking up past the record's rim to the lantern | L+48 to L+700 | shade 300u or taller in the right third, whole, with its halo; its warm rim line on the record |
| T5 伍 TEA | Pot, cup and steam in the right foreground, the disc beyond | L+48 to L+700 | pot and cup whole; three steam strokes in frame; disc ellipse visible |
| ASK · `?ask` | DECK's pose; the jade single on the spindle | as DECK | single 380 ± 10u; any record under it visible round it |

**Tests for every shot,** lettering hidden: 97% or more of the text zone lies within ±0.04 lum of its median and no object box enters it; fixed by moving the camera, never by painting over the scene. With lettering: body text 7:1, labels 4.5:1. The disc rule of §2 holds (T2 and T5, where the disc is small or absent, are exempt and say so in the manifest).

**T1 as a stronger shot.** Round 4c's T1 was a wall with a cropped cartridge at its foot. Now the cartridge is the subject: seen at the stylus's own height, a third of the frame, the groove running under it; the leader starts at its tip in plain view. The legend sits in the foot band, which the headshell must clear.

**Whole or absent.** In MAIN, CRATE and DECK (the shots H2 is judged on) every object is wholly in frame or wholly out. The slab, floor and wall are grounds and may run out of frame. Track shots are close-ups and may crop the record and the plinth, by 40u or more past the edge, never an object's working part (stylus, label, shade, pot).

**21:9 and 32:9 (H2).** The pose is equal in mm at every viewport, so the desk is the same size in px at equal height and the wider frame adds wall, flank and floor only. The wall and its leaves run to both frame edges at V32; the floor wash ends inside the frame at every width. Chrome and text zones pin to the viewport's edges with V16's margins (48u sides, 40u top and bottom). No text, object or chrome is cut by the frame; nothing stretches. If at V32 the gap from a text zone to its subject exceeds 900u in DECK, ASK or a track shot, the engineer may shift the picture with a lens offset (`setViewOffset`: no change of size or perspective) and records it.

**Under 1500u wide, to 768 px.** The same poses; the text zone narrows to 420u at least and the picture shifts right by a lens offset so the zone test holds. Tested at 1024 × 768: deck wholly in view in MAIN and DECK, no text clipped.

## 4. Changes and their devices

Each change has its own device, made by a named object of this desk and readable in one still of its middle frame. None is shared; there is no iris, wash, fade or wipe, and no ring or square-speck vocabulary outside the rows that name it. The camera travels in mm on `easeOut`; marks are flat token colour, no alpha, nothing under 6u, 256 live at most, stepping at 24/s, gone within 700 ms of `busy` ending.

**Common rules.** *Skip:* a key or click during a change cuts it to its end state at once; the input is then handled in that state and plays its own change in full; pointer movement never skips. *Reduced motion:* every row is one cut, no marks; the frame after the cut equals the frame 1 s later. *Lettering:* the display line lands before `busy` ends; body lines follow outside it, a line per 30 ms step.

| Change · input | Object | What moves, and the marks | Time |
|---|---|---|---|
| First paint, loading (E1) | the record's lead-in groove | Server HTML paints `bed`, the name block, the top line and one flat SVG disc where MAIN's platter will stand (same ellipse, from `shots.ts` constants). A jade ring on its rim is cut clockwise by load progress; at ready the ring is whole and the label reads the name. Mono line under it: `LEAD-IN`, then `READY`. No spinner, bar or percentage | as loading takes |
| Arrive (E2) · none | the lantern | Start: dark room, the SVG disc, the unlit lantern. The tassel drops once and swings three damped swings; the lantern lights (halo in two steps). Its light reaches the objects nearest first and each is brushed in: outline strokes draw along their length in 4 steps, then washes fill flat: deck 0.3 s, single and tea set 0.6, crate 0.9, wall core 1.1 (leaves with it), flanks 1.4. The platter starts turning as the deck lands; steam rises last. Marks: the drawing strokes themselves and the swinging tassel; no confetti. Name 0.5 s, 熊浩辰 0.9, role 1.2, cue 1.6 | 2.0 s |
| Crate open · click the crate, Enter | the sleeves | Riffle: sleeves tip forward one per step, each throwing two echoes of its outline; the camera travels to CRATE behind the front sleeve. 40 paper flecks off the sleeve tops | 0.4 s |
| Browse · hover, ↑ ↓, wheel | one sleeve | It lifts; its two neighbours lean away 6°, 2 steps; numeral and title cut | 0.12 s, not `busy` |
| Choose · click, Enter, 1–6 | the disc | It slides from its sleeve and flies to the platter, the camera behind it to DECK; 7 jade echoes of its outline | 0.7 s with the next row |
| Record to the deck | the platter | The disc lands, one jade ring runs from the rim to 1.6 R, the platter spins up over one turn, 渝 stamps beside the title with 10 specks | inside Choose |
| Arm as cursor · pointer radius, ↑ ↓, 1–5 | the tonearm | The arm, raised 6 mm, swings in 3 steps to the band; its hard shadow moves on the record; the band lights `jade` all round; the stylus leader (1.5u jade, from `anchors().objects.stylus`) swings with it to that band's row, which enlarges in place. In a still: one lit ring, one line from the stylus to one large row | 0.12 s, never `busy` |
| Needle drop · click, Enter | the stylus | It dips 100 ms; the camera falls with it to the track's pose; nine groove rings run out from P past the rim; 96 specks fan from the tip | 0.4 s; body by 0.8 s |
| Track to track · ← → | the stylus and the land between bands | Skip: the arm lifts 8 mm (2 steps) while the record keeps turning, crosses the land and sets down. The stylus leaves one skid: a paper arc, 4u tapering, about 120° round the disc from the old band to the new; 16 dust specks fly off along the tangent. The camera travels to the new pose; the list re-sets. No rings | 0.4 s |
| Open the notes · `F`, `LINER NOTES` | the record's sleeve | It rises from the crate, comes to the camera turning over in 4 steps; its back, a `sheet` plane, fills the text side and becomes the page (§8); the cover stays in view throughout. Pushes `/projects/<slug>` | 0.5 s |
| Back, track to DECK · Esc | the arm | Lifts and parks; the camera rises; the band stays lit; no rings | 0.3 s |
| Back, notes to DECK | the sleeve | Turns back over and drops into the crate | 0.4 s |
| Back, DECK to CRATE | the disc | Flies home into its raised sleeve, 3 echoes | 0.5 s |
| Back, CRATE to MAIN | the sleeves | Riffle in reverse, last-picked sleeve left 20 mm proud | 0.3 s |
| Ask open · `Q`, the single, `ASK` | the jade single | It lifts from its cradle and flies to the spindle. Being clear jade under the lantern it throws a jade light patch on the slab, which travels under it and settles as a ring round the platter; what lies under the single shows through, tinted. The leaves stop swaying and the lantern drops one halo step: the room listens. 问 on its label is brushed stroke by stroke (6 strokes) as it lands | 0.6 s |
| Ask answer · drop on a question band | the stylus on the single | The stylus plays the band inward; the answer sets under 答 a line per step, in time with it; the leaves sway at 8 steps/s while it writes and still when done (§10) | pressed 0.4 s; improvised as it streams |
| Ask close · Esc | the single | Flies back to its cradle; leaves and lantern resume | 0.4 s |
| Theme · tassel, `NIGHT · DAY`, `T` | the lantern | The tassel is pulled (dips 30 mm, springs back); the lantern goes out or lights; tokens re-tone in 4 steps of 60 ms, wall first, then objects, then lettering: day comes through the glass | 0.24 s |
| Weather | the awning | §5 | 4.8 s |

**The jade single.** A 7-inch disc of clear jade glass, label 问 in `letter`. At rest it stands in its cradle in `jadeDeep` with one `jade` rim line, unlit, so it does not rival the platter. Hover or focus: jade outline and the pointer tag `问 ASK · Q`. Opened, it lies on the spindle, over a record if one is on (it then answers on that project) or on the bare platter (it answers on Alex). Its bands are the ready questions of that scope, outermost first, then one blank band for a typed question (§10). It is the only object besides the disc on the platter that may print in lit `jade`, and only in ASK.

## 5. Weather

Rain only. Fog is deleted: its shader step, `?fog`, `Anchors.fog`, the fog-over-name treatment and 雾. Weather is drawn in the scene on one clock, behind the lettering.

**Cycle.** Automatic; the clock starts when Arrive ends and stops while `busy`.

| State | Lasts | What happens |
|---|---|---|
| CLEAR | 40 s (the first, 20 s) | nothing |
| RAIN COMING | 6 s | leaf sway rises; the awning arrives (0.4 to 5.2 s); the camera pulls back during its wireframe phase; first streams at 4.4, 5.0 and 5.6 s |
| RAIN | 30 s | full rain |
| CLEARING | 6 s | streams stop, landings finish; from 2 s the awning leaves in 3.2 s and the camera returns |

**Hold.** One control: `W` or the weather tag (§6) holds the present state and releases it. `?weather=auto|clear|rain` on the harness; a named state starts held.

**Glyph rain.** The only treatment; `?rain=2` (wedges) is deleted. A stream is 6 to 14 ASCII cells in the mono face, in `rain`, leaning 16°, falling one cell a step at 12 steps/s. Cell pitch 24u and glyph height 22u or more (was 16u), so a reader sees characters, not dashes. Head `|`, then `!`, `/`, `;`, `:`, `'`, `.`, thinning by glyph, never by opacity. Punctuation only: no letter or digit, so no stream can read as a word or a fact. 36 streams at V16 and 56 at V21 or V32 (twice round 4c), spread over the whole frame in every shot: floor, wall, both flanks, the empty parts of text zones. One stream in eight, one at a time, is led by an upright 雨 at 40u in the Chinese face.

**Landings.** Each stream ends at a real surface in perspective: the floor, or the awning. Floor landing, 4 steps: `.`, `( )`, `(   )`, gone; 14 live at most; they may not stack within 60u of each other (round 3's scribbles). Awning landing: `.` then `'`; drips `'`, `:`, `.` fall from the valance's points.

**Keep-out: the letters only.** No rain cell, landing or drip within 8u of a line box of live text. The stage passes one rect per text line (not per zone) through `setKeepOut` on layout and on every lettering change, so rain runs between lines wherever the leading leaves a cell's width. Nothing else is kept dry by rule: rain crosses the top band's gaps, the legend's gaps and the field. Physically dry: everything under the awning.

**Awning.** One layer of flat cloth canopy on four thin posts outside the table's corners: an umbrella over a tea table, in the desk's own tones. Detail, more than round 4c's slab:
- cloth in `top`, the underside `topShade`, sagging slightly between ribs (two flat facets per bay);
- seven ribs showing through the cloth as brush lines, and a ridge pole;
- a valance 60 mm deep on all four sides, cut in shallow points, with one `warm` piping line along its foot;
- tie cords at the four post heads; posts in `ink` with a `jadeDeep` edge line.
The top plane takes no glaze, no wall reflection and no tide line: round 4c's pale smudges came from one of these, and the test is that the cloth's top holds two tones only (`top` and the rib line).

**Arrival, 4.8 s at 12 steps/s,** and the reverse in 3.2 s:
1. *Blueprint, 1.6 s.* 1u `letter` dashes (6 on, 4 off): the plan on the floor, a cross at each post foot, two centre lines, four risers, the eave outline at height, rib ticks.
2. *Wireframe, 1.4 s.* 1.5u `jade`, hidden edges showing: posts rise, far pair first; edges draw from the corners; ribs from the ridge out. Dashes under an edge turn solid; the rest erase.
3. *Object, 1.8 s.* The cloth fills bay by bay, far to near; hidden edges go as each fills; the valance drops last and its piping takes `warm`.
A shot change or `W` in the middle cuts to the end pose it was heading for; nothing half-built is held.

**The pull-back.** In MAIN and CRATE the camera travels to MAIN-R and CRATE-R during the wireframe phase. Tests for those poses: the whole awning, posts and feet in frame with 40u to spare; no awning pixel, cloth included, inside the name block's or the record title's rects let out 16u; no awning solid inside the top band's rects let out 16u; the deck box still 22% of frame width or more; the disc rule of §2 holds. The lettering does not move: its rects are equal to the pixel in CLEAR and RAIN.

**Other shots.** DECK, ASK and the track shots keep their pose and draw no awning object; the table is dry inside the awning's footprint and rain falls everywhere outside it (floor in the overhead shots, beyond the slab's edge and before the wall in the low ones). Every shot shows rain within 2 s of RAIN starting.

**Reduced motion.** No cycle; CLEAR. `W` steps CLEAR and RAIN, each one cut to a still: 20 fixed streams, 8 fixed landings, the finished awning, the rain pose. The tag reads `W STEPS`.

**Budget.** RAIN adds 2.0 ms or less to the mean frame time at V16; one glyph atlas; 4 draw calls at most; no full-size target.

## 6. Lettering and chrome

All lettering is selectable DOM above the canvas, in `letter` unless said. It arrives, then rests still. Navigation hangs on the outer edge (L+48); content on the inner edge (L+120).

**Faces: three families, no more, on every route and in every texture.**

| Role | Family | Cut |
|---|---|---|
| English, all sizes | Autarchist (`autarchist-vf`, kit `https://use.typekit.net/yoe5igz.css`) | 500: level-1 lines (name, record title, track name in a track, page titles). 450: the band in play, section heads. 400: top-line words, other bands, small headers, body. Capitals for headings, sentence case for body. Never above 700; the cover painter's lettering moves to it at 700 |
| Chinese | ZCOOL XiaoWei 400 | every size |
| Labels and rain | IBM Plex Mono 500, capitals, tracking 0.08em | 12 to 14u, 11 px or more |

Two scales, clearly apart: display (cap 44u or more) and label (12 to 14u). Body 24u on 36u, 16 px or more.

**Header b (MAIN, about, summary).** 熊浩辰 in one row, 168u, from L+120; `ALEX XIONG` cap 64u at 500, its cap tops overlapping the characters' feet by 20u; one 4u `jade` rule under it; `PROFILE.targetRole` at 24u, 44u below. It covers neither the table nor the lit core, and its rects are equal in every weather and at every width.

**Silk.** For Chinese at 96u or more: soft patches, not a band. Each glyph box is split 3 × 3; a fixed, designed mask softens three cells or fewer per glyph, none more than half, never two adjoining in a row, and never 熊's bottom row (its four dots stay four separate marks). A soft cell shows an unselectable copy blurred 0.06 em in a flat mix of 55% `letter` and 45% ground; a 1u `jade` hairline follows one edge of one patch per glyph. Two treated groups on screen at most.

**The top line: a label's side A, not a row of links.** In the top band of every page, identical on every route.

- *Left, from L+48:* four destinations set as side marks and words: `A1 PROJECTS`, `A2 ABOUT`, `A3 CONTACT`, `A4 ASK`. The word is Autarchist 400 capitals, cap 34u, baseline y 62u. The mark is mono 12u in the notch above the word's first letter. Behind `CONTACT` stands 联系 and behind `ASK` stands 问, 82u (2.4 × the cap), in `row`, their feet 16u under the baseline and their left edge inside the word's first letter: large quiet characters with the crisp word across them, as in references d03-4 and d03-6. Words 40u apart.
- *Right, ending R−48:* the theme control `NIGHT · DAY` (mono, the present theme in `jade`); left of it the records index: 唱片 at 34u with `RECORDS` in mono in its notch, then 壹 to 玖 at 34u on a 44u pitch. The numeral of the record in hand (hovered, raised, or on the deck) stands 82u in `jade`, its neighbours shifting aside; hovering a numeral shows that record's `title` in mono under it. At rest with no record in hand all nine are 34u and no title shows.
- *Current place:* the item for the present route turns its large character, or its side mark where it has none, to `jade`.
- *Fit:* tallest glyph 82u, smallest 12u; filled glyph pixels 2.5% of the frame or less; no rect over the wall's core; every target 44 × 44 CSS px or more. Under 1500u of width: cap 24u, characters 58u, numerals 24u on a 44 px pitch. Nothing is cut by the frame.

**Place rail and way back.** One mono row at L+48, y 124u, on every page. The way back first, named for where it leads, then the rail: `← BACK TO THE CRATE · ESC` `DESK · CRATE · DECK · TRACK`. The present step is `jade`, steps behind `letter`, steps ahead `row`. On MAIN the rail stands alone with `DESK` in jade. Off the vinyl road it reads `DESK · PROJECTS`, `DESK · ABOUT`, `DESK · SUMMARY`; on liner notes the last step is `NOTES`. Returns: `BACK TO THE DESK`, `BACK TO THE CRATE`, `BACK TO THE DECK`, `BACK TO THE RECORD` (from Ask over a record), `CLOSE · ESC` on the insert card.

**The record column (B8), DECK.** Top to bottom in the text zone, sharing no row:
1. Title, Autarchist 500, cap 64u, one line: the cap steps down 4u at a time to 44u until it fits (the three long titles); 渝 seal 56u after it; the view's one `jade` rule under it.
2. Meta, mono: `category · status · date`, the catalogue values, no brackets.
3. `tagline`, body.
4. `LINER NOTES · F`, mono, a 44 px target.
5. Band list, 72u lower: 壹 to 伍 with `WHAT IT IS`, `THE PROBLEM`, `THE WORK`, `OUTCOMES`, `MADE WITH`. The band in play is 0.6 × the title's cap at 450 with its numeral in `jade`; the others 0.45 × that at 400; pitch 44u with 20u more round the band in play. Real buttons, one `aria-pressed`. On arrival band 壹 is in play: the arm is over it, never parked.
6. Now-playing line, then the legend, at the foot.

In a track: the track's name is level 1 with the rule; the record's title once, small, on the row above; fields under mono labels (`CATEGORY`, `DATE`, …), body 24u; `↑ 1/2 ↓` only when a section has more than one bar. In CRATE: the raised record's numeral and title, level 1. One ruled line per view, always.

**Cue (MAIN).** One: `PICK A RECORD`, mono, on a 1.5u jade leader from the crate's top edge, 24u or more clear of the name block and of every sleeve. It leaves on the first input.

**Now-playing line (E12).** With a record on the deck: a `warm` dot, then, in mono, the record's `title` for one turn of the platter and `PROFILE.name` for the next, cut on the turn by the same JS clock that turns the platter (1.8 s a turn). The label on the disc carries both round its ring and turns with it. Reduced motion: `title · name` together, still. It also heads the liner notes.

**Legend and weather tag.** Foot band. Left, from CRATE on: the live keys in mono, such as `↑↓ BAND · ENTER DROP · F NOTES · ESC BACK`. Right, ending R−48: `晴 CLEAR · W HOLDS` or `雨 RAIN · W RELEASES`, the character 36u in `jade`. The tag names a state of the scene, never a place, time or temperature.

**Hover and focus.** Hover: a DOM item turns `jade`; a scene object takes a `jade` outline and a mono tag at the pointer naming the action (`CRATE · OPEN`, `问 ASK · Q`, `LANTERN · DAY`). Focus: the same, plus a square 1.5u `jade` outline 4u out. No browser default ring, no underline (the rule is taken), no pointer-hand-only signal.

**Chinese on screen.** Confirmed set only; 雾 and 山城 nowhere; 渝 has no English label. Catalogue strings and cover artwork are exempt from this test (the catalogue's 楚雨虹 is a fact and prints as written).

| Text | Placed |
|---|---|
| 壹–陆 | sleeves and spines; the index; CRATE's title; listing and summary rows; liner notes' cover tab |
| 柒 捌 玖 | blank sleeves; the index, in `row` |
| 壹–伍 | band list, track name, liner-note section heads; 壹–肆 also number the four capabilities on about |
| 熊浩辰 | header b; the label of the about page's disc |
| 渝 | the seal beside a record's title: DECK, liner notes, listing |
| 问 | the single's label; behind `ASK`; ASK's level-1 line |
| 答 | over each answer |
| 晴 雨 | weather tag; 雨 also leads a rain stream |
| 唱片 | the index, with `RECORDS` |
| 联系 | behind `CONTACT`; the insert card's head |

## 7. Routes, state and the input path

State is the URL plus `history.state`; a reload or a pasted link restores the shot.

| State | URL | Shows |
|---|---|---|
| Desk | `/` | MAIN |
| Crate | `/?view=crate` (`history.state.raised` = sleeve) | CRATE |
| Record on deck | `/?record=<slug>` (`state.band`) | DECK |
| Track | `/?record=<slug>&track=1..5` (`state.bar`) | T1 to T5 |
| Ask | `/?ask=1`, with `&record=<slug>` over a record, `&q=<id>` on an answer | ASK |
| Liner notes | `/projects/<slug>` | §8; from the deck by `pushState` with the scene kept mounted; loaded directly, server-rendered with no canvas |
| Listing | `/projects` | §9 |
| About | `/about` | §9 |
| Contact | `#contact` on any route | the insert card over the page |
| Summary | `/summary` | §9 |
| Renderer failure, or under 768 px | `/` | the summary sheet (§9, §11) |

An unknown slug, a placeholder's number or `track` out of range falls back one level (CRATE, or DECK) and replaces the URL.

**The vinyl road (L1, H1).** From MAIN at rest, each input with its visible change:
1. Click the crate, or Enter: sleeves riffle, camera to CRATE, the rail moves to `CRATE`.
2. Click a sleeve, or Enter, or its number: the disc flies and lands, camera to DECK, title, seal, tagline and band list set, band 壹 lit. Project facts are on screen here (E5c).
3. `F` or `LINER NOTES`: the sleeve turns over into that record's liner notes (E5d). Or Enter: the needle drops on the lit band and that track's text sets.

Three inputs; four if the visitor moves the arm first. From MAIN, keys 1 to 6 go straight to input 2's result.

**Without the 3D path.** `A1 PROJECTS` (or `P`) opens the listing and `A3 CONTACT` (or `C`) opens the insert card, each one input from MAIN, both plain links that work with no script. `A2 ABOUT`, `A4 ASK` likewise.

**Back (E10).** Esc, the labelled return and browser back are the same step, one level each: notes to DECK with the same record and band; track to DECK; DECK to CRATE with that sleeve raised; CRATE to MAIN. On MAIN the record last in hand stays marked: its sleeve stands 20 mm proud, its numeral stays `jade` at 82u in the index (kept in `sessionStorage`). Test: the frame after the last back differs from E3 only by that mark, and a further Enter then Enter returns to that record.

**Placeholders 柒 捌 玖.** Blank `row` sleeves with their numeral and `NOT YET PRESSED`; in the index they print in `row`. Click or keys 7 to 9: the sleeve shakes ±8 mm three times in 240 ms and the pointer tag reads `NOT YET PRESSED`; URL and shot hold. They state no fact, have no page, and appear in no listing, sitemap or summary row.

## 8. The project page as liner notes

One sheet: the back of that record's sleeve, with the record drawn half out of it. Ground `bed`; the top line, place rail and return as everywhere. Two columns at V16, the left one sticky.

**Left column (L+48, 560u wide), the record.** The cover, 440u square, exactly as on the sleeve: same painting, same tab with 壹–陆 and `01 SONG OF MAKA` strip, same ink rendering. To its right the disc, drawn in SVG, half out of the sleeve, its five bands and its label carrying `title` and `PROFILE.name`. The disc is the section index: the band of the section in view is `jade`, a click or Enter on a band scrolls to it, and a short stylus mark sits on that band. Under the cover: the now-playing line.

**Right column (to R−48, measure 60 to 72 characters), first screen.** All in the catalogue's words:
1. `title`, Autarchist 500, cap 96u, the page's one `jade` rule, 渝 seal.
2. Meta, mono: `category · status · date`.
3. `tagline`, 32u: what it is.
4. `ROLE` label and `role`.
5. Each of `links` as a mono control with its own `label` (today `Project page`), opening the `href`.
6. The composed element (below), where it stands on the first screen.

**Then the five tracks, in order,** each headed by its numeral at 96u in `jade` with its name at 450 beside it: 壹 `summary` · 贰 `problem`, `constraints`, `team` · 叁 `contributions` as a list ruled in `rule` · 肆 `outcomes` likewise · 伍 `tools`, `skills`, `links`. An absent field leaves no row and no label.

**Foot, and fixed at the right of the place rail:** previous and next record, each as its spine: numeral, `title`, an arrow; keys `[` and `]`. The six wrap round; placeholders are skipped.

**Handoff (axis 5c).** The sleeve that turned over in §4 is this page's cover: its box on the last frame of the turn equals the cover's DOM box within 2 px, and title, numeral and painting are on screen in E5c, through the turn, and on the first screen of E6. Loaded directly, the page is the same without the turn.

**One composed element per project,** particular to it and of the set: whole catalogue strings, unedited, set on the record's own geometry. No excerpt is enlarged and no picture is invented.

| Project | Element |
|---|---|
| Song of Maka | its six `outcomes` set round six rings of a large disc, outermost first |
| Chu Yu Hong | a sash down the cover's left edge, `warm` line on `sheet`, carrying `constraints[0]` and `team` set vertically |
| Tencent Games | the disc with three cut bands for the first three `contributions` and one smooth, uncut band carrying `constraints[0]` |
| NYU Welcome 2022 | its eight `contributions` as one spiral line from lead-in to label |
| Shanghai Noir | a test pressing: a blank `sheet` label with `outcomes[0]` round its ring |
| ProcGen Dungeon | `tools` and `skills` in a grid of eight square cells ruled in `rule` |

Each element also prints its strings as ordinary rows in the track where they belong, so the element is never the only reading of a fact.

**The scrolled screen.** The record column stays; the band in view changes; section heads are the display scale and everything else body or label. The scrollbar is a 2u `rule` groove with a square `jade` thumb.

**Full colour.** The cover prints in ink tones at rest, as on the deck, so E6 holds the palette. The full-colour image shows only inside the cover's 440u aperture, while the pointer or focus is on it or `ARTWORK` under it is pressed; it never leaves that square. Tencent Games has a painted cover and no colour image.

## 9. Listing, about, contact, recruiter sheet

All four use §6's top line, place rail, faces, label style and tokens; none has a card, panel or default list.

**Listing, `/projects` (E7): the crate laid flat.** Level-1 line `唱片 RECORDS` with the rule. Six sleeves face on, in one row at V16, each 272u wide: cover 272u square with its tab, then `title` (450, cap 22u), `role` (mono, two lines at most), `tagline` (body 18u, three lines at most), `category · date` (mono). The six covers are six compositions in one ink language. The whole sleeve is one link to its liner notes; hover lifts it 12u and turns the title `jade`. Under the row, three blank sleeves at half size, `NOT YET PRESSED`, not links. Test at V16: all six sleeves and their three lines inside one screen, no scroll. Under 1500u wide the row wraps to three by two.

**About, `/about`.** The liner-notes grid. Left: a disc whose label reads 熊浩辰 and `ALEX XIONG`. Right: header b, then `PROFILE.about`, four paragraphs as written; `capabilities` as a band list numbered 壹 to 肆; `links` in mono.

**Contact: the insert card.** A `sheet` card, square corners, 1.5u `ink` edge, that slides up from the foot in 4 steps over any page, the page behind held still and toned one step down (flat, no blur). On it: 联系 at 168u behind `CONTACT`; each of `PROFILE.links` with its `label`; `email` as text; `RÉSUMÉ · PDF` to `resumeUrl`. Lettering on the card is `ink` in both themes. Focus is held inside; `CLOSE · ESC` and browser back close it. With no script it is a section at the foot of every page that `#contact` scrolls to.

**Recruiter sheet, `/summary` (E9, H5, H2), also `/` when the renderer fails.** A condensed sheet in the same system, top to bottom:
1. **The desk, as a still.** A band across the full viewport width, 600u tall, holding a plate rendered from the scene per theme (`public/v4/plate-summary-dark.png`, `-light.png`; 3840 × 600 and 2×; made by `spikes/make-plate.cjs` from a new `PLATE` shot). In it the whole desk stands on its foot and contact shadow with its sides, supports, crate, deck with a disc in `jade`, lantern, tea set and single, in the central 1400 px; everything outside that is wall, leaves and floor. Drawn with `object-fit: cover`, centred, never scaled up: V16 crops wall from the sides, V32 shows it all, the wall reaching both edges. No part of the desk is cut at any width from 768 px up.
2. Header b over the band's left flank, at L+120; `PROFILE.summary` beneath the band.
3. `capabilities` as a band list; then the six records as rows: numeral, cover 96u, `title`, `role`, `date`, `tagline`, the link; the row is a link to the liner notes.
4. `links`, `email`, `RÉSUMÉ · PDF`.

On `/` after a failure a mono line under the top line reads `THE DECK NEEDS WEBGL · THIS IS THE SUMMARY`. The sheet has the theme control, and the weather tag is absent (no weather runs). Tests: the crop test of axis 3 on any 400 × 300 crop with furniture (top line, rail, band list, rows, seal); `jade` present in the plate's disc, the rule and the current mark; the plate's desk box wholly inside the band at V16 and V32.

## 10. Ask

The model is a record: the jade single (§4). It is played, not chatted with (H10). There is no panel, bubble, avatar or message list.

**E11's three frames.**
1. *At rest:* MAIN, the single in its cradle, unlit; hover gives the outline and `问 ASK · Q`.
2. *Opened:* ASK. The single on the spindle, lit `jade`, its bands the ready questions. Text zone: `问 ASK` at level 1 with the rule; under it the scope in mono (`ON SONG OF MAKA`, or `ON ALEX XIONG`); then the questions as a band list, exactly as a record's bands: the arm is the cursor, the stylus leader ties the band to its row, Enter or a click drops the needle. Last row: the blank band, `CUT A NEW QUESTION`.
3. *Answered:* the stylus rides the question's band; the question stays as the level-2 line; under 答 (96u, `jade`) the answer; above it one mono label, always: `PRESSED · WORD FOR WORD` or `IMPROVISED · WRITTEN BY THE MODEL`; under it `DREW ON` and the field names. Over a record, the bands of the record beneath that hold those fields light through the single.

**Pressed answers** are catalogue and profile strings, read from the two files at build time and printed unmodified under mono field labels; no model is called. Test: each printed string equals its source string.

**Improvised answers.** Choosing the blank band opens one line of input on the band's row (mono, square, a `jade` caret; Enter sends, Esc leaves). The model receives only the text of the two files (and the owner's settled resume text, when he supplies it) and its answer streams under 答 with the improvised label on every bar; while it writes, the stylus cuts the blank band inward and the leaves sway at 8 steps/s. Before display, every number, link and title in the answer is checked against the source; on a miss the pressed fields it drew on show instead, labelled pressed.

**Unavailable (today: no key).** Also on error or after 8 s. The blank band is drawn smooth and uncut in `rule`. Choosing it, the stylus drops, finds no groove, slides across the band in 3 steps and comes to rest on the first pressed band, which lights; no input opens. Under 答's place, in mono: `IMPROVISED ANSWERS ARE NOT CUT YET · THE PRESSED TRACKS STILL PLAY`. The row reads `NOT CUT YET`. Reduced motion: the stylus cuts to the first band; the line shows. Test (H10): with no `OPENAI_API_KEY`, and with a forced error and a forced timeout, this state is captured and every pressed question still answers.

**L5.** Three questions: one on the bare platter, one over a record, one typed. The log sets each answer beside the source strings; the typed one records the unavailable state until the key exists.

**Ready questions: draft, awaiting the owner's approval.** The question wording is mine; every answer is the named field, whole and unedited. Quoted here for review only: the build reads the files, never this table.

| # | Scope | Question | Pressed answer | Draws on |
|---|---|---|---|---|
| 1 | bare platter | Who is Alex? | "Producer and designer whose journey spans product management, UX Research, and UI/UX design. Ready to dive into any stage of the development process. Passionate about interactive media and AI technologies. Now pursuing an information science and HCI background at Cornell Tech." | `PROFILE.summary` |
| 2 | bare platter | What does he do? | "Creative Technologist", then "Product Management", "UI/UX Design", "UX Research", "Game Design" as four rows | `PROFILE.targetRole`, `capabilities` |
| 3 | bare platter | How did he get here from games? | the paragraph from "I started in games because I wanted to make people feel something." to "That curiosity slowly became the catalyst to pivot." | `PROFILE.about[1]` |
| 4 | bare platter | What is he building now? | the paragraph from "Now I'm at Cornell Tech studying HCI and Information Science," to "talks back with context." | `PROFILE.about[2]` |
| 5 | bare platter | How do I reach him? | "LinkedIn", "Instagram", "Email" as live links, and "alexxiong0522@gmail.com" | `PROFILE.links`, `email` |
| 6 | over a record | What is this record? | that record's `tagline`, then its `summary`. For Song of Maka: "A fallen king retakes their bird kingdom from a deadly disease.", then the summary from "2D puzzle-adventure about a fallen king" to "with ecological boss battles." | `tagline`, `summary` |
| 7 | over a record | What did Alex do on it? | its `role`, then its `contributions` as rows. For Song of Maka: "Creative Producer · Design Lead", then the eight lines from "Co-directed the game with the Game Director" to "Produced monthly Tinylytics playtest reports" | `role`, `contributions` |
| 8 | over a record | What came of it? | its `outcomes` as rows. For Song of Maka: the six lines from "Best Game Grand Award, 4th CUSGA 2024 — 1st of 2000+ competitors" to "Presented at GDC 2023 (New York State booth)" | `outcomes` |

On the bare platter the single shows five question bands and the blank; over a record, three and the blank.

## 11. Phone layout under 768 px

No canvas and no WebGL: every route is a DOM sheet under a still of the desk. One column, 20 px margins, body 16 px or more, targets 44 px or more.

- **The still.** The summary plate, cropped to a 4:3 window centred on the desk, the full width of the screen, the whole desk in view; per theme. It heads every route.
- **Top line.** Two rows under the still: `ALEX XIONG` with 熊浩辰 (64 px, silk on one character) and `NIGHT · DAY`; then `A1 PROJECTS`, `A2 ABOUT`, `A3 CONTACT`, `A4 ASK` as four equal targets, the present one `jade`. The large 联系 and 问 stand behind their words at 48 px. The place rail follows.
- **`/`** is the summary sheet (§9).
- **Project sheets.** Still, top line, then cover (full width, with its tab), `title` with the rule and 渝, meta, `tagline`, `role`, links: axis 5's first-screen facts within the first two screens at 390 × 844, title and tagline within the first. Then the five tracks; the disc index becomes a sticky row of 壹 to 伍, the section in view `jade`. Previous and next record at the foot.
- **Listing.** Six rows: cover 96 px, `title`, `role`, `tagline`. Placeholders as three small blank sleeves.
- **Ask, `?ask=1`.** A sheet: the single drawn flat in SVG with its bands; the ready questions as rows; a tap sets the pressed answer under 答 beneath its question with the pressed label; the blank band shows the unavailable line. Over a record when opened from a project sheet.
- **Contact.** The insert card, full width, from the foot.

Tests at 390 × 844 and 360 × 640, both themes: no horizontal scroll; no text under 11 px; every route reachable from the top line in one tap; a project's facts equal the catalogue strings.

## 12. Light theme

The same room by day. It is the dark theme re-toned token by token (§2's table), the scene included, and nothing else: same geometry, poses, line weights, lettering rects, devices and motion. A pixel diff of the two themes' object and lettering masks (edges, not fills) is empty.

What the re-toning means in the scene:
- The lantern is out: body `warm`, no halo, no floor wash (`glow` is not drawn). Light comes through the glass wall: `glass` is the lightest large tone, the flank `row`-ward, the floor `bed`.
- The disc on the platter is the largest area of `jade` and the strongest mass in the frame; "largest lit object" is read in light as "largest jade object, highest contrast against its ground". The crate's sleeves print in `row`; the raised one in `sheet`.
- Leaves are darker than the wall, as in dark; the tide lines, dry breaks and tooth are the same.
- Rain is `rain` light (`#085E41`); awning cloth `top`, piping `warm`.
- Lettering is `ink` on `bed`, flank or `glass`; 7:1 for body, 4.5:1 for labels, checked over each ground it meets. Where the name would stand on `glass` under 7:1 the pose is fitted, not the colour.
- L2 on the slab top: 1.6:1 or less; the wall's reflection decal is the only light on it.

**The control (H9), visible on every route.** `NIGHT · DAY` in the top line, the present one `jade`; key `T`; and in the scene the lantern's tassel, which shows `LANTERN · DAY` or `LANTERN · NIGHT` on hover. First visit follows `prefers-color-scheme`; the choice is kept in `localStorage` and set on `<html data-theme>` before first paint, so E1 never flashes the other theme. The scene takes it through `setTheme`; the change is §4's row.

## 13. Rulings

On the seven spec points held in `RESUME.md`. Where a ruling is a judgment call it says so and takes the reading nearest `owner-direction-final.md`.

1. **The 1776u block against 4:3.** The block is retired. It was a drafting frame, never something on screen, and it cannot fit 4:3. Every measure is now from a viewport edge (L+, R−, y from the top) or from a scene anchor; text zones narrow as §3 says under 1500u. The engineer's clamp to the viewport becomes the rule.
2. **Text inside the shot's rect against chrome outside it.** Two classes. *Chrome* (top line, place rail and return, legend, weather tag, theme control) lives in the top band, the rail row and the foot band, on every route. *Content* (name block, record column, track text, answers, the now-playing line) lives in the shot's text zone. The zone test applies to content; chrome has its own contrast and no-hardware tests (§3, §6).
3. **"Largest lit thing" against "lit glass 7% or more".** The floor on lit glass is deleted; the player wins. The wall is ground, not a thing: it may be the largest lit area, and it is held to ceilings (core lum 0.55 × the disc's or less; core plus mid 24% of MAIN or less). The disc on the platter is the largest lit object and the brightest area over 1% of the frame. Judgment call, taken toward his list ("the lantern and the lit wall rivalling the player") and the rubric's "nothing in E3 outweighs them".
4. **"Nothing clipped" on overhead shots.** Split by what H2 is judged on. MAIN, CRATE and DECK (E3, E5c) obey "whole or absent" for every object; DECK is fitted so the whole deck is in frame and no other object is partly in. Slab, floor and wall are grounds and may run out. T1 to T5 are close-ups and may crop the record and plinth by 40u or more past the edge, never a working part. Judgment call: the reviewer may still read a cropped plinth in a track shot as clipped; the track shots are not in H2's evidence.
5. **The whip's 200u rule.** Withdrawn for good. In Choose, from 30% of the flight the disc's centre stays inside the middle 60% × 60% of the frame, and on the last frame it is within 40u of DECK's disc centre.
6. **The block centred at V21 against "the chrome keeps its V16 margins".** The rubric's words win: chrome and text zones pin to the viewport's edges with V16's margins at every width; the picture stays as posed, in a wider field. Review 10 marked the inward name block; this removes it. The lens offset of §3 is the only allowed correction, for a gap over 900u.
7. **A press during Arrive or the arm cursor.** *Arrive:* input is live from the first frame; a press cuts Arrive to its end state and is then handled there, playing its own change in full. So Enter during Arrive opens the crate; it is not swallowed as a mere skip. *Arm cursor:* it is never `busy` and never needs skipping; a press while the arm travels acts on the band the arm is heading for, the arm cuts to it, and the needle drop plays. This is the engineer's reading, confirmed; it is also what keeps first paint to a usable MAIN within one input.

## 14. Acceptance tests and build order

### Tests

Run by `capture-v4.cjs` or a unit test; V16 dark unless said; "themes" = both; "widths" = V16, V21, V32. Each names the evidence it is checked on.

**Axis 1, impact; H2, H3, H8.**
1. E3 scaled to 320 px wide: platter ellipse, arm and crate each separable as blobs; the disc is the brightest area over 1% (E3, widths, themes).
2. Disc rule of §2: lantern shade plus halo area under the disc's area; crate median lum at or under the disc's; `glass` core 0.55 × the disc or less, core plus mid 24% or less (E3, E5a; `info()`).
3. Empty field 35% or more of MAIN (E3).
4. Name and role present as DOM text and 7:1 on their ground (E3, widths, themes).
5. E1 holds the SVG disc and lead-in ring, no `progress`, spinner or percentage node; E2's start, middle and end frames show lantern only, half the objects brushed in, all (E1, E2).
6. L2: A:B 1.6:1 or less, nothing clipped on the slab (L2, themes).
7. Pose equal in mm across widths; every object in MAIN, CRATE, DECK and the summary plate wholly in or wholly out; frame edge rows above the base line are wall; no stretched node (E3, E5c, E9, widths).
8. No node, class or texture of the printing idea renders: grep of built DOM for `sheet-edge`, `perf`, `bail`, `stub`; a reviewer's pass over every capture (all E; H8).

**Axis 2, flow; H1.**
9. Input log: MAIN to project content in three inputs, each followed by a pixel change of 3% of the frame or more and a change of the place rail (L1, E5a–d).
10. One cue node in E3; it goes on first input (E3, E4).
11. Hover on crate, sleeve, deck band, single, tassel and every top-line item changes pixels and shows a tag or `jade` (E4).
12. The place rail exists on every route with exactly one `jade` step; every non-home state has a return whose text names its target (E5–E9, E11).
13. `A1 PROJECTS` and `A3 CONTACT` each reach their view in one input from E3, with scripts on and off (E7, E8).
14. Back three times from the notes restores DECK (same slug, band), CRATE (same sleeve raised), MAIN (same record marked) (E10, L1).
15. Arrive ends within 2.0 s plus a frame; a key 50 ms in gives the end state, then its own change (E2).
16. Each placeholder shakes, changes no URL and exposes no link (E5a).

**Axis 3, chrome; H10.**
17. Every chrome node carries `data-device` naming a row of §1's table (E3–E9, E11).
18. No `border-radius`, `box-shadow`, `backdrop-filter`, gradient or square-bracket text in computed styles and text nodes of chrome; `filter: blur` only on silk copies (all DOM captures).
19. Focus on every control draws the square `jade` outline; no default ring (E4, E6, E9).
20. Silk: three soft cells or fewer per glyph; 熊's bottom third holds four separate blobs; the real copy is whole and selectable (E3, themes).
21. Top line: rects equal on every route at a given width; fit numbers of §6 (E3–E9, widths).

**Axis 4, interaction; H1, H10.**
22. Each row of §4: `Cut.kind` unique; its middle frame against `?fx=0` differs in the cells its device should reach (floor 8% of 48 × 27 cells; arm cursor 3%); no ring marks outside Record-to-deck and Needle drop; no mark under 6u (E2, E5a–d, E10, E11).
23. `busy` lasts the Time cell plus one frame; marks 256 or fewer, none 700 ms after (all sequences).
24. Reduced motion: for every row the frame after equals the frame 1 s later (all sequences).
25. Arm cursor: a still holds one lit ring, the leader's two ends within 4u of the stylus anchor and the enlarged row (E5c).
26. Now-playing: two frames 2 s apart show `title`, then `PROFILE.name`; the label has turned (E12).
27. Ask: E11's three frames in order; the single is a scene object in frames 1 and 2; no element with chat roles or bubbles; forced no-key, error and timeout each give the unavailable line and the stylus on the first band (E11, L5).
28. Weather: states and lengths of §5 within ±0.5 s; `W` holds 60 s; arrival 4.8 s ± 0.2 with a capture per phase; rain present in every shot; 36 streams; glyph height 22u or more; zero rain pixels within 8u of a text line box; zero awning pixels in the name's rects let out 16u; lettering rects equal in CLEAR and RAIN (E3 extra frames).

**Axis 5, projects; H6.**
29. Listing: six sleeves, six different cover hashes, `title`, `role`, `tagline` each, all in one V16 screen (E7).
30. Handoff: cover box at the end of the turn within 2 px of the page's; `title` in E5c and in E6's first screen (E5c, E5d, E6).
31. E6 first screen holds `title`, `tagline`, `role`, `date` and a link, each equal to its catalogue string (E6, widths as the rubric).
32. Previous and next links exist and wrap (E6).
33. The two captured projects each show their own composed element, built of whole strings (E6).
34. Facts: every text node marked `data-fact` equals a string in the two files; every other text node is on the label list in `stage/labels.ts` or in the confirmed set; `git diff main` on the two files is empty (L3, all DOM captures).
35. Pressed answers equal their sources (L5).

**Axis 6, craft; H7, H9.**
36. Hues: every pixel of a capture with lettering hidden is within a small distance of a token or of a blur between two (wall leaves, glaze); `glow` only inside the glaze mask (E3, E5c, E6, E9, themes).
37. Jade of hue 110° to 170° covers a counted, non-zero job in E3, E6 and E9 in each theme: the list of §2 (H7).
38. Ink test of §2: no equal-pitch equal-weight line field, no dot lattice; brush lines taper at free ends (E3 at 400%).
39. Wall: `glass` saturation 30% or less; 22 to 30 sprigs; no shape repeated within 600 mm (E3).
40. Zones: 97% within ±0.04 lum, no object box inside; body 7:1, labels 4.5:1, in CLEAR and RAIN (every shot, themes).
41. No text rect overlaps another or a solid from `anchors().solids` within 16u; the awning's top holds two tones (E3 rain, E5c, T1).
42. DECK disc 650 ± 10u; T1 headshell 300u or wider and clear of the foot band (E5c, T1).
43. Themes: edge masks of dark and light equal; the control is in the DOM on every route (E3, E5c, E6, E9, E11, themes).

**Axis 7, consistency; H5.**
44. Three font families in computed styles and canvas text across all routes; `document.fonts.check` passes for each role; Chinese from XiaoWei, not a fallback (all E).
45. CSS variables `--nd-*` equal the shader's ink table and the cover painter's, per theme, by a unit test.
46. Chrome margins: top line 48u from both viewport edges, foot band 40u, at every width (E3, E5c, E9, widths).
47. Summary: the plate's desk box inside the band at V16 and V32; top line, rail, band list and seal present; crop test by the reviewer (E9, themes).
48. Phones: tests of §11.
49. Bar: `npm run lint`, `npm run build`, `npm run test:unit`.

### API and contract changes (`components/feed/contract.ts`)

- **Removed:** `HeadVariant`, `setHead`; `'fog'` and `'FOG'` from the weather types; `Anchors.fog`; `FeedLook.fog`, `.rain`, `.lantern`, `.brushFont`. When `/` moves to the new stage, also the FEED TABLE members: `printed`, `reprint`, `carriage`, `carriageAt`, `setLamp`, `Anchors.foldY`, `sheetLeft`, `sheetRight`, `rows`, `head`.
- **Kept:** `setShot`, `setBand`, `setBar`, `arrive`, `busy`, `shake`, `burst`, `setWeather`, `setKeepOut` (now one rect per text line, 8u), `setState`, `setHover`, `setFan`, `setHighlight`, `anchors`, `resize`, `dispose`; the rain poses are the scene's own business under `setShot('MAIN' | 'CRATE')`.
- **New methods:** `setTheme(theme, { instant? })`; `setAsk(on, { over: number | null })`; `setQuestion(band | null)`; `setAnswering(on)`; `setBlankBand('cut' | 'uncut')`; `turnSleeve(index | null)` (the notes' sleeve turn and its reverse); `setMark(index | null)` (the last-picked sleeve, proud).
- **New in `anchors()`:** `objects.single`, `objects.tassel`, `cover` (the turned sleeve's box, for the handoff); `solids` names `single`, `awning-edge`, `awning-post`.
- **Events:** `pick` and `hover` gain targets `single` (today's `ask`) and `tassel` (today's `lamp`).
- **`info()`:** `disc`, `lantern`, `crate`, `glass` (area share and median lum each), `weather`, `particles`, `frameMs`, `stylusR`, `zone`, `shot`, `busy`.
- **Stage:** `stage/labels.ts` lists every interface string in this file; navigation words still come from `lib/site/navigation.ts`, which gains `Ask`.

### Prototype first, in this order

1. The disc rule in MAIN and CRATE, both themes: retone the wall to `glass`, the sleeves to `row`, shrink or re-pose the lantern. Everything else is judged on top of it.
2. MAIN-R and CRATE-R with the detailed awning clear of the name and the top line.
3. Autarchist at 400 as body text at 16 px, and the cover painter's lettering in it; if it fails as body, body moves to the mono in sentence case, not to a fourth family.
4. The top line's fused composition at V16, at 1024 px wide, and over each shot's top band.
5. DECK at V21 and V32: what fills the added field, and "whole or absent".
6. The sleeve turn landing on the DOM cover within 2 px.
7. Glyph rain at 22u, 36 streams, per-line keep-out: legibility and cost.
8. Arrive's brushed-in objects (a reveal threshold per object in the print shader) inside the frame budget.
9. The summary plate at 3840 × 600, both themes.

### Split for two engineers, disjoint files

| Engineer | Files | Owns |
|---|---|---|
| Scene | `components/feed/scene/**`, `app/v4-scene/**`, `docs/redesign-v4/spikes/make-plate.cjs`, `public/v4/plate-*` | objects, tokens in `inks.ts`, ink treatment, wall, shots and rain poses, every §4 device and mark, the single, awning, rain, theme re-toning in 3D, `info()`, the plates |
| Stage | `components/feed/contract.ts` (lands first; the scene engineer does not edit it), `components/feed/stage/**`, a new `components/notes/**` (liner notes, listing, about, summary, insert card, phone Ask), `app/**` except `app/v4-scene`, `lib/site/**`, the CSS tokens and fonts, `docs/redesign-v4/capture-v4.cjs` | lettering, top line, rail, record column, routes and history, loading screen, Ask's text and its server route, light theme in CSS, phones, the evidence script. Retires `components/print/**` once no route imports it |

Neither edits `lib/projects/catalog.ts`, `lib/portfolio/profile.ts`, `content/portfolio-approvals.json` or the rubric. Test 45 is the one seam: the scene's ink table and the stage's CSS must agree.

### Unchecked against a render

Everything below was decided on paper from round 4c's stills; none has been seen.

- Every pose: MAIN's new name zone (y 150 to 480), MAIN-R, CRATE-R, DECK at 650u with the whole plinth, T1's new close-up, T2, T4, T5 (never built), ASK, `PLATE`.
- Whether the awning can clear the name, the title and the top line at once from any pleasing MAIN-R.
- The disc rule: whether a `row` crate and a smaller lantern still look right; the same in light.
- `glass` at both hexes; 22 to 30 sprigs at 30% saturation against reference 2; the tide line and dry break at 1 to 3 px; the paper tooth.
- DECK, ASK and track shots at V21 and V32; the 900u gap rule and the lens offset.
- The top line: 82u characters behind 34u words, legibility of the word over the character, room at V16 beside the index, contrast over each shot's top band.
- The place rail's row at y 124u against every shot's hardware and MAIN's name block.
- Silk as 3 × 3 patches on 熊浩辰; which cells.
- Autarchist: weights 400, 450, 500 as rendered from the kit; body legibility; the longest title at cap 44u to 64u; `THE PROBLEM` in the band list.
- Glyph rain at 24u pitch: reading as characters, density of 36 streams over text columns, landings in perspective, cost.
- All motion and timing in §4 and §5: nobody has watched any of it live. Arrive's brush-in, the tassel, the skid arc, the jade light patch, the sleeve turn, the theme change.
- The jade single: size in MAIN, its cradle, whether it reads as a record at rest; a record showing through it in ASK.
- Liner notes: the two-column fit at V16 and V21, the six composed elements, the SVG disc as index, colour-on-hover in the aperture.
- Listing: six 272u sleeves with three lines each on one V16 screen (the longest `role` and `tagline`).
- The summary plate's framing, the band at V32, header b over it.
- The insert card, the phone layouts, the loading disc's match to the 3D platter.
- Light theme: every contrast figure; the name on `glass`.
- Every threshold in the tests (3%, 8%, 35%, 0.55, 24%, 97%, ±0.04).

## Assumptions

Decided without asking, nearest the owner's final direction:

1. Square brackets round `category` and `status` are dropped (round 4c had them): they are contra's legend device and would fail the crop test. Values are parted by `·`.
2. The now-playing line shows the record's `title` again, in turn with the name: the rubric's E12 requires both. Amendment 02 B8 had reduced it to the name.
3. Body text moves from Archivo to Autarchist 400 to hold three families; the cover painter follows.
4. `glass` and `glow` are added as tokens and `letter` is split from `sheet`, so the wall stops spending `jade` and the two themes share one set of roles.
5. The lantern's glow is the old `#F0622E`, in the glaze and wash only, dark theme only.
6. The model object is a 7-inch jade single in a cradle on the slab, not a full-size disc in a slot: smaller than the record, so it cannot rival the player.
7. Improvised questions are typed on the single's blank band; with no key the band is smooth and the stylus slides off it.
8. Ready questions: five on Alex, three per record; all eight pressed. None uses resume text or an education line beyond what `profile.ts` already publishes in `summary` and `about`.
9. Rain: punctuation only, no letters or digits; `?rain=2` is deleted; 36 and 56 streams.
10. Track shots and overhead shots draw no awning object and keep the table dry inside its footprint, as round 4c did.
11. Under reduced motion `W` steps CLEAR and RAIN; the cycle does not run.
12. The cover prints in ink tones on the liner notes; full colour only inside its aperture, on hover, focus or `ARTWORK`.
13. Composed elements use whole catalogue strings only; nothing is excerpted or enlarged alone.
14. Contact stays an overlay with `#contact`, no route; the track is a query parameter, the bar is in `history.state`.
15. Phones use one still of the desk per theme for every route, not a still per record.
16. On MAIN the record last in hand stays marked after going back (rubric axis 2, 10 anchor).
17. Catalogue strings and cover artwork are exempt from the confirmed-set test for Chinese (the catalogue contains 楚雨虹).
18. The records index sits in the top line on every route, replacing B8's separate records row in DECK.
19. `Ask` is added to the site navigation as a fourth destination.
20. Blank sleeves read `NOT YET PRESSED`, as direction 02 had it.
