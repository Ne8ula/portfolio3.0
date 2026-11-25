# Redesign v4 — direction 04, amendment 14: the name block's four checks; the tea tile as built

Ruled from `owner-direction-18.md` with his answers "5D" and "2A",
direction 13 standing. Design lead: Fable 5.2. **Complete: the head,
sections 1 and 2, Order, Not checked, Assumed.** Ratios are worked
from the tokens, not measured.

His words: "The image attached also feels off, can you do a redesign,
maybe add some more details, motion graphics (small but creative
ones), etc."; "not too large, the desk is still the main focus, I just
want it to be more design-focused rather than listing the three
texts"; answer 2A (the words printed in perspective on something
physical beside the cup); "polished like the gourd cartridge flow
(which is a great example)".

**Standing:** amendment 12 and SPEC 9.2 wherever this file is silent,
the four motions whole. **Replaced:** in A12 §2 and SPEC 9.2 the
box's height, the h1's size, the tags' height, the seal, "lettering
on the room" and two Fallback items (the h1 at 80c; the tags in one
column); in A12 §1 the tile's size, its place at rest and "y 300 to
800". **No check is loosened, dropped or renamed;** three are added.

Sections:
1. The name block: 1.1 `name-clearances`; 1.2 `name-background-span`
   and `name-contrast`; 1.3 `name-seal-contrast`.
2. The tea tile as built, and the stage's column.
3. Order. Not checked. Assumed.

## 1. The name block

The scene changes nothing for it: the crate, the camera, the wall and
every MAIN frame and plate stand. The block gives way: "not too
large, the desk is still the main focus".

### 1.1 `name-clearances`: the box is 52c shorter

- **Box:** x 48c, top 164c, **360c by 256c** (foot at 420c; 4.4% of
  the frame). V21, V32: its V16 place and size.
- **Inside, y from the box's top, in c:** greeting 0 to 24 (as
  built); strip 32 to 256; h1 **64c on 58c**, 32 to 148; rule 156 to
  159 with the cup on its right end; role line 164 to 188 (22c on
  24c); `SKILLS` 190 to 202; the tags two by two, 140c by **24c**,
  rows at 204 and 232, type as built. On the strip: 熊浩辰 44c on 52c
  from 40; the seal (1.3) 216 to 246. x as built: strip 0 to 60,
  column 72 to 360, the lantern in the first line's notch.

| Size | c px | u px | Foot px | Crate top px | Gap px | Asked px |
|---|---:|---:|---:|---:|---:|---:|
| V16 | 1 | 1 | 420.0 | 475.1 | 55.1 | 48.0 |
| V21 | 1 | 1.333 | 420.0 | far | 588 or more | 48.0 |
| V32 | 1 | 1 | 420.0 | far | 952 or more | 48.0 |
| 1366 | 0.711 | 0.711 | 298.7 | 337.8 | 39.2 | 34.1 |

  Asked is the stricter check's max(48c, 24u).
- **Fallback** (a gap measured under what is asked): the `SKILLS`
  label leaves the eye (kept for assistive technology) and the tags
  rise 14c, the box 242c; then the h1 60c on 54c, the box 8c shorter
  again. No rung moves the crate, the camera or the bar: none left,
  stop and report.
- **Tests:** `name-clearances` and `name-crate-spec-clearance` as
  written, four sizes, both themes; `name-h1` (two lines, one node);
  no part's rect outside the box.

### 1.2 `name-background-span` and `name-contrast`: one flat ground

- **The box carries its own ground:** opaque, one hex, the whole 360c
  by 256c, under everything in the block; no border, radius, shadow,
  gradient or opacity. **Night `topShade` (#1B2A24); day `row`
  (#DDE5D9).** Each is the wall's own unshadowed tone as measured
  there, so it is a calm in the wall, not a card. The strip stays
  `sheet` on it; the four crop marks stand at its corners.
- **Lettering as built:** `letter` on the ground, 9.19:1 by night and
  12.42:1 by day; `ink` on the strip, 12.36:1 and 14.95:1.
- Night `rule` is the ground's own hex: the crop marks and the tags'
  outlines print `row` by night (2.0:1), `rule` by day as built.
  Ornament, held by no ratio.
- The same ground on the first paint, `/summary` and `/` without
  WebGL. The wall under it is no longer tested: SPEC 9.2's "no shadow
  over 1.06:1" is met by the ground.
- **Fallback.** Named a box, a patch or a sticker: the ground prints
  `bed` in both themes (11.57:1, 12.72:1), a card that says so; then
  the crop marks go. No rung asks the scene: the print fragment has
  no slot to spare.
- **Tests:** `name-background-span` (1.06 or less) and `name-contrast`
  (7 or more) as written, eight frames. Added, `name-ground-flat`:
  glyphs hidden, every pixel of the box outside the strip and the
  emblems equals the ground's hex. Reviewer, E3: "Is there a box
  behind the name?" passes on no, or on a printed label.

### 1.3 `name-seal-contrast`: the seal is lettering

- Caps H1 to H11 excuse no character from contrast, and 渝 is a
  character a reader reads: **7:1 holds it.** `warm` reaches 3.64:1
  by night and 5.54:1 by day against the best token (5.93:1 against
  white): no ground carries a `warm` glyph, or a glyph on `warm`.
- **So the seal is a red frame round an ink character.** The glyph 渝:
  `ink`, 20c on 20c, the Chinese face, its own node
  (`name-block-seal`, measured alone): 12.36:1 and 14.95:1 on
  `sheet`. Round it a square frame, 30c outside, 3c thick, `warm`,
  square corners, `aria-hidden`, no pixel of it inside the glyph's
  node (2c clear all round). Centred on the strip, 10c above its foot.
- **The frame is a mark, not lettering:** 3:1 or more against its one
  flat ground holds it (3.64:1 and 5.54:1 on `sheet`).
- Motion (a)'s stamp moves frame and glyph as one.
- **Fallback.** The frame named a checkbox or a button: 2c thick with
  the glyph 22c; then the standing rung, the strip's foot bare. Never
  a `warm` glyph.
- **Tests:** `name-seal-contrast` (7 or more) as written. Added,
  `name-seal-frame`: the frame against `sheet` 3:1 or more, and no
  frame pixel inside the glyph node's rect.

## 2. The tea tile as built

- **Both readings stand.** The tile is 132 by 88 by 11 mm with the
  600k by 400k face; at rest it lies flat on the table top left of
  the tray, and stands there in TEA. Struck from A12 §1: 105 by 70 by
  9, "on the tray", and "y 300 to 800". The lens stays as built (30°,
  one dolly). Corners at V16, in u: TL 420.2, 598.5; TR 985.0, 636.0;
  BR 965.6, 1014.0; BL 412.5, 966.2; the same round the same spot at
  V21, V32 and 1366.
- **Nothing is re-built before the words go on.** The tile over the
  gourd's foot is sharp before soft, which is depth: it stands. The
  kettle cut at the right is a soft bleed: it stands so long as it is
  never whole at V16 and cut at a wider size. The blank lower left is
  polish: left.
- **One thing does not ship:** MAIN's bare slab. `setTeaTile(true)` is
  not the default on `/` until the spray's dabs are on the tile.

**The stage's column** (a k is one px of the 600 by 400 element; one
`matrix3d` from the four anchors, never a typed corner). The face
prints 0.92 to 0.95u a k; the least is its left edge.

- **Layer box:** x 40 to 560k (the 520k measure), y 32 to 336k, as
  built in `tea-tile.css`. Flush left.
- **壹:** 熊浩辰 26k on 32k; the h1 64k on 68k, one line; the role
  20k on 26k, 18k under; `about[0]` 24k on 34k, 20k under. 232k.
- **贰:** `SKILLS`; four tags two by two, 250k by 44k, 20k type, 12k
  and 20k between; `about[1]` 22k on 32k. 248k at three lines.
- **叁:** `NOW`; `about[2]` 26k on 38k. 152k at three lines.
- **肆:** the spray; no words but the foot's.
- **The numerals:** 壹 贰 叁 and the ring in one row, left 40k, bottom
  16k, 8k apart, 16k type, each in a hit box H square.
- **The sub line:** the foot row's right end, flush right at x 560k
  on the numerals' centre line, label style. On 肆 it is `BACK TO THE
  DESK`, moved there from the layer's foot, where its hit box would
  meet the numerals' at 1366.
- **The open numeral and the focus ring print `ink`;** the open one
  is marked by an `ink` bar, 20k by 2k, 4k under it. `jadeDeep` on
  the night face is 2.4:1: kept for the tags' frames, not for a
  numeral.

| | V16 | V21 | V32 | 1366 |
|---|---:|---:|---:|---:|
| u, CSS px | 1 | 1.333 | 1 | 0.711 |
| Least print, px a k | 0.92 | 1.23 | 0.92 | 0.654 |
| Body floor (13 px) | idle | idle | idle | 20k |
| Label floor (11 px) | 12k | 12k | 12k | 17k |
| H (44 px) | 48k | 44k | 48k | 68k |
| Words end at or above | 332k | 336k | 332k | 312k |

  The stage works the three floors from the live corners; the table
  is what to expect. The last row is 400 less 16, H and 4.
- **Fallback.** A layer over its limit: the paragraph's leading 2k
  less; then the tags 40k high, 8k between rows; never under a floor,
  a scroll or a sixth line. Hit boxes meeting: no gap between them.
  The flat tile in the cartridge's path or on its strut's place
  (scene): its place slides toward the tray along the table's near
  edge, 30 mm at most; then A12's rung (it stands at rest, leaned). A
  corner within 24u of a frame edge: A12's (the lens 4° lower).
- **Tests.** Script, four sizes, both themes: each corner 24u or more
  inside the frame; least print 0.90u a k or more; printed em 13 px
  or more for body and 11 for labels; H 44 px or more as printed and
  no two hit boxes meeting; every text rect inside x 40 to 560k and
  above the table's limit; no paragraph over five lines; the numerals
  and the bar 4.5:1 or more on the face; 7:1 under text grown 8k
  (standing). MAIN with the tile on: `teaTile().dabs` over 0. CONTACT
  at ten phases: the tile's box meets neither the cartridge nor its
  strut.

## Order

Most valuable first; a cut loses the end. `contract.ts`: nothing is
added by either section.

- **Stage engineer** (`components/notes/name-block.tsx` and
  `name-block.css`; `tea-tile.tsx` and `tea-tile.css`):
  1. *1.1 with 1.2, the 256c box on its ground:* "not too large, the
     desk is still the main focus". One build cures the clearances,
     the span and the contrast; then `name.cjs`, eight frames.
  2. *1.3, the seal:* "maybe add some more details".
  3. *§2's foot row, the `ink` numeral and the three floors:* his 2A,
     the words printed in perspective on something physical beside
     the cup.
- **Scene engineer** (`components/feed/scene/tile.ts`,
  `feed-scene.ts`; the plates after):
  1. *The spray's dabs on the tile, so MAIN shows no bare slab:* "the
     porcelain pattern restructures itself molecule-ly/particle-ly,
     into the information".
  2. *§2's two scene tests (CONTACT; the corners at four sizes) and
     scene33's unchecked (`setTeaTile(false)`, a theme change, rain):*
     "polished like the gourd cartridge flow (which is a great
     example)".
  3. Amendment 12's Order from where it stopped; `make-plate.cjs`
     when the tile becomes the default.

## Not checked

- Nothing here was built or measured by me. Every ratio is worked
  from `tokens.css`; the crate's top (475.1u) from stage19's 3.1 and
  2.2 px; the tile's print from scene33's corners.
- The ground was not seen on the wall: its edge may show where the
  wall is lighter than its token (by night, toward the crate).
- The h1 at 64c, the tags at 24c and their type at 1366 by 768 were
  not rendered. V21 and V32 gaps are stage19's plus the 52c.
- The paragraphs' line counts (two, three, three) are estimated from
  the body face's width in E3, about 0.39 em a character.
- Where the cartridge is set down, against the flat tile.
- `tea-tile.tsx` was searched, not read: what the foot row's right
  end carries on 壹 to 叁 is unknown to me.
- Not opened: the rubric outside H1 to H11 (those caps name no
  lettering contrast; the 7:1 is A12's own test); E3 at V21, V32 and
  1366; the tile's other three frames; `name-block.tsx`.

## Assumed

- "The sub line" is the foot row's right-hand label line.
- 3:1 for a mark that is not a character is this file's rule; none
  was found in what the brief allowed me to read.
- `name.cjs` measures the seal on the rect of the glyph's own node.
- The seal stays his to strike; a struck seal leaves the strip's
  foot bare.
