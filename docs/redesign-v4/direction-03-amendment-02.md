# Redesign v4 — direction 03, amendment 02: furniture bake-off (2026-11-22)

Three control grammars are built side by side and read cold; the winner is rolled out. Amendment 01's A is suspended for the seven subjects; the rest of it and the sleeve unit stand. V16: 1u = 1 px.

## 0. Common

**Specimen.** Route `/v4-bakeoff`, both themes, no canvas: 3 columns (`a`, `b`, `c`) by 7 rows, each cell 640 × 440 px of bare `bed`, its subject centred; under each column its forms in rest, hover, focus, present, not yet available. Captures at 1920 × 1080: `captures/d03b-crops/<a|b|c>-<1–7>-<dark|light>.png`, 400 × 300, centred on the subject or, if it is larger, starting 16 px outside its top left corner; and the state strips.

**Subjects, the same strings in each,** as `/summary` prints them from `lib/portfolio/profile.ts`: (1) destinations `PROJECTS` (present), `ABOUT`, `CONTACT`, `ASK`, with 唱片, 熊浩辰, 联系, 问; (2) way back `BACK TO THE DESK`, key `ESC`; (3) head `RECORDS` (唱片); (4) the four `capabilities` in file order, 壹 to 肆; (5) under `CONTACT` (联系) the three `links` labels, `email`, `RÉSUMÉ · PDF`; (6) `NIGHT`, `DAY`, key `T`, the capture's theme present; (7) scroll indicator at 40%. Quoted words in each list: what a stranger says of the crop.

**Held by all.**
- Pictures are SVG, drawn as the scene draws: flat token fills, no alpha, a 1.5u outline (`ink`; on dark `bed`, `row`).
- Sizes in u, px floor in brackets (1024: u = 0.683). Words outside a picture: mono 13u (11 px), `letter`; on `sheet`, `ink`; all 4.5:1. Chinese 14 px or more. Targets 44 px.
- States: hover is present without the present device; focus adds a square 1.5u `jade` outline 6u outside; not yet available is the outline alone in quiet (dark `row`, light `rule`) with `NOT YET PRESSED` after the word, not focusable. In light a `jade` glyph is `jadeDeep`.
- A plain row is running text with no mark; hover and focus are the square outline.
- `DESIGN.md` holds except under "Changes".

**Two fixes, whatever wins** (script at rollout, every route, 1920, 1280, 1024 and 768 px wide, every 200 px of scroll).
- F1. Persistent chrome sits in one band pinned to the top: destinations at L+48, y 24 to 152, the way back 44u after them; H = 172u (under 1280 px wide the way back takes a second row, H = 268u). On a DOM sheet the band is opaque `bed`; the document and `scroll-padding-top` start at H + 24u. No `data-chrome` rect comes within 16u of a visible heading, cover or text rect.
- F2. Every ink box in the band keeps 16u, and 12 px, from the viewport's top and sides. No character stands behind a top-line word.

**Acceptance.** One fresh reviewer gets each crop at 100% with the rubric's "Owner's sources" and nothing else. A subject passes when the reviewer, unprompted, names the object it is drawn from and attributes it to no reference and no generic site. A candidate wins when all seven pass in both themes; two winners, the reviewer ranks; none, nothing is rolled out.

## A. LABEL SIDE

Every control is a record seen from above, as the deck shot draws it, its label printed; the tonearm marks where you are. Owner: "The record player and the records are the subject".

**Forms.** (1) *Label disc*, ∅ D, in fractions of D: groove hairlines at 0.94, 0.86, 0.80, 0.68; dead wax `ink` 0.60 to 0.64; label `sheet` ∅ 0.56, characters `ink`; no spindle hole (the 问 single has none). Rest: vinyl `top`, hairlines `topShade`. Present: vinyl `jadeDeep`, rim 0.94 to 1 `jade`, hairlines `ink`. (2) *Arm*, length L, in plan: counterweight `ink` 22 × 30u, tube `sheet` 5u, headshell `sheet` 14 × 24u turned 22°, stylus `warm` 6u. (3) Plain row. Floor 64 px: four unequal rings, dead wax and label still show; the 24u mark held one ring.

1. Four discs D 96u (88 px), 28u apart; labels 唱片 22u, 熊浩辰 16u, 联系 22u, 问 34u; the word under each, Autarchist 400, cap 18u. Present: the arm (L 120u) lies in from upper right, stylus on the 0.80 groove. "Four records, the needle on one."
2. The arm alone, level, L 168u (132 px); 16u on, the words, `ESC`. Hover: tube `jade`. "A tonearm on its rest."
3. Disc D 132u, 唱片 30u, at x0, y 40 to 172; 24u right `RECORDS`, 500, cap 44u, the `jade` rule under it. "A record labelled 唱片."
4. Disc D 200u, 熊浩辰 30u; three 2u `ink` rings at 0.88, 0.80, 0.71 replace the hairlines: four bands; 32u right, four track rows as B (cap 26u, pitch 64u). A hovered row's band turns `jade`. "One record, four tracks."
5. Subject 3's disc with 联系 and `CONTACT` (cap 34u); the links as plain rows on its baseline, 40u apart. "The contact record."
6. Two discs D 72u (64 px) overlapping 20u, the present in front, rim `jade`: `NIGHT` vinyl `ink`, label `sheet`; `DAY` the reverse; words under, `T` after. "A black and a white pressing."
7. Disc D 96u at R−48, B−40; the arm (L 110u) pivots off its upper right; the stylus runs from 0.97 at the page's top to 0.66 at its end, draggable. "The needle's place on the side."

**Likely to fail:** 6. Two unprinted discs are the 24u mark again, larger.

## B. CRATE ROW

Every control is paper standing in the crate, as the main shot draws it: divider cards, a sleeve, spines in a pile. Owner: "picking a record".

**Forms.** (1) *Divider run*: sleeve tops as outlined bars, heights cycling 6, 10, 7, 12, 8u, tones cycling `row`, `top`, `topShade`, each 6u right and 5u up from the one in front. A divider is a `sheet` bar with a square tab rising 40u (44 px), wide as its text + 32u: the word Autarchist 400, cap 18u, then its characters 20u, `ink`. Tabs run left to right, 12u apart. Present: tab `jade`, raised 12u. (2) *Sleeve*, side S: a `row` square turned −8°, a `sheet` strip 0.14 S along its top, a disc ∅ 0.9 S (`ink`, `sheet` label) 0.3 S out of its right side. (3) *Spine pile*: sleeves flat, edge on: `sheet` bars 44u (44 px) thick, long as their text + 72u, offset in x by 0, 14, −6, 10, 2u, text `ink`; a 44u `row` cell at the left for a numeral. Floor 64 px (the sleeve): square and leaving disc read at thumbnail size.

**Changes** §2: tabs and spines are filled forms carrying words.

1. A run of 14 bars, the front one 640u wide; dividers at bars 2, 5, 8, 11. "Dividers in a record crate."
2. Sleeve S 80u (64 px); 20u on, the words, `ESC`. Hover: disc `jade`. "A record half out of its sleeve."
3. A divider at x0, y 60 to 170: tab 72u, `RECORDS` 500, cap 44u, 唱片 44u; three bars behind, 40u wider; the `jade` rule at the tab's foot. "The crate's section divider."
4. A pile of four, 壹 to 肆 in the cells, words cap 20u. Hover: cell `jade`, numeral `ink`. "Four sleeves, titles on their spines."
5. Subject 3's divider, `CONTACT` 联系 (tab 60u, cap 34u); 32u right, a pile of five, no cells. "Sleeves stacked by a divider."
6. A run of 6 bars, dividers `NIGHT` and `DAY` at bars 2 and 4; `T` after. "Two dividers, one pulled up."
7. A run upright at R−48, 20u wide, 24 bars; a `jade` tab 28 × 20u (44 px target) stands out left at the place. "A crate side on, my place marked."

**Likely to fail:** 1 and 6. Filled tabs in a row are tabbed navigation; the rubric names collectui-a's "monospace labels as solid chips".

## C. DESK SET

Every control is one whole object off this desk, in the main shot's view and tones, on its own patch of floor. Owner: "a pendant lantern, a teapot and teacup with steam".

**Forms.** (1) *Object*, height h: traced from `MAIN`, its fills per theme, interior lines `rule` 1.5u (lid, handle, spout, rim); under it a `topShade` ellipse 1.2 × its width by 0.18 h; its word under it or 16u right. Present: a 2u `jade` outline and a `jade` ellipse. (2) *Bamboo*: a `jadeDeep` culm 12u wide, parted by 3u gaps at the document's section starts, with boneless leaves 40 to 64u long as the wall draws them. (3) Plain row. Floor 56 px (a cup): bowl, tea and steam are three tones.

**Changes** §3: `glow` is drawn in the DOM on the theme lantern only.

1. Four objects h 96u (88 px), 36u apart, words under (cap 18u): the crate with its front sleeve (`PROJECTS`), the kettle (`ABOUT`), the cup with steam (`CONTACT`), the jade single 问 on its stand (`ASK`, `jadeDeep` at rest). "The things on the tea table."
2. The whole desk, 168u wide (132 px): slab, legs, deck with a `jadeDeep` platter, lantern on its arm; 16u on, the words, `ESC`. Hover: platter `jade`. "The desk with its turntable."
3. The crate, h 132u, 唱片 30u on its front sleeve's `sheet` strip, the sleeve blank `row`; 24u right `RECORDS`, 500, cap 44u, with the rule. "The crate of records."
4. Four cups 72 × 56u (56 px tall), `sheet`, tea `jadeDeep`, numeral 26u `ink` on the side; the word 20u right, cap 26u. Hover: tea `jade`, steam rises 56u. "Four numbered teacups."
5. The cup, h 96u, with steam, 联系 30u on its side; `CONTACT` (cap 34u); the links as plain rows, 40u apart. "A cup of tea by the contacts."
6. The lantern on its arm, h 132u, body `warm` 48u, tassel under; `NIGHT · DAY` 16u right, `T` after. Dark: flat `glow` halos 8u and 16u outside the body. Light: none. "The red lantern, lit at night."
7. The culm at R−48, from H to B−40; three `jade` leaves at the place, draggable. "Bamboo, leaves at my place."

**Likely to fail:** 2. A desk at 168u is many 8u parts; then 1's kettle (review 13: "a dark silhouette without lid and body").

## Not checked, assumed, lean

**Not checked (no render).** All legibility (熊浩辰 at 16u on a 54u label; `top` vinyl on dark `bed`, 1.8:1); widths, without Autarchist's metrics; whether H = 172u crowds header b on `/summary`. Strings were read off captures, not `profile.ts`.

**Assumed.** Amendment 01's character pairings stand. 熊浩辰 on A's capabilities disc is a name on a label, as DECK prints `ALEX XIONG`. Kettle for `ABOUT`, cup for `CONTACT`: mine. Four cups and a culm extend the scene; the sources name tea and bamboo.

**Lean.** A: it alone uses a furniture-scale picture a reviewer has kept ("readable circular record label"), and one object carries all seven. C is likeliest to pass crop by crop but may read as an icon set. B should lose on its tabs.
