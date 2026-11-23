# Review 19 — Round 7 (2026-11-23)

Rubric revision 2.3. Captures `captures/round-7/` (186 items, none absent,
none missing, no console error, exit 0). The run was taken at HEAD
`add2014`; the product code is that of `20d49a0` (the one commit between
them changed only the reviewer briefs), which is the commit the reviewers
were told; one of them noticed the difference and it is explained here.
Split by axis between two fresh `portfolio-reviewer` agents on
`briefs/round-review-stills.md` and `briefs/round-review-road.md` (at
`add2014`), each with the whole site in view and the references, neither
given a builder's claim. Models confirmed from the session log: both
`claude-gpt-6.1-sol` (stills half 161 messages, about 175k tokens, 63
images; road half 142 messages, about 172k tokens, 56 images and eight
text files). Condensed; the reviewers' wording is kept where quoted.

## Scores

| Axis | Raw | Capped | Cap |
|---|---|---|---|
| 1 Impact | 9 | 9 | none |
| 2 UI flow | 9 | 9 | none |
| 3 UI uniqueness | 9 | 9 | none |
| 4 Interaction | 9 | 9 | none |
| 5 Projects | 10 | 10 | none |
| 6 Aesthetics | 8 | 8 | none |
| 7 Consistency | 9 | 9 | none |

Minimum capped axis: **8**, on axis 6 alone. No cap trips: H1 to H10 all
pass (H3 at 1.00 dark, 1.06 light). Against round 6: axis 1 rose from 8
to 9, axis 5 from 9 to 10; axis 7 fell from 10 to 9; the rest held.

## What holds each axis where it is

**Axis 6, 8** (the only axis under 9). Not met for the 9: (1) "an ink
treatment a viewer would place with Chinese ink painting": named
"hard-edged, dry-cut cel/ink illustration"; "E3 light, table legs and
ground shadows read as gouged woodcut shapes, not ink washes or
controlled brush pressure"; asked: "replace uniformly gouged, polygonal
shading with controlled ink-wash masses and intentional brush endings",
"fluid tonal masses and pressure-sensitive brush endings". (2) "Every
required capture stands as a still": "E8-contact, bottom panel exits the
viewport; E9 first V16 has a diminished scene and an unusually loose
relationship between identity, illustration and paragraph." (3) "No
finish defect at 100%": "E3 sleeve edges and table-front contours show
serrated/doubled strokes; dark supports lose separation."

**Axis 1, 9.** Every clause of the 9 met, the field included: the bar no
longer competes. For the 10: "the frame is alive before any input in a
way that is the idea itself" is "not established for idle E3".

**Axis 3, 9.** Crop test: every furniture tile on seven sheets passes,
the bar's header-only tiles too ("curved groove divisions, cartridge
marker, jade/bone palette and lettering"). For the 10: "EX-focus-band,
upper-left PROJECTS boundary ... has a bare single-circle focus marker:
weaker attribution than the grooved controls elsewhere."

**Axis 7, 9.** The 9's clauses met, V21 and V32 included. For the 10:
"keyboard focus does not fully hold (EX-focus-band's bare ring versus
EX-focus-project-link's grooved record)."

**Axis 2, 9.** For the 10: timing met (3,433 ms, no input); next project
met; "E10 restores the exact prior state (same record selected)" is "not
established": the road starts and ends on the default sleeve, which
"does not distinguish remembered selection from default selection."

**Axis 4, 9.** Notes and first paint pass. For the 10: "E3→E8-contact
... retains the scene behind a conventional overlaid contact panel. No
intermediate contact frame establishes a physical transformation."

**Axis 5, 10.** Tencent's "NDA container with three numbered discs and
the public contributions" is accepted as particular to the project.
Weakest point: Tencent's type-only cover.

Do not change (both reviewers): the platter and sleeve pairing, readable
identity, jade's selection and hierarchy work, sleeve-to-page continuity,
the record-based DOM controls, the shared light and dark system, the
three-input road, labelled returns and direct shortcuts, the playable
question single and its unavailable state, the persistent title handoff,
the six-project comparison, neighbouring-project controls, the
project-specific compositions.

## Orchestrator's audit (frames opened by me)

- **Axis 1's 9 is the bar's doing, and the bar is not yet what the owner
  asked for.** Opened E3 in both themes: the strip is quiet and the
  player is the one instrument in the frame. But from `ABOUT` rightward
  the rings are nearly straight and read as slashes between words; only
  the far left shows a curve. The reviewer attributes the crops to the
  site ("curved groove divisions, cartridge marker") and did not name a
  record. The owner's "unique view of a top menu" is not secured by this
  score.
- **Axis 6's ink finding is the fifth wording of one fault** (halftone,
  comb, vector, toon, "gouged woodcut shapes"), and this time it names
  what is missing in the positive: "ink washes", "fluid tonal masses",
  "pressure-sensitive brush endings". Amendment 08 said in advance that
  flat steps cannot give wet gradation and called "no gradient" the
  owner's rule. On re-reading the owner's own words that attribution is
  wrong: see "The rule about flat" below.
- **The three finish findings hold.** `E8-contact`: the cream slip runs
  off the foot of the frame. `E9-summary-first` (both themes): a small
  plate between the name and the paragraph. `EX-focus-band`: a bare jade
  circle at the band's post.
- **Axis 7's fall from 10 to 9 is the bar's focus mark**, a new device
  this round; not reviewer variance.
- **Axis 5's 10 and axis 2's "not established" both hold**: the capture's
  road uses record 壹, which is also the default front sleeve.

## The rule about flat (recorded assumption, the owner may overrule)

`owner-direction-final.md` says "Flat ink objects, with glass and glow in
a few lit parts only", and amendments 07 and 08 treated "no gradient" as
his rule. His own words (`owner-direction-02.md`) are two: asked how much
of the look stays, "I like the shader though, make it more ink like, sort
of like chinese traditional painting"; asked to choose between objects in
flat ink, a glass record player or all photographic glass, "A is the
closest, I want to see the visual evidence before I do a final approval
though." "Flat ink" was the name of the option he chose against glass.
It is not a ban on tone moving inside a wash; the ban on gradients comes
from DESIGN.md §2 and §3, written by agents for the earlier print site.
Where the list and his words differ, his words win, and Chinese
traditional painting is built on graded ink. So from round 8 a wash may
grade between token hexes inside a stroke. Everything else of the palette
rule stands: token hues only, no blur or opacity over lettering, one hex
under every word. The flat picture is kept at `20d49a0` to return to.

## Next

1. Axis 6: washes that grade, brush endings by pressure instead of slit
   tails, clean intentional contours, dark supports that separate; the
   contact slip whole in the frame; E9's first screen composed.
2. The bar read as a record, for the owner; its focus mark in the groove
   vocabulary (axes 3 and 7).
3. For 10s: contact opened as a record operation (4); the road walked
   with a record that is not the default (2); idle life in E3 shown in
   order (1).
