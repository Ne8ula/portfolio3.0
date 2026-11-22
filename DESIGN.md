# DESIGN.md — Needle Drop

The site is being rebuilt to this system on `redesign/v4`; `docs/redesign-v4/direction-03.md` is the build spec, as amended by `docs/redesign-v4/direction-03-amendment-01.md`. Units: `u = min(vh/1080, vw/1500)` CSS px; "px" is CSS px; the scene is in mm.

## 1. Idea

- **Idea:** a turntable in a jade tea room at night.
- **Idiom:** every piece of interface is a marking that belongs to a record, its sleeve or the player (side and track numbers, band lists, label rings, run-out engravings, liner notes), drawn in ink-painting tones with one red seal, in a Chongqing tea room whose wall, rain and lantern are the only weather and light; the language model is one more record on the desk.
- **Subject:** the record player and its records. In every shot and theme the disc on the platter is the largest lit object and the brightest area over 1% of the frame; wall, lantern and crate are held below it.
- **Navigation is the vinyl road:** crate, record, deck, needle on a band, liner notes. The site is composed camera shots of one desk, one shot per state.

## 2. Never on screen

- The printing idea: printing desk, hanging sheet, print bridge, pin-feed paper, sprocket holes, perforations, tear lines, punch-card furniture, line screen, halftone dot.
- The standard kit: glass panel, rounded corner, pill, drop shadow, gradient, corner bracket, terminal boot text, square-bracket legend, a filled chip behind a word.
- A straight divider, column rule, box or zebra tone between rows.
- A square bullet, a ruled label-and-value pair, a key legend, a step rail, a bare mono label with no mark of §6 beside it.
- Fog, a pagoda roof, words on the wall, any header but header b, 雾, 山城.
- A chat panel, bubble, avatar or message list.
- A hue outside §3; a browser default focus ring; an underline.

The one filled label form is the sleeve's numeral tab: a square `sheet` tab riding above the cover's top edge like a crate divider's, carrying 壹–玖 only, `jade` when current. In the DOM nothing is drawn over a cover's artwork.

## 3. Tokens

| Token | Job | Dark | Light |
|---|---|---|---|
| `bed` | field, floor, page ground | `#0A1310` | `#EAE5D6` |
| `ink` | object bodies, line | `#040807` | `#13251E` |
| `letter` | all lettering | `#CFCBB8` | `#13251E` |
| `sheet` | paper: sleeves, label, steam, cup, insert card | `#CFCBB8` | `#FAF7EE` |
| `row` | sleeves in shade; quiet marks and quiet large characters | `#435A4D` | `#DDE5D9` |
| `rule` | hairlines, grooves | `#1B2A24` | `#9DB6A5` |
| `top` | slab, plinth, awning cloth | `#2F4439` | `#C3D6C7` |
| `topShade` | their shade | `#1B2A24` | `#9DB6A5` |
| `jade` | "this one, now" | `#58D9A0` | `#0E9F6E` |
| `jadeDeep` | wall flank, jade in shade, the single at rest | `#0F7F5A` | `#0A6B4B` |
| `glass` | the wall's lit core and mid (starting value) | `#679E84` | `#D5E6D6` |
| `warm` | the accent | `#BE2A1F` | `#BE2A1F` |
| `glow` | the lantern's light | `#F0622E` | not drawn |
| `rain` | rain glyphs, landings, drips | `#C3F1DD` | `#085E41` |

- **Copies.** The same names and hexes live in three places: the shader ink table (`components/feed/scene/inks.ts`), the cover painter, and the CSS variables `--nd-<name>`. A unit test holds them equal per theme; change all three together.
- **Hues.** The jade family, one red, neutrals. Nothing else.
- **Jade's job.** Jade means "this one, now" and only that: the disc on the platter, the band under the stylus, the stylus leader, the current numeral and place, the one rule under a view's level-1 line, hover and focus. Every page and theme shows it at work. The wall is `glass` and `jadeDeep`, never `jade`.
- **Marks, not words.** `jade` colours lines, outlines, record marks, tabs, discs and numerals. Small words are `letter` in every state; "current" and "hover" are shown by a mark. Body text holds 7:1 and labels 4.5:1 on every ground.
- **Quiet.** A character behind a word and a placeholder numeral are quiet: `row` in dark, `rule` in light. A quiet character never turns `jade`, and no `jade` glyph lies under a `letter` word. A numeral is `letter` at rest. In light a glyph that would be `jade` is `jadeDeep`; fills and the rule stay `jade`.
- **Accent.** `warm` is the 渝 seal, the now-playing mark's centre, the lantern's body, cap and tassel, the stylus head on the arm, the label's centre ring and the awning's piping. No object carries a `warm` outline. Never text other than 渝.
- **Lantern and glow.** The lantern's body is flat `warm`, not emissive. Its light is a two-step flat halo in `glow` and a rim on the slab top, at night only; the floor carries no warm wash, only one neutral `topShade` pool under the lantern's plumb point with the cast shadows knocked out of it in `bed`. `glow` is light, not a second accent: it never fills an object, a letter or a DOM element. On the slab top the brightest 5% patch stays at 1.6:1 or less against the median, and nothing clips.

## 4. Type

Three families, on every route and in every texture.

| Role | Family | Use |
|---|---|---|
| English | Autarchist (`autarchist-vf`) | 500 for level-1 lines; 450 for the band in play and section heads; 400 for top-line words, other bands and body. Capitals for headings, sentence case for body. Never above 700 |
| Chinese | ZCOOL XiaoWei 400 | every size |
| Labels and rain | IBM Plex Mono 500, capitals, tracking 0.08em | 12 to 14u, never under 11 px |

Two scales, clearly apart: display (cap 44u or more) and label (12 to 14u). Body is 24u on 36u, never under 16 px. One ruled line per view: the 4u `jade` rule under its level-1 line.

## 5. Ink treatment

The look is Chinese ink painting, not print.

1. **Brush line.** Weight 1.0 to 3.2 px, swelling and tapering, to nothing at free ends, with an occasional dry break. No wobble.
2. **Flat wash with a tide line.** Each tone is flat; a wash ending on open ground carries an edge line one step darker.
3. **Boneless leaves.** Bamboo is tone without outline, never lighter than the wall.
4. **Empty field.** At least 35% of the main shot is `bed` or unbroken flank.
5. **Seal and tooth.** One red seal; a faint static paper tooth in both themes.
6. **One light.** Night: the lantern; shadows fall away from its plumb point. Day: the wall; shadows fall toward the camera. No object is shaded from two sides.

No field of parallel lines of equal pitch and weight, and no dot lattice, anywhere.

## 6. Furniture: the label language

Furniture is what is printed on a record and its sleeve, never drawn machinery. Four forms and no other; a 400 × 300 crop of any one says "record" with no page round it.

| Form | On a real record | Built as |
|---|---|---|
| Fused word | the sleeve's two-language title | a crisp word over a quiet character 2.4 × its cap: every destination and section head |
| Track row | the track list | a numeral (壹–玖) beside its word, never behind it: foot on the baseline, 1.8 × the cap, half a cap away; the row in play enlarged in place |
| Record mark | the record | a disc ∅ 24u with groove ring, label and spindle hole (16u compact): `letter` at rest, `jade` with a `sheet` label when hovered, focused or present, an outline when not yet pressed. It leads every single control, with the control's key after the word |
| Credits | liner-note credits | fact values under their title with no visible label, a hidden one for assistive technology |

Records appear as a sleeve unit: tab, cover, title, credits. Rows part by pitch alone. The only long lines are the view's `jade` rule, a stylus leader and the scroll track. Running text is never ornamented.

## 7. Chrome devices and their sources

A device with no row here is not built.

| Device | Source |
|---|---|
| Top line as a record label's side A: `A1`–`A4` marks, 唱片, 熊浩辰, 联系 and 问 fused behind `PROJECTS`, `ABOUT`, `CONTACT`, `ASK` | records; Chongqing |
| Records index `RECORDS` 壹–玖 | records; Chongqing |
| Band list 壹–伍, the band in play enlarged in place | the player |
| Stylus leader: one `jade` line from the stylus tip to the row it plays | the player |
| Way back: one record-mark control named for where it leads, with `ESC`; the same on every page | records |
| The label language (§6): every label, control, link and list | records and their sleeves |
| Now-playing line: title and author in turn, cut on the platter's turn | records (the label) |
| Name block: 熊浩辰 behind silk over `ALEX XIONG`, one `jade` rule | ink painting; Chongqing |
| 渝 seal in `warm` beside a record's title | ink painting |
| Weather tag 晴 / 雨 | Chongqing |
| Theme control `NIGHT · DAY` with a record mark before the present one, and the lantern's tassel | records; Chongqing |
| Liner-notes sheet: the cover, the disc drawn out of it as the section index | records |
| Crate laid flat (listing); insert card (contact) | records |
| Jade single 问, answers under 答 with the `PRESSED` label | the language model; records |
| Lead-in ring (loading) | records |
| Scroll thumb as a compact `jade` record mark on a `rule` track; focus as a square `jade` outline | records |

## 8. Lettering

- All lettering is selectable DOM above the canvas, in `letter`. Navigation hangs at 48u from the left edge, content at 120u.
- **Header b** is the only header: 熊浩辰 in one row over `ALEX XIONG`, the English cap tops overlapping the characters' feet, one `jade` rule, the role beneath. It never covers the table or the lit wall and holds its place in every weather.
- **Fused English and Chinese.** A large quiet character stands behind its crisp word: 2.4 × the word's cap, quiet (§3), its left edge inside the word's first letter. Overlap inside such a group is the design; a group's outer bounds overlap nothing else. Only a fused word's character stands behind; every numeral stands beside its word and never touches it.
- **Silk.** Chinese at 96u or more sits partly behind silk: soft patches, not a band; three of nine cells per glyph at most, never 熊's bottom row (its four dots stay four marks). The real copy stays whole and selectable.
- **Chinese on screen** comes only from the confirmed set: 壹 贰 叁 肆 伍 陆 柒 捌 玖, 问, 答, 渝, 熊浩辰, 晴, 雨, 唱片, 联系. 渝 carries no English label. Catalogue strings and cover artwork print as written.
- **Hover and focus.** A DOM item's mark turns `jade` (record mark, numeral or tab; a fused word gains a compact `jade` record mark); a scene object takes a `jade` outline and a mono tag naming the action. Focus adds a square 1.5u `jade` outline.
- Hit targets are 44 × 44 px or more.

## 9. Motion

- **A device per change.** Each change is made by a named object of the desk (lantern, sleeves, disc, platter, tonearm, stylus, sleeve back, jade single, awning) and none is shared: no iris, fade, wash or wipe. Its half-time frame shows the object off its rest, its mark, and what is changing because of it.
- Marks are flat token colour, no alpha, nothing under 6u, stepped at 24/s. The camera travels between fixed poses.
- **Skip.** A key or click during a change cuts it to its end state, then acts there in full. Pointer movement never skips.
- **Reduced motion.** Every change is one cut with no marks.

## 10. Weather

Rain only, cycling on its own, with one control (`W`, the weather tag) to hold it; the first 20 s are clear. Rain is ASCII punctuation in `rain`, glyphs 22u or taller, across the whole frame in every shot, with drawn landings; 雨 may lead a stream. It keeps off the lines of live text and nothing else. In rain a one-layer cloth awning on thin posts covers the table, arriving as blueprint, wireframe, then object, and the camera pulls back to show all of it clear of the name. Reduced motion gets a still.

## 11. Light theme

The same room by day: the dark theme re-toned token by token, with the same geometry, poses, line weights, lettering rects, devices and motion. Only light differs: the lantern is out and day comes through the wall. The control is visible on every route (`NIGHT · DAY`, key `T`, the lantern's tassel).

## 12. Ultrawide, narrow, phone

- **Ultrawide.** Poses are equal in mm, so a wider frame adds wall, flank and floor, never a larger desk. Chrome pins to the viewport's edges at 48u sides and 40u top and bottom. In the main shot, the deck shot and the summary plate only wall and floor cross the frame, the wall reaching both edges wherever it shows; the slab and every object are whole or absent (the deck shot draws the crate only where it fits whole). A DOM sheet with no canvas sets its content in a centred column of min(viewport − 240u, 1680u); its top line stays pinned to the edges.
- **Narrow** (768 px or more across, aspect under 25:18): the same poses drawn back, a two-row top band.
- **Phone** (under 768 px): no canvas; every route is a DOM sheet under a 4:3 still of the desk, in the same tokens, type and furniture.

## 13. Facts

Every fact on screen is DOM text from `lib/projects/catalog.ts` and `lib/portfolio/profile.ts`, unmodified: never re-cased, truncated, excerpted or paraphrased. Nothing is invented, and placeholder records state no fact.
