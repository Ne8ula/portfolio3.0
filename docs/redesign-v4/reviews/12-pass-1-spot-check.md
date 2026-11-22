# Review 12 — rollout pass 1 spot check (2026-11-22)

Fresh `portfolio-reviewer`, read-only, no scores. Model confirmed from the
session log as `claude-gpt-6.1-sol` (67 messages, about 81k tokens). It was
given no builder's claims. It opened 26 images: the recruiter sheet
(`captures/d03-chrome-r3/`, nine frames and six 400×300 crops), the scene
(`captures/d03-scene-r1/`, MAIN dark, light, 3840 and rain, CRATE, DECK at
1920 and 3840), the earlier `d02-motion-r5/still-DECK-CLEAR.png`, and the
references `robin-3840x1080`, `hirotos-a`, `collectui-a`. Condensed; the
reviewer's wording is kept where quoted.

## Verdict: stop the wide rollout for three things

1. The recruiter sheet fails the crop test, so **H5 would trip** ("it
   fails axis 3's crop test", not for palette or type roles).
2. **H8 would trip** on the governing rule-and-rail device: it has no
   visible owner source.
3. **H2 would trip** on the summary plate at 3840: the wall ends inside
   the band.

## 1. Crop test on the recruiter sheet

- `first-crop-0-0`: FAIL. `PROJECTS` / `ABOUT`, `A1` / `A2` and the
  square-bullet return are "generic editorial navigation".
- `first-crop-1200-0`: pass (Chinese record numbering with bamboo).
- `capabilities-crop-0-0`: pass for attribution, "despite the damaging
  overprint".
- `records-crop-400-200`: FAIL. `DATE`, hairline and square head are
  "generic technical metadata" (compare hirotos-a's ruled metadata); the
  label is furniture, not running text.
- `links-crop-0-600`: FAIL. Square-bullet `LINER NOTES` and the links have
  no distinctive governing form.
- `links-crop-1400-600`: blank, nothing to test.
- Across the full frames: failing on their own are `PROJECTS` / `ABOUT`,
  the return controls, the place rail, the theme control, the `ROLE` /
  `DATE` rules, the `LINER NOTES` links and the footer links. Passing:
  fused `CONTACT` / `ASK`, the Chinese records index, the plate, the
  bilingual name, the overprinted titles, the indexed covers.
- "These do not require added hardware: they require an owned label
  language."

## 2. H8 on the recruiter sheet

Idiom as the reviewer states it: "Chinese-indexed record liner notes
combined with schematic technical rules."

| Device | Source the reviewer could name |
|---|---|
| Top line | A-side indexing plausible; the destination typography itself has none |
| Fused Chinese | Chongqing and Chinese ink, though fusion is not painterly |
| Records index | records and numbered sleeves |
| Place rail with square head | none |
| Hairline and square-head rows | none; "generic diagram furniture" |
| Jade numerals | Chinese indexing and jade's role |
| Theme control | its function, not its square-marker form |
| Seal | not discernible in the frames opened |
| Plate | records, player, tea, bamboo, the model object |

"Merely calling a square and rule 'technology' does not visibly connect it
to this record player or model object." No printer furniture seen.

## 3. The sheet as a page, ranked

1. **Overprint damages reading.** The jade numerals "interrupt initial
   letterforms rather than sit behind them perceptually" in the capability
   rows; the same collision is quieter on record titles; in light the
   numerals nearly vanish. Separate numeral and word, keep them associated.
2. **Space is not doing page work.** About the right half is unused at
   1920 while three records fit; at 3840 the name is stranded bottom left,
   far from the centred plate. Axis 5 asks for "all six visible or
   countable in one view with distinct covers and names".
3. **The plate is unfinished.** The desk is the band's subject, but its
   base and supports "collapse into flat black geometry"; at 3840 the wall
   ends inside the band (H2: "a floor or backdrop edge ending inside the
   frame").

Covers at row size: Chu Yu Hong and Shanghai Noir are near-black fragments
in dark; Tencent's numeral tab masks the start of `TENCENT`.

## 4. The scene, ranked

1. **Grounding.** The warm brown area under the table "reads as a spill or
   oil stain"; light MAIN shows a black slab and base with weak supports
   (robin has readable legs, drawers and contact shadows).
2. **Surroundings outweigh the subject.** In rain the canopy and bright
   rain dominate the player; CRATE gives nearly half the frame to striped
   wall; clear MAIN gives the lit bamboo wall too much (axis 1: "nothing in
   E3 outweighs them").
3. **Rendering reads as contour illustration plus blobs.** Red wire-like
   contours, muddy stepped patches round the deck, a ragged lantern halo;
   in light the kettle is a featureless silhouette. Short of "an ink
   treatment a viewer would place with Chinese ink painting".

H2 on MAIN at 3840: the empty floor is a deliberate field, not a failure.
H3 not determined (needs L2).

## 5. The deck shot

- **Present DECK (whole table, record about 250 px):** passes H2's
  clipping clause; but the record is "a small item in a wall/floor/table
  inventory" and "looks timid" beside hirotos-a.
- **Previous DECK (record about 570 px, table cut):** the record, grooves,
  label and arm "unmistakably command the frame"; H2 begins "At V21 or
  V32", so the 1920 capture cannot itself trip it, but the same crop at
  those widths would ("a clipped object or chrome").
- **What it has to show:** "a complete compact table and grounded
  supports, with a large readable record and arm dominating its surface;
  crate secondary, tea/model unobtrusive, continuous backdrop, quiet
  surrounding field. No object clipped at ultrawide. The rubric specifies
  no disc diameter: framing is open, but the clipping prohibition is not."

## Orchestrator's audit against the captures

- 3840 plate: confirmed in `summary-3840x1080-dark-first.png`. The wall's
  far end is in the band at about x 3380 of 3840; bare floor to its right.
  The scene's plate check measured desk bounds only and passed.
- `first-crop-0-0` and `records-crop-400-200`: opened; both show what the
  reviewer describes. Nothing in either says record or player.
- The spec's name for the rule and square is "groove and stylus"
  (direction 03 §6). The reviewer, shown pixels and no spec, did not read
  either into it. Review 11 had already flagged the place rail (H8). The
  answer given on paper did not hold on pixels.
- Not opened by the reviewer: the insert card, the two cover sheets, any
  ASK frame, the light DECK. Not judged: H3 (no L2), motion, facts.
- Nothing here is relabelled. All three stops stand.
