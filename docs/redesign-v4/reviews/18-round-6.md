# Review 18 — Round 6 (2026-11-23)

Rubric revision 2.3. Captures `captures/round-6/` (commit `b059b4d`, 186
items, none absent, none missing, no console error, exit 0). Split by axis
between two fresh `portfolio-reviewer` agents on
`briefs/round-review-stills.md` and `briefs/round-review-road.md` (at
`e239c23`), each with the whole site in view and the references, neither
given a builder's claim. Models confirmed from the session log: both
`claude-gpt-6.1-sol` (stills half 143 messages, about 158k tokens, 60
images; road half 142 messages, about 172k tokens, 56 images and eight
text files). Condensed; the reviewers' wording is kept where quoted.

## Scores

| Axis | Raw | Capped | Cap |
|---|---|---|---|
| 1 Impact | 8 | 8 | none |
| 2 UI flow | 9 | 9 | none |
| 3 UI uniqueness | 9 | 9 | none |
| 4 Interaction | 9 | 9 | none |
| 5 Projects | 9 | 9 | none |
| 6 Aesthetics | 8 | 8 | none |
| 7 Consistency | 10 | 10 | none |

Minimum capped axis: **8**. No cap trips: H1 to H10 all pass (H3 at 1.37
dark, 1.01 light). Against round 5: axis 7 rose from 8 to 10; axis 5 fell
from 10 to 9; the rest held. Axes 1 and 6 are the two under 9.

## What holds each axis where it is

**Axis 1, 8.** Not met: "One subject on an uncluttered field": "a
full-width procession of record controls, record numbers, large window,
bamboo silhouette and lantern share attention"; "E3 V16 upper band and
upper-center window compete with the player. robin-a has substantially
quieter surrounding furniture." Every other clause of the 9 met. Asked:
"make the upper band subordinate to the player, without changing its
record idiom."

**Axis 6, 8.** Not met for the 9: (1) "an ink treatment a viewer would
place with Chinese ink painting": named "flat ink-colored contour/toon
rendering"; "E3 light's board, legs and bamboo are hard polygon fills
with scratch outlines, not convincing brush/ink masses"; asked for "actual
brush-and-ink treatment rather than polygonal toon shading with loose
contour duplication", "convincing brush-shaped masses and ink variation".
(2) "Every required capture stands as a still": "E2-0000 is largely
disconnected contour fragments; E9 V21 has a small composition marooned
above a large empty lower field." (3) "No finish defect at 100%": "E5c V16
dark, deck top/right/front edges have thin bright jade contour slivers;
E3 dark tea tray and table structure lose separation"; "True in light and
in dark" not met: "light is materially easier to parse."

**Axis 7, 10.** The V21 clause is met; three places searched for a break
and found to hold: the loader (E1-loading-ready), focus (the jade rings),
scroll position (the tonearm and record at the lower right).

**Axis 3, 9.** Crop test: every furniture tile on seven sheets passes.
For the 10: loading, focus, scroll, empty and error are authored; "Hover
not fully met: E4 lower-right 'CRATE · OPEN' remains the floating
hotspot-status tag of a generic 3D portfolio."

**Axis 2, 9.** For the 10: timing met (2,813 ms, no input); next project
met; "E10 versus E3, upper-left and crate: PICK A RECORD disappears and
the sleeve remains raised/highlit."

**Axis 4, 9.** The notes now pass ("unfolds a sleeve into notes"). For
the 10: "E1→E2-0000 replaces the composed SSR page with a near-black
scene and relocated name before the ink arrival ... no visible
record-specific connecting action."

**Axis 5, 9.** For the 10: "Tencent's scrolled view enlarges three
identical numbered record icons above contribution columns: a reusable
numbered-list arrangement, not a composition particular to this work."

Do not change (both reviewers): the record and arm chrome, the Chinese
track numbering, jade's functional accents, the display and body scales,
the shared light and dark geometry, the recruiter version's furniture, the
three-input road, state and return labels, direct project and contact
routes, preserved selection, the sleeve-opening transition, the question
single and needle, the six-up comparisons, canonical wording, first-screen
neighbours.

## Orchestrator's audit (frames opened by me)

- **Axis 7's 10 rests on what was built for it** (the c unit, the rings,
  the scroll Side) and on the brief now saying where the scroll indicator
  is. Round 4's 10 fell to 8 in round 5 on one reviewer's reading, so this
  one is held as fragile too.
- **Axis 5's fall is two reviewers reading one unchanged frame
  differently.** `E6-tencentgames-scrolled` is the same picture as in
  round 5, where it carried a 10. Neither reading is a hallucination: the
  three records are identical but for their numerals. Not relabelled; the
  element wants a stronger composition if a 10 is wanted.
- **Axis 6's ink finding holds, and is the fourth wording of it** (round 3
  halftone, round 4 comb, round 5 vector, round 6 "polygonal toon shading
  with loose contour duplication"). Opened `E3-main-V16-light` at 100%:
  the thin lines come in doubled, scratchy pairs with a ladder of ticks
  down the plinth's left edge; they read as pen sketch on polygon fills.
  The one mark that reads as brush is the heavy stroke under the slab.
  Amendment 07 changed the edges of the fills, not what a fill is. Next
  is the fills themselves as brush strokes and the line as one confident
  stroke; "ink variation" touches the owner's "Flat ink objects", which
  stays his.
- **E2-0000 holds for both reviewers.** The frame is near-black with the
  lantern and a few loose line fragments; first paint's page (name at x
  120, the small plate) is swapped for it with the name jumping to x 48.
  Amendment 07 §4's pixel law removed the flecks and left an empty first
  frame.
- **E9 V21 holds:** the c unit keeps the summary's contents at V16 size
  at the top of a 1440 px screen, with the rest empty. A consequence of
  amendment 07 §3's "the rest is field at its foot".
- **Axis 1 holds:** removing the Arms did not make the band subordinate;
  it is still an opaque strip with eight discs and nine numerals across
  the full width, and the lit panel is the largest bright shape above the
  player (the owner's own open item: "the lantern and the lit wall
  rivalling the player").
- Dark: `E5c-deck-V16-dark` shows the thin jade slivers along the plinth's
  edges as described.

## Next

Two axes have sat at 8 while their rulings were refined (axis 1 for three
rounds, axis 6 for two), so the approach changes for both:

1. Axis 6: paint the masses, do not outline polygons: fills as brush
   strokes with visible ends and bristle, one confident line instead of
   doubled scratches, dark given the same legibility as light; E2's first
   frame a whole picture; E9 at V21 composed.
2. Axis 1: restructure what MAIN's chrome is at rest instead of trimming
   it, and quieten the lit panel.
3. Kept for 10s, after the two above: the hover tag (3), the exact return
   (2), first paint into Arrive (4), Tencent's element (5).
