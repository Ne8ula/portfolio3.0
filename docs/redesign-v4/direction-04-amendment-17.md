# Amendment 17 · The records first, the lights second

Written by the Fable 5.2 design session under owner direction 25.
November 29, 2026 · Redesign v4 · Design ruling only: no code, score, QA
or owner approval. Readings marked "by eye" come from Round 17's frames;
this session could run no pixel measure.
[Owner direction 25](owner-direction-25.md) ·
[Brief](briefs/r44-main-design.md) · [Review 32](reviews/32-round-17.md) ·
[Impact report](captures/loop/r17-impact.report.md)

## 1. What competes, ranked

Regions are pixels on `captures/round-17/E3-main-V16-dark.png`. "Counted"
says whether the field-energy check sees it: the check skips every
rectangle in `EX-field-energy-V16-masks.json`.

| # | Competitor | Region (x; y) | Why it takes the eye | Counted |
|---|---|---|---|---|
| 1 | Lantern: lit shade and halo | 1060–1175; 320–425 | The one saturated orange, alone on plain wall | No |
| 2 | Its path on the water | 1050–1135; 850–1080 | Most saturated mark in the lower third; with 1 an orange axis right of the platter | Below y 916 |
| 3 | Gourd | 1158–1238; 528–672 | Paler than the disc (by eye), same hue, under the lantern | No |
| 4 | Fascia: five valves, their spill in the gap, their mirror | 730–1120; 740–840 · mirror 800–1020; 1005–1040 | A warm stripe as long as the plinth | Mirror only |
| 5 | Seven far lamps, four water paths | Lamps near (48,438) (190,487) (300,455) (735,490) (907,440) (1275,465) (1875,457); paths near (210,595) (325,625) (740,590) (1845,620) | Eleven separate warm points across the middle | Yes |

Two built faults in row 5. At 16:9 three lamps and two paths stand in
the name block, against the lamps' own rule ("None behind the name
block", `light.ts`), which predates the name's move to the waterline.
The path at (740, 590) touches the player, against DESIGN.md §5.

Under rows 1 to 3: the lantern hangs 395 mm from the platter's centre
and 140 mm from the gourd, so its cone lands on bare table and the gourd
(L2's brightest patch is at (1100, 627)).

## 2. The changes

No hex changes. Every row is a constant; nothing is added to the print
fragment. Line numbers are today's.

| # | What | From | To | Where |
|---|---|---|---|---|
| 1 | The lantern's level, night, every view | 1.00 | 0.65, one factor where `lampLevel` is handed on, so ASK's 40% and CONTACT's 70% stay fractions of it. Day: 0, as now | `feed-scene.ts` 1373, 1384 |
| 2 | The light it gives the table | `lamp()` at level 1.00 | The same values at 0.65: both `1.0 +` become `0.65 +`; `REACH` half 380 → 471.3, far 700 → 868.2 | `light.ts` 25, 352–353 |
| 3 | The shade's glow core | Plateau 0.35 of the radius, ramp 0.25 | Plateau 0.20, ramp 0.40 (ends at 0.60, as now) | `shaders.ts` 441 |
| 4 | The gourd's lit side, night | `BTONE` × (0.62 + 0.50 wrap), peak 1.12 | × (0.54 + 0.32 wrap), peak 0.86. Day unchanged | `light.ts` 138 |
| 5 | The valves in the window | Level 1.0 night, 0.5 day | 0.6 night, 0.35 day | `desk.ts` 209 |
| 6 | Their spill on gap and underside | `SMALL.x` 1.0 night, 0.5 day; reach 160 mm | 0.5 night, 0.3 day; reach 110 mm | `light.ts` 253, 525 |
| 7 | The far lamps' level | `SMALL.w` 1.0 night | 0.6. Day 0, as now | `light.ts` 253 |
| 8 | The far lamps' places; seven stay | Wall x −1867, −1578, −1332; lamp 4 at height 118, radius 12.5, level 0.54 | About −2930 (in frame at 32:9 only), +1500, +2700; lamp 4 at height 300, radius 8, level 0.40, its path hidden by the table. Starting values (0.46 px per wall mm at V16, by eye); acceptance 6 decides | `light.ts` 40 |

Rows 1 and 2 together: table, disc and sleeves take the light they take
now. What the lantern shows of itself falls: the halo to 0.42 of its
peak (level squared), the water path, highlights and gourd's sheen to
0.65, the shade's lit mix to 0.76. The mirrors follow because the water
reads the same level and constants; no line of the water pass changes.

Fallback: if acceptance 2 or 3 fails at 0.65, take 0.55; never under
0.50.

## 3. The predicted picture

- **1920 × 1080, night.** First fixation: the front sleeve and the
  platter as one pair, the largest light shape with the strongest
  contrast. Second: the lantern, a red globe with a small warm core.
  Third: the gourd, now darker than the disc.
- **320 px.** A turntable with records, as now; the lantern a red point;
  its path a short thin line.
- **Day.** Unchanged but the fascia: paler valves, less blush.
- **Busy share.** By eye the lights hold about 3 of V16's 23 points:
  lamps and paths 1.5, the lantern's path and the valves' mirror 1.2,
  halo and post 0.4. Predicted: about 21% at 16:9, 18% at 21:9, 19.5%
  at 32:9.
- **L2.** Dark stays near 1.95: row 2 leaves `lamp()` unchanged.

## 4. The 5% limit

No. This scene cannot meet 5% with the bamboo, the small lamps and the
water kept.

- The check counts a field pixel of the 320 px copy at a Sobel value
  over 10/255: a luma step of 2.5/255. Anything visible counts.
- The bamboo's shadows cover 14 to 22% of the wall (DESIGN.md §8), at
  the strength his words restored when at 1.16:1 "the bamboo screen just
  disappear[ed]". By eye they and their mirror are half or more of the
  23 points.
- The accepted water counts: ripples, the table's mirror, the waterline.
- The name's letters and mirror count: no mask rectangle covers x
  55–325, y 470–700.

With every lamp off, which is not proposed, the share would still be
near 20%. Attainable under this ruling: 20 to 21% at 16:9, 17.5 to
18.5% at 21:9, 19 to 20% at 32:9. The fail stays a kept fail. Whether
the standard yields to his bamboo and water words is his decision.

## 5. Acceptance

Each "falls" is against the same measure taken first on Round 17's
frame.

1. `EX-field-energy`, check unchanged: b falls by 1.0 point or more at
   each width (22.0, 18.4, 20.1 or under); S/F stays 3.0 or more.
2. Lantern, `E3-main-V16-dark`, mask rectangle 3: pixels with R ≥ 215
   fall by 80% or more; the brightest shade pixel keeps R ≥ 175.
3. Water path, same frame, x 1040–1140, y 920–1080: pixels with R − G ≥
   60 fall by 40% or more.
4. Gourd under disc, same frame: mean luma of a 24 px square on the
   lower bulb's lit side is 0.92 or less of a 24 px square on the disc's
   top outside the label; both centres recorded.
5. Fascia, x 730–1120, y 740–840: the mean of max(R − G, 0) falls by 40%
   or more on `E3-main-V16-dark`, 20% or more on `-light`.
6. Far lamps, `E3-main` dark at V16, V21, V32: no disc, bloom or path
   inside the name block's rectangle (letters and mirror) grown 48c, or
   within 40u of the player's rectangle; `FAR_LAMPS` holds seven; all
   seven in frame at V32.
7. `L2-lamp.md`: dark A:B 1.85 to 2.10, B within 5% of 0.0792; light
   1.00 ± 0.05.
8. The print fragment is still 1,423 and 865 slots and links in both
   themes; `--only=GATE` passes; plates regenerated, seams 0/255.
9. ASK, CONTACT, DECK and TEA captures pass their own checks. The tea
   view's far-water column stands at 0.65 of today's unless amendment 16
   rules otherwise.
10. A fresh reviewer names the first fixation on E3 (three widths, both
    themes) and its 320 px copy.

## 6. Order for the scene lane

1. **Measure, change nothing.** The "before" values for 2 to 5, and the
   busy share split by wall, water and name with `field-energy.cjs`'s
   own `measure`. "The capture's own field-energy measure fails at all
   three widths for the same reason."
2. **Rows 1 and 2 in one edit, then L2.** "Lantern competes for first
   fixation." "The record cluster commands attention before the warm
   accent."
3. **Row 3.** The same sentence, and partly "the lantern is a flat
   banded shell": the flat core becomes one longer fall.
4. **Row 4.** "The gourd remains recognizable but reads distinctly
   second."
5. **Rows 5 and 6.** "Retrofuturist detail readable on inspection, not a
   rival to the record's bright oval."
6. **Rows 7 and 8.** "A quiet continuous setting around the table, with
   its small lamps retained but less insistent." His: "Add more, smaller
   lighting sources, also warm lighting like the lantern."
7. **Plates, gate, captures** (E3 at three widths in both themes,
   `EX-field-energy`, L2). His: "the desk is still the main focus".

## 7. Left alone

- **The water** (`WATER2`, `waterPassFrag`) and **the bamboo:** his
  words.
- **The lantern's place, size and hexes.** By day it is unlit; only a
  hex would quiet it. If it still leads at 0.55, hanging it about 130 mm
  nearer the platter is his decision, not ordered here.
- **The pool on the top:** the subject's light.
- **Tea warmer, pilot lamp, the cup's highlight, the window's day
  glass, the bar's record:** not named by the reviewer.
- **The ragged marks under the player's front edge:** no edit here
  touches that stroke. **The lantern's pole falls and day tones:** left.
- **The check, its limit and its masks:** reported, not changed.

**His to confirm:** a lantern at 0.65 is visibly quieter than the lamp
in `refs/owner/owner-8-red-lantern-interior.png`.
