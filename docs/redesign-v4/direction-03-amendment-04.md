# Redesign v4 — direction 03, amendment 04: five rulings on review 15 (2026-11-22)

Answers `reviews/15-round-3.md`. Amendments 01 to 03 stand except at **Changes**. V16: 1u = 1 px. Captures: `captures/d03d/`, V16, both themes.

## 1. Words never leave their record

Rubric: "the test never requires hardware or ornament inside a paragraph, row or cell". Running text is untouched; no new form.

- **No bare control.** A control's words are a label, a caption under a loose Side, a plinth legend or a numbered row. `CUT A NEW QUESTION` becomes a loose Side D 64u in 03's not-yet-available state, its words the caption.
- **The lead-in.** Every plinth carries its Side's lead-in groove across its whole face: arcs centred on the Side, clipped by the plinth, 1.5u, `topShade` on `top` in both themes. First radius 0.62 D; gaps from 20u, each 1.32 × the last, held at 88u. Arcs stop 8u short of glyph boxes and the Arm.
- **Way back. Changes 03 §3.2:** the label prints `ESC`; one legend.
- **Rows: the numeral stands at the record's end.** On a plinth the Side is left: numeral left, as built. On the canvas (the deck's band list, Ask's questions) the record is right. **Changes 03 §4:** words right-aligned to the numerals, whose right edge is L+400; the stylus leader leaves from the numeral; words 290u wide, two lines at most. Any window holding a row's words holds its numeral.
- **Divider.** The 4u `jade` rule is as long as its level-1 line's ink, seal included. There is no other divider.

Tests (script: `E5c`, `E6`, `E9`, `E11`; reviewer: the `T17` sheets):
1. A 400×300 window stepped 20u: any holding 16u of a control's text holds 24u of arc, Side rim or Arm, or a whole numeral.
2. No arc within 8u of a glyph box.
3. The rule's width is its line's ink width within 2u.
4. Reviewer: crops (800, 0), (200, 400 to 780), (0, 600), (1520, 200) pass.

## 2. The project page

- **(e) "Next or previous project from the page".** 03 §4's neighbours group (three Sides, catalogue titles under them) also stands on the first screen: left column, 56u under the cover, D 64u on 248u centres. The track index follows 72u under it. The foot group stays.
- **Facts are text.** The ring disc is deleted on every page; no fact is curved or turned. A track's facts are plain rows in catalogue order: body 24u on 36u, 36u apart, measure 880u at most, no mark.
- **One gatefold per record** (10: "a composed element particular to that project while staying of the set"), 992 × 480u, heading the track where the ring disc stood (`#element`). Left: an aperture 480u square cut in that record's cover motif, holding its approved artwork alone, painted by the cover painter in tokens. Right, 48u off: the track's first catalogue string, whole, Autarchist 450, cap 34u (26u past four lines). The other facts follow as rows.
- **The six.** Song of Maka: the tree in its disc, ∅ 480u, beside its first outcome. The other five: the same rule on the motif `covers.ts` paints for each; not written (§6).

Tests (script: `project-first`, `project-scrolled`, two records; reviewer: `E6`):
1. First screen: the group whole in the viewport; captions equal catalogue titles; each links to its project.
2. No `textPath` or rotated text in `main`; each track's rows equal the catalogue array in order.
3. The gatefold whole under the band; its string in the catalogue verbatim; the six apertures differ pairwise in over 30% of pixels.
4. Reviewer: (e) on the first screen; every fact upright.

## 3. A quiet field

Rubric: "One subject on an uncluttered field". Owner: "The name does not cover the table or the screen".

- **The band is compact on every route. Changes 03 §3.1, 3.2, 3.6:** 128u tall (was 196u). Its Sides D 64u (56 px), 20u apart, Arm L 80u; the way back's plinth 88u high, m 12u. A label keeps what fits at 14 px (唱片, 联系, 问) or mono 11 px (`ESC`); otherwise it is blank and the caption carries the words (`ABOUT`, `NIGHT`, `DAY`; the `T` caption goes). Captions cap 14u, 12u under. Record index: nine numerals at 26u, the present one `jade`, none enlarged. Nothing grows on hover.
- **Name block, MAIN:** L+48, 40u under the band, within 360 × 240u. 熊浩辰 and `Alex Xiong` each cap 56u; rule as §1; role 24u; cue mono 13u.
- **The shot.** By the owner's "reframe anything as long as it makes it more aesthetic", MAIN pulls back until the object masks (desk, player, records, crate, single, tea, lantern) cover 20% of the frame at most, none within 96u of the left, right or bottom edge or 48u of the band.
- **Share.** Field = pixels outside the band, every DOM text or control rect grown 16u, and the object masks. E3: 60% at V16, 70% at V21 and V32. **Changes DESIGN §5.4** (35%).

Tests (script: `E3` at V16, V21, V32; masks as L2 takes them):
1. Field and object shares as above.
2. Band 128u; targets 44 px; Chinese 14 px; F1 and F2 rerun.
3. Name block within 360 × 240u, 48u clear of every object mask.
4. Reviewer: E3 at 320 px is a turntable with records; beside `robin-a` the field reads as deliberate.

## 4. Brush and wash

Rubric: "an ink treatment a viewer would place with Chinese ink painting, not with halftone or line-screen print". **The player and its records are drawn tight; the room is washed.** Tight: slab top, deck, platter, records, arm, covers, lantern. Washed: shadows, floor pool, wall, lit panel, leaves, steam, kettle, cup, table legs, crate.

1. **Flat, no grain.** Inside a fill every pixel is one token hex. The tooth no longer tints fills (**changes DESIGN §5.5**); it is the static threshold for 2 and 3. Steps: dark `ink`, `bed`, `topShade`, `top`, `row`, `glass`; light `ink`, `jadeDeep`, `topShade`, `top`, `row`, `bed`.
2. **Wash edge.** Where a wash meets open ground the tooth displaces its boundary 2 to 4 px, and a tide line 2 to 3 px wide runs inside it, one step darker than the darker of fill and ground: three hexes, hard steps, within 6 px.
3. **Dry break.** Over the last 20% of a wash, away from the light, the fill breaks into streaks along its direction, 1 to 3 px wide, 12 to 60 px long, irregular, thinning to none: the far ends of the table's and crate's shadows, the pool's far rim, the panel's lower edge, the steam's top 40%, the kettle handle (once).
4. **Line.** Washed objects: none on lit edges; on shade edges and undersides 1.0 to 3.2 px, heaviest under the belly, tapering to nothing at free ends, one gap of 6 to 14 px per 300 px. Steam: `sheet`, no line, no tide.
5. **Leaves.** Boneless single strokes, widest at 35% of their length, pointed, three to five from one node; nine groups at most in MAIN, none behind the name. Near: darkest, crisp. Middle: one step lighter. Far: one step under the wall, dry-broken.

**Unmistakable at 100% in MAIN** (V16): (a) shadow and pool right of the table, x 1500–1900, y 600–1000; (b) steam, cup, kettle, x 1360–1570, y 300–590; (c) leaves left of the lit panel, x 640–1000, y 200–420.

**Never:** a fourth hex across an edge; shading that rounds a form; blur; opacity; noise in a fill; an edge moving in a held frame; any of it on the slab top, platter or records. Tide lines only darken, so L2 holds.

Tests (script: `E3`, regions a to c):
1. 32 px patches inside fills hold one hex.
2. 20 normals across each named edge read ground, a darker hex for 2 to 4 px, fill.
3. Run-outs: ground cover 25 to 75%; streaks 4:1 or longer, irregular.
4. Kettle, cup, table: 25% of the silhouette lineless. L2 within 0.1 of 1.21 dark, 0.92 light.
5. Reviewer, shown a to c without context, names it ink, brush or wash, not cel, vector or halftone.

## 5. The notes landing

Axis 4's 10: "no step in E1–E10 falling back to a generic page transition". The page is not swapped in; the sleeve opens. From the handoff box its 1.5u outline grows in six steps past the frame's edges, covering the desk as it passes; the frame becomes the sleeve's inside (`bed`), title and credits on it, the record sliding half out as the track index's Side. Back reverses it; reduced motion swaps at once. Test (`E5d` sequence): the rect only grows; no frame blends scene and page.

## 6. Unchecked, assumed, order

**Not checked (no render).** Whether broken arcs read as grooves or scratches; right-aligned rows under a left-aligned title; the band at 64u; 20% objects at 320 px; all of §4; the gatefold. Outside the brief's reading list, not opened: `catalog.ts`, `covers.ts`, E7, E11; so five gatefold lines, the cover motifs and Ask's layout are unverified.

**Assumed.** The compact band is for every route. ABOUT's label is blank at 64u (熊浩辰 cannot print there at 14 px); the name block carries it. The reframing licence covers pulling MAIN back. Ready questions fit 290u in two lines. Tide lines in light are `jadeDeep`.

**Order, by score at stake.** §1 (H5: axis 7 at 6, axes 3 and 5 at 7); §2 (e), a move of built parts; §3 (axes 1 and 6); §4 (axis 6, two under); §2's rows and gatefold; §5.
