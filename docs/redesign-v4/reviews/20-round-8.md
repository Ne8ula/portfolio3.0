# Review 20 — Round 8 (2026-11-23)

Rubric revision 2.3. Captures `captures/round-8/` (commit `bceab72`, 191
items, none absent, none missing, no console error, exit 0). Split by axis
between two fresh `portfolio-reviewer` agents on
`briefs/round-review-stills.md` and `briefs/round-review-road.md` (at
`347353d`), each with the whole site in view and the references, neither
given a builder's claim. Models confirmed from the session log: both
`claude-gpt-6.1-sol` (stills half 171 messages, about 182k tokens, 70
images; road half 149 messages, about 181k tokens, 60 images and eight
text files). Condensed; the reviewers' wording is kept where quoted.

## Scores

| Axis | Raw | Capped | Cap |
|---|---|---|---|
| 1 Impact | 10 | 6 | H2 |
| 2 UI flow | 10 | 10 | none |
| 3 UI uniqueness | 8 | 7 | H5 |
| 4 Interaction | 9 | 9 | none |
| 5 Projects | 10 | 10 | none |
| 6 Aesthetics | 7 | 6 | H2 |
| 7 Consistency | 8 | 6 | H2, H5 |

Minimum capped axis: **6**. Two caps trip, **H2 and H5**; H1, H3 (1.46
dark, 1.19 light), H4, H6, H7, H8, H9, H10 pass. Against round 7 after
caps: axis 2 rose from 9 to 10; axes 1, 3, 6 and 7 fell (9 to 6, 9 to 7,
8 to 6, 9 to 6); 4 and 5 held. Raw: axis 1 rose to 10 (the idle pair),
axis 2 to 10; axis 3 fell to 8, axis 6 to 7, axis 7 to 8.

## The two caps

**H2**, "a floor or backdrop edge ending inside the frame":
"E9-summary-first-V21-dark and V32-dark, upper-right scene illustration:
the green backdrop and floor/shadow end at a hard rectangular right
boundary within the viewport. V16 carries that region to the viewport
edge." Caps axes 1, 6, 7 at 6.

**H5**, "it fails axis 3's crop test": "The isolated, almost straight
pair of rules at x1520,y0 on T17-E6 and both T17-E9-first sheets does not
disclose record grooves. Beside contra-c's isolated diagonal device
edges, it is not securely attributable." Also `T17-E9-scrolled`. Caps
axis 3 at 7 and axis 7 at 6.

## What holds each axis where it is

**Axis 6, raw 7.** Not met: "an ink treatment a viewer would place with
Chinese ink painting": "E3/E5c show broad flat cutouts, uniformly
wavering edges and airbrushed internal bands, especially under the table.
These read more as a distorted cel illustration than brush-loaded ink";
asked: "replace uniform edge wobble/soft bands with materially convincing
brush edges and ink-value transitions". "Every required capture stands as
a still": "E9's ultrawide rectangular scene boundary and E3-light's
washed-out furniture". "No finish defect": "E3-light, table legs blend
into their broad shadow mass; E5c-light, kettle spout has conspicuous
serrated steps."

**Axis 3, raw 8.** The crop test fails on the bar's terminal tile (H5's
finding); everything else of the 9 is met.

**Axis 7, raw 8.** "E9 passes axis 3's crop test" not met, for the same
tile.

**Axis 1, raw 10.** The idle pair carries the 10: "record center
lettering visibly rotates and tea steam changes without input". Weakest
point: "the large navigation band competes more than Robin's minimal
chrome".

**Axis 2, 10.** "L1-07/E10 retains its front sleeve and disc": the
remembered record 叁 and the timing (2,879 ms, no input).

**Axis 4, 9.** For the 10: "The contact sequence E3→E8-mid→E8-contact
draws a rectangular card vertically from beneath the navigation. Its
travel could serve an ordinary dropdown"; transitions into ABOUT and
PROJECTS are not supplied in order.

**Axis 5, 10.** Both captured pages hold a composition of their own.

Also named, no anchor failed on them: in E5b "CRATE · OPEN lingers while
the header already says DECK"; on scrolled project pages "the section
heading is largely behind the fixed navigation".

## Orchestrator's audit (frames opened by me)

- **H2 holds and is this turn's regression.** `E9-summary-first-V21-dark`:
  the plate is a rectangle from about 44% to 78% of the width with hard
  edges on both sides and the foot. Amendment 10 §3(b) moved the plate
  beside the text and enlarged it; at V16 it runs off the right edge, at
  V21 and V32 it does not. Round 7's plate was a band across the page.
- **H5 holds and is this turn's regression.** `T17-E9-summary-first`,
  tile x 1520, y 0: two nearly straight slanted lines on bare ground and
  nothing else. Amendment 10 §4's "one gap" left the index band empty
  outside the deck shots and pushed the rim to the far right; on a DOM
  sheet the bar's brushed foot does not show, so the tile has no other
  mark. In round 7 the rim stood beside `DAY` and that tile was empty.
- **Axis 6's ink finding holds, in its sixth wording, and has swung to
  the other side** (halftone, comb, vector, toon, woodcut, now "airbrushed
  internal bands" and "distorted cel"). `E5c-deck-V16-light`: the
  plinth's side runs from near white to green in one smooth ramp, and
  the kettle's edge is stepped. The scene engineer said in advance that
  four of the six numbers bounding the wash against airbrush failed.
  Five design rulings in a row were written without a render and scored
  only by a full round; that way of working is what has stopped
  improving, more than any one ruling.
- **The bar is still not read as a record.** The reviewer calls it
  "navigation arcs, active stylus"; my read and the engineer's is
  diagonal stripes.
- The scores are not relabelled. Round 7's capped scores (9, 9, 9, 9, 10,
  8, 9) stand as the best so far; its picture is at `20d49a0`.

## Next (the approach changes)

1. The two caps first, both small: the summary's plate without an edge
   inside the frame at V21 and V32; the bar's rim back beside its last
   word.
2. Ink by bake-off and probe, not by ruling and round: several distinct
   treatments built side by side on the scene harness, read cold by a
   fresh reviewer from crops, the winner rolled out. The furniture
   bake-off of amendment 02 is the precedent, and it worked.
3. The bar, for the owner: a third attempt that may show part of the
   record itself.
4. Smaller: the stepped kettle edge; the legs against the shadow by day;
   the section heading under the fixed bar; the cue in E5b.
