# Review 23 — Probe 2 of the ink bake-off (2026-11-23). Not a scored round.

Amendment 11 §2, "None wins": the kept candidate and its changed form,
probed again. One fresh `portfolio-reviewer`, confirmed
`claude-gpt-6.1-sol` from the session log (77 messages, about 80k tokens,
32 images and no other file), shown three sets under new random letters,
the owner's `owner-2-dragon-tea-poster` and
`owner-6-glass-pagoda-silhouette`, the same four questions and nothing
else. Captures: `captures/r11-probe-2/set-F`, `set-H`, `set-T` (copies of
`captures/r11-bakeoff/src-c`, `src-0`, `src-d` at `8cd6aa8`). Candidate B
was never built (the engineer ran out of room twice) and was in neither
probe. The same limit of the blind as in probe 1.

Key (kept outside the repository until the reply was in): **F = C,
silhouette. H = the control, round 8's graded wash. T = D, C′: the
silhouette with ink answering to a paper fibre.**

## What it said, in its own words

| Set | Q1, crops | Q2, whole, light | Q2, whole, dark | Clause |
|---|---|---|---|---|
| H, control | "Broad pale washes with wavering dark brush-like bands"; "Dark green wash shading with heavy, irregular black strokes" | "Pale, opaque painted blocks with broad, wavering black accents" | "Muted painted illustration with soft streaks and heavy black contours" | not met, not met |
| F, C | "Flat, hard-edged silhouette with fine pale scratches"; "Dark cut-paper shapes with thin cream outlines" | "Hard-edged, flat-colour poster illustration" | "Near-black graphic silhouette with bright coloured discs" | not met, not met |
| T, D | "High-contrast scratched graphic with ragged white streaks"; "Clean graphic rings over a distressed, streaked black surface" | "Distressed black-and-cream graphic illustration with scattered scratches" | "Flat dark illustration with scratched surface detail" | not met, not met |

Of the control, light: "mainly as filled shapes with wobbly borders, not
ink spreading or breaking across paper"; dark: "More painterly than F,
not distinctly Chinese ink painting." Of D, light: "the broad pale
streaks resemble scraped-away patches. This reads as distressed print,
not Chinese ink painting."

Q3: every 320 px frame, all three sets, both themes, is a record player
on a low table with sleeves, tea things and a lantern. In C dark "the
tea objects largely disappear"; D light is "a scratched dark table".

Q4, beside the owner's two pictures: **T (D) first, F (C) second, H (the
control) third.** "None belongs comfortably beside both references yet."
What D still lacks: "Material depth and purposeful variation. The
dragon's wear crosses paper, lettering and image at several scales; T
mostly places isolated scratches inside otherwise flat objects. The
pagoda's overlapping green panes transmit light and reveal structure; T's
background rectangles merely change flat colour. More scratches alone
would not close either gap."

## Reading it against §2

- **The control lost** again (clause "not met" twice, ranked last), so
  the probe is valid. It is also the only set whose crops were named
  with "washes", "wash shading" and "brush-like".
- **No candidate won.** The clause is "not met" six times of six, as in
  probe 1: twelve of twelve over two fresh reviewers. D drew
  "distressed print" and "scratched graphic"; C drew "cut-paper" and
  "poster illustration".
- **This is the second empty probe.** By amendment 11 it goes to the
  owner with the E3 pairs and the words, and no further treatment is
  ruled without him.

## What nine independent readings now say

Seven scored rounds and two probes, nine fresh reviewers, seven
different treatments of the same geometry. Each was named for its marks
(halftone, comb, vector, toon, woodcut, airbrush and cel, contour
illustration, cut-paper, distressed print) and none was placed with
Chinese ink painting. Two things are steady across them:

- Beside the owner's own two pictures, the silhouette family is ranked
  first both times (C, then D), and the washes last both times. His
  words on the objects were "A is the closest" (flat ink objects).
- What the reviewers ask for that no shader pass has given: ink
  "spreading or breaking across paper"; "material depth and purposeful
  variation"; wear "at several scales"; panes that "transmit light and
  reveal structure".

The design lead's fear before the bake-off was that straight boxes in
true perspective might read as 3D under any ink. No reviewer said 3D or
render, so that is not shown; but no treatment of this geometry has met
the clause either.

## For the owner (the pictures, all at 1920 × 1080, canvas only)

In `docs/redesign-v4/captures/r11-bakeoff/`:

| Picture | Light | Dark | Read cold as |
|---|---|---|---|
| Graded wash, the site's picture now | `src-0/E3-light.png` | `src-0/E3-dark.png` | "painted blocks with broad, wavering black accents" |
| A, line | `src-a/E3-light.png` | `src-a/E3-dark.png` | "flat-colour contour illustration" |
| C, silhouette | `src-c/E3-light.png` | `src-c/E3-dark.png` | "hard-edged, flat-colour poster illustration"; first beside his pictures in probe 1 |
| D, silhouette with dry ink | `src-d/E3-light.png` | `src-d/E3-dark.png` | "distressed black-and-cream graphic illustration"; first beside his pictures in probe 2 |

Round 7's flat strokes ("gouged woodcut shapes", axis 6 at 8, the best
that axis has scored) are at commit `20d49a0`,
`captures/round-7/E3-main-V16-light.png`.

His to decide, in his own words where he has given them ("I want to see
the visual evidence before I do a final approval"): which picture the
site keeps; and whether the rubric's ink clause stands as worded, since
the pictures nearest his own references are the ones least read as ink
wash.
