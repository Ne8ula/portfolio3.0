# Redesign v4 — direction 03: Needle Drop, the build spec

2026-11-21 · design lead · the single build spec for the whole site, amended to answer review 11 (table at the end). It replaces `direction-02.md` and both amendments; `owner-direction-final.md` outranks it and `rubric.md` (revision 2.3) scores it. Nothing in it has been checked against a render: numbers are starting values "to be fitted"; §14 lists every unchecked point.

Units: mm in the scene (X right, Y up, Z to the front; P = platter centre, R = record radius 151). On screen, u = min(vh/1080, vw/1500) CSS px (1 px at V16 and V32, 1.333 px at V21, 0.683 px at 1024 × 768). Every margin, rect, zone and type size is in u unless written "px" (CSS px); hit targets and type floors are always px (targets 44 × 44, labels 11, body 16) and win over a smaller u value. Three layouts, by CSS px and aspect only: **wide** (768 px or more across, aspect 25:18 or wider: the frame is 1080u tall), **narrow** (768 px or more across, aspect under 25:18: the frame is 1500u across and taller; §6 gives it at 1024 × 768) and **phone** (under 768 px, §11). L+ and R− are from the viewport's left and right edges, y from its top, B− from its bottom. V16, V21, V32 as the rubric. There is no "block" (§13, ruling 1). Tokens are named as §2. "Lum" is relative luminance.

## 1. Idea and idiom

**The idea (nine words):** a turntable in a jade tea room at night.

**The idiom (one sentence, H8):** every piece of interface is a marking that belongs to a record, its sleeve or the player (side and track numbers, band lists, label rings, run-out engravings, liner notes), drawn in ink-painting tones with one red seal, in a Chongqing tea room whose wall, rain and lantern are the only weather and light, and the language model is one more record on the desk.

Every chrome device and its source. A device with no row here is not built.

| Device | Source |
|---|---|
| Top line as a record label's side A (`A1`–`A4` marks, fused 联系 and 问), every page | records |
| Records index 唱片 `RECORDS` 壹–玖, every page | records; Chongqing (the numerals) |
| Band list 壹–伍, the band in play enlarged in place | the player (bands of a disc) |
| Stylus leader: one jade line from the stylus tip to the row it plays | the player |
| Arm scale: a groove with a stop per place and one square stylus head on the present stop; the way back; every page | the player (the arm's travel from rest to run-out) |
| Groove and stylus: a mono label, a short groove, a square stylus head, then what it plays (§6); every label, control, link and legend | the player (stylus and groove) |
| Now-playing line, title and author in turn | records (the label) |
| Name block: 熊浩辰 behind silk over `ALEX XIONG`, one jade rule | ink painting; Chongqing |
| 渝 seal, `warm`, beside a record's title | ink painting (the seal) |
| Weather tag 晴 / 雨 | Chongqing (rain) |
| Theme control `NIGHT · DAY` and the lantern's tassel | Chongqing (the lantern) |
| Liner-notes sheet: cover, the disc drawn out as the section index | records (sleeve back) |
| Crate laid flat: listing, summary | records |
| Insert card: contact | records (the card in a sleeve) |
| Jade single 问, answers under 答, the `PRESSED` label | the language model; records |
| Lead-in ring: loading | records (the lead-in groove) |
| Scroll thumb as a square stylus on a `rule` groove; focus as a square jade outline | the player |

**Never on screen, in any capture:** a printing desk, hanging sheet, print bridge, pin-feed paper, sprocket holes, perforations, tear lines, punch-card furniture, a line screen or halftone dot. Also none of the standard kit: no glass panel, rounded corner, pill, drop shadow, corner bracket, terminal boot text, square-bracket legend (contra's device), solid chip behind a word (collectui's), straight divider or column rule between rows (§6). The one filled label form is the sleeve's numeral tab: a square `ink` tab, part of the cover, carrying 壹–玖 only. The old `components/print/` sheet edge (`.sheet-edge`, `FormPerf`, `Bail`, `Stub`) is not reused.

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
| `row` | sleeves in shade; quiet marks and quiet large characters | `#435A4D` | `#DDE5D9` |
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

**Marks, not words (axis 6, both themes).** `jade` and `row` colour marks only: lines, outlines, stylus heads, discs, and display characters of 34u or more that a `letter` word beside them repeats (a numeral with its name, 联系 behind `CONTACT`). No word under 34u is ever `jade` or `row`: small words are `letter` in every state, and "current", "hover" and "ahead" are shown by a mark (light `jade` on `bed` is 2.7:1, dark `row` 2.5:1: neither carries reading).

**Accent.** `warm` `#BE2A1F`: 渝 seal, now-playing dot, the lantern's body, cap and tassel, the stylus head, the label's centre ring, the awning's piping, and the thin second outline on desk, deck, crate and kettle. Nowhere else; never text other than 渝.

**Lantern and glow (H3).** Body flat `warm`, not emissive. Its light is the glaze: a two-step flat halo in `glow` from the blurred silhouette mask, ending within half the shade's shorter side, plus the floor wash under the desk. Dark theme only. L2 target 1.6:1 or less on the slab top in both themes (cap 2:1), and no slab region clipped.

**Who is brightest.** In every shot and theme the lit disc on the platter is the largest lit object and the highest-lum area over 1% of the frame. Rules that make it so:
- `glass` core lum is 0.55 × the disc's or less; core plus mid cover 24% of the frame or less in MAIN (§13, ruling 3).
- The lantern's shade and halo together cover less frame area than the disc in MAIN, CRATE and their rain poses: by pose first, then by shade size (start r 64, was 80).
- Sleeves in the crate print in `row`, not `sheet`: the crate box's median lum is at or under the disc's. Only the raised sleeve in CRATE prints in `sheet`.

**The wall, toward reference 2.** `glass` holds HSL saturation at 30% or less. Denser and softer: 22 to 30 leaf sprigs in the frame at V16 in three depth layers (edge blur 2u, 8u, 22u; 0.55, 0.70, 0.85 × the local wall), sprigs small (60 to 140 mm), drawn from at least six shapes, none repeated within 600 mm unless mirrored or turned 20° or more; two or three thin stalks in the far layer. Leaves are never lighter than the wall. Sway ±6 mm at 4 steps/s, ±14 mm at 6 in rain. The ribbed panel keeps 24 ribs or fewer in MAIN, each a brush line.

**Ink treatment (axis 6: Chinese ink painting, not halftone).** The old line screen is off everywhere. The look is six things:
1. **Brush line.** Weight 1.0 to 3.2 px, swelling and tapering over 200u or more, to nothing at free ends; one dry break (a gap of 6 to 20u with two or three hair strokes) per 600u of long line. No wobble.
2. **Flat wash with a tide line.** Each tone is flat; where a wash ends on open ground its edge carries a line one step darker, 2u wide, as wet ink dries.
3. **Boneless leaves.** Bamboo is tone without outline.
4. **Empty field.** In MAIN at least 35% of the frame is `bed` or unbroken flank.
5. **Seal and tooth.** One red seal; a paper tooth of 2% lum or less, static, in both themes.
6. **One light.** Night: the lantern. Every cast shadow falls away from the lantern's plumb point on the slab, and each object's shade side (`topShade`) is the side away from it. Day: the wall. Every cast shadow falls toward the camera, parallel, and the shade side is the front. No object is shaded from two sides; test: each cast shadow's axis within 15° of its rule.

Positive test, by the reviewer on three 400% close-ups of E3 (deck, crate, table edge) per theme: each shows a tapered free end, a dry break, a tide line and the one shadow direction; vector outline with flat fill fails. Negative test: no 100u × 100u region holds eight or more parallel lines of equal pitch and equal weight (the ribs pass by varying 30% or more in weight), and no dot lattice exists anywhere.

## 3. Shots

One shot per state, recorded in `scene/shots.ts` as C, T, up and FOV in mm with the measured boxes. I give intent and tests; the scene engineer fits every pose against a render. Under the owner's reframing licence any pose may move if it looks better and still passes its tests. The top band (y 0 to 100u) and foot band (the last 80u, B−80 to B) belong to chrome in every shot and hold no hardware.

| Shot · state | Subject and framing intent | Text zone | Tests at V16 |
|---|---|---|---|
| MAIN · `/` | The whole desk, three-quarter from the front left, 20° to 26° down; the deck is the centre of the picture, the wall runs behind | name block: L+48 to L+680, y 150 to 480, on the flank | deck box 30 to 33% of frame width, centre at 53 to 60% x; platter minor ÷ major 0.36 or more; whole desk and contact shadow in frame; the jade single wholly visible, not overlapped by pot or deck; core inside x 720 to 1320 |
| MAIN-R · rain | MAIN pulled back until the whole awning shows | as MAIN | §5 |
| CRATE · `?view=crate` | The crate near and frontal, the raised sleeve the largest thing; the deck behind at the right, the lantern small or cut out of frame by the pose | L+48 to L+860, y 110 to 970 | raised cover 440u or more; the disc on the platter still in frame; lantern rule of §2 |
| CRATE-R · rain | CRATE pulled back; the awning's edge clears the title | as CRATE | §5 |
| DECK · `?record=` | The lantern's view: straight down on the whole table. Lantern and mast are not drawn; their glow stays | L+48 to L+640, y 110 to 970, on the floor | the whole slab, plinth, arm, counterweight and every object on the slab inside x L+680 to R−48, y 100 to B−80; the disc is the largest this allows, fitted and recorded in `shots.ts` (the camera may roll so the slab's long side lies along the frame's); a disc under 500u is reported, never mended by cropping; parked arm points toward the text |
| T1 壹 GROOVE | The stylus in the groove, close and low: headshell and cantilever sharp in the right foreground, the label an ellipse beyond, the far rim cutting the wall | L+48 to L+700, y 110 to 930, on the flank | headshell whole, 300u or wider, left edge right of 55% x, clear of the foot band; record spans 50% of frame width or more; no deck part in the zone |
| T2 贰 GLASS | The wall and its bamboo, the arm an ink silhouette on the right edge of the lit core | L+48 to L+700, on the flank | core 35% of the frame or more, all right of the zone; arm silhouette whole from pivot to stylus |
| T3 叁 OVERHEAD | A quarter of the disc from above, band arcs wide, the stylus on band 叁 | L+48 to L+780 | P in the lower right; arcs 64u or wider; stylus in frame; the record leaves the frame by 40u or more |
| T4 肆 LANTERN | From the platter's height looking up past the record's rim to the lantern | L+48 to L+700 | shade 300u or taller in the right third, whole, with its halo; its warm rim line on the record |
| T5 伍 TEA | Pot, cup and steam in the right foreground, the disc beyond | L+48 to L+700 | pot and cup whole; three steam strokes in frame; disc ellipse visible |
| ASK · `?ask` | DECK's pose; the jade single on the spindle | as DECK | single 0.59 × DECK's disc, ± 10u; any record under it visible round it |

**Tests for every shot,** lettering hidden: 97% or more of the text zone lies within ±0.04 lum of its median and no object box enters it; fixed by moving the camera, never by painting over the scene. With lettering: body text 7:1, labels 4.5:1. The disc rule of §2 holds (T2 and T5, where the disc is small or absent, are exempt and say so in the manifest).

**T1.** The cartridge is the subject, not a wall with a cropped cartridge: seen at the stylus's height, a third of the frame, the groove running under it, the leader starting at its tip; the headshell clears the foot band's legend.

**Whole or absent (H2).** In the captures H2 is judged on (E3 MAIN, E5c DECK and E9's plate, at every width, both themes), and in ASK, only the wall and the floor cross the frame's edge; the slab, the plinth and every object are wholly in frame or wholly out. CRATE, outside H2's evidence, keeps every object whole or absent but may crop the slab. Track shots are close-ups, also outside it, and may crop the record and the plinth, by 40u or more past the edge, never an object's working part (stylus, label, shade, pot).

**21:9 and 32:9 (H2).** The pose is equal in mm at every viewport, so the desk is the same size in px at equal height and the wider frame adds wall, flank and floor only. The wall and its leaves run to both frame edges at V32; the floor wash ends inside the frame at every width. Chrome and text zones pin to the viewport's edges with V16's margins in u (48u sides, 40u top and bottom: 64 and 53 px at V21, where the desk is larger by the same 1.333, so chrome keeps its size against the subject). No text or chrome is cut by the frame; nothing stretches. If at V32 the gap from a text zone to its subject exceeds 900u in DECK, ASK or a track shot, the engineer may shift the picture with a lens offset (`setViewOffset`) and records it.

**Narrow layout.** The same poses, drawn back until the H2 rule holds; every text zone is L+48 to L+468 and starts 50u lower (the top band is two rows, §6); a lens offset shifts the picture right so the zone test holds. Tested at 1024 × 768: whole desk in MAIN, whole slab in DECK, no text clipped, every target 44 px.

## 4. Changes and their devices

Each change has its own device, made by a named object of this desk and readable in one still of its middle frame. None is shared; there is no iris, wash, fade or wipe, and no ring or square-speck vocabulary outside the rows that name it. The camera travels in mm on `easeOut`; marks are flat token colour, no alpha, nothing under 6u, 256 live at most, stepping at 24/s, gone within 700 ms of `busy` ending.

**Common rules.** *Skip:* a key or click during a change cuts it to its end state at once; the input is then handled in that state and plays its own change in full; pointer movement never skips. *Reduced motion:* every row is one cut, no marks; the frame after the cut equals the frame 1 s later. *Lettering:* the display line lands before `busy` ends; body lines follow outside it, a line per 30 ms step.

| Change · input | Object | What moves, and the marks | Time |
|---|---|---|---|
| First paint, loading (E1) | the record's lead-in groove | Server HTML paints `bed`, the name block, the top line and one flat SVG disc where MAIN's platter will stand (same ellipse, from `shots.ts` constants). A jade ring on its rim is cut clockwise by load progress; at ready the ring is whole and the label reads the name. Mono line under it: `LEAD-IN`, then `READY`. No spinner, bar or percentage | as loading takes |
| Arrive (E2) · none | the lantern | Start: first paint as it stands (name block, role, top line, SVG disc) and the unlit lantern; the server-painted lettering holds its rects and never re-enters. The tassel drops once and swings three damped swings; the lantern lights (halo in two steps). Its light reaches the objects nearest first and each is brushed in: outline strokes draw along their length in 4 steps, then washes fill flat: deck 0.3 s, single and tea set 0.6, crate 0.9, wall core 1.1 (leaves with it), flanks 1.4. The platter starts turning as the deck lands; steam rises last. Marks: the drawing strokes themselves and the swinging tassel; no confetti. 熊浩辰's silk settles at 0.9 s; the cue lands at 1.6. By day the same: the tassel drops and swings, the lantern stays unlit, and the objects are brushed in at the same times in the same order, the wall's `glass` at 1.1 s as daylight | 2.0 s |
| Crate open · click the crate, Enter | the sleeves | Riffle: sleeves tip forward one per step, each throwing two echoes of its outline; the camera travels to CRATE behind the front sleeve. 40 paper flecks off the sleeve tops | 0.4 s |
| Browse · hover, ↑ ↓, wheel | one sleeve | It lifts; its two neighbours lean away 6°, 2 steps; numeral and title cut | 0.12 s, not `busy` |
| Choose · click, Enter, 1–6 | the disc | It slides from its sleeve and flies to the platter, the camera behind it to DECK; 7 jade echoes of its outline | 0.7 s with the next row |
| Record to the deck | the platter | The disc lands, one jade ring runs from the rim to 1.6 R, the platter spins up over one turn, 渝 stamps beside the title with 10 specks | inside Choose |
| Arm as cursor · pointer radius, ↑ ↓, 1–5 | the tonearm | The arm, raised 6 mm, swings in 3 steps to the band; its hard shadow moves on the record; the band lights `jade` all round; the stylus leader (1.5u jade, from `anchors().objects.stylus`) swings with it to that band's row, which enlarges in place | 0.12 s, never `busy` |
| Needle drop · click, Enter | the stylus | It dips 100 ms; the camera falls with it to the track's pose; nine groove rings run out from P past the rim; 96 specks fan from the tip | 0.4 s; body by 0.8 s |
| Track to track · ← → | the stylus and the land between bands | Skip: the arm lifts 8 mm (2 steps) while the record keeps turning, crosses the land and sets down. The stylus leaves one skid: a paper arc, 4u tapering, about 120° round the disc from the old band to the new; 16 dust specks fly off along the tangent. The camera travels to the new pose; the list re-sets. No rings | 0.4 s |
| Open the notes · `F`, `LINER NOTES` | the record's sleeve | It rises from the crate, comes to the camera turning over in 4 steps; its back, a `sheet` plane, fills the text side and becomes the page (§8); the cover stays in view throughout. Pushes `/projects/<slug>` | 0.5 s |
| Back, track to DECK · Esc | the arm | Lifts and parks; the camera rises; the band stays lit; no rings | 0.3 s |
| Back, notes to DECK | the sleeve | Turns back over and drops into the crate | 0.4 s |
| Back, DECK to CRATE | the disc | Flies home into its raised sleeve, 3 echoes | 0.5 s |
| Back, CRATE to MAIN | the sleeves | Riffle in reverse, last-picked sleeve left 20 mm proud | 0.3 s |
| Ask open · `Q`, the single, `ASK` | the jade single | It lifts from its cradle and flies to the spindle. Being clear jade under the lantern it throws a jade light patch on the slab, which travels under it and settles as a ring round the platter; what lies under the single shows through, tinted. The leaves stop swaying and the lantern drops one halo step: the room listens. 问 on its label is brushed stroke by stroke (6 strokes) as it lands | 0.6 s |
| Ask answer · drop on a question band | the stylus on the single | The stylus plays the band inward; the answer sets under 答 a line per step, in time with it; the leaves sway at 8 steps/s while it writes and still when done (§10) | 0.4 s a bar |
| Ask close · Esc | the single | Flies back to its cradle; leaves and lantern resume | 0.4 s |
| Theme · tassel, `NIGHT · DAY`, `T` | the lantern | The tassel is pulled (dips 30 mm, springs back); the lantern goes out or lights; tokens re-tone in 4 steps of 60 ms, wall first, then objects, then lettering: day comes through the glass | 0.24 s |
| Weather | the awning | §5 | 4.8 s |

**The middle frame (axis 4).** The capture at half of each row's time holds three things at once: the cause (the named object, off its rest), its mark, and the consequence. A frame showing only a reveal edge or a moved camera fails.

| Change | Cause · mark · consequence |
|---|---|
| Arrive | tassel off plumb, first halo step · strokes part-drawn, ends showing · deck washed, crate in outline, flanks bare |
| Choose | disc in the air clear of its sleeve · jade echoes · platter empty, sleeve still raised |
| Arm cursor | arm raised between two bands · its shadow apart from the stylus · leader between two rows, one shrinking, one growing |
| Track to track | arm lifted over the land, a gap between stylus and shadow · skid arc half drawn, dust at the tip · old band dimmed, new one unlit |
| Open the notes | sleeve edge-on, half turned · cover and `sheet` back both visible · title on the back |
| Ask open | single in the air · jade light patch under it on the slab · lantern one halo step down, 问 part-brushed |
| Ask answer | stylus part-way along the band · band bright behind it, dull ahead · 答 half set |
| Theme | tassel at the bottom of its pull · wall in the new theme, objects in the old |
| Weather | posts up, cloth absent · jade wireframe · camera part-way to the rain pose |

**The jade single.** A 7-inch disc of clear jade glass, label 问 in `letter`. At rest it stands in its cradle in `jadeDeep` with one `jade` rim line, unlit. Hover or focus: jade outline and the pointer tag `问 ASK · Q`. Opened, it lies on the spindle, over a record if one is on (it answers on that project) or on the bare platter (on Alex). Its bands are that scope's ready questions, outermost first, then one blank band for a typed question (§10). Only it and the disc on the platter may print in lit `jade`, it only in ASK.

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

**Glyph rain.** The only treatment; `?rain=2` (wedges) is deleted. A stream is 6 to 14 ASCII cells in the mono face, in `rain`, leaning 16°, falling one cell a step at 12 steps/s. Cell pitch 24u and glyph height 22u or more, so a reader sees characters. Head `|`, then `!`, `/`, `;`, `:`, `'`, `.`, thinning by glyph, never by opacity. Punctuation only: no stream can read as a word or a fact. 36 streams at V16 and 56 at V21 or V32, over the whole frame in every shot. One stream in eight, one at a time, is led by an upright 雨 at 40u in the Chinese face.

**Landings.** Each stream ends at a real surface in perspective: the floor, or the awning. Floor landing, 4 steps: `.`, `( )`, `(   )`, gone; 14 live at most; none within 60u of another. Awning landing: `.` then `'`; drips `'`, `:`, `.` fall from the valance's points.

**Keep-out: the letters only.** No rain cell, landing or drip within 8u of a line box of live text. The stage passes one rect per text line (not per zone) through `setKeepOut` on layout and on every lettering change, so rain runs between lines. Nothing else is kept dry by rule; physically dry: everything under the awning.

**Awning.** One layer of flat cloth canopy on four thin posts outside the table's corners: an umbrella over a tea table, in the desk's tones. Cloth in `top`, underside `topShade`, sagging between ribs (two flat facets per bay); seven ribs showing through as brush lines, and a ridge pole; a valance 60 mm deep on all four sides, cut in shallow points, one `warm` piping line along its foot; tie cords at the post heads; posts in `ink` with a `jadeDeep` edge line. The top plane takes no glaze, wall reflection or tide line (round 4c's smudges): it holds two tones only, `top` and the rib line.

**Arrival, 4.8 s at 12 steps/s,** and the reverse in 3.2 s:
1. *Blueprint, 1.6 s.* 1u `letter` dashes (6 on, 4 off): the plan on the floor, a cross at each post foot, two centre lines, four risers, the eave outline, rib ticks.
2. *Wireframe, 1.4 s.* 1.5u `jade`, hidden edges showing: posts rise, far pair first; edges draw from the corners; ribs from the ridge out. Dashes under an edge turn solid; the rest erase.
3. *Object, 1.8 s.* The cloth fills bay by bay, far to near; the valance drops last and its piping takes `warm`.
A shot change or `W` in the middle cuts to the end pose; nothing half-built is held.

**The pull-back.** In MAIN and CRATE the camera travels to MAIN-R and CRATE-R during the wireframe phase. Tests there: the whole awning, posts and feet in frame with 40u to spare; no awning pixel inside the name block's or the record title's rects let out 16u; no awning solid inside the top band's rects let out 16u; the deck box 22% of frame width or more; the disc rule of §2. Lettering rects are equal to the pixel in CLEAR and RAIN.

**Other shots.** DECK, ASK and the track shots keep their pose and draw no awning object; the table is dry inside the awning's footprint and rain falls everywhere outside it. Every shot shows rain within 2 s of RAIN starting.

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

**Header b (MAIN, about, summary).** 熊浩辰 in one row, 168u, from L+120; `ALEX XIONG` cap 64u at 500, its cap tops overlapping the characters' feet by 20u; one 4u `jade` rule under it; `PROFILE.targetRole` at 24u, 44u below. It covers neither the table nor the lit core, ends at L+624 inside MAIN's zone, and its rects are equal in every weather and across the wide layout; in the narrow layout the characters are 112u and the cap 44u.

**Composed groups.** Lettering that overlaps by design (header b, a word on its character, a numeral behind its name) is wrapped in one `data-group`. Overlap inside a group is the design; its outer bounds may not overlap another group, a text rect or a scene solid.

**Silk.** For Chinese at 96u or more: soft patches, not a band. Each glyph box is split 3 × 3; a fixed, designed mask softens three cells or fewer per glyph, none more than half, never two adjoining in a row, and never 熊's bottom row (its four dots stay four separate marks). A soft cell shows an unselectable copy blurred 0.06 em in a flat mix of 55% `letter` and 45% ground; a 1u `jade` hairline follows one edge of one patch per glyph. Two treated groups on screen at most.

**The top line: a label's side A, not a row of links.** In the top band of every page, identical on every route.

- *Left, from L+48:* four destinations set as side marks and words: `A1 PROJECTS`, `A2 ABOUT`, `A3 CONTACT`, `A4 ASK`. The word is Autarchist 400 capitals, cap 34u, baseline y 62u. The mark is mono 12u in the notch above the word's first letter. Behind `CONTACT` stands 联系 and behind `ASK` stands 问, 82u (2.4 × the cap), in `row`, their feet 16u under the baseline and their left edge inside the word's first letter (references d03-4, d03-6). Words 40u apart.
- *Right, ending R−48:* the theme control `NIGHT · DAY` (mono, `letter`; a `jade` stylus head before the present one); left of it the records index: 唱片 at 34u with `RECORDS` in mono in its notch, then 壹 to 玖 at 34u on a 44u pitch. The numeral of the record in hand (hovered, raised, or on the deck) stands 82u in `jade`, its neighbours shifting aside; hovering a numeral shows that record's `title` in mono under it.
- *Current place:* the item for the present route turns its large character to `jade`, or, having none, takes a `jade` stylus head before its side mark.
- *Fit, wide layout:* tallest glyph 82u, smallest 12u (11 px floor); filled glyph pixels 2.5% of the frame or less; no rect over the wall's core; every target 44 × 44 px or more, the numerals' pitch max(44u, 44 px).
- *Narrow layout, given at 1024 × 768 (u = 0.683 px, frame 1500u × 1125u):* the top band is two rows, y 0 to 150u. Row 1, baseline y 62u: the four destinations as wide (cap 34u = 23 px, characters 82u = 56 px, targets 64u = 44 px tall) from L+48; `NIGHT · DAY` ending R−48. Row 2, baseline y 126u: the index from L+48, numerals 34u on a 66u pitch (45 px), the one in hand 58u. The arm scale moves to y 174u; labels are 11 px (16u), body 16.4 px (24u); the foot band is B−80 to B.

**Groove and stylus: the one furniture construction (axis 3's crop test, H5, H8).** Every label, control, index and legend on every page, canvas or not, is built from three parts of the player and the record, so a 400 × 300 crop of any furniture region shows one whole:
- *Stylus head:* a filled square, 8 px (6 on phones), `letter`; `jade` when its row or control is current, hovered or focused.
- *Groove:* a 1u `rule` line, horizontal, 24u to 240u, ending in a head; `letter` where played.
- *Band numeral:* an ordered row's number (壹–玖) in the Chinese face at 2.4 × the row's cap, `row` at rest, `jade` when current, behind the row's first word as 联系 behind `CONTACT`.

Four uses, and no other label or control form: a **pair** is `LABEL`, groove, head, value on one baseline (`ROLE ──■ Creative Producer · Design Lead`); a **control** is a head, then its word (hover or focus: the head turns `jade` and a 24u `jade` groove draws to its left); a **band row** is numeral and name, the row in play enlarged in place; a **legend** is a pair whose label is a key. No page has a divider, column rule, box or zebra tone between rows: rows part by pitch, and the only long lines are the view's `jade` rule, a stylus leader and the scroll groove. Running text is never ornamented, and a `data-fact` string is never re-cased, truncated or tracked.

| Region | Carries |
|---|---|
| Summary and listing records | band row 壹–陆 behind `title`; the cover's numeral tab; `ROLE`, `DATE` pairs; the link a control |
| Capability list; liner-notes section heads | band rows 壹–肆; 壹–伍 at 96u `jade` |
| Liner-notes and DECK meta | pairs `CATEGORY`, `STATUS`, `DATE` |
| Links, `email`, `RÉSUMÉ · PDF`, `LINER NOTES`, returns | controls; a link's `label` in its own case |
| Previous and next record | a spine: numeral tab, `title`, a head at the outer end, `←` or `→` its legend |
| Key legend; theme control | pairs; a head before the present theme |
| Now-playing line | `warm` dot, a groove as long as the turn's progress, a head, the string |
| Insert card | 联系 behind `CONTACT`; links as controls; `EMAIL` a pair; `CLOSE`, `ESC` a legend |

**Arm scale and way back.** One row at L+48, y 124u, on every page, the same DOM with or without the canvas: the arm's travel from its rest to the run-out. First the way back, a control named for where it leads (`BACK TO THE DESK`, `THE CRATE`, `THE DECK`, `THE RECORD` from Ask over a record), `ESC` its legend. Then the scale: a groove under the stop names `DESK`, `CRATE`, `DECK`, `TRACK`, 40u apart in mono `letter`, a 6u tick at each name and a 10u upright at its left end (the arm rest). One `jade` head sits on the groove at the present stop; the groove behind it is `letter`, ahead `rule`. A stop behind the head is a link (44 px). Off the road the stops are `DESK`, then `PROJECTS`, `ABOUT`, `SUMMARY` or `ASK`; on liner notes the last is `NOTES`; Ask over a record reads `DESK`, `CRATE`, `DECK`, `ASK`.

**The record column (B8), DECK.** Top to bottom in the text zone, sharing no row:
1. Title, Autarchist 500, cap 64u, one line: the cap steps down 4u at a time to 44u until it fits (the three long titles); 渝 seal 56u after it; the view's one `jade` rule under it.
2. Meta: the pairs `CATEGORY`, `STATUS`, `DATE`.
3. `tagline`, body.
4. `LINER NOTES`, a control with `F` as its legend, a 44 px target.
5. Band list, 72u lower: band rows 壹 to 伍 with `WHAT IT IS`, `THE PROBLEM`, `THE WORK`, `OUTCOMES`, `MADE WITH`. The band in play is 0.6 × the title's cap at 450 with its numeral in `jade`; the others 0.45 × that at 400, numerals `row`; pitch max(44u, 44 px) with 20u more round the band in play. Real buttons, one `aria-pressed`. On arrival band 壹 is in play: the arm is over it, never parked.
6. Now-playing line, then the legend, at the foot.

In a track: the track's name is level 1 with the rule; the record's title once, small, on the row above; fields as pairs (`CATEGORY`, `DATE`, …), body 24u; `↑ 1/2 ↓` only when a section has more than one bar. In CRATE: the raised record's numeral and title, level 1. One ruled line per view, always.

**Cue (MAIN).** One: `PICK A RECORD`, mono, on a 1.5u jade leader from the crate's top edge, 24u or more clear of the name block and of every sleeve. It leaves on the first input.

**Now-playing line (E12).** With a record on the deck: a `warm` dot, then, in mono, the record's `title` for one turn of the platter and `PROFILE.name` for the next, cut on the turn by the same JS clock that turns the platter (1.8 s a turn); its groove grows with the turn, so two stills show different lengths. The label on the disc carries both round its ring and turns with it. E12's first frame is taken at phase 0.15 of a title turn (`info().turn`), the second one turn later, both logged. Reduced motion: `title · name` together, still. It also heads the liner notes.

**Legend and weather tag.** Foot band. Left, from CRATE on: the live keys as legends, each key tied to its action by groove and stylus (`↑↓ ──■ BAND`, `ENTER ──■ DROP`, `F ──■ NOTES`, `ESC ──■ BACK`), 32u apart. Right, ending R−48: `晴 CLEAR` or `雨 RAIN` with the legend `W ──■ HOLDS` or `RELEASES`, the character 36u in `jade`. The tag names a state of the scene, never a place, time or temperature.

**Hover and focus.** Hover: a DOM item's mark turns `jade` (its stylus head, numeral or large character; its small words stay `letter`); a scene object takes a `jade` outline and a mono tag at the pointer naming the action (`CRATE · OPEN`, `问 ASK · Q`, `LANTERN · DAY`). Focus: the same, plus a square 1.5u `jade` outline 4u out. No browser default ring, no underline (the rule is taken), no pointer-hand-only signal.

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
1. Click the crate, or Enter: sleeves riffle, camera to CRATE, the arm scale's head moves to `CRATE`.
2. Click a sleeve, or Enter, or its number: the disc flies and lands, camera to DECK, title, seal, tagline and band list set, band 壹 lit. Project facts are on screen here (E5c).
3. `F` or `LINER NOTES`: the sleeve turns over into that record's liner notes (E5d). Or Enter: the needle drops on the lit band and that track's text sets.

Three inputs; four if the visitor moves the arm first. From MAIN, keys 1 to 6 go straight to input 2's result.

**Without the 3D path.** `A1 PROJECTS` (or `P`) opens the listing and `A3 CONTACT` (or `C`) the insert card, each one input from MAIN, plain links that work with no script; `A2 ABOUT`, `A4 ASK` likewise.

**Back (E10).** Two things, kept apart. *Browser back* is native history, never intercepted. *The in-app return* (Esc and the labelled control) goes one level up the road: notes to DECK with the same record; track to DECK; DECK to CRATE with that sleeve raised; CRATE to MAIN. When the entry behind is that very state (`history.state.from` says the visitor came by the road) the return is `history.back()`, so band and bar are restored exactly and browser back does the same. On a page loaded directly the return is a plain link to the level above in its default state (`/?record=<slug>`, band 壹; `/` from the listing, about and summary); with no deck (phone, no WebGL) the notes' return reads `BACK TO THE RECORDS` and leads to `/projects`. On MAIN the record last in hand stays marked: its sleeve stands 20 mm proud, its numeral stays `jade` at 82u in the index (kept in `sessionStorage`). Test: the frame after the last back differs from E3 only by that mark, and a further Enter then Enter returns to that record.

**Placeholders 柒 捌 玖.** Blank `row` sleeves with their numeral and `NOT YET PRESSED`; in the index they print in `row`. Click or keys 7 to 9: the sleeve shakes ±8 mm three times in 240 ms and the pointer tag reads `NOT YET PRESSED`; URL and shot hold. They state no fact, have no page, and appear in no listing, sitemap or summary row.

**Activation off the road.**

| Thing | With the desk mounted | On a DOM page, or with no canvas |
|---|---|---|
| Index numeral 壹–陆 | Choose that record (DECK) | a link to `/?record=<slug>`; to `/projects/<slug>` on phones and with no WebGL |
| Index numeral 柒–玖 | the shake | no link; the tag `NOT YET PRESSED` on hover or focus |
| `A4 ASK`, `Q` | Ask open, over the record on the deck if any | a link to `/?ask=1` (from liner notes, `&record=<slug>`) |
| Ask with no WebGL, any width | — | §11's SVG Ask sheet |
| Keys while a text input or the insert card holds focus | only Esc, Enter and Tab act; letters and digits type | the same |

## 8. The project page as liner notes

One sheet: the back of that record's sleeve, with the record drawn out of it. Ground `bed`; top line, arm scale and return as everywhere. Two columns at V16, the left one sticky.

**Left column (L+48 to L+760), the record.** The cover, 440u square at L+48, y 180 to 620, exactly as on the sleeve: same painting, same tab with 壹–陆 and `01 SONG OF MAKA` strip, same ink rendering. The disc, drawn in SVG, 400u across, centre at L+560, y 400: out of the sleeve's mouth until its whole label (r 66u, carrying `title` and `PROFILE.name`) is clear, its rim at L+760. Its five bands are the section index: the band in view is `jade` with a stylus mark, and a `jade` leader runs from the mark to the band list, as on the deck. Under the cover: the now-playing line (y 644), then the band list 壹 to 伍 (y 690 to 930, rows of max(44u, 44 px)), which holds the targets and scrolls to the section.

**Right column (L+808; text block 860u wide), first screen at V16.** The mandatory facts, in the catalogue's words, end by y 600 for both captured projects, Song of Maka and Tencent Games:

| y (u) | Row | Song of Maka · Tencent Games |
|---|---|---|
| 180–276 | `title`, Autarchist 500, cap 96u, one line (the cap steps down 8u at a time to 64u until it fits L+808 to R−48); 渝 56u after it | "Song of Maka" · "Tencent Games" |
| 296–300 | the page's one `jade` rule, the title's width | |
| 320–344 | meta: three pairs | "puzzle adventure", "in-progress", "2021–Present" · "event · ux design", "completed", "2023" |
| 364–452 | `tagline`, 32u on 44u, two lines at most | 62 characters · 68 characters |
| 484–520 | the pair `ROLE` | "Creative Producer · Design Lead" · "Game Operations Intern" |
| 548–592 | each of `links`: the pair `LINK` with its `label`, a 44 px target | "Project page" · "Project page" |
| 640–1040 | the slot | below |

*The slot.* The composed element stands in the slot only if its whole box fits 1064u × 400u with no text under 11 px. Otherwise it is the first block under the fold, up to 640u, and the slot holds track 壹's head and the opening of `summary`; until fitted, both captured projects take this course. Where the frame is 2400u or wider (V21, V32) the element stands on the first screen in a third column, L+1760 to R−48, y 180 to 1040, so the added field holds work.

**Then the five tracks, in order,** each headed by its numeral at 96u in `jade` with its name at 450 beside it: 壹 `summary` · 贰 `problem`, `constraints`, `team` · 叁 `contributions` as a list parted by pitch, each row led by a `row` stylus head · 肆 `outcomes` likewise · 伍 `tools`, `skills`, `links`. An absent field leaves no row and no label.

**Foot, and fixed at the right of the arm scale:** previous and next record, each as its spine (§6's table); keys `←` and `→` (no bracket character appears in chrome). The six wrap round; placeholders are skipped.

**Handoff (axis 5c).** The sleeve that turned over in §4 is this page's cover: its box on the last frame of the turn equals the cover's DOM box within 2 px. The record's `title` and numeral carry it across: both are on screen in E5c (the record column and the index; DECK is overhead and shows no cover), through the turn, and on E6's first screen. The painting joins at the turn. Loaded directly, the page is the same without the turn.

**One composed element per project,** particular to it and of the set: whole catalogue strings, unedited, set on the record's own geometry; no excerpt enlarged, no picture invented.

| Project | Element |
|---|---|
| Song of Maka | its six `outcomes` set round six rings of a large disc, outermost first |
| Chu Yu Hong | a sash down the cover's left edge, `warm` line on `sheet`, carrying `constraints[0]` and `team` set vertically |
| Tencent Games | the disc with three cut bands for the first three `contributions` and one smooth, uncut band carrying `constraints[0]` |
| NYU Welcome 2022 | its eight `contributions` as one spiral line from lead-in to label |
| Shanghai Noir | a test pressing: a blank `sheet` label with `outcomes[0]` round its ring |
| ProcGen Dungeon | `tools` and `skills` in eight square cells parted by space, a stylus head at each cell's corner |

Each element's strings also print as ordinary rows in their track, so it is never the only reading of a fact.

**The scrolled screen.** The record column stays; the band in view changes; section heads are display scale, all else body or label. The scrollbar is a 2u `rule` groove with a square `jade` thumb.

**Full colour.** The cover prints in ink tones at rest, so E6 holds the palette. The full-colour image shows only inside the cover's 440u aperture, while the pointer or focus is on it or the control `ARTWORK` is pressed. Tencent Games has a painted cover and no colour image.

## 9. Listing, about, contact, recruiter sheet

All four use §6's top line, arm scale, construction, faces and tokens; none has a card, panel or default list.

**Listing, `/projects` (E7): the crate laid flat.** Level-1 line `唱片 RECORDS` with the rule. Six sleeves face on, in one row at V16, each 272u wide: cover 272u square with its tab, then `title` (450, cap 22u), `role` (two lines at most), `tagline` (body 18u, three lines at most), the pair `DATE`. The whole sleeve is one link to its liner notes; hover lifts it 12u and outlines its tab in `jade`. Under the row, three blank sleeves at half size, `NOT YET PRESSED`, not links. Test at V16: all six sleeves and their three lines inside one screen, no scroll. In the narrow layout the row wraps to three by two.

*Six compositions (axis 5b).* The covers are the painter's ink prints of the six artworks. The manifest names each in one line: dominant shape, axis (upright, level, diagonal, centred), where the mass sits on a 3 × 3 grid, where the title sits. No two share more than two of the four; a pair that does is re-cropped or re-toned in the painter, never redrawn. `E7-covers` sets the six side by side, and their 3 × 3 tone signatures (light, mid or dark) differ pairwise in three cells or more.

**About, `/about`.** The liner-notes grid. Left: a disc whose label reads 熊浩辰 and `ALEX XIONG`. Right: header b, then `PROFILE.about`, four paragraphs as written; `capabilities` as band rows 壹 to 肆; `links` as controls.

**Contact: the insert card.** A `sheet` card, square corners, 1.5u `ink` edge, that slides up from the foot in 4 steps over any page, the page behind held still and toned one step down (flat, no blur). On it: 联系 at 168u behind `CONTACT`; `PROFILE.links`, `email` and `RÉSUMÉ · PDF` (to `resumeUrl`) as §6's table says. Lettering on the card is `ink` in both themes. Focus is held inside; `CLOSE`, Esc and browser back close it. With no script it is a section at the foot of every page that `#contact` scrolls to.

**Recruiter sheet, `/summary` (E9, H5, H2), also `/` when the renderer fails.** A condensed sheet in the same system, top to bottom:
1. **The desk, as a still.** A band across the full viewport width, y 150 to 710 (560u), holding the wide plate, rendered from the scene per theme (`public/v4/plate-summary-dark.png`, `-light.png`; 3840 × 560 px and 2×; made by `spikes/make-plate.cjs` from a new `PLATE` shot). In it the whole desk stands on its foot and contact shadow with its sides, supports, crate, deck with a disc in `jade`, lantern, tea set and single, inside plate x 1380 to 2460, y 40 to 520; all else is wall, leaves and floor, and no lettering stands on it. Drawn with `object-fit: cover`, centred: the narrowest window any viewport from 768 px shows is the central 1500 plate px, so the desk is always whole (V16 shows 1920 px, V21 2580, V32 all, the wall reaching both edges). `srcset` serves the 2× file wherever the band is taller than 560 device px, so no source pixel is enlarged at the rubric's viewports.
2. Header b beneath the band, from L+120, y 740; then `PROFILE.summary`.
3. `capabilities` as band rows; then the six records as band rows: numeral 壹–陆 behind `title`, cover 96u with its tab, the pairs `ROLE` and `DATE`, `tagline`, the link as a control; the row is a link to the liner notes.
4. `links`, `email`, `RÉSUMÉ · PDF` as controls.

Every furniture region here is §6's construction, with no divider; its real crops are passed first (§14, prototype 9).

On `/` after a failure a mono line under the top line reads `THE DECK NEEDS WEBGL · THIS IS THE SUMMARY`. The sheet has the theme control, and the weather tag is absent (no weather runs). Tests: the crop test of axis 3 (test 17); `jade` present in the plate's disc, the rule and the arm scale's head; the plate's desk box wholly inside the band at V16, V21 and V32, both themes.

## 10. Ask

The model is a record: the jade single (§4). It is played, not chatted with (H10). There is no panel, bubble, avatar or message list.

**E11's three frames.**
1. *At rest:* MAIN, the single in its cradle, unlit; hover gives the outline and `问 ASK · Q`.
2. *Opened:* ASK. The single on the spindle, lit `jade`, its bands the ready questions. Text zone: `问 ASK` at level 1 with the rule; under it the scope in mono (`ON SONG OF MAKA`, or `ON ALEX XIONG`); then the questions as a band list, exactly as a record's bands: the arm is the cursor, the stylus leader ties the band to its row, Enter or a click drops the needle. Last row: the blank band, `CUT A NEW QUESTION`.
3. *Answered:* the stylus rides the question's band; the question stays as the level-2 line; under 答 (96u, `jade`) the answer; above it one mono label, always: `PRESSED · WORD FOR WORD`; under it the pair `DREW ON` and the field names. Over a record, the bands of the record beneath that hold those fields light through the single.

**The answered frame, and long answers.** The answer stands in ASK's zone, y 380 to 900 (14 lines of body). A longer answer is cut into bars at whole rows or paragraphs, never mid-string. The stylus is the continuation: it rides the question's band inward one step per bar; `↓`, the wheel or the control `NEXT BAR` moves it on, `↑` back; the label `BAR 1/3` stands under the answer and the last bar ends with `DREW ON`. The longest pressed answer (question 7 over Song of Maka) is captured bar by bar.

**Pressed answers** are catalogue and profile strings, read from the two files at build time and printed unmodified under mono field labels; no model is called. Test: each printed string equals its source string.

**A typed question (this build: no improvised answer is ever displayed).** The blank band is drawn smooth and uncut in `rule`. Choosing it opens one line of input on the band's row, no key needed (mono, square, a `jade` caret; Enter sends, Esc leaves; §7's key rule holds). On send nothing leaves the browser: the typed question stays on screen as the level-2 line under the label `YOU ASKED`, the stylus drops on the blank band, finds no groove, slides across it in 3 steps and rests on the first pressed band, which lights. Under 答's place, in mono: `IMPROVISED ANSWERS ARE NOT CUT YET · THE PRESSED TRACKS STILL PLAY`. Reduced motion: the stylus cuts to the first band; the line shows. Every pressed question still answers (H10).

**The live path, later, not built now.** It waits on the owner's key, spending cap and resume ruling, and on grounding for every fact class of H6: each title, role, date, client, metric, outcome and link in an answer must equal a string in the two files (or his settled resume text) before display, or the pressed fields show instead. Its label will be `IMPROVISED · WRITTEN BY THE MODEL`; an error or 8 s gives the unavailable state.

**L5.** Three questions put to the single: one pressed on the bare platter, one pressed over a record, one typed. The log sets each pressed answer beside its source strings, and for the typed one the question and the unavailable line.

**Ready questions: draft, awaiting the owner's approval.** The question wording is mine; every answer is the named fields, whole and unedited, read from the files by the build.

| # | Question | Pressed answer: the fields, in order |
|---|---|---|
| 1 | Who is Alex? | `PROFILE.summary` |
| 2 | What does he do? | `PROFILE.targetRole`, then `capabilities` as rows |
| 3 | How did he get here from games? | `PROFILE.about[1]` ("I started in games…") |
| 4 | What is he building now? | `PROFILE.about[2]` ("Now I'm at Cornell Tech…") |
| 5 | How do I reach him? | `PROFILE.links`, live, and `email` |
| 6 | What is this record? | its `tagline`, then `summary` |
| 7 | What did Alex do on it? | its `role`, then `contributions` as rows |
| 8 | What came of it? | its `outcomes` as rows |

Questions 1 to 5 are the bare platter's bands, 6 to 8 a record's; each is followed by the blank band.

## 11. Phone layout under 768 px

No canvas and no WebGL: every route is a DOM sheet under a still of the desk. One column, 20 px margins, body 16 px or more, targets 44 px or more.

- **The still.** A second plate, framed for phones (`public/v4/plate-phone-dark.png`, `-light.png`; 1560 × 1170 px, 4:3, from a `PLATE-P` shot): the whole desk and its contact shadow inside plate x 125 to 1435, y 140 to 1030. Drawn at the screen's full width and its own 4:3, never cropped; per theme. It heads every route.
- **Top line.** Two rows under the still: `ALEX XIONG` with 熊浩辰 (64 px, silk on one character) and `NIGHT · DAY`; then `A1 PROJECTS`, `A2 ABOUT`, `A3 CONTACT`, `A4 ASK` as four equal targets, a `jade` stylus head before the present one's side mark. The large 联系 and 问 stand behind their words at 48 px. The arm scale follows.
- **`/`** is the summary sheet (§9).
- **Project sheets.** Still, top line, then cover (full width, with its tab), `title` with the rule and 渝, meta, `tagline`, `role`, links: axis 5's first-screen facts within the first two screens at 390 × 844, title and tagline within the first. Then the five tracks; the disc index becomes a sticky row of 壹 to 伍 at 34 px, the section in view `jade`. Previous and next record at the foot.
- **Listing.** Six rows: cover 96 px, `title`, `role`, `tagline`. Placeholders as three small blank sleeves.
- **Ask, `?ask=1`.** A sheet: the single drawn flat in SVG with its bands; the ready questions as rows; a tap sets the pressed answer under 答 beneath its question with the pressed label; the blank band takes a typed question, keeps it on screen and shows the unavailable line. Over a record when opened from a project sheet. The same sheet serves any width when WebGL is unavailable.
- **Contact.** The insert card, full width, from the foot.

Tests at 390 × 844 and 360 × 640, both themes: no horizontal scroll; no text under 11 px; every route reachable from the top line in one tap; a project's facts equal the catalogue strings.

## 12. Light theme

The same room by day. It is the dark theme re-toned token by token (§2's table), the scene included, and nothing else: same geometry, poses, line weights, lettering rects, devices and motion. The equality test covers hardware and chrome only: with the light layers hidden in both themes (halo, glaze, floor wash, wall reflection, shadows, shade sides), the edge masks of objects, wall, leaves and lettering are equal. Light is the one thing a re-toning changes: the lantern's halo and wash at night, the wall's reflection by day, shadows by §2's one light per theme. Every change of §4 runs by day with the same objects in the same order.

What the re-toning means in the scene:
- The lantern is out: body `warm`, no halo, no floor wash. Light comes through the wall: `glass` is the lightest large tone.
- The disc on the platter is the largest area of `jade` and the strongest mass in the frame: "largest lit object" reads by day as "largest jade object, highest contrast against its ground". Sleeves print in `row`, the raised one in `sheet`.
- Leaves stay darker than the wall; tide lines, dry breaks and tooth are the same.
- Lettering is `letter` on `bed`, flank or `glass`: 7:1 for body, 4.5:1 for labels on each ground it meets. Where the name would stand on `glass` under 7:1 the pose is fitted, not the colour.
- L2 on the slab top: 1.6:1 or less; the wall's reflection decal is the only light on it.

**The control (H9), visible on every route.** `NIGHT · DAY` in the top line, a `jade` stylus head before the present one; key `T`; and in the scene the lantern's tassel, which shows `LANTERN · DAY` or `LANTERN · NIGHT` on hover. First visit follows `prefers-color-scheme`; the choice is kept in `localStorage` and set on `<html data-theme>` before first paint, so E1 never flashes the other theme. The scene takes it through `setTheme`; the change is §4's row.

## 13. Rulings

On the seven spec points held in `RESUME.md`, each taking the reading nearest `owner-direction-final.md`.

1. **The block against 4:3.** Retired: every measure is from a viewport edge or a scene anchor; 4:3 has the narrow layout.
2. **Text inside the shot's rect, chrome outside.** Chrome lives in the top band, the scale's row and the foot band; content in the shot's text zone, which the zone test covers.
3. **Largest lit thing against lit glass.** The floor on lit glass is deleted; the wall is ground, held to §2's ceilings; the disc is the largest lit object.
4. **Nothing clipped.** §3's "whole or absent".
5. **The whip's 200u rule.** Withdrawn. In Choose, from 30% of the flight the disc's centre stays inside the middle 60% × 60% of the frame and ends within 40u of DECK's disc centre.
6. **Chrome at V21.** Chrome and text zones pin to the viewport's edges with V16's margins in u; §3's lens offset is the only correction.
7. **A press during Arrive or the arm cursor.** Arrive: a press cuts it to its end state and is then handled there in full, so Enter during Arrive opens the crate. Arm cursor: never `busy`; a press while the arm travels acts on the band it is heading for.

## 14. Acceptance tests and build order

### Tests

Run by `capture-v4.cjs` or a unit test; V16 dark unless said; "themes" = both; "widths" = V16, V21, V32. Each names the evidence it is checked on.

**Axis 1, impact; H2, H3, H8.**
1. E3 scaled to 320 px wide: platter ellipse, arm and crate each separable as blobs; the disc is the brightest area over 1% (E3, widths, themes).
2. Disc rule of §2, its three clauses (E3, E5a; `info()`).
3. Empty field 35% or more of MAIN (E3).
4. Name and role present as DOM text and 7:1 on their ground (E3, widths, themes).
5. E1 holds the SVG disc and lead-in ring, no `progress`, spinner or percentage node; E2's start frame holds the name, role, top line, SVG disc and unlit lantern, its middle frame §4's three things, its end frame MAIN; the name's and role's rects are equal in E1 and all three (E1, E2).
6. L2: A:B 1.6:1 or less, nothing clipped on the slab (L2, themes).
7. Pose equal in mm across widths; in MAIN, DECK, ASK and the summary plate the slab, plinth and every object are wholly in (by 8u, from `info().boxes`) or wholly out, so every edge pixel is wall or floor; no stretched node (E3, E5c, E9 at V16, V21 and V32, themes).
8. No node, class or texture of the printing idea renders: grep of built DOM for `sheet-edge`, `perf`, `bail`, `stub`; a reviewer's pass over every capture (all E; H8).

**Axis 2, flow; H1.**
9. Input log: MAIN to project content in three inputs, each followed by a pixel change of 3% of the frame or more and a move of the arm scale's head (L1, E5a–d).
10. One cue node in E3; it goes on first input (E3, E4).
11. Hover on crate, sleeve, deck band, single, tassel and every top-line item changes pixels and shows a tag or `jade` (E4).
12. The arm scale is on every route, Ask and canvas-free pages included, with one `jade` head; every non-home state has a return naming its target; with focus in the typed-question input, letters and digits change no state (E5–E9, E11).
13. `A1 PROJECTS` and `A3 CONTACT` each reach their view in one input from E3, with scripts on and off (E7, E8).
14. By the road, the in-app return three times from the notes restores DECK (same slug, band), CRATE (same sleeve raised), MAIN (same record marked), as does browser back; on a directly loaded notes page the return links to `/?record=<slug>` and browser back is not intercepted (E10, L1).
15. Arrive ends within 2.0 s plus a frame; a key 50 ms in gives the end state, then its own change (E2).
16. Each placeholder shakes, changes no URL and exposes no link (E5a).

**Axis 3, chrome; H10.**
17. Crop test. Every chrome node carries `data-device` (a row of §1's table) and every part of §6's construction `data-part` (head, groove, numeral, tab, disc). The script cuts 400 × 300 crops on a 200 px grid over the furniture regions of E3, E5c, E6, E9 and E11, first and scrolled screens; a crop holding a label, control, index or header node must hold one whole part, and none holds a straight line over 240u other than the `jade` rule, a leader or the scroll groove. The crops go on a sheet for the reviewer (E3–E9, E11, themes).
18. No `border-radius`, `box-shadow`, `backdrop-filter`, gradient or square-bracket text in computed styles and text nodes of chrome; `filter: blur` only on silk copies (all DOM captures).
19. Focus on every control draws the square `jade` outline; no default ring (E4, E6, E9).
20. Silk: §6's cell rules; 熊's bottom third holds four separate blobs; the real copy is selectable (E3, themes).
21. Top line: rects equal on every route at a given width; fit numbers of §6 (E3–E9, widths).

**Axis 4, interaction; H1, H10.**
22. Each row of §4: `Cut.kind` unique; its half-time frame holds the three things §4's table names, judged by the reviewer; against `?fx=0` it differs in the cells its device should reach (floor 8% of 48 × 27 cells; arm cursor 3%); ring marks only in the rows that name one (loading, Record to deck, Needle drop, Ask open); no mark under 6u (E2, E5a–d, E10, E11).
23. `busy` lasts the Time cell plus one frame; marks 256 or fewer, none 700 ms after (all sequences).
24. Reduced motion: for every row the frame after equals the frame 1 s later (all sequences).
25. Arm cursor: a still holds one lit ring, the leader's two ends within 4u of the stylus anchor and the enlarged row (E5c).
26. Now-playing: the first frame at phase 0.15 of a title turn shows `title`, the second one turn (1.8 s) later shows `PROFILE.name`; the logged angles agree and the label has turned (E12).
27. Ask: E11's three frames in order; the single is a scene object in frames 1 and 2; no element with chat roles or bubbles; with no key a typed question stays on screen with the unavailable line, the stylus on the first band and no request sent; the longest pressed answer reads to its end bar by bar, no line clipped (E11, L5).
28. Weather: §5's states and lengths within ±0.5 s; `W` holds 60 s; arrival 4.8 s ± 0.2 with a capture per phase; rain in every shot at §5's count and glyph height; §5's keep-out and pull-back tests; lettering rects equal in CLEAR and RAIN (E3 extra frames).

**Axis 5, projects; H6.**
29. Listing: six sleeves with `title`, `role`, `tagline` each, all in one V16 screen; the six covers' 3 × 3 tone signatures differ pairwise in three cells or more, the manifest names each composition, and `E7-covers` shows the six together (E7).
30. Handoff: cover box at the end of the turn within 2 px of the page's; `title` and numeral in E5c and in E6's first screen (E5c, E5d, E6).
31. E6 first screen, for Song of Maka and Tencent Games, holds `title`, `category`, `status`, `date`, `tagline`, `role` and a link, each equal to its catalogue string, whole above y 600, none overlapping; the drawn disc 400u, its label whole (E6, V16 and V21, themes).
32. Previous and next links exist and wrap (E6).
33. The two captured projects each show their own composed element, built of whole strings (E6).
34. Facts: every text node marked `data-fact` equals a string in the two files; every other text node is on the label list in `stage/labels.ts` or in the confirmed set; `git diff main` on the two files is empty (L3, all DOM captures).
35. Pressed answers equal their sources (L5).

**Axis 6, craft; H7, H9.**
36. Hues: every pixel of a capture with lettering hidden is within a small distance of a token or of a blur between two (wall leaves, glaze); `glow` only inside the glaze mask (E3, E5c, E6, E9, themes).
37. Jade of hue 110° to 170° covers a counted, non-zero job in E3, E6 and E9 in each theme: the list of §2 (H7).
38. Ink tests of §2: no equal-pitch equal-weight line field, no dot lattice; the reviewer's three close-ups each show taper, dry break, tide line and the one shadow direction; cast-shadow axes within 15° of the theme's rule (E3 at 400%, themes).
39. Wall: §2's saturation, sprig count and repeat rule (E3).
40. Zones: 97% within ±0.04 lum, no object box inside; body 7:1 and labels 4.5:1 on every ground they meet, in CLEAR and RAIN; no text node under 34u computes to `jade` or `row` (every shot and DOM page, themes).
41. The outer bounds of each `data-group` and ungrouped text rect overlap no other, and no solid from `anchors().solids` within 16u; inside a group nothing is tested; the awning's top holds two tones (E3 rain, E5c, T1).
42. DECK's disc equals `shots.ts`'s fitted number ± 10u and no larger disc passes test 7; T1 headshell 300u or wider, clear of the foot band (E5c, T1).
43. Themes: light layers hidden, the edge masks of dark and light are equal; Arrive by day brushes the same objects at the same times; the control is in the DOM on every route (E2, E3, E5c, E6, E9, E11).

**Axis 7, consistency; H5.**
44. Three font families in computed styles and canvas text across all routes; `document.fonts.check` passes for each role; Chinese from XiaoWei, not a fallback (all E).
45. CSS variables `--nd-*` equal the shader's ink table and the cover painter's, per theme, by a unit test.
46. Chrome margins in u: top line 48u from both viewport edges, foot band 40u, at every width; every target 44 × 44 px and no text under 11 px, at the widths and at 1024 × 768 (E3, E5c, E9).
47. Summary: the plate's desk box inside the band at the widths and at 1024 × 768; header b beneath it; top line, arm scale and band rows present (E9, themes).
48. Phones: tests of §11.
49. Bar: `npm run lint`, `npm run build`, `npm run test:unit`.

### Capture manifest (the rubric's evidence set)

`capture-v4.cjs` writes every file below as `<ID>-<state>-<viewport>-<theme>.png` with an `INDEX.md`, and exits non-zero naming each missing item; a view the build lacks is listed "absent".

| ID | Files | State, anchor, time |
|---|---|---|
| E1 | V16 dark: 2 | first paint (script held); loading at ready, ring whole |
| E2 | V16 dark: 3; the same 3 by day | Arrive at 0, 1.0 and 2.0 s |
| E3 | V16, V21, V32 × themes: 6, each also at 320 px | MAIN, CLEAR, 10 s idle, pointer outside |
| E4 | V16 dark: 1 | pointer over the crate |
| E5a–d | V16 dark: 4; E5c also V21, V32, light: 6 | Song of Maka: crate browsed to it; chosen; on deck with its column; notes opened from the deck |
| E6 | first screen, Song of Maka and Tencent Games × V16, V21 × themes: 8; scrolled, both, V16 dark: 2 | scrolled anchor `#element` at y 170 |
| E7 | V16 dark: 1, and `E7-covers` | `/projects` |
| E8 | V16 dark: 2 | `/about`; the insert card over MAIN |
| E9 | first and scrolled × V16, V32 × themes: 8; first × V21 × themes: 2 (H2) | `/` with WebGL refused; scrolled anchor `#records` |
| E10 | V16 dark: 1 | the frame after the last return to MAIN |
| E11 | 3 frames × themes at V16: 6; the longest answer by bars; the typed question | at rest, pointer on the single; opened on the bare platter; question 1 answered |
| E12 | V16 dark: 2 | phase 0.15 of a title turn; one turn later; `turn` logged |
| Sequences | V16 dark, each row of §4: 3 | start, half-time, end, timestamped |
| Extras | V16 dark | RAIN in MAIN; the awning's three phases; T1; 1024 × 768 MAIN and DECK; test 17's crops |
| L1 | `L1-input-log.md` | E3 → E5d → E10: each input, frames before and after, share of pixels changed |
| L2 | `L2-lamp.md`, two masks | the rubric's method on E3 V16, each theme, linear luminance: A = mean of the brightest patch covering about 5% of the visible desk top; B = median of the desk top excluding objects and their shadows; A:B, and any clipped region |
| L3 | `L3-facts.diff` | `git diff main` on the two fact files |
| L4 | `L4-*.png` | the baseline's E3, E5c, E6, E9 beside the candidate's, same viewport |
| L5 | `L5-ask.md` | §10's three questions and answers, verbatim, beside their sources |

### API and contract changes (`components/feed/contract.ts`)

- **Removed:** `HeadVariant`, `setHead`; `'fog'` and `'FOG'` from the weather types; `Anchors.fog`; `FeedLook.fog`, `.rain`, `.lantern`, `.brushFont`. When `/` moves to the new stage, also the FEED TABLE members: `printed`, `reprint`, `carriage`, `carriageAt`, `setLamp`, `Anchors.foldY`, `sheetLeft`, `sheetRight`, `rows`, `head`.
- **Kept:** every other member; `setKeepOut` now takes one rect per text line, 8u; the rain poses are the scene's own business under `setShot('MAIN' | 'CRATE')`.
- **New methods:** `setTheme(theme, { instant? })`; `setAsk(on, { over: number | null })`; `setQuestion(band | null)`; `setAnswering(on)`; `setBlankBand('cut' | 'uncut')`; `turnSleeve(index | null)`; `setMark(index | null)` (the last-picked sleeve, proud).
- **New in `anchors()`:** `objects.single`, `objects.tassel`, `cover` (the turned sleeve's box); `solids` names `single`, `awning-edge`, `awning-post`.
- **Events:** `pick` and `hover` gain targets `single` (today's `ask`) and `tassel` (today's `lamp`).
- **`info()`:** `disc`, `lantern`, `crate`, `glass` (area share and median lum each), `weather`, `particles`, `frameMs`, `stylusR`, `zone`, `shot`, `busy`, `turn` (count, phase, angle), `boxes` (slab, plinth and every object), `discU`.
- **Stage:** `stage/labels.ts` lists every interface string in this file; navigation words come from `lib/site/navigation.ts`, which gains `Ask`.

### Prototype first, in this order

1. The disc rule in MAIN and CRATE, both themes.
2. MAIN-R and CRATE-R with the awning clear of the name and the top line.
3. Autarchist 400 as body at 16 px and in the cover painter; if it fails as body, body moves to the mono in sentence case, not to a fourth family.
4. The top line at V16, at 1024 × 768, and over each shot's top band.
5. DECK with the whole slab in frame at every width: the fitted disc.
6. The sleeve turn landing on the DOM cover within 2 px.
7. Glyph rain with per-line keep-out: legibility and cost.
8. Arrive's brushed-in objects inside the frame budget.
9. Both plates; then groove and stylus on one summary record row, the capability list, the links and the arm scale, their 400 × 300 crops passed by a reviewer before any other DOM page is built.

### Split for two engineers, disjoint files

| Engineer | Files | Owns |
|---|---|---|
| Scene | `components/feed/scene/**`, `app/v4-scene/**`, `spikes/make-plate.cjs`, `public/v4/plate-*` | everything drawn in 3D, `info()`, the plates |
| Stage | `components/feed/contract.ts` (lands first; the scene engineer does not edit it), `components/feed/stage/**`, a new `components/notes/**` (every DOM page), `app/**` except `app/v4-scene`, `lib/site/**`, CSS tokens and fonts, `capture-v4.cjs` | lettering, chrome, routes, loading, Ask's text, phones, evidence. Retires `components/print/**` once unused |

Neither edits the two fact files, `content/portfolio-approvals.json` or the rubric. Test 45 is the one seam.

### Unchecked against a render

Everything below was decided on paper from round 4c's stills; none has been seen.

- Every pose, `PLATE` and `PLATE-P` included; T2, T4, T5 were never built.
- DECK with the whole slab in frame: the disc may come out under round 4c's 572u, which the owner found small.
- Groove and stylus: whether squares and short grooves read as stylus and groove, not bullets or sliders; pages with no divider; the arm scale against contra's step counter.
- Light `jade` and dark `row` as display characters: if weak, light ones move to `jadeDeep`, ratio to be measured.
- One shadow direction per theme against the scene as built; the narrow layout.
- The six covers' compositions: not looked at; the signature threshold is untried.
- Ask: 14 lines per bar, the bar cuts, the typed line; the single's size and whether it reads as a record.
- Whether the awning clears the name, the title and the top line from a pleasing MAIN-R.
- The disc rule with a `row` crate and a smaller lantern; `glass` at both hexes; sprigs, tide line, dry break, tooth.
- DECK, ASK and track shots at V21 and V32.
- The top line's word over its character; silk's cells; Autarchist's weights and body legibility.
- Glyph rain: legibility, density, cost. All motion and timing: nobody has watched any of it.
- Liner notes: §8's rects against the real strings in Autarchist; the slot; the third column; the drawn disc.
- The listing on one V16 screen; both plates; header b beneath the band; the insert card; phones.
- Light theme: every contrast figure. Every threshold in the tests.

## Assumptions

Decided without asking:

1. Square brackets round `category` and `status` are dropped (contra's device); each value stands in its own pair.
2. The now-playing line shows `title` and name in turn (E12 requires both).
3. Body text moves from Archivo to Autarchist 400 to hold three families; the cover painter follows.
4. `glass` and `glow` are new tokens; `letter` is split from `sheet`.
5. The lantern's glow is `#F0622E`, in the glaze and wash only, at night only.
6. The model object is a 7-inch jade single in a cradle, smaller than the record.
7. A question can be typed on the single's blank band with no key; this build never displays an improvised answer and sends nothing: the band is smooth, the stylus slides off it and the typed question stays on screen.
8. Eight ready questions, all pressed; none uses resume text or an education line beyond `profile.ts`.
9–20. As the body states them: punctuation-only rain; no awning in track shots; `W` steps weather under reduced motion; ink-tone covers with colour in the aperture; whole-string composed elements; contact as an overlay; one phone still per theme; the last record marked on MAIN; catalogue Chinese (楚雨虹) exempt from the confirmed-set test; the index in the top line; `Ask` as a fourth destination; `NOT YET PRESSED`.
21. DECK shows the whole table, so its disc may come out under 572u: H2's literal reading is taken over the wish for a larger disc, and the size is reported.
22. Groove and stylus is the one furniture construction; no page has a divider; `jade` and `row` never colour a small word and no text token is added; meta is three pairs.
23. Header b stands beneath the summary's plate; phones get their own plate.
24. Previous and next record take `←` and `→` on liner notes.
25. The captured projects' composed elements stand under the fold at V16 until fitted, in a third column at V21 and V32.
26. Margins are in u (64 px at V21), read as "keeps its V16 margins" because the desk scales alike.
27. The covers' compositions were not inspected in this pass.

## Answers to review 11

| # | Changed | Ruling |
|---|---|---|
| 1 | §3, tests 7, 42 | Only wall and floor cross the frame in E3, E5c, E9; DECK's disc is fitted; the plate at V21 is checked |
| 2 | §6, §9, test 17 | Groove and stylus in every furniture region; no dividers; gridded crops, the summary's passed first |
| 3 | §2, test 40 | `jade` and `row` are marks and display characters; small words stay `letter` |
| 4 | §10 | No improvised answer displayed; the live path waits on the key and grounding of every H6 fact class |
| 5 | §4, §12, test 43 | Mask equality with light layers hidden; Arrive by day keeps the sequence |
| 6 | units, §3, §6, test 46 | Layouts by px and aspect; u unless "px"; targets in px; 1024 × 768 given |
| 7 | §8, test 31 | Rects for the two captured projects; facts by y 600; the element only if it fits; disc 400u |
| 8 | §9, §11 | Two plates with desk bounds; header b beneath the band; a `srcset` rule |
| 9 | §10, test 27 | Typed with no key; the no-groove slide and the unavailable line, the question kept |
| 10 | §10 | Bars of 14 lines; the stylus on the band continues; the longest captured |
| 11 | §7, test 14 | The in-app return apart from native history; a default link on direct loads |
| 12 | §7, §11, test 12 | Activation table; Ask's scale; canvas-free Ask; keys while typing |
| 13 | §1, §6 | The rail is the arm scale; legends are groove-and-stylus pairs |
| 14 | §9, test 29 | Compositions named in the manifest; signatures differ; `E7-covers`. Not fully removed: the covers were not looked at |
| 15 | §8, test 30 | Title and numeral carry E5c; the painting joins at the turn |
| 16 | §6, test 41 | Overlap tested on each `data-group`'s outer bounds |
| 17 | §4, test 22 | Middle-frame table; rings only where a row names one |
| 18 | §2, test 38 | One shadow direction per theme; a positive close-up review |
| 19 | §14 | The capture manifest; L2 by the rubric's method; the run fails on a gap |
| 20 | §6, test 26 | E12 taken at a logged phase, one turn apart |
| 21 | §4, test 5 | Name and role hold through Arrive; start frame corrected |
| Also | §3, §6 | 熊浩辰 ends at L+624 inside a zone to L+680 |
| Also | §6 | One label style: the pair |
| Also | §1 | The numeral tab named as the one filled label form |
