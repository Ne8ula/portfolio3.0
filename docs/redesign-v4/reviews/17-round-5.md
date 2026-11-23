# Review 17 — Round 5 (2026-11-22)

Rubric revision 2.3. Captures `captures/round-5/` (commit `ec99589`, 186
items, none absent, none missing, no console error, exit 0). Split by axis
between two fresh `portfolio-reviewer` agents on
`briefs/round-review-stills.md` and `briefs/round-review-road.md` (at
`521b054`), each with the whole site in view and the references, neither
given a builder's claim. Models confirmed from the session log: both
`claude-gpt-6.1-sol` (stills half 146 messages, about 159k tokens, 61
images; road half 143 messages, about 173k tokens, 56 images and eight
text files). Condensed; the reviewers' wording is kept where quoted.

## Scores

| Axis | Raw | Capped | Cap |
|---|---|---|---|
| 1 Impact | 8 | 8 | none |
| 2 UI flow | 9 | 9 | none |
| 3 UI uniqueness | 9 | 9 | none |
| 4 Interaction | 9 | 9 | none |
| 5 Projects | 10 | 10 | none |
| 6 Aesthetics | 8 | 8 | none |
| 7 Consistency | 8 | 8 | none |

Minimum capped axis: **8**. No cap trips: H1 to H10 all pass (H3 at 1.20
dark, 0.98 light; H6 passes with the owner's own `chineseName`). Against
round 4 after caps: axes 2, 5 and 6 rose; axis 7 fell from 10 to 8; 1, 3
and 4 held.

## What holds each axis where it is

**Axis 1, 8.** Not met: "One subject on an uncluttered field". "E3 V16
dark/light, upper band, repeats numerous miniature turntables above the
actual turntable"; beside robin-a and hirotos-a "navigation has
substantially more competing pictorial weight". Every other clause of the
9 is met, the 320 px read and V21, V32 included. Asked for: "quieter, less
pictorial global navigation, leaving the real player as the sole
instrument-shaped focus."

**Axis 2, 9.** Every clause of the 9 met, "Current place is always shown"
now among them. For the 10: first paint to ready is "not established"
(E2 shows two seconds after readiness, not the total); "E10's
camera/weather composition differs from E3". Also named: E1's band reads
`SUMMARY`, E2's `DESK`.

**Axis 3, 9.** Crop test: every furniture tile on seven sheets passes.
For the 10, "the idiom reaches states usually left default": loading and
the unavailable question belong; "EX-focus-band/project-link/summary-row
retain ordinary rectangular outlines, and no visible scrollbar treatment
can be established."

**Axis 4, 9.** For the 10, "no step in E1–E10 falling back to a generic
page transition" is not met: "SEQ-open-notes-half and
back-notes-deck-half reveal a rectangular document panel
sliding/resizing across the scene. That operation could present any
document". Asked for: "a legible sleeve operation rather than an
expanding page rectangle."

**Axis 5, 10.** (a) to (e) met; "each captured project page has a
composed element particular to that project": Maka's circular scene with
its award, Tencent's three public sub-projects as three records; E7
compares six by title, role and one line on one screen. Weakest point:
Tencent's cover is type alone.

**Axis 6, 8.** Not met for the 9: (1) "an ink treatment a viewer would
place with Chinese ink painting": "E3 V16 light, desk supports, kettle and
floor, remain largely solid vector-like fills. The isolated bamboo gesture
and shadow skips do not make the overall material read as Chinese ink
painting"; the treatment was named "flat cel-ink with irregular contours".
(2) "Every required capture stands as a still": E2-arrive-1000, right
third, "large disconnected cream square flecks and long hanging strokes".
(3) "No finish defect": "E9 both themes places the role directly on the
irregular wall/floor boundary". Asked for: "a coherent wash/dry-brush
material treatment across the actual player, tea set, supports and
ground—not just ornamental brush strokes."

**Axis 7, 8.** Not met for the 9: "at V21 and V32 the chrome keeps its V16
margins": "E3/E5c V21 enlarge chrome and offsets with height: left
identity margin is approximately 64 original pixels rather than V16's 48,
and the upper band grows correspondingly."

Do not change (both reviewers): the player and crate silhouette, the
sleeve family, the record-derived controls, the Chinese track hierarchy,
jade's active role, the fallback's shared language, the three-input road,
hover outline, labelled returns, same-record restoration, band and needle
coupling, the question single, the approved answer strings, the six-column
comparison and the project-specific compositions.

## Orchestrator's audit (frames opened by me)

- **Axis 5's 10 holds on the two captured pages.** Opened
  `E6-songofmaka-scrolled`, `E6-tencentgames-scrolled`, `E7-projects`:
  the gatefold with the grand award, three records for three public
  sub-projects, six sleeves with title, role, date and one line. The 10
  rests on two of six pages, as the rubric's evidence set asks; the other
  four were opened by me last turn in the builder's own frames only.
- **Axis 7's fall is a reading, not a hallucination, and the fact under
  it is true.** The chrome's unit follows the viewport's height (u = 1.33
  px at 1440), so V21's margins are 64 px and its band 171 px;
  `robin-3440x1440` keeps small fixed corner chrome. Round 4's reviewer
  passed the same behaviour at 10. The clause is made true by its literal
  wording rather than argued.
- **Axis 6's fleck finding holds.** `E2-arrive-1000`: square cream debris
  over the kettle and the right leg, and steam strokes running out of the
  frame's top across the lantern's arm.
- **Axis 6's ink finding is the third wording of one complaint** (round 3
  "halftone", round 4 "comb" and "ribbons", round 5 "vector-like fills").
  Reducing the breaks did not buy the clause; the tight-player,
  washed-room split of amendment 04 §4 is what the reviewer rejects. The
  approach changes: see Next.
- **Axis 3's scrollbar remark misses a device that is in the frames.** The
  scroll Side and its Arm stand at the lower right of `EX-scroll-summary`,
  `EX-scroll-project`, `E6-…-scrolled` and E9. The reviewer reports reading
  downscaled images. Next round's brief says where the indicator is, as a
  fact about the files. The focus remark holds: a square jade outline.
- **Axis 4's finding holds.** `SEQ-open-notes-half`: the outline has grown
  to a panel with the page's text on it; nothing says sleeve.
- **Axis 1's finding holds and is new.** Four tonearms and a plinth in the
  band above the one real player; the place Player added this turn bought
  axis 2's clause and weighs on axis 1.
- **Seen by me, not named by either reviewer:** the steam crosses the red
  lantern in CRATE (dark); the note `THE DECK NEEDS WEBGL` sits on the
  plate's top edge in E9.

## Next

1. Ink as one material over the whole picture, the player and table
   included (axis 6): a design ruling replacing amendment 04 §4's split.
2. A band that does not compete with the player in MAIN (axis 1) while
   keeping place and the record idiom (axes 2, 3).
3. Chrome at V16 pixels on V21 (axis 7).
4. Arrive as one ink event without debris; E9's role clear of the plate's
   contour (axis 6).
5. For 10s: focus and scroll in the idiom (3); the notes opening as a
   sleeve (4); first paint's place label, the timed readiness, the exact
   return (2).
