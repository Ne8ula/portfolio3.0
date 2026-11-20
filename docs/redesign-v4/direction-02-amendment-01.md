# Redesign v4 — direction 02, amendment 01: spike round 3

2026-11-20 · design lead · for the scene and stage engineers. Amends `direction-02.md` for `owner-direction-03.md`, which outranks it. Where the two differ, this file wins; everything else in direction 02 stands. Nothing here is approved: the owner judges the working spike.

Units as direction 02 (mm; u; block 1776u × 1080u; P; R). Tokens by their present names: field, ink, jade, jadeDeep, wash2, wash3, warm, and paper (the cream the name is set in). "Lum" = relative luminance as a fraction of the jade token's.

## A1. The glass wall

Replaces the blade of §2. The owner: "extend all the way (left to right), so it should be longer than the desk".

| Part | Size and place | Tone |
|---|---|---|
| Wall | one plane, front face z −450; x −9000..9000; y 270..2600 | frosted glass, three zones below |
| Spine (was the blade) | 560 × 300 × 36; x −290..270, y 270..570, z −266..−230 | ink, unlit; carries the slab's back edge |
| Lantern mast | 14 × 14 post at x 200 on the slab's back edge, y 570..1010, then the §2 rod | ink |
| Ribbed panel | plane at z −400; x −9000..−980; full wall height; ribs at 40 mm pitch, each one brush line 1.0–3.2 px. The scene engineer may move its right edge in X to meet A2 and records it | flank; rib lines at most 0.04 lum lighter |
| Awning rail | 1420 × 30 × 30 on the wall, x −820..600, y 1100 | ink, one jade line (A5) |

The desk stays freestanding: 184 mm of floor between spine and wall. The wall has no end and no top in any frame: it passes every frame edge it meets at V16, V21 and V32 (H2: "a floor or backdrop edge ending inside the frame"). The floor is still the field token, not a plane; the wall's base line is the only horizon.

**Zones (MAIN, dark).**

| Zone | Where | Lum |
|---|---|---|
| Core | behind the deck, 900–1100 mm wide, from y 620 up | 0.60–0.70 |
| Mid | 400 mm around the core, a soft fall | 0.30–0.40 |
| Flank | the rest, both ways to the frame edges | 0.08–0.14 |

The record on the platter stays at lum 1.0. Core area is 7% of the frame or more; core plus mid 24% or less. This settles the old contradiction: the glass is the largest lit area, the record is the brightest thing.

**Bamboo.** Shadows only, three layers. Leaves never go lighter than the wall.

| Layer | Edge blur | Lum × local wall | Clusters at V16 |
|---|---|---|---|
| Near | 2u | 0.55 | 3–4 |
| Mid | 8u | 0.70 | 3–5 |
| Far, with 2–3 thin stalks | 22u | 0.85 | 3–5 |

Four to six clusters fall in core plus mid. Sway ±6 mm at 4 steps/s, near and far half a cycle apart; ±14 mm at 6 steps/s in rain.

**Reflection.** One flat band on the floor under the core: jadeDeep, lum 0.25 or less, 300 mm deep from the base line, broken by 3–5 dry horizontal gaps. No leaves in it. The slab-top decal of §2 stays.

## A2. Shots

The wash of §4 is deleted, with `rect`, `out` and `WASH_OUT` as wash inputs. Lettering now stands on real ground: the wall's flank, the floor, or a field the camera leaves empty. The scene engineer solves each pose to the targets, records C, T and FOV in `shots.ts` with the measured boxes, and keeps the pose equal in mm at every viewport.

**MAIN, recomposed.** Lower and more frontal, so the wall reads as in reference 2. Targets at V16, block points:

| Target | Value |
|---|---|
| Pitch, yaw, FOV | 20°–26° down, −20° to −30°, 30° |
| Deck box | 30–33% of frame width, centre at 48–58% x (stands from §1) |
| Platter ellipse | minor ÷ major 0.36 or more |
| Core zone | wholly inside x 660–1320 |
| Ribbed panel's right edge | crosses the frame between x 300 and 420 |
| Wall base line | visible on both sides of the desk, between y 540 and 680 |
| Zone Z1, glass flank | x 48–600, y 96–430: no desk object, no core or mid pixel |
| Zone Z2, floor | x 48–1320, y 900–1080: no desk object, contact shadow or warm wash |

If the deck share and Z2 cannot both hold, the deck share wins: Z2 may start as low as y 940, and the engineer records it.

**Where lettering lives.**

| Shot | Ground | Text zone |
|---|---|---|
| MAIN | Z1 or Z2, by header variant (A4) | as above |
| CRATE | wall flank and ribbed panel, left of the crate | x 48–860, y 110–970 |
| DECK, ASK | the slab top and floor left of the plinth, seen from above | x 48–600, y 110–970 |
| 壹 GROOVE | the wall behind the record: push the label right until x 48–700 holds only flank | x 48–700, y 110–930 |
| 叁 OVERHEAD | slab top, left | x 48–780, y 110–970 |

Zone test, lettering hidden: 97% or more of the zone's pixels fall within ±0.04 lum of the zone's median, and no object box enters it. A zone that fails is fixed by moving the camera, never by painting over the scene.

**DECK and ASK.** Disc 630 ± 10u, centre (1290, 570). The whole plinth, arm and counterweight lie inside y 100–1040, so nothing is cropped at V21 or V32 and the top strip is clear of hardware. 壹 and 叁 may crop the record by design: the cropped part passes the frame edge by 40u or more.

**贰 肆 伍** keep reusing 壹's shot in this spike. Their §3 poses looked at the blade and are void until re-posed.

## A3. Transitions

The iris and the wash are deleted. Each change has its own device, made from things on this desk. The camera travels in mm (C, T and up interpolated on `easeOut`); no second frame is held or revealed through a shape.

| Change | Device: what moves | Particles | Time | Lettering lands |
|---|---|---|---|---|
| Arrive | **Light up.** Frame opens with only the lantern lit. The wall comes on in three flat steps, core first; leaf shadows appear with step 2; platter starts; steam rises | 12 dust motes in the lantern's glow, 3u squares, warm, 600 ms | 2.0 s | name 0.5 s, 熊浩辰 0.9, role 1.2, cue 1.6 |
| Crate open | **Sleeve riffle.** The six sleeves tip forward one per step; the camera travels MAIN to CRATE behind the front sleeve as it lifts | 8 paper flecks off the sleeve tops, 3u, paper, 240 ms | 0.4 s | numeral at 60%, title at 100% |
| Choose | **Disc flight** (kept). The camera follows the flying disc to DECK. The disc trails 5 arc echoes, jade, 2u, 2 steps each | landing ring: 16 specks from the platter rim outward, 2–4u, paper, 200 ms; 6 warm flecks at the 渝 stamp | 0.7 s | title at 70%, 渝 on landing |
| Arm cursor | **Band sweep.** Arm moves in 3 steps; the band lights from the stylus point round the ring: 60°, 180°, 360° | none | 0.12 s | band name on step 3 |
| Needle drop | **The drop.** Stylus dips 100 ms; the camera falls with it from DECK to the track's pose; groove lines of that band flash jade for 2 steps | stylus dust: 24 specks from the tip, 2–4u, paper, 300 ms | 0.4 s | numeral slate at 60%, track name at 100%, body by 0.8 s |
| Track to track | **Groove slip.** The record turns one full turn in 5 steps; 3 jade arcs run outward from P across the record only; the stylus hops a band. Camera travels only if the pose differs | 6 specks at the hop, paper, 200 ms | 0.4 s | old text struck out in 2 steps; new name at 100% |
| Ask | **Leaf pass.** The jade disc flies to the platter; 8 leaf silhouettes, ink, 40–70u, cross the frame left to right once while the camera travels to ASK; the wall's core drops to mid and the disc takes lum 1.0 | the 8 leaves are the particles, 600 ms | 0.6 s | 问 under the last leaf |
| Back | The forward device run backward at the §4 Back times, particle counts halved, lettering struck out first | as forward, halved | §4 | way-back label cuts at 0% |

Rules:

- **Particles.** One instanced buffer, 64 live at most. Flat token colour, no alpha: a particle dies by shrinking to nothing over its last two steps. Motion steps at 24/s.
- **Disc flight.** The whip's 200u rule is dropped. From 30% of the flight the disc's centre stays inside the middle 60% × 60% of the frame, and on the last frame it is within 40u of DECK's disc centre.
- **Inside the change.** `busy` ends when the display line has landed, not when the camera stops. Body lines follow outside `busy`.
- **Skip.** A press during a change cuts to its end state at once; the press is then handled in that state and plays its own change in full. Pointer movement never skips.
- **Reduced motion.** Every row is one cut, no particles; the frame after the cut equals the frame 1 s later.
- `N` (next record) is outside this spike.

## A4. Lettering and interface

**(a) Faces.** All through `next/font/google`, loaded in `components/feed/stage/fonts.ts`. They replace the spike's present faces.

| Role | Family | Cut | Why |
|---|---|---|---|
| English display | Archivo (variable, `wdth` and `wght`) | wdth 62 or 125, wght 900; or wdth 100, wght 800, tracking −0.04em | one family gives reference 4's tight caps and reference 6's wide cropped names |
| English text | Archivo | wdth 100, wght 400 | same family: the count stays at three |
| Mono labels | JetBrains Mono | wght 500, caps, tracking 0.08em | even figures; holds at 11 px |
| Chinese | Noto Serif SC | wght 200 at 96u and over; wght 900 under 96u | thin sharp strokes are what reference 3's blur needs; black holds small |
| Chinese, variant c only | Ma Shan Zheng | 400 | the brush of reference 6. The owner's pick drops one Chinese face before any build |

**(b) Header: three variants,** `?head=a|b|c` on the harness, default `a`. Block points. The name block stays in the block at every viewport.

| | a · FLOOR (reference 6) | b · GLASS (reference 3) | c · BRUSH (reference 6) |
|---|---|---|---|
| Ground | Z2 | Z1 | Z1, and the wall itself |
| `ALEX XIONG` | one line, wdth 62, cap height 140u, left x 48, baseline y 1096: the frame cuts the bottom 16u | one line, wdth 100 wght 800, cap 56u, left x 48, cap tops at y 252 | two lines, wdth 125, cap 110u, left x 48; `ALEX` starts 16u above the frame top and is cut by it; 8u between lines |
| 熊浩辰 | 150u, wght 200, centred on the caps' mid height, starting over the right half of the `G` and running right | 168u, wght 200, one row, x 48–552, top y 104; its foot overlaps the cap tops by 20u | drawn by the scene as a shadow on the wall, 620 mm tall, far-layer blur, lum 0.80 × local wall, its first character in the flank and the rest in the core; plus DOM 熊浩辰 at 40u, wght 900, in the notch right of `ALEX` |
| Silk line (d) | fixed, at 62% of the glyph height | the ribbed panel's right edge | none in DOM: the wall does it |
| Role line | 24u, left x 48, baseline y 936, above the caps | 24u, 44u under the name | 24u, 32u under `XIONG` |
| Top line | index rail from x 48 | index rail from x 640 | index rail from x 640 |

The cue `PICK A RECORD` stays at the crate on a 1.5u jade leader in all three.

**(c) Fusion rules.** Confirmed set only: 壹 贰 叁 肆 伍 陆 柒 捌 玖, 问, 答, 渝, 熊浩辰.

- One script leads. Han em to Latin cap height is 2.4:1 or more, or within 1:1 ± 10%, or 0.4:1 or less. Nothing between.
- They overlap by 12–24% of the smaller one's height. Han sits in front.
- A track numeral (96u) and its English name (cap 66u) share one line; the name's first cap starts inside the numeral's right fifth.
- Captions (14u mono) go in the largest notch the pair leaves. Square brackets go only round a catalogue `category` or `status` value.
- Warm appears only in the seal, the loop dot and the rain.

**(d) Behind silk.** For han at 96u and over. Two copies in one box. The real one is sharp and clipped to the front region. The second is `aria-hidden`, unselectable, clipped to the complement, blurred 0.06 em (10u at most), and coloured a flat mix of 55% text colour and 45% ground. The dividing line is a scene edge when `anchors().silk` crosses the glyph box; otherwise a horizontal at 62% of the glyph height. A 1u jade hairline runs along it, 0.4 em past the glyphs each side. Floor: the sharp region is 55% or more of the box; the blurred copy keeps 3:1 on its ground; two treated groups on screen at most.

**(e) New interface elements.** Text is the named field, unmodified, or a control name.

| Element | Where | Shows |
|---|---|---|
| Index rail | top line, y 56: a 1u paper rule, nine ticks at 56u pitch, a 20u numeral under each | `RECORDS`, 壹–玖; the current one jade, with its catalogue `title` in 14u mono. Each is a button |
| Track readout | DECK text zone | only the band under the stylus: numeral, name, `3/5`. Replaces the five-row list on screen; the five buttons stay as a strip of 44 px targets |
| Meta strip | DECK, under the title | `[category]` `[status]` `date` |
| Key legend | bottom left, y 1040; from CRATE on, not on MAIN | the live keys, such as `↑↓ BAND · ENTER DROP · ESC BACK` |
| Weather tag | bottom right, y 1040 | `WEATHER · FOG · W HOLDS` (A5) |

**(f) Chrome.** The top line, the way back, the legend and the weather tag are chrome. They pin to the viewport's edges with V16's margins (48u sides, 40u top and bottom) at every width, 3440 included. In DECK and ASK, A2 keeps hardware below y 100, so nothing sits on the arm.

## A5. Weather

All of it is drawn in the scene: rain must be hidden by the desk and land in perspective, fog shares the shader's line noise, and one clock runs everything. The DOM holds only the weather tag. Lettering sits above the canvas, so weather never covers text.

**Cycle.** Automatic; the clock starts when Arrive ends.

| State | Lasts | What happens |
|---|---|---|
| CLEAR | 40 s (the first, 20 s) | nothing |
| FOG | 25 s | shapes drift in over 4 s and out over 4 s |
| RAIN COMING | 3 s | sway rises; the awning goes out; the first 3 lines fall |
| RAIN | 30 s | full rain; fog at half its ceiling |
| CLEARING | 4 s | lines stop, ripples finish; at 2 s the awning folds back in 0.8 s |

One control: `W` or the weather tag holds the present state and releases it (`W HOLDS`, `W RELEASES`). The harness takes `?weather=auto|clear|fog|rain`; a named state starts held.

**Fog.** A full-frame step in the print shader, after the outlines.

| | Value |
|---|---|
| Shapes | 3–5 on screen, 300–900u wide, from a thresholded two-octave noise; 30% of the frame at most |
| Fill | paper, opacity 0.16 or less; 0.08 over the deck box |
| Outline | 1u torn line, paper, opacity 0.45 or less |
| Motion | drifts left to right at 20u/s, 12 steps/s; the outline re-forms every 6 steps |

**Rain.** Warm, solid, drawn in world space.

| | Value |
|---|---|
| Lines | 1.5u wide, 160–520u long on MAIN, leaning 16° from vertical; 14 on screen at V16, 22 at V21 or V32, at most; 24 steps/s |
| Landing | each line ends at its landing point: the floor, 60 mm or more outside the desk's footprint, or the awning |
| Floor ripple | two rings, true circles on the floor: 20→90 mm and 10→60 mm over 5 steps at 12 steps/s; 1.5u line; the outer ring a 240° arc; 10 live at most |
| Awning ripple | one ring, 12→40 mm; 4 live at most; three 40 mm drips fall from the front edge |
| Never | a line or ripple on the slab, shelf, deck, crate or tea tray |

**Awning.** A clear glass canopy thrown out by the wall's rail (A1), drawn as lines only so the player stays in view from above.

| Step | What | Time |
|---|---|---|
| 1 | the rail's jade line lights | 1 step |
| 2 | five ink ribs shoot forward from z −450 to z 360, middle first, two steps apart; front ends at y 1040 | 0.5 s |
| 3 | four panes set between the ribs, left to right: each flashes wash2 for one step, then is clear | 0.5 s |
| 4 | the jade front edge draws in 3 steps; the first ripple lands on it | 0.3 s |

At rest: the rail, with five 20 mm rib ends showing. Out: its lines cover 3% or less of the deck box.

**In changes and track shots.** While `busy` the weather clock stops: no state starts or ends. Lines, ripples and fog keep stepping. A change that starts while the awning moves cuts it to its end pose. In the overhead shots no rain lines are drawn, awning ripples are left out over the disc, and floor ripples show only outside the plinth box.

**Reduced motion.** No cycle; the state is CLEAR. `W` steps CLEAR, FOG, RAIN, each one cut to a still: 3 fixed fog shapes; 10 fixed lines, 6 fixed ripples, awning out.

**Budget.** The on-demand loop renders only on weather steps when idle. At V16 on the owner's machine, RAIN with fog adds 2.0 ms or less to the mean frame time over CLEAR; the 95th percentile during any change stays at 16.7 ms or less; 4 extra draw calls at most; no new full-size target. Read from `info().frameMs`.

## A6. Look rules that change

The ink look stays flat and hard-edged. These are the only soft effects, and each has one home.

| Effect | Allowed only on | Ceiling |
|---|---|---|
| Blur | shadows on the wall (leaves, stalks, variant c's name); the second copy of han at 96u or more (A4d) | 22u on the wall; 10u in DOM; two treated han groups on screen |
| Gradient | the wall's fall between core, mid and flank | luminance only, jadeDeep to jade; no second hue |
| Opacity | fog | fill 0.16, outline 0.45 |
| Glow | the glaze of §1 | unchanged |

Everything else is as before: no `backdrop-filter`, no blurred interface, no drop shadow, no rounded corner, no hue outside the tokens. Rain, ripples, particles, the awning and the reflection are solid token colour. The greyed han copy is a flat mixed colour, not opacity.

**Hard caps at risk** (the rubric is frozen; quoted).

| Cap | Risk | Measure that keeps clear |
|---|---|---|
| H2: "a floor or backdrop edge ending inside the frame; a clipped object or chrome" | the wall's end or top; the plinth cut on DECK | A1 extents; A2 DECK framing; tests 1 and 4 |
| H2: "a blank unlit region the V16 frame does not have" | wider frames | the flank is the same lit glass with leaves at every width |
| H3: A:B "above 2:1" | the wall's reflection on the slab | decal stays wash2; L2 at 1.6:1 or less |
| H6: a fact "not in `catalog.ts` / `profile.ts`" | the weather tag read as a real forecast | it reads `WEATHER` and a state name: a control, never a place, time or temperature |
| H8: a device with no source | fog, rain, awning | source is the rubric's "Place: Chongqing"; the awning is glass, like the wall |

Not caps, but watched: axis 1's "nothing in E3 outweighs them" (A1 luminance; fog halved on the deck; rain capped at 14 lines) and axis 6's "not with halftone or line-screen print" (ribs are 40 mm brush lines of varying weight, 24 or fewer in MAIN).

## A7. Round 3 scope and split

Still `/v4-scene?look=ink`, `songofmaka` only, dark theme only.

**Built now:** A1 whole; MAIN, CRATE, DECK, ASK, 壹 and 叁 re-posed; every A3 row except `N`; A4 whole, with the three headers; A5 whole. **Waits:** light theme; own shots for 贰 肆 伍; the model's answers beyond the one pressed stub; `F` and the sleeve back; phones; the other five records; sound.

| Writer | Files | Effects owned |
|---|---|---|
| Scene | `components/feed/scene/**`, `app/v4-scene/**` | wall, leaves, reflection, ribbed panel, spine, mast, rail and awning; poses; camera travel; all particles; rain, ripples, fog, the weather clock; variant c's name on the wall |
| Stage | `components/feed/stage/**`, `components/feed/contract.ts`, `app/v4-lettering/**` | fonts; the three headers; fusion and silk; index rail, track readout, meta strip, legend, weather tag; chrome pinning; reading `?head` and `?weather` |

The stage engineer lands the contract first; the scene engineer does not edit it.

**New on the contract** (all optional members, as `setShot` is).

| Name | Kind | In words |
|---|---|---|
| `setWeather(state, options?)` | scene method | state is `'auto'`, `'clear'`, `'fog'` or `'rain'`; a named state holds; `instant` cuts |
| `setHead(variant)` | scene method | `'a'`, `'b'` or `'c'`; only `'c'` draws the name on the wall |
| `weather` event | scene to stage | carries the state name and whether it is held, on every change |
| `anchors().silk` | array of four-point polygons, CSS px | the ribbed panel's visible face |
| `anchors().zones` | named boxes, CSS px | `z1`, `z2`, `core`, and the present shot's text zone |
| `info()` additions | plain numbers | `wall` (core area share, core lum, mid share), `weather` (state, awning 0–1, held, lines, ripples), `particles` (live count), `frameMs` (mean, p95), `zone` (share within ±0.04 lum) |

`Shot.rect` becomes `zone`; `Cut.kind` names the A3 device. Both live in `scene/shots.ts`.

## A8. Tests

Run by script at V16 dark unless said; "three viewports" = V16, V21, V32. Lettering hidden for pixel tests of the scene.

| # | Item | Test |
|---|---|---|
| 1 | Wall extent | MAIN and CRATE, three viewports: every pixel of the frame's left, right and top edge rows above the base line is wall |
| 2 | Wall light | MAIN: `info().wall` core share 7% or more, core plus mid 24% or less, core lum 0.70 or less; the record's median lum is the frame's highest among areas over 1% |
| 3 | Bamboo | MAIN scaled to 320 px wide: 9–14 clusters counted, 4–6 inside core plus mid; no leaf pixel lighter than the wall beside it |
| 4 | DECK, ASK framing | three viewports: plinth, arm and counterweight boxes inside block y 100–1040; disc 630 ± 10u |
| 5 | MAIN framing | A2's table from `info()` boxes; pose equal in mm at three viewports |
| 6 | Zones | per shot, `info().zone` 97% or more; no object box enters the zone |
| 7 | Name clear | each `?head`: the name block's DOM rects meet no desk object box and no `core` box; a pixel diff of MAIN with and without lettering is empty outside those rects |
| 8 | Devices differ | each A3 row's middle frame: no circular edge over 200u that parts two different shots; `Cut.kind` differs for every forward row |
| 9 | Particles | `info().particles` 64 or less through every change, 0 within 700 ms after `busy` ends |
| 10 | Timing, skip | `busy` lasts the Time cell plus one frame; the display line's rect exists before `busy` ends; a key 50 ms into each change gives the end shot on the next frame, then its own change |
| 11 | Faces | `document.fonts.check` passes for every role; every han code point in DOM and textures is in the confirmed set and is drawn from the named family, not a fallback; three families in `a` and `b` |
| 12 | Silk | each treated group: sharp region 55% or more of the box; blurred copy 3:1 or more; the real copy holds the full string and is selectable; two groups or fewer on screen |
| 13 | Facts | every text node in the name block, rail, readout and meta strip equals a string in `catalog.ts` or `profile.ts`, is in the confirmed set, or is on the control-name list in `stage/labels.ts` |
| 14 | Chrome | three viewports: the top line's right end is 48u from the viewport's right edge and its top 40u down; in DECK band 3 and ASK no chrome rect meets a deck part's box |
| 15 | Contrast | each text zone with fog forced to its ceiling, then with rain: body 7:1, labels 4.5:1 |
| 16 | Weather cycle | `?weather=auto`: `info().weather.state` runs CLEAR, FOG, RAIN COMING, RAIN, CLEARING within ±0.5 s of A5; `W` freezes it for 60 s |
| 17 | Rain placement | 300 frames of RAIN on MAIN: no warm pixel inside the slab, shelf, deck, crate or tray boxes that is absent in CLEAR; lines 14 or fewer |
| 18 | Awning | out before the fourth line lands; its lines 3% or less of the deck box; `awning` is 0 by the end of CLEARING |
| 19 | Fog | coverage 30% or less; the largest lum change it causes on any pixel is 0.16 of paper or less, 0.08 in the deck box |
| 20 | Reduced motion | every A3 row and every `W` press: the frame after equals the frame 1 s later |
| 21 | Budget | A5's three numbers from `info().frameMs` and the renderer's call count |
| 22 | Bar | lint and build pass; `/` is unchanged (the contract's new members are optional) |

## A9. Rulings and open points

**Rulings on the spec.**

1. **The block at 4:3.** Under 1776u of width the block is the viewport: left-set items measure from its left edge, right-set from its right, zone widths scale by width ÷ 1776. Only "deck box wholly in view" and "no text clipped" are tested there (1024×768).
2. **Text inside the rect.** Two classes. Content lettering stands in the shot's zone. Chrome (A4f) stands in the viewport's edge strips, outside zones by design.
3. **Largest lit thing.** Replaced by A1: the glass is the largest lit area, the record the brightest. Test 2.
4. **Nothing clipped overhead.** DECK and ASK now hold the whole plinth (A2), because H2 reads E5c at V21 and V32. Track shots may crop by design, 40u or more past the edge.
5. **The whip's 200u.** Dropped; A3's disc flight rule replaces it.
6. **The block at 21:9.** The block stays centred for the subject and its content lettering; chrome pins to the viewport. The rubric: "the chrome keeps its V16 margins and the subject keeps its composition in a wider field".
7. **A press during a change.** It lands the change, then plays its own in full (A3 skip). §4's "and the key's effect" on the next frame is withdrawn.
8. **`SLEEVE BACK · F`.** Stays out of the spike: `F` does nothing yet, and a dead control is a flaw. It returns with the sleeve back.

**For the owner.**

1. Which header: `a`, `b` or `c`, tried live? `c` puts your name in the lit glass as a shadow.
2. In `b` and `c` the English name stands on the dim part of the glass wall. Is that acceptable, or must lettering stay off the whole wall?
3. The awning is a clear glass canopy from the wall, drawn as lines so the player stays visible from above. Or would you rather an opaque one that hides part of the deck?
4. Rain in the red-orange accent, 14 lines at most: enough, or heavier?
5. The first 20 s after arrival stay clear. Should fog be there from the first frame instead?
6. Fog never covers lettering (the video's does). Should it pass over the large name?
7. The deck is drawn 17% smaller in DECK so nothing is cut by the frame. Acceptable?
8. Faces: Archivo, JetBrains Mono, Noto Serif SC light, and Ma Shan Zheng brush in `c`.

**Chinese text beyond the confirmed set. PROPOSED, not placed anywhere above.**

| Text | Meaning | Where it would go |
|---|---|---|
| 晴 | clear | weather tag |
| 雾 | fog | weather tag |
| 雨 | rain | weather tag, and riding one rain line as in reference 5 |
| 唱片 | records | index rail, beside `RECORDS` |
| 联系 | contact | top line, beside `CONTACT` |
| 山城 | Mountain City (confirmed once, then replaced by the name) | large brush shadow on the wall's flank |
