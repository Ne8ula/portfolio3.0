# Redesign v4 — direction 02: Needle Drop, build spec

2026-11-19 · design lead · for the scene and stage engineers. Replaces `direction-02-spike.md` §2, §3 and §7–9; its palette (§1), ink (§4) and light (§5) stand except where §1 below changes them. Nothing here is approved: the owner approves look and feel from the working spike (§9).

Units: mm, axes as `desk.ts` (X right, Y up, Z to the front). u = min(vh/1080, vw/1500) CSS px. Block = 1776u × 1080u centred in the viewport; block points are (x from its left, y from its top). P = platter centre on the record's top, (−40, 649, 30). R = record radius, 151.

## 1. Corrections to the first spike

Tested on MAIN (§3), 1920×1080, dark, unless said.

| Item | First spike (F1) | Target | Test |
|---|---|---|---|
| Deck share | about 17% of frame width | deck box (plinth, platter, arm) 30–33% of frame width, its centre at 45–55% x, wider than every other object's box | `info()` boxes |
| Warm light | one patch behind the lantern | lantern hangs over the deck; warm rim line on deck, tea set and crate; warm floor wash under the desk; H3 ratio 1.6:1 or less | L2 method; rim pixels per object |
| Bamboo glass | 2.8% of the frame, five blurred marks | lit glass 7% of frame area or more; 5–7 leaf clusters in two layers (edge blur 2u and 14u); leaf luminance at most 0.65 × the glass; sway ±6 mm at 4 steps/s | clusters counted on the frame scaled to 320 px wide |
| Tea set | pot about 60 px wide | pot r100 × 128, cup r48 × 58, front right corner; three steam strokes rising 190 mm or more | boxes; stroke count |
| Glow | glaze by distance to a box: soft rectangles | glaze from a blurred silhouette mask of the lit parts; two flat steps (k and k/2); edge displaced ±12u by noise; ends within half the part's shorter side | no straight glow edge over 40 px |
| Line | sample point wobbles ±0.6 px | no wobble: a straight edge stays within 0.5 px of its fitted line; weight 1.0–3.2 px swelling and tapering over 200u or more, to 0 at free ends | 400% crop |
| Desk mass | Pi table with apron | §2; no one-token region of the desk over 12% of the frame | pixel count |
| Name | 山城 | 熊浩辰 | DOM |

The glow mask is one 480×270 target, baked when a shot is cut to or a lit part moves, and read by the existing print shader. It is not a bloom pass: no full-size target, no per-frame blur.

## 2. The desk

A tea table: one lit glass blade and two cantilevers stepping down from it. Ink look only: the floor plane moves to Y 270 and `TOP_Y` stays 570, so deck, crate and flight maths are untouched. 11 parts, boxes unless said.

| Part | Size and place | Tone |
|---|---|---|
| Blade | 560 × 740 × 36; x −290..270, y 270..1010, z −266..−230 | glass: front face above y 586 lit jade with the leaf shadow, below it jadeDeep; edges one jade line |
| Slab | 890 × 16 × 540; x −330..560, y 554..570, z −230..310; back edge let into the blade | edges ink with a jade rim line, top wash3 |
| Reflection | decal on the slab top, x −290..270, z −230..−60 | wash2: the lacquer's one flat reflection of the glass |
| Brackets × 2 | triangular fins 12 thick, 280 along Z, 120 deep, under the slab at x −200 and 180 | ink |
| Foot, contact | 700 × 20 × 420; x −360..340, y 270..290, z −330..90; contact shadow let out 22 | ink |
| Crate shelf | 470 × 12 × 360; x −780..−310, top y 450, z −190..170; tucked 20 under the slab's end | ink, top wash3 |
| Hangers × 2 | 20 × 104 × 20 at x −320, z −150 and 130, shelf to slab | ink |
| Lantern rod | 14 × 14 × 290 on the blade's top at x 200, reaching +Z: a second tonearm | ink |

On it: the deck where the first spike put it (plinth x −225..225, z −150..210), nothing else within 60 mm. Crate on the shelf (`buildCrate` gains dx 55, dy −120, dz 110, as `buildDeck` has). Lantern shade r80 × 120, warm, centre (200, 900, 40), on a 44 cord from the rod's end; its tassel toggles the theme. Tea tray 280 × 10 × 190 at x 250..530, z 100..290.

Freestanding: every shot's pose is in mm and the same at every viewport, so 21:9 and 32:9 add field only. No floor or backdrop geometry: the floor is contact shadow plus the warm wash, an ellipse 1500u × 420u ending inside the block.

## 3. Shot list

One shot per state. C = camera, T = target, mm; FOV vertical, f = 540u / tan(FOV/2). Poses are computed by hand from §2 and `deck.ts`, not rendered: the scene engineer may move C or T up to 80 mm to pass the frame test and records the result in `shots.ts`. Rect = the text rect in block points; under it every pixel is the field token (the wash of §4 covers what the shot does not leave empty).

| Shot · state | C | T | FOV | Frame test (V16) | Rect |
|---|---|---|---|---|---|
| MAIN · `/` | −929, 1344, 1528 | −48, 632, 2 | 30 | §1 deck row; the whole desk inside the block | 48,110–520,470 |
| CRATE · `?view=crate` | −796, 985, 1303 | −796, 660, 0 | 30 | crate box 600–660u wide, left edge at block x 900 or more; raised cover 440u or more; the deck's left end at the right edge | 48,110–860,970 |
| DECK · `?record=` | −40, 1450, 206 | −40, 649, 206, up −X | 30 | disc a circle 760 ± 10u, centre block (1330, 540); parked arm along the top, pointing left at the text | 48,110–600,970 |
| 壹 GROOVE | 230, 700, 60 | −40, 655, 170 | 40 | label an ellipse 420u or wider on the far rim, right of 55% x; sleeves on the horizon | 48,110–700,930 |
| 贰 GLASS | 40, 668, 300 | −150, 800, −248 | 40 | lit glass 45% of the frame or more; arm an ink silhouette on its left edge | 980,150–1728,800: ink text on the glass, no wash, leaves held clear |
| 叁 OVERHEAD | −129, 1149, 182 | −129, 649, 182, up −X | 30 | quarter disc, P at block (1500, 900); band arcs 64u wide; stylus in frame | 48,110–780,970 |
| 肆 LANTERN | −300, 690, 360 | 110, 790, 30 | 40 | shade 300u or taller in the right third; its warm rim line on the record | 48,110–700,930 |
| 伍 TEA | 640, 700, 330 | 150, 650, 120 | 40 | pot and steam in the right foreground, disc beyond | 48,110–700,930 |
| ASK | −40, 1348, 173 | −40, 649, 173, up −X | 30 | jade disc 870 ± 10u, centre block (1300, 540) | 48,110–560,970 |

Tests, per shot, lettering hidden: `info()` reports the shot name, pose and object boxes; the pose is equal in mm at V16, V21 and V32, and nothing trips H2's "a clipped object or chrome"; the frame test holds; 99% or more of the rect is the field token (GLASS: 97% jade); the record or the deck is the largest lit thing. With lettering: body text 7:1 or more on its ground (GLASS in light: 4.5:1).

<!-- next -->
