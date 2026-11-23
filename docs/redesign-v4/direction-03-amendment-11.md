# Redesign v4 — direction 03, amendment 11: an ink bake-off, its probe, and a record seen in the bar (2026-11-23)

Ruled from review 20, the rubric, `owner-direction-02.md` and `-05.md`, `captures/round-6/`, `round-7/`, `round-8/` and the owner's references. 01 to 10 stand; a candidate's **Deletes** and **Lifts** hold on its switch only, until §2 names a winner. Units, c, day, night and the ladder as 10. Written by `portfolio-design` on Fable 5.2.

**Why a bake-off.** Rubric: "an ink treatment a viewer would place with Chinese ink painting, not with halftone or line-screen print". Review 20: "broad flat cutouts, uniformly wavering edges and airbrushed internal bands ... a distorted cel illustration"; its audit: "Five design rulings in a row were written without a render and scored only by a full round". So this amendment rules no look. It rules three to build and how one is chosen.

**What the six pictures share** (my reading of the three E3 frames): every face of every box has its own fill in a pale tone, and `ink` appears as a few strokes. By day `row`, `top` and `topShade` lie within 1.7:1 of `bed` and `ink` stands near 12.7:1 with nothing between (my arithmetic from DESIGN §3). Toon, woodcut and cel each named the edge of that fill; no ruling changed "a fill per face". The candidates differ in what stands in its place.

## 1. Three candidates

One switch on the scene harness, `/v4-scene?ink=a|b|c`; `ink=0` is round 8 as built and is the control. Same geometry, shots, poses and tokens. 10 §1(i)'s list (protected parts, covers, labels, 问, the lantern's body and halo, steam, the bar, every DOM surface) stands as built in all three, with 10 §2's one contour.

**No candidate may:** show a hue outside the ladder and its fixed mixes; lay blur or opacity over lettering; leave a word or label on more than one flat hex; lose a label, a cover, 问 or the lantern; move in a held frame; pass 1.6 on L2. DESIGN §5 stands in all three: "No field of parallel lines of equal pitch and weight, and no dot lattice, anywhere."

### A. Line

- **Idea.** An object is bare paper inside one brush line, and the line's weight is its light.
- **Line.** `ink`, on silhouette edges and creases of every unprotected object. 5 to 9u on shade edges and undersides (DESIGN §5.3's sides), 1 to 2u on lit edges and on creases; the weight changes over 40u of travel or more, never in a step. A line lands blunt at a corner and leaves in a taper 20 to 60u long. 15 to 35% of each object's lit silhouette carries no line: the paper closes the form. Smooth and single as 10 §2.
- **Stroke.** One wash an object at most: its faces turned from the light, one flat `topShade` shape, 30% of the silhouette at most, hard, stopping 4 to 10u short of the line. Wall, band, cast shadows and night pool flat, as round 7 built them (`20d49a0`).
- **Paper.** By day 70% or more of every unprotected silhouette is `bed`. By night the silhouette is laid whole in `topShade` (10 §1(f)), the line is `row` and the one wash `bed`.
- **Deletes** 10 §1(a) to (h) and its bound. **Lifts** 10 §1(f)'s "0 to 12%", DESIGN §5.3's "1.0 to 3.2 px" and 10 §2's night line in `ink`: a line cannot carry a form at 3 px, nor in `ink` on a night ground. **If it fails it will be called** outline, pen sketch or technical drawing.

### B. Wash on paper

- **Idea.** One wash a mass, and every change of tone inside it is where the ink ran out against the paper's fibre: no ramp anywhere.
- **Paper.** One static fibre field for the frame, fixed to the screen in u (it is the picture's paper, not an object's skin): fibres 2 to 5u wide and 12 to 60u long, bearings spread over the half turn, no period (no autocorrelation peak over 0.2 at any lag from 4u to 400u). It is never drawn: `bed` stays one hex. It only decides where ink took.
- **Stroke.** One a mass side; 10 §1(b)'s landing, bearing and travel t stand. Load falls from 1 at the landing to 0 at the lift; a pixel holds the stroke's token where load exceeds the fibre's value there, else the next token toward `bed`. So the landing is whole and wet; the body holds flecks of the lighter token; over the last third the fibre is read stretched 8:1 along the bearing and the stroke breaks into unequal streaks and stops as paper. Pooling: within 3 to 6u of an edge where load is over 0.6, one step deeper, hard on both sides; none where dry.
- **Values.** Every washed pixel is one of a fixed set of hexes: the ladder, and by day two fixed mixes of `topShade` and `ink` (one third, two thirds, linear sRGB), used only within the first quarter of travel from a landing: the dark half the ladder lacks.
- **Edge.** No uniform tooth: an edge moves 0 to 1u where load is over 0.6 and up to 12u where it is under 0.3. **Line:** two bone strokes an object at most (10 §2).
- **Deletes** 10 §1(a)'s grade, (c)'s ramps, (d)'s inward grade and wet lap, (e)'s taper by geometry, the bound's (2), (5), (6); the band's head breaks dry. **Lifts** DESIGN §5.1 "the paper tooth only moves edges" and 10 §1(a) "No dither, noise or grain": an irregular fibre is the paper, not a screen; "No hex changes", for the two mixes. **If it fails it will be called** texture overlay, grunge, stipple or distressed print.

### C. Silhouette

- **Idea.** Everything but the record and what is printed is one flat shape of `ink` against pale upright slabs, as `owner-6-glass-pagoda-silhouette` stands. Owner (02), on objects: "A is the closest" (a: "objects stay flat ink, glass and glow only in a few lit parts").
- **Stroke.** Each unprotected object is one `ink` shape, whole, hard (1.5 px), with no tooth: straight where the geometry is straight.
- **Line.** Reserve lines only: at a crease, or where two `ink` masses overlap, a line of the ground's hex 1.5 to 2.5u wide, ending 20 to 60u short of each end of the edge in a taper; it never closes a face. A protected part's contour on an `ink` mass is a reserve line.
- **Paper.** The wall's wash is replaced by three upright rectangles in the wall's plane behind table and crate, widths 2:3:5 in any order, straight hard edges. One slab is one step from `bed`, two overlapping two steps, three three (by day `row`, `top`, `topShade`; by night `topShade`, `top`, `row`: lit from behind). Leaves stand on a slab only, one step deeper (owner, on bamboo as shadow behind glass: "Yes"). The floor is `bed`; each object keeps one contact shadow, flat, hard, one step from what it lies on.
- **Night.** `ink` on `bed` is about 1.07:1, so no `ink` edge may lie on `bed`: a slab or the pool stands behind it with 24u to spare, or that edge carries a 1.5u `row` line.
- **Deletes** 10 §1 but (i); 10 §2's bone strokes and night supports; 08 §5's band and its "off by night". **Lifts** DESIGN §5.2 to §5.4 and "the tooth moves every edge". **If it fails it will be called** vector, flat illustration, paper cut or icon.

## 2. The probe

**Captures,** per switch (`0`, `a`, `b`, `c`): six crops of 640 × 480 at 100%, the same rects for all four, and E3 V16 in both themes at 100% and at 320 px.

1. Table legs, stretcher and the floor wash under the table, E3 light (reviews 19, 20: "table legs and ground shadows"; "especially under the table").
2. The same rect, E3 dark (review 19: "dark supports lose separation").
3. Slab front, plinth side and the disc's near rim, E5c light (audit: "one smooth ramp").
4. Kettle, cup and steam, E5c light (review 20: "conspicuous serrated steps").
5. Crate, sleeve tops and the front cover's top edge, E3 light (review 19: "serrated/doubled strokes").
6. Lantern, post, halo and the wall behind, E3 dark.

**Gate** (script, before anyone looks; a set that fails is mended or withdrawn): L2 at 1.6 or less in both themes; 0 px change in a frame held 0.5 s; protected masks pixel-equal to `ink=0` but for contours; one hex under every word; every pixel a hex of the candidate's fixed set or within 1.5 px of an edge.

**Reviewer.** A fresh review session as AGENTS.md rules, shown the four sets under letters drawn at random (the key kept from it), `owner-2-dragon-tea-poster` and `owner-6-glass-pagoda-silhouette`, and nothing else: no history, no score, no list of words. Asked, in order:

- Q1, each crop alone: "Name the rendering treatment of this image in a few words of your own."
- Q2, each set's E3 pair: Q1 again; then the rubric's clause, quoted in full as above: met or not in each theme, citing a region.
- Q3, each 320 px frame: "What is this a picture of?" Q4, beside the owner's two: rank the four sets by which his pictures would sit with, and say what the first still lacks.

**A set wins when** (1) in all eight views (six crops, two wholes) its Q1 and Q2 names hold ink, brush, wash or ink painting, and in none halftone, line screen, comb, vector, toon, cel, woodcut, gouged, airbrush, gradient, 3D shading, render, filter, texture overlay, outline sketch, paper cut or icon; (2) the clause is called met in both themes; (3) Q3 says a turntable or record player, and records, in both themes.

- **The control must lose.** If `ink=0` wins, the question is too easy: the probe is void and goes to another fresh reviewer.
- **Two or three win:** Q4's first is rolled out at once; both E3 pairs go to the owner, who said "I want to see the visual evidence before I do a final approval", and he may reverse it.
- **None wins:** no round is scored. The set with the fewest banned names is kept; the reviewer's words on its failing crops become one change; it and its changed form are probed again (one harness turn). A second empty probe goes to the owner with the E3 pairs and the words. No crossing of two candidates before a probe has failed: a hybrid is a fourth ruling without a render.
- **Rollout:** the winner's Deletes and Lifts become standing, plates re-render, and DESIGN §5 is rewritten from the built picture in the next amendment, not before. Then a scored round.

## 3. The bar: the record comes on screen

Owner (05): "a unique view of a top menu/navigation bar that usual websites have not seen before." Review 20: "navigation arcs, active stylus"; "the large navigation band competes more than Robin's minimal chrome"; H5: "does not disclose record grooves". Twice I put the centre off the screen and asked rings to say record. In a strip 128c tall a ring of radius 700c or more bows under 3c: it is a straight line at any lean, and every lean has a name (slash, pipe, stripe). What says record is a label, a hole and rings tight enough to be round. So the centre comes into the corner. **Changes 09 §2's record and §3's "No instrument"; deletes 10 §4's "The centre rises". Every word's rect, the stylus, bands, ground, foot, "One gap" and 10's focus record stand.**

**What a stranger would call it:** a record tucked into the top-left corner of the page, the menu written across its grooves, the needle resting on the page you are on.

- **Centre and hole.** C = (16c, 16c) from the viewport's top left, at every size. The hole: ∅ 10c, `bed`, a Quiet contour 1c, whole and on screen.
- **Label.** Radius 44c about C, `top` in both themes (DESIGN §6: a Side's label is "`top` at rest"), Quiet contour 1.5c, cut by the top and left edges of the page. It carries nothing. It is the bar's one filled shape besides glyphs, the head and the dots: 3,400 px² at most at V16, 2.0:1 at most against `bed`.
- **Dead wax.** Three grooves at radii 48c, 53c and 60c (unequal), Quiet, 1c, each a quarter arc from the top edge to the left edge; they replace 09's ring left of the first post. In the place band the stylus tip, at its post as built, stands about 5c outside the last of them: a needle on a record. `[data-place]` and its second line stand 8c clear of the 60c groove (by my sum, 9c).
- **Rings.** Every ring of 09 is now an arc about C, crossing y 72c at the midpoint of its gap, 1.5c, Quiet, from the top edge to the foot; the double ring and the rim as 09. The rim's outer edge stands 30c at most past the last ink of the last word shown. No lean is ruled: a ring is a groove because its centre is seen. Bands as 09; the place band begins at the 60c groove.
- **Quiet, by number** (09 §3 restated; MAIN at rest): loud ink (3:1 or more against `bed`) 21% at most of the platter disc's mask; `jade` and `warm` together 3% of it; no loud component over 700 px²; label, hole, grooves and rings never over 2.6:1; 08 §5's 320 px share, 5% on chrome, unchanged. Nothing this adds is loud.
- **Tiles.** On every `T17` sheet no 400 × 300 tile holds a ring, groove or rim without 16c of a word, the head, a numeral or the label in the same tile.
- **Which wins.** Quiet over the record: if a bound fails, rings go from the right end inward, the rim last; never the label, the hole or the three grooves.

Tests (script; E3, E5c, E6, E9; V16, V21, V32; both themes): 09's tests 1 to 5 with the new C; hole and label whole as ruled and their areas; three quarter arcs fitting circles about C within 0.75c; the tile rule on every sheet; every word's rect equal to round 8's within 1 px.

**Probe, in §2's sitting, from a static build:** the bar alone at 1920 × 128 in both themes, then its `T17` tiles from E3 and E9: "What is this? One sentence." It wins if the reviewer says record (or vinyl) and needle (or stylus, arm) unprompted, calls it none of logo, icon, pipes, slashes, dividers or tabs, and attributes each tile to this site. If it loses, both bars (this and round 7's) go to the owner; I rule no fourth without his word.

## Owner's decisions

Which picture, if two win or none does twice. Whether C's slabs may be lit by night (08's "off by night" was mine, and unanswered in direction 05). Whether the bar is his "unique view" once he sees it.

## Not checked

No render of any candidate or of the bar: §2 exists for that. Opened, 11 images: round 8's E3 light and dark, E5c light, E5a dark, `T17-E9-summary-first` dark; rounds 6 and 7's E3 light; `owner-2`, `owner-6`, `owner-7`, `d03-6`. Not opened: any 320 px, V21 or V32 frame; 07's six crops; amendments 01 to 08 (08 §1(f) cited through 10); direction-03; DESIGN §6 to §13 but the lines on the Side; `docs/responsive-system.md`; AGENTS.md; any code, so "one turn" is a guess, B's most of all. Unknown: whether boxes in true perspective read as 3D under any ink (then none wins, and the question is the geometry, which this brief held fixed); whether A's `row` line carries by night; whether B's fibre reads as stipple at V16 and as mud at 320 px; whether C's `ink` table swallows the plinth and outweighs the disc; whether crop rects of 640 × 480 hold what each names; whether a label 44c in the corner reads as a record or a logo; whether upright rings read as grooves or pipes right of `ABOUT`; whether the 60c groove clears `[data-place]`. CLAUDE.md still describes the earlier printing desk.

## Assumed

The print pass can branch on `?ink` and read a screen-fixed field; it knows shade edges and creases (A) and travel t (B, from 10's aux target); three slabs can be drawn in the wall's plane with no change of pose. "The token ladder's mixes" allows B's two fixed stops. The rubric's "keep their present style" is read as the objects' forms and protected parts, not their fills, as 07 to 10 read it. The orchestrator matches the reviewer's words to the lists. The contrast figures are mine.

## Order

Scene engineer: the switch, three candidates, the gate and the captures (one turn). Stage engineer: the bar, static. Orchestrator: the random letters. A fresh reviewer: §2 and the bar's probe. Then rollout and a scored round. This ruling claims neither QA nor the owner's approval.
