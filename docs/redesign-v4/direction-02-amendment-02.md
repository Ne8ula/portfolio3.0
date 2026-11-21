# Redesign v4 — direction 02, amendment 02: spike round 4

`owner-direction-04.md` outranks this; amendment 01 holds where unchanged. Nothing is approved.

## B1. Header b, new English face

Header b as built in round 3d is the header; a and c are frozen. ZCOOL XiaoWei is untouched. All text now in Instrument Serif (name, navigation, record title, deck title, track heading) takes `?face=1|2|3`, default 1, sizes as built.

1. **Archivo, wdth 62, wght 800, capitals.** The tight grotesque of references 4 and 6 and of the sleeve; its mass sets off XiaoWei's light strokes. Already loaded. I would ship it.
2. **Marcellus 400, capitals, tracking 0.04em.** Flared roman; its stroke ends flare as XiaoWei's do.
3. **Fraunces, opsz 144, wght 600, italic for navigation.** High contrast, as the lettering in his fog video.

Adobe, UNVERIFIED (needs his kit ID): Acumin Variable Concept, extra condensed black.

- **熊.** Split each glyph box 3 × 3: no cell more than half soft; 熊's bottom row, its four dots, never soft.
- **Place.** Header b's rects are identical in CLEAR, FOG and RAIN in each shot; the roof keeps clear of them (B2).

Unchecked: no face seen beside XiaoWei; each family's axes in `next/font/google`.

## B2. The roof

A freestanding two-tier roof replaces the canopy and the rail's rib ends; at rest nothing shows.

**Parts, top down.** (1) Upper roof: hip roof, plan 0.45 of the lower. (2) One lit slab between the roofs. (3) Lower roof, the shelter: the table's footprint plus 120 mm a side, more to windward so 16° rain misses the table; two flat facets per plane, so the eave kicks up; four corner ribs whose last 15% rises 80 to 120 mm to a point; three ribs per long plane. (4) Under it, three lit slabs stepping inward. (5) Four 12 mm posts on the floor outside the table's corners. Slabs and eaves show a 30 to 40 mm edge band.

**Colour.** Reference 1's run becomes three hard bands, one token each, no blend: upper eave band `warm` (B5), lit slabs `sheet`, lower eave band `jade`. Planes `top`, in shade `topShade`; ribs 1.3:1 or less on their plane; posts `jadeDeep`. Only the slabs take the glaze.

**Bounds, MAIN.** Roof pixels 20% of the frame or less; lit 2%, `warm` 0.5%. None over the deck box (posts: 0.5% of it), the lantern's body or the front sleeve. Eave bands, rib tips, slabs and posts stay 16u from every header b rect, top line included; a plane may lie behind lettering that keeps 4.5:1. The frame cuts the roof at the top only; the near eave and both near tips are in frame. In a conflict the bounds win in that order, then the footprint; report what gave way.

**Overhead (DECK, ASK, T3).** No faces: only the eave's plan outline with corner ticks and post marks, 1u `jadeDeep`, outside the text zone, plinth box and disc.

**Arrival, 4.8 s, 12 steps/s.**
- *Blueprint, 1.6 s.* 1u `sheet` 6/4 dashes: the plan on the floor, a cross per post foot, two centre lines, four risers, the eave outline at height, rib ticks. Marks only.
- *Wireframe, 1.4 s.* 1.5u `jade`, hidden edges showing: posts rise, far pair first; lower-roof edges draw from the corners, ribs from the middle out, upper roof last. Dashes under an edge turn solid; the rest erase.
- *Object, 1.8 s.* Planes fill far to near, lower roof first; hidden edges go as each fills; bands take colour; slabs light bottom to top, a step each.

CLEARING reverses it in 3.2 s. `LASTS`: RAIN COMING 6000 (roof from 0.4 s; lines at 4.4, 5.0 and 5.6 s, once the lower planes fill), CLEARING 6000 (roof from 2 s). A shot change or `W` mid-sequence cuts to the end pose it was heading for; nothing half-built is held. Reduced motion: the finished roof, cut in.

Unchecked: whether the bounds hold together from MAIN's high camera (the eave may have to pass behind the record index); whether the lit stack shows.

## B3. Rain

`rain` token kept. `?rain=1|2`, default 1. One line in twelve, one at a time, carries 雨 (28u, XiaoWei).

**1 · GLYPH (ASCII).** A line is 6 to 14 mono cells on a 16u pitch, leaning 16°: head `|`, then `¦`, `:`, `.`, thinning by glyph, not opacity; one cell a step, 12 steps/s. Punctuation only. Landing, 5 steps: `.`, `( )`, `(   )`. 雨 replaces the head, upright. Drips: `'`, `:`, `.` from each corner tip. 18 lines at V16, 28 wider.

**2 · DIAN.** A line is 3 to 5 flat wedges (the dots of 雨; polygons, not glyphs), 24u long, 40u apart, 170u/s. Landing: today's two rings. 雨 leads, turned to the lean. Drips: a wedge per tip. 20 lines, 30 wider.

**Keep-out.** No rain pixel within 16u of a rect passed to `setKeepOut` (B7): 3d's text zones plus the top line, record index and header b's rects, in every shot.

Unchecked: glyph rain's legibility; the atlas's cost.

## B4. Fog

3d clashes because speckled, noise-torn blots read as stains on a scene drawn in clean edges, and paper over green turns grey and dulls the jade.

`?fog=1|2`, default 2. Both: fill `jade`, so the hue holds; 0.12 or less on the wall, 0.08 on floor and sleeve, half over the deck box and in RAIN; no islets, holes or speckle.

**1 · BANDS.** Two to four bands of 3 to 6 stacked flat bars, 12 to 40u tall, 400 to 1400u long, square ends, no outline; bars drift at 16 to 28u/s, so a band shears. 22% of the frame or less.

**2 · CONTOURS.** Two or three islands from one-octave noise, none under 120u; a clean 1.5u `sheet` outline (0.5 or less) and two echo contours inset 24u, like a map's. 14u/s; re-forms every 12 steps. Fill 25% or less.

**Over the name.** From `Anchors.fog` (B7) the stage shows the name's glyphs inside a shape in the silk copy's flat colour, unblurred, and redraws the outline across them. At once 35% of the name's box or less and 60% of one character; each character wholly clear once every 6 s.

Unchecked: both looks; jade fill on the dark floor.

## B5. The accent

`warm` becomes **`#BE2A1F`** in both themes (two values in `inks.ts`; stage CSS reads the token). By hand: 3.2:1 on `bed`, 3.3:1 against jade (today 5.8 and 1.8), 1.8:1 on `top`.

Uses: 渝 seal, loop dot, outlines on desk, deck, crate and kettle, stylus head, the label's centre ring, the lantern's body, cap and tassel, B2's upper band.

Lantern: I recommend the body follows the token, lit by its glaze alone: one red, and it stops rivalling the player. `?lantern=token|lit` (lit keeps `#F0622E`) shows both; the owner decides.

Unchecked: the ratios; the list of uses (from frames, not a grep).

## B6. Chinese additions

DOM ones: XiaoWei, `lang="zh-Hans"`, `aria-hidden`, inside the English item's target.

| Text | Beside | Size and place |
|---|---|---|
| 晴 雾 雨 | the tag's `CLEAR`, `FOG`, `RAIN` | 36u, jade, left of the tag on its baseline, 6u gap; 雨 from RAIN COMING to CLEARING's end |
| 唱片 | `RECORDS` | 24u, paper, left of it, same baseline, 6u gap |
| 联系 | `Contact` | em = navigation cap height ±10%, right of it, 6u gap |
| 山城 | none | scene: Ma Shan Zheng shadow, stacked, on the wall's right flank, 620 mm tall, blur 22u or less, 1.3 to 1.6:1 on the local wall, 16u from lettering |

雨 also rides a rain line (B3). 山城 has no English label: the profile holds none to quote.

Unchecked: glyph cover in both faces; room on the right flank.

## B7. Split, tests, questions

**Scene** (`components/feed/scene/**`, `app/v4-scene/**`, `contract.ts`): B2, B3, B4's shapes, B5, 山城. Contract:
- `FeedScene.setKeepOut?(rects: Array<{ left, top, right, bottom }>): void`, CSS px.
- `Anchors.fog?: Array<{ points: number[] }>`: closed polygons, x,y pairs, CSS px, per fog step.
- `Anchors.solids` names `roof-eave`, `roof-stack`, `roof-post`; planes are not solids.

**Stage** (spike stage files, `app/v4-lettering/**`): B1, B4 over the name, B6's DOM text, `setKeepOut` on layout.

**Tests** (V16).
1. `?face`: three computed families; the Chinese one unchanged.
2. Bottom third of 熊's box: four separate ink blobs.
3. Header b rects 0 px apart across CLEAR, FOG, RAIN, in MAIN and DECK.
4. MAIN RAIN: roof 20% of the frame or less; 0 px on the lantern's body.
5. Roof lines 16u or more from lettering; lettering on a plane 4.5:1 or more.
6. Arrival 4.8 s ± 0.2 with a capture per phase; reverse 3.2 s ± 0.2.
7. A press at 2 s: end pose within one step.
8. 0 rain pixels in keep-out rects, four shots, both treatments.
9. Fog under B4's ceilings; 0 shapes under 120u.
10. Name under fog 35% or less in 20 samples over 10 s.
11. `?lantern=token`: 0 pixels of `#F0622E`.
12. Han on screen: confirmed set only; all six additions present.

**For the owner, on screen.**
1. English face 1, 2 or 3?
2. Your answer 3 stopped at "The current header B". Does it hold its place in rain, even if the roof passes behind the record index?
3. Roof: is 4.8 s right, and the red upper band?
4. Rain 1 or 2?
5. Fog 1 or 2?
6. Lantern: dark red, or lit?
7. 山城 on the right flank, with no English label?

Unchecked: thresholds against real frames.

## B8. Hierarchy in the record column

Sizes are cap heights (`--nd-cap`), as ratios.

**Order and treatment, DECK.** English is `?face=`, capitals, its own weight.

| Level | What | Face | Cap | Colour | Rule |
|---|---|---|---|---|---|
| 1 | Title, 渝 seal: content | English | as built | `sheet` | jade underline, the only one |
| 2 | Band in play: content | English; numeral XiaoWei | 0.6 × level 1 | `sheet`; numeral `jade` | none |
| 3 | Other four bands: choices | as level 2 | 0.45 × level 2 | `sheet` | none |
| 4 | Meta line: content. 唱片 `RECORDS`, index, way back: navigation | mono label; Han as B6 | 0.7 × level 3 or less | `sheet`; active numeral `jade` | 1u `sheet` rule under the records row |
| 5 | Loop line, legend, weather tag: status | mono label | as level 4 | as built | none |

**Removed or merged.**
- The record's name in the records row, outside MAIN: the title says it.
- The loop line's title: the line prints `PROFILE.name` alone.
- `3/5`, the five tabs and the separate track heading become one stacked list of five bands, each numeral with its `TRACK_NAMES` name, the band in play enlarged in place. It matches `↑↓ BAND`.
- The jade underline on the track heading and the lit tab.

**Place, 1920 × 1080.** Navigation on the top line's left edge (outer), content on the title's present left edge (inner); all ends 16u short of the plinth.
- Records row: 唱片 `RECORDS`, then 壹 to 玖, one baseline, outer, 28u under the top line; its rule 12u below, to the text zone's right edge.
- Way back: alone on a row, outer, 20u under the rule.
- Title: inner, 40u under the way back; meta line 12u under the underline.
- Band list: inner, 72u under the meta line; numerals in one column, names on one edge 12u right of it; pitch 44u, 20u more above and below the band in play; a band change re-sets the list in one step.
- Loop line: outer, 16u above the legend. Top line, legend and weather tag: as built.

**Other shots.** Track: the track's name is level 1, underlined; the record's title once, level 3, on the row above. Ask: 问 `ASK` likewise. Other labels level 4; the bar counter level 5. MAIN's header does not change.

**Tests** (DOM, V16).
1. DECK: one `[data-fact="title"]` in the stage.
2. DECK font-size: band in play ÷ title 0.55 to 0.65; other band ÷ band in play 0.4 to 0.5.
3. One node per shot draws a `jade` rule.
4. DECK: five band buttons reading `TRACK_NAMES` in order, one `aria-pressed="true"`; no `[data-control-counter]`.
5. DECK rects: top line, records row, way back and band list share no row; way back to title 36u or more; all 16u or more from the plinth.

Unchecked: the longest title and `THE PROBLEM` at these sizes; track and ask frames; whether a track's body already prints the title.

**For the owner.**
1. The five bands stacked with their names, or the row of numerals kept?
2. The loop line as `ALEX XIONG` alone at the foot, or dropped?
