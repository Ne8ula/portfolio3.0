# Redesign v4 — direction 03, amendment 07: six rulings on review 17 (2026-11-22)

Ruled from review 17, the rubric and `captures/round-5/` (`ec99589`). 01 to 06 stand except at **Changes**. V16: 1u = 1 px; boxes by eye, ±16u. CV = deviation over mean. §3 defines c.

## 1. One ink

Rubric: "an ink treatment a viewer would place with Chinese ink painting". Review 17: "a coherent wash/dry-brush material treatment across the actual player, tea set, supports and ground—not just ornamental brush strokes." Owner: "The desk, crate, record and deck keep their present style"; "the present shader pushed toward ink". So silhouettes, poses and tones stay and the hand changes. **Changes 04 §4 and DESIGN §5:** the split into tight and washed is deleted. Plinth, platter, arm, slab, apron, legs, crate, kettle, cup and mast are drawn by the same four acts, in every shot and both plates.

**What the picture lacks.** A viewer of ink painting looks for four things and finds none of them on the objects: a contour with a pulse (ours is one weight or absent); tone laid by hand (ours is one hex per modelled face with its edge exactly on the geometry, which is what cel is); strokes (each mass is one closed polygon showing no start, overlap or end); paper (no object leaves any of itself unpainted).

**The token rule.** The hexes are not the cause and none changes: ink in a few hard values is the tradition's own. What reads as vector is 04 §4.1, "Inside a fill every pixel is one token hex", applied face by face. **Changes it:** every pixel is still one token hex, with no gradient, opacity, blur or noise, but an object's mask holds two to four hexes in brush shapes that are off its geometry. Cost: 04 §4 test 1 goes; a form reads by line and silhouette, less by face; L2 is measured again.

- **(a) Line.** `ink`; in dark against `bed`, `row` (01 F3). True to the geometry, screen-space in every shot, in runs of 80 to 420u. Along a run the width goes from 1.5u up to 5 to 7u and back, widest between 55% and 75% of the run, CV 0.35 or more. A run enters blunt and leaves tapered to nothing over 24u or more, or split into two or three hairs over its last 20 to 40u. Gaps of 8 to 28u part the runs. 55 to 80% of a silhouette carries line: 35% of its lit edges at most, 80% of its undersides and shade edges at least. At half the corners or more one run passes the corner by 3 to 10u. Under 80u across, the width caps at an eighth of the object's shorter side.
- **(b) Wash off the line.** No tone boundary lies on a modelled edge. Each face's step, and the object's own edge against what stands behind it, sits 4 to 14u off the line, moved by a static warp of wavelength 120 to 400u, changing side at least once per 300u. Where the wash stops short, what stands behind shows between line and wash (the reserve); where it runs past, by 8u at most outside the silhouette. Tones as built (06 §1). One way to build it: sample the tone buffer through the warp and draw the line unwarped.
- **(c) Strokes.** A floor wash (by day the table's and the crate's shadows, by night the pool) is two or three strokes, each on one bearing within 20° of the wash's long axis, blunt at its start, overlapping its neighbour by 10 to 25% of the smaller. The overlap is one step further from `bed`: by day strokes `top`, overlap `topShade`; by night `topShade` and `top`. The deepest overlap lies under the slab; none within 24u of a leg or the crate. A one-tone round object (kettle, cup) takes one shade stroke on the side away from the light, 30 to 45% of its mask, one step darker, hard-edged. **Changes 04 §4's Never:** graded shading stays banned; one flat shade stroke is allowed.
- **(d) Dry.** **Changes 06 §1's count and its ban on tight objects.** Each stroke of (c) ends in one dry pass in its last third, by 06 §1's slit law. Half its slits or more open through the stroke's end edge, so the end is notched; what stands behind covers under 10% at the pass's start and 30 to 60% in its last eighth. Five to eight passes in MAIN: each floor stroke's end, the plinth's shade side, the apron or one leg, the crate's body, the kettle's belly.

**Legibility beats ink on the player.** The disc on the platter, every label, cover face, numeral tab, 问 and the lantern's body keep round 5's drawing: no warp, reserve, overlap or slit within 6u of them; they take (a) on their outer contour alone. On the plinth nothing of (c) or (d) comes within 24u of the disc or the Arm. On the slab top reserves and slits total 2% at most and no lighter step is laid, so L2 holds.

**Hold.** Warp, strokes and slits are seeded per object and fixed to it; nothing moves in a held frame. Wall, lit panel, leaves and halo as built. Steam stays 12u clear of the lantern's mask in every shot. 06 §1's comb test stands on every pass.

Tests (script; E3 V16 both themes, E3 V21; the harness gives each object's mask and projected edges):
1. Line, per object, sampled each 8u: width from 2u or less to 5u or more, CV 0.35; carried share, gaps and corner passes as (a).
2. Register: on 20 normals across each modelled edge and silhouette outside the protected masks, the tone step is 4 to 14u from the line's centre on 60% or more, on both sides.
3. Each floor wash holds two or three strokes with one hex each and one in each overlap; overlap shares as (c).
4. Passes: 06 §1's CV and autocorrelation; half the slits reach the end edge; five to eight in MAIN.
5. Every 400 × 300 window stepped 100u holding 15% unprotected object mask shows a line width range of 2.5:1 and one step off its line.
6. Every pixel is a token hex or within 1.5 px of an edge; glyph boxes on labels, covers and 问 equal round 5's; L2 at 1.6 or less; two frames 2 s apart equal outside disc, steam and tassel; at V21 no stair over 2 device px.
7. Reviewer, six crops without context at 100% (plinth corner, arm base, apron and a leg, kettle and cup, crate body, floor under the table) and E3 V21 at 200%: each is named ink, brush or wash, none cel or vector; at 320 px still a turntable with records.

## 2. The band at rest

Rubric: "One subject on an uncluttered field". Review 17 wants "the real player as the sole instrument-shaped focus" and keeps "the record-derived controls". So records stay and players go: what makes a Side an instrument is its Arm or Plinth. **Changes DESIGN §6's Arm, §7's top band and 06 §3.**

- **No parked Arm on a loose Side,** in any shot or page. A loose Side shows an Arm only while it is lowered: on the destination whose place it is, and under hover or focus. Theme and weather show the present one by its `jade` rim alone.
- **MAIN.** The place is a fifth loose Side, not a Player: in the Player's slot, centred where the Player's Side stands, `jadeDeep` with the `jade` rim, blank label, caption `DESK` on the captions' baseline. At rest MAIN's band holds eight Sides and nine numerals, no Arm, no Plinth.
- **Every other place** keeps 06 §3's Player whole (Plinth, Side, parked Arm, place, way back, `ESC`): it is the labelled return, and axis 1 is scored on E1 to E3.
- **Which wins.** The crop test beats the band's weight (H5 caps three axes; this is one clause of one axis): no Side shrinks, loses its label or becomes a bare word, and each caption keeps its Side (05 §1).

Tests (script; E3 at V16, V21, V32, both themes, 10 s idle): the band paints no Arm and no Plinth; `[data-place]` reads `DESK` under a `jade`-rimmed Side; hover or focus on a band control draws one Arm, on it; targets 44 px; the eight other states pass 06 §3, the word's rect equal among them within 2c; 05 §1's tile test reruns on the band. Reviewer: E3 beside robin-a and hirotos-a holds one instrument; `DESK` is named from the band's crop; the band's tiles pass the crop test.

## 3. Chrome in V16 pixels

Rubric: "at V21 and V32 the chrome keeps its V16 margins and the subject keeps its composition in a wider field". **Changes DESIGN's unit and §12, and 01 C's screens:** two units. u = min(vh/1080, vw/1500), as now, is the scene's. c = min(u, 1 px) is the DOM's. Above 1080 px of height the chrome stops growing; at V16 and under, nothing changes.

- **In c:** the band and all in it; header b (48c from the left, 40c under the band, within 360 × 240c) and its cue; every Side, Player, caption, legend, tag, numeral and row; the scroll Side; type, rules, rings and a leader's weight; DOM pages, K = min(viewport − 240c, 1680c); the summary's plate band, 560c tall.
- **In u:** poses, object sizes, every number of §1, 04 §3's shot margins, rain.
- **Between.** A cue, tag, caption or leader naming a scene object takes its position from `anchors()` and its size and offsets in c. A leader is as long as anchor and row make it.
- **DOM pages.** A screen is one viewport tall; its contents are set in c from its top and the rest is field at its foot.

Tests (script; E3, E5c, E6 first, E9 at V21 and V32 against V16, both themes): each chrome element's width, height and font size equal V16's within 0.5 px, and its distance to the viewport edge it pins to within 1 px (band 128 px, identity margin 48 px); the object masks' height over the viewport's equals V16's within 1%; a leader's ends within 2 px of anchor and row; 01's C-1 reruns; at V16 no chrome rect differs from round 5 but §2's and §5's. Reviewer: E3 V21 beside E3 V16 and robin-3440x1440: the same chrome at the edges, the subject in a wider field.

## 4. Arrive is the picture being painted

Rubric: "Every required capture stands as a still". Review 17, E2 at 1.0 s: "large disconnected cream square flecks and long hanging strokes". The device stays the lantern; order and times stay direction-03 §4's (deck 0.3 s, single and tea set 0.6, crate 0.9, wall core 1.1, flanks 1.4, steam last, 2.0 s). What changes is the law of every frame.

- **Nothing that is not in the finished picture.** Outside the disc, tassel and halo, every pixel of every frame is what first paint had there or what MAIN has there. No fleck, speck, echo or particle; no stroke past its final length; no travelling reveal edge.
- **Line, then wash.** An object's runs of §1(a) draw along their own paths in 4 steps, nearest the lantern first; then its washes enter whole, one step of 24/s each, base then shade, reserves and dry passes already in them.
- **Steam** is 06 §1's two strokes, drawn foot to tip in 4 steps inside 05's region b, under the mast's arm.
- **At 1.0 s** the frame is a painting part done: tassel off plumb and the first halo step; deck, single and tea set complete; the crate in line alone with one run part-drawn; wall core and flanks bare `bed`.
- **Reduced motion:** one cut to MAIN, as now.

Tests (script; E2, both themes, every 1/24 s and 0, 1.0, 2.0 s): the pixel law, 1.5 px of antialiasing apart; no connected component that is absent at 2.0 s; the steam's mask inside its end mask; the frame after 2.0 s equals E3's; a key at 50 ms gives the end state. Reviewer: `E2-arrive-1000` alone stands as a still and is named a painting part done, with nothing loose.

## 5. The summary's first screen

Owner: "The name does not cover the table or the screen". Review 17: "places the role directly on the irregular wall/floor boundary". **Changes 01 C's header b and test C-2.**

- **Header b is MAIN's,** the same component at the same sizes: 熊浩辰 and `Alex Xiong` cap 56c each, the rule, the role at 24c; from x0, 40c under the plate band's top, within 360 × 240c. It lies on the plate's flank (01 F2's name ground) over one hex, 48c or more above the wall's foot line along its whole width and 40c clear of the plate's edges.
- **The note** `THE DECK NEEDS WEBGL · THIS IS THE SUMMARY` leaves the plate's top edge for header b's cue slot, where MAIN has `PICK A RECORD`: the caption of a loose Side in the not-yet-available form (quiet outline, no fill; the deck is what is unavailable), in two lines broken at the dot, mono 13c, over the same one hex. It shows where it shows today.
- **The plate** is rendered again by `make-plate.cjs` after §1 and not re-posed; its desk box stays (01 F2).

Tests (script; E9 first; V16, V32; both themes): header b's glyph sizes equal E3's; under the block grown 24c and the note grown 16c the plate is one hex; the foot line is 48c or more below both; name block to desk box 200c or more (was 80 to 320u); 01's C-3 reruns. Reviewer: nothing lettered touches a contour or an edge; the desk outweighs the name.

## 6. Three for the 10s

**(a) Focus is a ring** (axis 3: "the idiom reaches states usually left default"). **Changes DESIGN §7's last row and §8:** the square outline is deleted everywhere. Focus is the record's own edge in `jade`; hover never draws it, so focus is told from hover and from present.
- A Side, loose or on a Player: a whole ring 5c wide, 4c outside its rim, and the Arm lowered on it. Nothing is drawn round a Plinth or a caption. A row of a list Player: band k and numeral k `jade`, and the stylus leader from that Player's stylus to the numeral.
- A sleeve unit: its tab `jade` and lifted 12c as now, and its record drawn 20c out of the cover's right edge, `jadeDeep` with a 4c `jade` rim; nothing over the artwork.
- With no Side (the records index, a plain row, a link in running text): a ring 3c wide; round a numeral, ∅ 1.6 × its cap; for a row or link, ∅ its line height, 12c left of its first glyph.
- A scene object: its `jade` outline and tag, as on hover (kept by both reviewers).

Tests (script; Tab through every focusable on E3, E6, E7, E9 and contact; both themes): computed outline none; one ring or drawn-out record per focus, circular, whole in the viewport, 2c clear of glyphs; focused minus rest adds at least the `jade` pixels of a 1.5c outline round the target's rect, at 3:1 or more against what it crosses. Reviewer: the `EX-focus` crops attribute to this site; focus is found at a glance at 50%.

**(b) The notes are drawn from the sleeve** (axis 4: "no step in E1–E10 falling back to a generic page transition"; review 17: "a legible sleeve operation rather than an expanding page rectangle"). **Replaces 04 §5.** Twelve steps at 24/s; S is the page's cover side.
- Steps 1 to 3: the sleeve, cover up and square throughout, goes from the handoff box to the page's cover slot. The scene holds behind it.
- Steps 3 to 6: the disc slides from the cover's right edge to half out (∅ 0.92 S, `jadeDeep`, `jade` rim, the record's numeral on its label). Steps 7 to 9: it drops to the track index's slot and is that Player's Side.
- Steps 4 to 10: the inner sleeve follows from behind the same edge: a blank `bed` sheet with a 1.5c `rule` edge, S tall and level with the cover, its leading edge carrying one half-round thumb cut of radius 0.12 S. It reaches the frame's right edge at step 10.
- Steps 11 and 12: the sheet unfolds up to the band's foot, down to the frame's and under the cover to the left edge; the title lands at 12 and body lines set as now. No frame before step 11 shows page text; none blends scene and page.
- Back runs it in reverse; reduced motion is one cut.

Tests (script; `E5d` sequence, 12 frames, two records): at step 6 the cover is whole and square, the disc 40 to 60% out, the sheet S tall within 2c with its leading edge between 35 and 65% of its travel and the thumb cut on it; before step 11 the sheet is never taller than S and no page text node is visible. Reviewer, shown `SEQ-open-notes-half` alone: says a record and its inner sleeve are being drawn from a record sleeve.

**(c) First paint says `DESK`** (axis 2: "Current place is always shown"). On `/` the server HTML paints the place as §2's `DESK` Side, and it holds its rect through E1, E2 and E3. `SUMMARY` appears on `/` only once the WebGL probe has failed, in the same frame as §5's note; `/summary` reads `SUMMARY` from first paint.

Tests (script; `/` held at first paint, E2's three frames, E3): `[data-place]` reads `DESK` in all five, rects equal within 1 px; with WebGL off the word changes once. Reviewer: E1's and E2's bands name one place.

## Not checked

No render of any ruling. Not opened: 02, 03 and 01 but its C and F; direction-03 but §4's table; the shaders and the line pass, so whether today's line can vary its width is unknown and (b)'s warp is a suggestion; E1, E5c, E6, E7, E11, V32, the light frames but E3; `EX-focus-project-link`, `EX-focus-summary-row`, `SEQ-back-notes-deck-half`. Whether a reserve or slit shows at all in dark on the slab (`bed` to `topShade` is about 1.2:1); whether eight Sides without Arms still read as instruments; the ring beside a 20c gap; the notes' title above the cover's top during the unfold; what `BACK TO THE DESK` does once the probe has failed. CLAUDE.md still describes the earlier printing desk; DESIGN.md was followed.

## Assumed

By day the floor shadow is `topShade` today, so (c) lightens it to `top` with a `topShade` core. The harness can give masks and projected edges; `info().boxes` gives boxes only. The cover slot and S are equal on the six pages. Round 5's tones of the protected parts stay. What hard steps cannot give is graded wash: if round 6 still says cel with (a) to (d) built and passing, the rule to reopen is "no gradient", inside floor washes alone, and that is the owner's to allow.

## Order

§1 with §4 and the plate of §5 (axis 6, one scene turn); §3 (axis 7, stylesheet); §2 and §6(c) (axes 1, 2); §5; §6(a); §6(b).

Changes `DESIGN.md` units, §5, §6, §7, §8, §12; 01 C; 04 §4, §5; 06 §1, §3.
