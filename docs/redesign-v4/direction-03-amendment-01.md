# Redesign v4 — direction 03, amendment 01 (2026-11-22)

Answers review 12 and wins over `direction-03.md` where they differ. Unprefixed section and test numbers are direction 03's. V16: 1u = 1 px. Contrast figures are computed from the hexes.

## A. The label language (replaces "groove and stylus")

The furniture stops drawing machinery. It is what is printed on a record and its sleeve: the bilingual title, the numbered track list, the credits, and one pictogram, the record itself. Four forms; a furniture node that is none of them is not built.

**Deleted everywhere:** the square stylus head; the groove (every short rule); the pair (`LABEL ──■ value`); the legend (`KEY ──■ ACTION`) and the foot band's key line; the hover groove; the arm scale with its stops, ticks and upright (the place rail); the now-playing groove; the spine's head; the `LINER NOTES` control in summary and listing rows (the sleeve is the link); the visible labels `ROLE`, `DATE`, `CATEGORY`, `STATUS`, `EMAIL`.

**A1. Fused word.** On a real record: the sleeve's two-language title (owner refs d03-4, d03-6; it passed review 12 on `CONTACT` and `ASK`). Now on all four destinations and every section head: `PROJECTS` on 唱片, `ABOUT` on 熊浩辰, `CONTACT` on 联系, `ASK` on 问; heads `RECORDS` on 唱片 (summary, listing) and `CONTACT` on 联系 (links group, insert card).
- Top line: word Autarchist 400 capitals, cap 34u, baseline y 62u; characters 82u (2.4 × cap), feet 16u under the baseline, left edge 8u inside the word's first letter. 熊浩辰, being three, is 56u, so it overhangs `ABOUT` by 48u or less. Groups stand 24u apart by their outer bounds; the last ends at or left of x 720u at V16 (if not, the cap steps to 32u). Side marks `A1` to `A4` stay. The index loses 唱片: mono `RECORDS` in the notch over 壹.
- Heads: cap 44u at 500, characters 106u.
- States: the character is always quiet (dark `row`, light `rule`) and never `jade` (B). Hover, focus and present place: a compact record mark (A3) in `jade` stands 6u after the side mark; focus adds the square outline. Rest: no mark.

**A2. Track row.** On a real record: the track list on the sleeve back and centre label (owner: tracks numbered 壹 to 伍). A Chinese numeral beside its word, measures in B. Carries: capabilities, the band list, liner-notes section heads.
- States: rest numeral `letter`; hover, focus, current `jade` (light `jadeDeep`), the band in play enlarged in place as before; not yet pressed: numeral quiet, the word replaced by mono `NOT YET PRESSED`, not focusable.

**A3. Record mark.** On a real record player: the record, drawn as the disc on this desk's platter. It replaces every stylus head: it leads every single control, marks the present theme and destination, heads the now-playing line and is the scroll thumb.
- Standard, ∅ 24u (22 px or more; phones 20 px): vinyl disc ∅ 24u; one groove ring ∅ 17u, 1u wide; label ∅ 10u; spindle hole ∅ 3u. Compact, ∅ 16u (16 px or more), for the notch and the scroll thumb: vinyl, label ∅ 7u, hole ∅ 2u, no ring.
- Control: mark, 12u, word (mono 13u, or a link's `label` in the body face in its own case), then its key 16u after in mono (`ESC`, `F`, `T`, `W`). The mark's centre sits on the word's cap middle. Target 44 × 44 px or more.

| State | Vinyl | Ring and label | Hole |
|---|---|---|---|
| Rest | `letter` | knocked out to the ground | `letter` |
| Hover, focus, present | `jade` | ring `ink`, label `sheet` | `ink` |
| Not yet pressed | none; a 1.5u quiet outline | none | quiet |

Token names hold in both themes. Now-playing: the present state with a `warm` hole and a 2u × 4u `ink` tick on the label, turned by the platter's clock, so E12's two stills differ in angle and string.

**A4. Credits.** On a real record: the credit lines of the liner notes. `role`, `date`, `category`, `status` are set as text under their title with no visible label: body face 400, 20u on 28u, `letter`, in their own case, 28u apart or on consecutive lines, in a fixed order. Each keeps a visually hidden label (`Role`, `Date`, …) for assistive technology. Not furniture: no mark, no rule.

**§6's region table, replaced:**

| Region | Carries |
|---|---|
| Summary and listing records | the sleeve unit (C, D): tab, cover, `title`, credits, `tagline` |
| Capabilities; band list; liner-notes heads | track rows |
| Liner-notes and DECK meta | credits |
| Way back; `LINER NOTES` (DECK, liner notes); `CLOSE`; links, `email`, `RÉSUMÉ · PDF` | record-mark controls; keys `ESC`, `F` ride their control |
| Band in play | its row ends with mono `↑↓ ENTER` |
| Previous and next record | a spine: tab, `title`, then `←` or `→` in mono |
| Theme control | `NIGHT · DAY`, a record mark before the present one, `T` after |
| Weather tag | 晴 or 雨 at 36u, `CLEAR` or `RAIN`, then `W HOLDS` or `W RELEASES`; no rule |
| Scroll | the compact mark in `jade` on the 2u `rule` track |

**Way back (replaces "Arm scale and way back").** One record-mark control at L+48, y 124u, named for where it leads, with `ESC`. Nothing follows it. Place is shown by the present destination's mark, the index numeral in hand and the band in play.

**What a stranger says of a crop.** A1: "English titles printed over large faded Chinese characters, like a Chinese record sleeve." A2: "a track list numbered in Chinese numerals, off the back of a record." A3: "the buttons are little vinyl records." A4 and the sleeve unit: "a record cover with its number tab and credits."

**Tests (A-1 and A-2 replace test 17).**
- A-1. `d03a-crops/`: one 400 × 300 crop at 100%, centred on each of: `PROJECTS` with `ABOUT`; the way back; the capability rows; one sleeve unit with credits; the links group; the theme control; dark and light. A fresh reviewer, given the crops and the rubric's "Owner's sources" only, names a source for each and attributes none to a reference.
- A-2. Script, E9 first and scrolled screens, 400 × 300 on a 200 px grid: every crop holding a `data-device` node holds one whole `data-part` of `fused`, `numeral`, `mark`, `tab`, `seal`, `weather`, `name` or `plate`. A failing crop is fixed by moving furniture, never by adding a mark.
- A-3. Script, every route: no `head` or `groove` part; no chrome line over 24u but the `jade` rule, a stylus leader and the scroll track; no deleted label visible; every credit has its hidden label.
- A-4. `d03a-marks.png`: both mark sizes in all five states, both themes, at 100%; sizes and targets by script; small words 4.5:1 or more.

## B. Numerals and words

Replaces §6's "Band numeral" part, the words "behind the row's first word" wherever they occur, and §6's "Current place".

1. **Two relations, never mixed.** *Behind* belongs to a fused word's character only (A1): always quiet, never `jade`, never a numeral. *Beside* belongs to every numeral.
2. **Beside.** The numeral stands left of its word, its foot on the word's baseline, its ink height 1.8 × the word's cap. The two ink boxes are 0.3 to 0.7 × cap apart (0.5 by default); the next unit is 2 × cap away or more, and the row pitch is max(2.4 × cap, 44 px) or more.
3. **Tones.**

| | Dark, on `bed` | Light, on `bed` |
|---|---|---|
| Numeral at rest | `letter`, 11.6:1 | `letter`, 12.6:1 |
| Numeral current, hover, in hand | `jade`, 10.6:1 | `jadeDeep`, 5.2:1 (`jade` is 2.7:1) |
| Quiet: fused character, placeholder numeral | `row`, 2.5:1; 4.6:1 under its word | `rule`, 1.7:1; 7.3:1 under its word (`row` is 1.02:1) |

In light every glyph that would be `jade` is `jadeDeep`; fills and the 4u rule stay `jade`. `jade` under a `letter` word is banned in both themes: the two are 1.09:1 apart in dark, which is the damage review 12 saw.
4. **One numeral per unit.** A sleeve unit's numeral is on its tab (D) and its title has none. The top-line index stands as built: rest `letter`, placeholders quiet, the one in hand 82u.

**Tests.** B-1, script, on E9 capabilities, E5c bands and E6 heads, both themes: each `numeral` rect and its word's rect intersect in 0 px and their gap is in range. B-2, script, every capture: no `jade` glyph rect intersects a `letter` glyph rect. B-3, light E9: the table's ratios hold on sampled pixels, ± 0.3.

## C. The recruiter sheet's layout

Replaces §9 "Recruiter sheet" items 1 to 4. The failure line and the absent weather tag stand.

**Column.** K = min(viewport − 240u, 1680u), centred; x0 is its left edge. The top line and the way back stay pinned to the viewport. Two screens, each 1080u tall, so V16, V21 (3440 × 1440, u = 1.333) and V32 are one layout in u: x0 = 120u, 450u, 1080u.

**Screen 1.**
- y 0 to 150: top band. y 150 to 710: the plate band across the whole viewport (F), drawn at band height and placed so the plate's desk centre (plate x 2189 of 3840) lands on x0 + 0.66 K.
- Header b stands on the band's flank, as it does in MAIN: from x0, y 190, the whole block with `targetRole` inside x0 to x0 + 624, y 190 to 500. It lies over plate x 1080 to 1704, 105u from the desk box, at every width.
- y 750 to 1040, left, x0 to x0 + 800: `PROFILE.summary`, body 24u on 36u. Right, x0 + 920 to x0 + K: `capabilities` as four track rows, two by two, cap 26u, cells 380u × 110u.

**Screen 2,** from y 1080 (offsets from there).
- y 60: head `RECORDS` on 唱片 at x0, with the view's `jade` rule.
- y 190 to 680: the six sleeve units in one row, each 256u wide on a 28.8u gutter. A unit, top to bottom: tab (D), cover 256u, then 20u lower `title` (450, cap 22u, two lines at most), credits `role` then `date`, `tagline` (18u on 26u). The whole unit is one link; hover and focus turn its tab `jade` and lift it 12u. The listing uses the same unit at 272u.
- y 780: head `CONTACT` on 联系 (cap 34u) at x0; on its baseline to the right `links`, `email` and `RÉSUMÉ · PDF` as record-mark controls 48u apart.

**1024 × 768** (u = 0.683, K = viewport − 96u = 1404u, x0 = 48u). Two-row top band; plate band y 200 to 760u; header b at 112u and cap 44u from x0, y 230; desk centre on x0 + 0.68 K. Below: the summary, capabilities two by two, then the six as three by two in one screen: cell 449u × 290u, cover 176u (120 px) at the left with its tab, text to its right.

**Under 768 px.** §11's sheet under the 4:3 still, in one column: six rows with a 96 px cover and tab at the left, links stacked at 44 px. Six in one view is not claimed on phones.

**Tests.** C-1, E9 at V16, V21, V32, both themes, scrolled one viewport: all six units lie whole inside the viewport. C-2, same, first screen: name block and desk box are 80u to 320u apart. C-3, V16: the summary and the fourth capability row end above y 1040, and both screens hold text right of centre. C-4, 1024 × 768: six cells in one screen, nothing clipped, targets 44 px.

## D. Covers at small sizes

Replaces §1's sentence "The one filled label form is the sleeve's numeral tab …" and the tab's place in §6 and §9.

**The tab leaves the artwork.** It rides above the cover like the tab of a crate's divider card: a square of side t = clamp(28 px, 0.19 s, 56u), s being the cover's side, its foot on the cover's top edge, left edges flush, numeral 0.7 t and centred. Rest: `sheet` fill, `ink` numeral, and in light a 1.5u `ink` edge. Hover, focus, present: `jade` fill, `ink` numeral. Not yet pressed: a 1.5u quiet outline and a quiet numeral. In the DOM nothing is ever drawn over the artwork square: no tab, numeral, label or mark. The 3D sleeves keep their own tab.

**Treatment under 160 px a side.** The same artwork and crop, never redrawn:
1. The painter resamples the artwork to the target size in device px, then quantises to tokens; no cover is a scaled-down bitmap.
2. Tone floor: per cover and theme its thresholds shift until 30% to 75% of its pixels are `row` or lighter (dark), or `top` or darker (light).
3. No island under 3 × 3 px; it takes its neighbour's tone.
4. A 1.5u cover edge, `row` in dark and `ink` in light, so the square reads on `bed`.
5. Lettering inside a cover (`TENCENT GAMES`) lies wholly within it, 0.06 s or more from each edge.

**The replacement painter keeps:** the six compositions from the six approved artworks, with their manifest lines and the pairwise signature rule of §9 "Six compositions", now also at 96 px; tokens only, both themes, from the shared ink table; Tencent's typographic cover; the same pixels for the same input; one source for the 3D sleeves and the DOM covers, so E5c and E6 show one picture; catalogue strings only, as written.

**Tests.** D-1, `covers-{theme}-96.png` and `-256.png`: each cover's tone share is 30% to 75%; the signatures differ pairwise in three cells or more at both sizes. D-2, script: no DOM rect intersects a cover's art rect. D-3: a reviewer matches the six 96 px covers to their 256 px versions, six of six, in both themes.

## E. The deck shot

Replaces §3's DECK row, the DECK clause of "Narrow layout" and test 42's first clause; test 7 stands. The picture: the whole compact table from a high three-quarter, its supports on the floor, the record and arm the largest thing on it. Poses are fitted against renders; these are targets.

1. **A compact table, in every shot and both plates.** Seen from above, against the slab's width W, ± 0.02 W: slab depth 0.60; plinth 0.60 wide by 0.48 deep, 0.03 in from the slab's left; disc ∅ 0.42; the tea tray's zone 0.30 wide at the right; the mast's foot and the single behind the tray, not behind the plinth. MAIN's tests stand; its deck share, 24.7% against 30% to 33%, gains by this.
2. **Pose.** Pitch 50° to 62° down, from the front, yaw within 25° of square to the slab's long side, so two supports or more and their cast shadow show. The pose is equal in mm at V16, V21 and V32; the narrow layout draws back.
3. **In frame, whole, 8u or more inside x L+680 to R−48, y 100 to B−80:** slab, supports, plinth, platter, disc, arm, counterweight, tray, pot, cup, steam, the single. Lantern and mast are not drawn, as before. The crate is drawn only where its whole box fits that zone 40u clear of the text zone and the slab (it fits at V21 and V32) and is not drawn elsewhere (V16, narrow): never partial. The wall is out of frame or crosses the whole width.
4. **Targets.** Disc major axis 470u ± 30 at V16, V21 and V32; 300u or more at 1024 × 768. Disc ÷ slab box width 0.40 or more. Slab box 92% to 98% of the zone's width at V16. Disc minor ÷ major 0.76 or more. The disc's area is twice any other object's but the slab's. The arm is whole, over band 壹 on arrival.
5. **Given up.** The lantern's straight-down view (it shows no supports); the crate at V16; a disc of 572u or more: the owner found 572u small and a whole table caps V16 near 470u, so T1 and T3 remain the large-record shots. An owner checkpoint, not a blocker.

**Tests,** `d03a-deck/DECK-{dark,light}-{V16,V21,V32,1024}.png` with `info().boxes`. E-1: the targets of 4. E-2: every box of 3 is whole in the zone; the crate's box is whole and clear, or `visible` is false. E-3: every frame-edge pixel is wall or floor (test 7). E-4: two support boxes or more, each 40u tall or more, each touching a shadow. E-5: pitch and yaw in range, recorded in `shots.ts`; the pose's mm are equal at the three widths.

## F. The plate

Replaces the geometry in §9 "Recruiter sheet" item 1. Both plates (`plate-summary-dark.png`, `-light.png`): one pose, 3840 × 560 and 2×, rendered at that aspect in one pass.

1. **Wall to both edges.** `PLATE` is its own pose, nearer square to the wall than MAIN: the wall's foot line rises or falls 160 px or less across the 3840, and at x 0 and x 3839 the wall stands 160 px or more from the band's top. The wall (glass, leaves, ribbed panel) is built 15% wider than the view at its depth on each side.
2. **Layout, plate px.** Desk box x 1809 to 2569, y 60 to 520, on its supports and cast shadow. The ribbed flank runs unbroken over x 1040 to 1740, y 20 to 380: the name's ground, passing §3's zone test. The lit core stays right of x 1760 (G). No lettering in the file.
3. **Base and supports are modelled parts,** here and in every shot (H2: "modelled sides, back, supports and ground contact"). The slab's side, each support and the base show a lit face in `top`, a shade face in `topShade` and an underside in `ink`. Where a face meets `bed` its silhouette carries the brush line: `row` in dark, `ink` in light. No support is under 20 px wide in the 1× plate.
4. **Display.** At the band's height, placed as C says; the 2× file by `srcset`.

**Tests.** F-1, `make-plate.cjs`, both files: columns 0 and 3839 hold wall tokens for 160 rows or more with floor below, or the script fails. F-2, E9 at V16, V21, V32 and 1024, both themes: the band's first and last columns are wall for 28% of its height or more. F-3, each support box and the base box, plates and MAIN: two tones or more at 15% of pixels each; dark, none above 70%; light, `ink` 40% or less. F-4: the name's zone test passes at the four widths.

## G. The scene's three defects

Only the rulings that change; `DESIGN.md` §5 stands. Lm(x) is the mean linear luminance of region x; "disc" is the disc on the platter.

1. **Floor light: the warm wash is removed.** A lantern hung over a table cannot light the floor beneath it, so the wash reads as a stain. At night the floor carries one neutral pool instead: flat `topShade`, an ellipse on the floor centred under the lantern's plumb point (± 0.05 W), semi-axes 1.1 W and 0.7 W, its edge a brush line in `top`. The cast shadows of desk and crate are knocked out of it in `bed`, one shape per object, falling away from the plumb point and touching every foot. `glow` is the two-step halo and a rim on the slab top, nowhere else. By day there is no pool.
2. **Nothing outweighs the player** (axis 1: "nothing in E3 outweighs them").
   - Wall, dark, MAIN and plate: the lit core is 1.3 × the deck box's width or less, centred behind the deck within 0.1 of that width; Lm(core) ≤ 0.45 × Lm(disc) (the tokens give 0.54 now, so `glass` darkens, all copies together); wall outside the core ≤ 0.2 × Lm(disc). Light: core against flank 1.2:1 or less.
   - Ribbed panel: ribs of uneven pitch (± 30%), brush-broken, 1.12:1 or less against the panel. CRATE is re-posed so the panel is 25% of the frame or less and the raised sleeve with the deck 30% or more.
   - Rain: glyph pixels 1.2% to 2.5% of the frame; none inside the dry box (desk box + 60u). Canopy: cloth `topShade`, `top` on the fabric edge only, piping 3u; Lm(canopy) ≤ 0.35 × Lm(disc); its box at most twice the slab's.
   - Lantern: the halo's outer step is 0.6 × the disc's diameter or less; Lm(halo) ≤ 0.6 × Lm(disc).
3. **Ink, not contour and blobs.**
   - The `warm` second outline on desk, deck, crate and kettle is deleted, and the `jade` line on the slab's edge. `warm` is 0.6% of MAIN or less, all inside the lantern, the stylus head and the label ring; `jade` at rest is on the disc only.
   - One brush line per silhouette (`row` in dark, `ink` in light): along the slab's front edge its width varies 2:1 or more over 20 samples, with no second line within 6 px.
   - One cast shadow per object per surface, one flat tone, its edge the projected silhouette, no noise; each halo step lies within 2 px of a fitted ellipse.
   - Every object shows two flat tones or more inside its silhouette, each 12% of its box or more, in both themes (the light kettle: `ink` body, `topShade` lit wash).

**Tests,** `d03a-scene/{MAIN,CRATE,DECK,MAIN-R}-{dark,light}-1920.png`, lettering hidden, regions from `info().boxes`. G-1, dark: no floor pixel has hue 0° to 50° with saturation over 0.2; the pool's area ÷ its convex hull is 0.97 or more; every foot box touches shadow. G-2: each Lm ratio and area share of 2. G-3: the `warm` and `jade` shares and boxes; the line samples; the ellipse fit; the two-tone count per object.

## Replaced, built first, unchecked

**Replaced in direction 03.** §1: the device rows "Arm scale", "Groove and stylus" and "Scroll thumb"; the tab sentence of "Never on screen". §3: the DECK row; the DECK clause of "Narrow layout". §6: 唱片 on the index; "Current place"; "Groove and stylus" with its region table; "Arm scale and way back"; record column items 2 (credits) and 4 (a record-mark control) and the legend in 6; the groove in "Now-playing line"; "Legend and weather tag". §8: the scrollbar's thumb. §9: the listing's pair and tab; "Recruiter sheet" items 1 to 4. Tests: 17 (by A-1, A-2); 42's first clause (by E-1); test 7 gains F-1 and F-2. Prototype 9 is replaced by the next paragraph. `DESIGN.md` §2, 3, 6, 7, 8 and 12 are edited to match.

**Built first, before any other rollout.** On `/summary` only, both themes: the four fused destinations, the way back, the capability track rows, one sleeve unit with its tab and credits, the links group and the theme control. Cut A-1's six crops per theme. A fresh reviewer passes all six in both themes, or the rollout stays stopped. Then C with F's plates, then E against renders, then G.

**Decided without a render: all of it.** Most at risk: whether a 24u record mark reads as a record, not a radio button or a bullet; whether credits with no visible label still give "role, date" (axis 5d); 熊浩辰 at 56u and the top line ending by x 720u; the light theme's `rule` and `jadeDeep` glyphs; header b on the plate's flank; the summary's length against screen 1; six 256u units holding every title, role and tagline; the tab above the cover; the tone floor on the two dark covers; the compact table, a 470u disc with the whole slab, the crate fitting at V21, MAIN after compaction; a `PLATE` pose with the wall at both edges and the desk still three-quarter; the neutral pool against `bed` (1.26:1); every Lm ratio in G.

**Assumptions taken, not asked.**
1. 唱片 and 熊浩辰 may stand in new places (behind `PROJECTS` and `ABOUT`); both are in the confirmed set, and 熊浩辰 is never split.
2. Under "reframe anything", DECK may leave the crate undrawn at V16.
3. `glass` may darken: `DESIGN.md` calls its hex a starting value.
4. The plate serves aspects up to 32:9; wider is out of scope.

