# DESIGN.md — Needle Drop

The site is being rebuilt to this system on `redesign/v4`; `docs/redesign-v4/direction-03.md` is the build spec, as amended by `docs/redesign-v4/direction-03-amendment-01.md` to `-05.md`. Units: `u = min(vh/1080, vw/1500)` CSS px; "px" is CSS px; the scene is in mm.

## 1. Idea

- **Idea:** a turntable in a jade tea room at night.
- **Idiom:** every control is a record on a player seen from above (§6), drawn in ink-painting tones with one red seal, in a Chongqing tea room whose wall, rain and lantern are the only weather and light; the language model is one more record on the desk.
- **Subject:** the record player and its records. In every shot and theme the disc on the platter is the largest lit object and the brightest area over 1% of the frame; wall, lantern and crate are held below it.
- **Navigation is the vinyl road:** crate, record, deck, needle on a band, liner notes. The site is composed camera shots of one desk, one shot per state.

## 2. Never on screen

- The printing idea: printing desk, hanging sheet, print bridge, pin-feed paper, sprocket holes, perforations, tear lines, punch-card furniture, line screen, halftone dot.
- The standard kit: glass panel, rounded corner, pill, drop shadow, gradient, corner bracket, terminal boot text, square-bracket legend, a filled chip behind a word.
- A straight divider, column rule, box or zebra tone between rows.
- A square bullet, a ruled label-and-value pair, a step rail, a control whose words are off its record, plinth or numbered row, a fact curved or turned.
- Fog, a pagoda roof, words on the wall, any header but header b, 雾, 山城.
- A chat panel, bubble, avatar or message list.
- A hue outside §3; a browser default focus ring; an underline.

The plinth aside, the one filled label form is the sleeve's numeral tab: a square `sheet` tab riding above the cover's top edge like a crate divider's, carrying 壹–玖 only, `jade` when current. In the DOM nothing is drawn over a cover's artwork.

## 3. Tokens

| Token | Job | Dark | Light |
|---|---|---|---|
| `bed` | field, floor, page ground | `#0A1310` | `#EAE5D6` |
| `ink` | object bodies, line | `#040807` | `#13251E` |
| `letter` | all lettering | `#CFCBB8` | `#13251E` |
| `sheet` | paper: sleeves, label, steam, cup, insert card | `#CFCBB8` | `#FAF7EE` |
| `row` | sleeves in shade; quiet marks | `#435A4D` | `#DDE5D9` |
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
- **Jade's job.** Jade means "this one, now" and only that: the disc on the platter, the present Side's rim, the band under a stylus, the stylus leader, the current numeral, the one rule under a view's level-1 line, hover and focus. Every page and theme shows it at work. The wall is `glass` and `jadeDeep`, never `jade`.
- **Marks, not words.** `jade` colours lines, outlines, rims, bands, tabs, discs and numerals. Small words are `letter` in every state; "current" and "hover" are shown by a mark. Body text holds 7:1 and labels 4.5:1 on every ground.
- **Quiet.** A placeholder numeral and the outline of a control not yet available are quiet: `row` in dark, `rule` in light. A quiet mark never turns `jade`. A numeral is `letter` at rest. In light a glyph that would be `jade` is `jadeDeep`; fills and the rule stay `jade`.
- **Accent.** `warm` is the 渝 seal, the now-playing mark's centre, the lantern's body, cap and tassel, the stylus head on the arm, the label's centre ring and the awning's piping. No object carries a `warm` outline. Never text other than 渝.
- **Lantern and glow.** The lantern's body is flat `warm`, not emissive. Its light is a two-step flat halo in `glow` and a rim on the slab top, at night only; the floor carries no warm wash, only one neutral `topShade` pool under the lantern's plumb point with the cast shadows knocked out of it in `bed`. `glow` is light, not a second accent: it never fills an object, a letter or a DOM element. On the slab top the brightest 5% patch stays at 1.6:1 or less against the median, and nothing clips.

## 4. Type

Three families, on every route and in every texture.

| Role | Family | Use |
|---|---|---|
| English | Autarchist (`autarchist-vf`) | 500 for level-1 lines; 450 for the band in play and section heads; 400 for top-line words, other bands and body. Capitals for headings, sentence case for body. Never above 700 |
| Chinese | ZCOOL XiaoWei 400 | every size |
| Labels and rain | IBM Plex Mono 500, capitals, tracking 0.08em | 12 to 14u, never under 11 px |

Two scales, clearly apart: display (cap 44u or more) and label (12 to 14u). Body is 24u on 36u, never under 16 px. One ruled line per view and no other divider: the 4u `jade` rule under its level-1 line, as long as its ink.

## 5. Ink treatment

The look is Chinese ink painting, not print: the player and its records drawn tight, the room (shadows, pool, wall, leaves, steam, kettle, cup, table legs, crate) washed.

1. **Flat.** Inside a fill every pixel is one token hex; the paper tooth only moves edges.
2. **Wash edge.** A wash meeting open ground has a static tooth-displaced edge with a tide line one step darker inside it, and breaks into dry streaks at its far end, away from the light.
3. **Brush line.** 1.0 to 3.2 px, tapering to nothing at free ends; washed objects carry it on shade edges and undersides only.
4. **Boneless leaves.** Single strokes without outline: darkest near, a step under the wall and dry-broken far; none behind the name.
5. **Empty field.** In the main shot objects cover 20% of the frame at most; the open field is 60% of it at V16, 70% at ultrawide.
6. **One light.** Night: the lantern; shadows fall away from its plumb point. Day: the wall; shadows fall toward the camera and to the right. No object is shaded from two sides.

No field of parallel lines of equal pitch and weight, and no dot lattice, anywhere.

## 6. Furniture: records on a player

Three forms and no other.

| Form | Built as |
|---|---|
| Side | a label disc on its vinyl: `top` at rest, `jadeDeep` with a `jade` rim when present or hovered; banded, one band per row |
| Arm | the tonearm, never without a Side: lowered on the one present, and on a Player under hover or focus; otherwise parked clear of the rim |
| Plinth | the player's body: a `top` rectangle with the 1.5u outline, holding one Side, one whole Arm, its legends and the Side's lead-in groove in `topShade` arcs. The three make a Player |

- **Words** sit on a label, as a plinth's legend, as one caption centred within 20u under a loose Side, or in a numbered row; never beside a loose Side.
- **Rows.** A numeral (壹–玖) stands beside its word, never behind it (1.8 × the cap, foot on the baseline, half a cap away), at the record's end: left on a plinth, right on the canvas. Rows part by pitch alone.
- **Records** appear as a sleeve unit: tab, cover, title, credits (fact values with no visible label, a hidden one for assistive technology).
- **Text.** Running text is plain, 48u clear of any form. A legend or row shares any 400 × 300 crop with an arc, rim, Arm or numeral; nothing parts a caption from its Side. The only long lines are the view's `jade` rule and a stylus leader.

## 7. Chrome devices and their sources

A device with no row here is not built.

| Device | Source |
|---|---|
| Top band, 128u tall: four Sides and one Arm, labels 唱片, 联系, 问 | records; Chongqing |
| Records index `RECORDS` 壹–玖 | records; Chongqing |
| Band list 壹–伍, the band in play enlarged in place | the player |
| Stylus leader: one `jade` line from the stylus tip to the row it plays | the player |
| Way back: a Player named for where it leads, `ESC` on its label; the same on every page | the player |
| Section heads, lists and link groups as Players (§6) | the player |
| Now-playing line: title and author in turn, cut on the platter's turn | records (the label) |
| Name block: 熊浩辰 over `Alex Xiong`, one `jade` rule | ink painting; Chongqing |
| 渝 seal in `warm` beside a record's title | ink painting |
| Weather tag: a Side labelled 晴 or 雨, caption `W` | Chongqing |
| Theme: two pressings, `NIGHT` and `DAY`, the Arm on the present one; the lantern's tassel | records; Chongqing |
| Liner notes: the cover, a list Player as track index, a gatefold per record, the neighbours as three Sides | records |
| Crate laid flat (listing); insert card (contact) | records |
| Jade single 问, answers under 答 with the `PRESSED` label | the language model; records |
| Lead-in ring (loading) | records |
| Scroll: a banded Side in the right gutter under its Arm; focus as a square `jade` outline | the player |

## 8. Lettering

- All lettering is selectable DOM above the canvas, in `letter`. Navigation hangs at 48u from the left edge, content at 120u.
- **Header b** is the only header: 熊浩辰 in one row over `Alex Xiong`, each cap 56u, one `jade` rule, the role beneath; in the main shot it keeps within 360 × 240u. It never covers the table or the lit wall and holds its place in every weather.
- **Silk.** Chinese at 96u or more sits partly behind soft silk patches: three of nine cells per glyph at most, never 熊's bottom row. The real copy stays whole and selectable.
- **Chinese on screen** comes only from the confirmed set: 壹 贰 叁 肆 伍 陆 柒 捌 玖, 问, 答, 渝, 熊浩辰, 晴, 雨, 唱片, 联系. 渝 carries no English label. Catalogue strings and cover artwork print as written.
- **Hover and focus.** A control answers with its Arm (§6) and nothing grows; a scene object takes a `jade` outline and a mono tag naming the action. Focus adds a square 1.5u `jade` outline round the target.
- Hit targets are 44 × 44 px or more.

## 9. Motion

- **A device per change.** Each change is made by a named object of the desk (lantern, sleeves, disc, platter, tonearm, stylus, opening sleeve, jade single, awning) and none is shared: no iris, fade, wash, wipe or page swap. Its half-time frame shows the object off its rest, its mark, and what is changing because of it.
- Marks are flat token colour, no alpha, nothing under 6u, stepped at 24/s. The camera travels between fixed poses.
- **Skip.** A key or click during a change cuts it to its end state, then acts there in full. Pointer movement never skips.
- **Reduced motion.** Every change is one cut with no marks.

## 10. Weather

Rain only, cycling on its own, with one control (`W`, the weather tag) to hold it; the first 20 s are clear. Rain is ASCII punctuation in `rain`, glyphs 22u or taller, across the whole frame in every shot, with drawn landings; 雨 may lead a stream. It keeps off the lines of live text and nothing else. In rain a one-layer cloth awning on thin posts covers the table, arriving as blueprint, wireframe, then object, and the camera pulls back to show all of it clear of the name. Reduced motion gets a still.

## 11. Light theme

The same room by day: the dark theme re-toned token by token, with the same geometry, poses, line weights, lettering rects, devices and motion. Only light differs: the lantern is out and day comes through the wall. The control is visible on every route (`NIGHT` and `DAY`, key `T`, the lantern's tassel).

## 12. Ultrawide, narrow, phone

- **Ultrawide.** Poses are equal in mm, so a wider frame adds wall, flank and floor, never a larger desk. Chrome pins to the viewport's edges at 48u sides and 40u top and bottom. In the main shot, the deck shot and the summary plate only wall and floor cross the frame, no wall edge ending on open floor or crossing lettering; the slab and every object are whole or absent (the deck and Ask shots draw no crate). A DOM sheet with no canvas sets its content in a centred column of min(viewport − 240u, 1680u); its top line stays pinned to the edges.
- **Narrow** (768 px or more across, aspect under 25:18): the same poses drawn back, a two-row top band.
- **Phone** (under 768 px): no canvas; every route is a DOM sheet under a 4:3 still of the desk, in the same tokens, type and furniture.

## 13. Facts

Every fact on screen is DOM text from `lib/projects/catalog.ts` and `lib/portfolio/profile.ts`, unmodified: never re-cased, truncated, excerpted or paraphrased. Nothing is invented, and placeholder records state no fact.
