# Review 13 — amendment 01 prototype spot check (2026-11-22)

Fresh `portfolio-reviewer`, read-only, no scores. Model confirmed from the
session log as `claude-gpt-6.1-sol` (70 messages, about 86k tokens). Given
no builder's claims, no spec and no amendment; it read the twelve A-1 crops
cold before any full frame. It opened 30 images: `captures/d03a-crops/`
(twelve crops and the marks sheet), `captures/d03a-chrome/` (five sheet
frames, re-run by the orchestrator on the new plates),
`captures/d03a-deck/` (three), `captures/d03a-scene/` (four), and five
references. Condensed; the reviewer's wording is kept where quoted.

## Verdict

- **Scene: both of review 12's stops are cleared.** No visible H2 trip on
  the 3840 plate band or on DECK at V32; the record is the subject of DECK.
- **Sheet: still stopped.** Ten of twelve crops fail the crop test, so
  **H5 would trip** ("it fails axis 3's crop test") and **H8 would trip**
  on the repeated round control mark.

## 1. The twelve crops, cold (test A-1)

| Crop | Reading | Result |
|---|---|---|
| projects-about, dark and light | bilingual destinations, `A1` / `A2`, a "bullseye return icon"; "generic bilingual editorial site possible" | FAIL ×2 |
| way-back, dark and light | "target/radio-like return control" | FAIL ×2 |
| capabilities, dark and light | formal Chinese numerals indexing a list; "the indexed list could be generic" | FAIL ×2 |
| sleeve-credits, dark and light | square sleeve, title, credits, circular ink artwork read as "record/moon"; "distinctive combination" | PASS ×2 |
| links, dark and light | links with "bullseye/radio-like icons"; "generic link row" | FAIL ×2 |
| theme, dark and light | `NIGHT` / `DAY` selector; "generic settings furniture" | FAIL ×2 |

The record mark (`d03a-marks.png`): "upper rows read as targets; lower rows
as eyelets/radio indicators. The smaller size loses the concentric detail
that might suggest grooves. Hover and present look identical. Neither size
independently says 'record'." The failures are "generic attribution, not
imitation" of a reference.

## 2. The sheet

- Idiom as stated: "a bilingual, jade-and-bone record catalogue set beside
  a Chinese tea-and-turntable scene."
- Sources named: fused headings and formal numerals (Chongqing); sleeve
  squares, tabs and credits (records); jade rules (ink and palette). None
  for: the circular link, return and theme controls, the right-edge dot
  rail, the `N` badge. `A1`–`A4`: "possible track numbering, weakly
  expressed".
- Ranked defects: (1) text collisions: `RECORDS` overprints `BACK TO THE
  DESK` on the second screen; at 1024 it also collides with `PROJECTS` and
  the return crosses the first sleeve. (2) The top line reads as "layered
  decoration" with "competing label grammars"; the Chinese backing
  "becomes cropped texture at the viewport top". "Consolidate the control
  grammar." (3) Covers 2, 4 and 5 give uneven information (near-black Chu
  Yu Hong, a narrow NYU stripe, Shanghai Noir's empty diagonal).
- **Passes:** "all six visible or countable in one view with distinct
  covers and names" at 1920 in both themes and at 1024.

## 3. The deck shot

"The record is the subject, in all three captures: jade, rings and the
complete arm beat the darker tea equipment." H2 at V32: no visible trip on
any clause; hidden rear construction cannot be certified. Unfinished at
100%: stray thin interior strokes on the lower plinth and table edges in
light; the teapot a dark silhouette without lid and body; in dark the
right floor crescent "looks like a separate mat rather than coherent
illumination". V16's empty left side is less balanced than robin's island.
Not assessed: 320 px silhouette, name and role (unlettered), V21.

## 4. MAIN, CRATE, MAIN in rain

1. MAIN-R: "the enormous awning and bright rain punctuation dominate the
   small turntable".
2. CRATE: lantern, kettle and table cut at the right edge ("a clipped
   object or chrome"; outside H2's formal scope at V16).
3. Ink: "repeated soft leaf silhouettes, smooth illumination and hard
   CAD-like outlines read more as cel-shaded illustration"; the dotted
   rain reads as a graphic overlay.

The floor's lighter area reads as "a bounded spotlight/mat with a
cast-shadow silhouette". The table reads as a supported low table; the
dark theme loses the feet's separation.

## 5. The plate band at 3840

No visible H2 trip on any clause. "The long wall band competes with the
name and scene"; robin's field isolates its desk better.

## 6. Stops and keeps

Stop: the header and return collisions; the ambiguous repeated control
marks. Remove the `N` badge from evidence (it is the Next.js development
indicator, not part of the site).
Keep unchanged: the six named sleeves in one view; the light and dark
palette relationship; DECK's whole-arm framing and readable circular
record label.

## Orchestrator's audit against the captures

- Opened `capabilities-dark.png` and `sleeve-credits-dark.png`. The first
  is two numerals and four cut words on a plain ground; the second passes
  with the artwork alone (its tab is outside the crop). Both readings are
  fair to the pixels.
- The reviewer varies between rounds on type-only furniture. In review 12
  the fused `CONTACT` / `ASK` passed and the capability rows "pass for
  attribution"; here the fused `PROJECTS` / `ABOUT` and the capability
  rows fail as "generic". Recorded as given, not relabelled.
- The pattern across reviews 12 and 13, on the captures: every crop that
  passed holds a picture from the site's own world (a cover, the plate,
  the Chinese record index over bamboo, the sleeve with its tab); every
  crop that failed holds only type with a small glyph, whatever the glyph
  (square and hairline in 12, the 24u record in 13). The DOM furniture's
  crop test has now failed in rounds 1 and 2 and in reviews 12 and 13 on
  four different furniture designs, each specified on paper and then
  built.
- Conclusion for the next step: do not send a fifth single design through
  design, build and review. Build several candidate grammars side by side
  on one specimen page, each pictorial and large enough to carry its
  source, have one fresh reviewer read all of them cold, and roll out the
  one that passes.
