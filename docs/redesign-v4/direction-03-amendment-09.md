# Redesign v4 — direction 03, amendment 09: the top navigation bar (2026-11-23)

Ruled from `owner-direction-05.md`, the rubric, reviews 17 and 18 and `captures/round-6/` (`b059b4d`). 01 to 08 stand except at **Replaces** and **Changes**. Units and c as 07 §3 and 08; V16: 1c = 1 px; "Xc (Y px)" is the px floor. Quiet is DESIGN §3's: `row` by night, `rule` by day. Written by `portfolio-design` on Fable 5.2.

## 1. The bar is one record

Owner (direction 05): "the top navigation bar should be aesthetic as well a unique view of a top menu/navigation bar that usual websites have not seen before." Rubric: "One subject on an uncluttered field"; "nothing in E3 outweighs them". Review 17: "repeats numerous miniature turntables above the actual turntable". Review 18: "a full-width procession of record controls, record numbers"; "make the upper band subordinate to the player, without changing its record idiom." A row of discs failed twice and no bar is overruled. What competed was never the words: it was ten closed, lit, instrument-shaped things in a row. So the bar keeps the record and loses every disc.

**The idea.** The menu is one record too large for the screen: the top of the page is a strip across its bands, each band is a place to go, and the needle rests in the band you are in.

**In the grammar** it is 03 §1's banded Side at a radius of 470c and more, with the Arm lowered on it; the strip shows its rings and the Arm's head and nothing else of either. The three forms stay three.

**It is not** a row of links (rings part the words, a needle marks the place, nothing is underlined or highlighted); pills (no fill stands behind a word); tabs (no box, no edge joined to content; the rings fan and never close); a hamburger (all of it is in view); an icon dock (no icon and no disc: at rest the bar holds no closed circle).

**Sources (H8).** Records and the player: bands, rings, rim, stylus. Chongqing: 唱片, 联系, 问, 晴, 雨. Ink painting: the ground.

## 2. The form

- **Ground: paper, not a strip.** An opaque `bed` ground exists over the canvas in every state, MAIN included: 128c tall, edge to edge. Why: lettering then holds one hex in nine shots, two themes and rain without re-posing any shot; the bar is pixel-equal on the canvas and on DOM sheets, whose page is `bed` (axis 7); and `bed` is the floor's hex, so it adds nothing to 08 §5's 320 px shares. The reviewers named what stood on the strip, never the strip. Its foot is not a straight edge: it is where the wall's wash stops under bare paper, as a painting leaves its top unpainted for the inscription. The foot lies between y 116c and 128c, moved 2 to 6c at wavelengths of 40 to 160c (06 §1's wash edge), no run over 140c straight; static, one seed for every state and theme, drawn in the DOM. On a DOM sheet it meets its own hex and shows nothing.
- **The record.** Centre C = (−320c, −260c) from the viewport's top left, at every size. A ring is a circle about C, 1.5c, Quiet, running from the top edge to the foot. One ring crosses y 64c at the midpoint of each gap between bands, and one 30c left of the first post; they lean from about 44° at the left to about 11° at the right. Two rings 8c apart part the destinations from the room's controls. The last is the rim: two rings 6c apart, the outer 3c wide. Past the rim the ground is bare to the right edge, at V21 and V32 too.
- **Bands,** outward from C: the place band; `PROJECTS 唱片`; `ABOUT`; `CONTACT 联系`; `ASK 问`; the double ring; `W 晴` (雨 in rain; the band stands empty on a DOM sheet); `NIGHT` and `DAY` in one band, as two sides of one pressing; then, where it shows today, the `RECORDS` index as built (its label over 壹 to 玖, pitch 44c) in one last band.
- **Words.** Autarchist 400, cap 18c (16 px), `letter`, on one baseline at y 72c; a glyph stands 8c after its word, ZCOOL, cap 24c (18 px). Every word is level: none is curved or turned. A word's **post** is the point on the baseline 26c left of its first glyph. The first post is at x 48c; from a word's last ink to the next post, 56c.
- **The place band** holds 240c from its post. In it: `[data-place]`, one of 06 §3's nine words; under it, baseline 100c, mono 13c (11 px): `BACK TO THE …`, then `ESC` 16c on. `DESK` has neither. The band whole is the way back's target.
- **The stylus.** One in the bar, in every state: the head of 03's Arm as built (shell, `warm` tip), at the lowered Arm's angle, tip on the present band's post; its tube runs up to the top edge and is cut there. Present band as 06 §3: the place band for `DESK`, `CRATE`, `DECK`, `NOTES`, `SUMMARY`; the destination's own band for the four. Under the tip lies that band's **groove**: one more ring, through the post, `jade`.
- **States.** Hover: the band's groove in `jade`, no stylus (03: "hover is the present tones without it"). Focus: the groove, and 07 §6(a)'s ring without a Side, 3c `jade`, ∅ 28c about the post. The present theme, and the weather while held: a `jade` dot ∅ 8c at the post, 9c over the baseline (the sleeve strip's dot). On a change of place the head lifts 8c, goes to the new post in four steps at 24/s and lands; the groove changes as it lands. Reduced motion: one cut.
- **One bar everywhere.** The same bar, rect for rect, on the nine states, every DOM sheet and the server's first paint. No loose Side, Plinth or Player stands in it in any state: the band's way-back Player becomes the place band. Every other Player, the cue Side and the scroll Side stand as built.
- **Not in MAIN at rest:** the `RECORDS` index (number keys as built; the sleeves' tabs carry the numerals). It enters on the first step of a change out of MAIN and leaves on the last step of the return; the rim moves with it in one step.
- **Fit.** Where the rim would pass 40c from the right edge, gaps go to 48c; if it still would, the index, then the theme band, then the weather band drop to a second strip 72c under the first, with rings about the same C (DESIGN §12's two rows). Phones keep round 6's top line until ruled.

## 3. Weight, as numbers

The bar uses five hexes: `bed`, `letter`, Quiet, `jade`, `warm`. Flat; no gradient, opacity, blur, rounded chip or fill.

- **No instrument.** At rest the bar holds no closed contour and no filled shape but glyphs, the head and the dots. The focus ring is the one circle, and only under a key.
- **Loud area.** A bar pixel is loud at 3:1 or more against `bed`. In MAIN at rest the loud area is 20% at most of the platter disc's mask area (estimate: 15%; round 6's band, about 60%); `jade` and `warm` together 3% of that mask at most; no loud component over 700 px². Rings never pass 2.6:1.
- **08 §5's 320 px test stands unchanged:** 5% at most on chrome.

## 4. Which wins

Owner: "aesthetic as well a unique view of a top menu"; rubric, his finish line: "One subject on an uncluttered field". Both hold in MAIN: the bar stays, as one quiet form. If §3 fails, the bar gives up ink in this order: the tube, then the double ring's second ring, then glyphs to cap 20c; never a word, a glyph, the head, the groove or a ring between two words. 08 §5's second sentence stands, read as: the crop test beats quiet, and no word loses its glyph or its rings.

Tests (script; the nine states, E6, E7, E8, E9 and `/` at first paint; V16, V21, V32; both themes):
1. One `[data-bar]`; every word's rect equal across states and sizes within 1 px, pinned to the left edge; one `[data-place]`; one head, on the band ruled; `BACK TO THE …` and `ESC` in every state but `DESK`; no index in E3.
2. Every ring's pixels fit a circle about C within 0.75c and run from the top edge to the foot; one ring between each pair of neighbouring bands, two at the double ring and the rim; no closed contour, no fill behind a word, no line that is not a ring about C, the tube or a glyph's stroke; the foot as ruled; every pixel a token hex or within 1.5 px of an edge.
3. Hover on each word: its groove within one frame, the head unmoved. Tab: one ring per focus, whole, 2c clear of glyphs. One dot in the theme band; one on `W` only while held. One click reaches `/projects`, one the contact slip.
4. Targets 44 px each way, none overlapping; Chinese 14 px or more; mono 11 px or more; lettering 4.5:1 on `bed`; on the `T17` grid no tile holds 16c of a bar word without 24c of a ring, the head or a numeral.
5. E3, 10 s idle: §3's three bounds; object boxes and header b's rect equal round 6's within 2c.

Reviewer, E3 beside robin-a and hirotos-a at 100% and 320 px, then the bar's `T17` tiles of E3, E5c, E6 and E9 without context: one subject, the idea in under ten words, nothing above the player competing; from the bar alone says a record and a needle, and names the place in nine of nine; each tile attributes to this site; the bar is called none of a row of links, pills, tabs, slashes or a dock.

## Replaces and changes

**Replaces in 08 §5:** "No strip", "The desk list", "The corner", "Not in MAIN at rest", the first sentence of "Which wins", and the clauses of its tests on the list, the corner and the band's ground. Its lit band, leaves and lantern, its scene tests and its 320 px test stand. In 08 §3 "§5's list and corner" reads "the bar"; in 08 §6(b) "no band" reads "the bar as at rest".

**Changes** `DESIGN.md` §2 (a band of the bar is a record's own place for words), §6 (the bar's Side is larger than the screen, so its Arm shows a head alone), §7 (top band, records index, way back, weather tag, theme), §8; 03 §3.1, §3.2, §3.6 and §4's band; 05 §1 (in the bar a ring stands for the Side); 06 §3 (the Plinth; its places and `[data-place]` stand); 07 §2 whole, §6(a) for the bar, §6(c)'s `DESK` Side.

## Not checked

No render. Every width: there are no Autarchist metrics, so the bar's extent (about 1400c at V16, about 1880c with the index) is an estimate and **Fit** may apply at V16. Whether Quiet rings 1.5c wide read at all by night; whether past a radius of 1300c, where a ring is nearly straight, the right end reads as a record's rings or as slashes; whether the cut tube reads as an arm or as a stray stroke; whether a head without its Side reads as a needle; the foot under rain and in the awning's shot; §3's areas, taken from E3 by eye; narrow sizes and phones; what the bar does on a scrolled DOM sheet. Not opened: V21 and V32 frames; E1, E2, E5c light, E6 light, E7, E8, E11; `T17` sheets but E3 dark; reviews 16 to 18 themselves (quoted from the brief and from 07 and 08); amendments 01, 02 and 04; 05 and 06 but the sections cited; direction-03; `docs/responsive-system.md`; any code. CLAUDE.md still describes the earlier printing desk; DESIGN.md was followed.

## Assumed

The Arm's head can be drawn alone and its lowered angle leans up and to the right. The index shows today on the crate, deck and track shots only; DOM sheets show no weather. The band is 128c tall on every state today, so header b and every page keep their rects. `NIGHT` and `DAY` sharing a band is mine. The place word still repeats a destination's word on its own page, as round 6's did. Putting weather and theme at the left with the rest, not at the right edge, is mine: it keeps one record and leaves the bar's right third bare. The paper ground is my reading of the overrule, which asked for a bar and did not ask for a strip; the owner may want the wall to run to the top behind the rings instead.

## Order

One stage turn: the bar on every state and page with 08 §3's first paint and 08 §6(b), then tests 1 to 5; 08's scene turn is untouched. Next role: engineering, then a fresh Codex review; this ruling claims neither QA nor the owner's approval.
