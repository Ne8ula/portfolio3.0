# Review 16 — Round 4 (2026-11-22)

Rubric revision 2.3. Captures `captures/round-4/` (commit `4585b04`, 174
items, none absent, none missing, exit 0). Split by axis between two fresh
`portfolio-reviewer` agents on `briefs/round-review-stills.md` and
`briefs/round-review-road.md` (at `a2c07b1`), each with the whole site in
view and the references, neither given a builder's claim. Models confirmed
from the session log: both `claude-gpt-6.1-sol` (stills half 149 messages,
about 154k tokens, 56 images; road half 147 messages, about 173k tokens,
56 images and eight text files). A first launch of both died on the
weekly limit before reading anything; these are the second launch, after
the reset. Condensed; the reviewers' wording is kept where quoted.

Not in this round's frames: the notes landing (`f771305`), amendment 05
and everything after `4585b04`.

## Scores

| Axis | Raw | Capped | Cap |
|---|---|---|---|
| 1 Impact | 8 | 8 | none |
| 2 UI flow | 8 | 8 | none |
| 3 UI uniqueness | 9 | 9 | none |
| 4 Interaction | 9 | 9 | none |
| 5 Projects | 9 | 3 | H6 |
| 6 Aesthetics | 7 | 7 | none |
| 7 Consistency | 10 | 10 | none |

Minimum capped axis: **3** (H6). Without H6 the minimum is 7. Caps: H1
pass, H2 pass, H3 pass (1.26 dark, 0.98 light), H4 pass, H5 pass, **H6
fail**, H7 pass, H8 pass, H9 pass, H10 pass. Against round 3: axis 1 from
6 to 8 capped (raw 8 both rounds), 3 from 7 to 9, 6 from 6 to 7, 7 from 6
to 10; raw 3 from 8 to 9, raw 5 from 8 to 9, raw 7 from 8 to 10; raw 1, 2,
4 and 6 unchanged.

## The one cap

**H6**, as in round 3: 熊浩辰 is shown as the owner's name (E1, E3,
E8-about) and is in neither fact file. "Its placement makes it a profile
claim, not unclaimable in-world decoration." Everything else checked
matches: L3 empty; every sentence of the three answers reproduces
`profile.summary`, `songofmaka.role` and `contributions[0–7]`, and
`profile.about[1]`, in order.

## Axis by axis, what holds each under 9 or 10

**1 Impact, raw 8.** Every clause of 9 met except "One subject on an
uncluttered field": "large bamboo silhouettes, their screened shadows,
lantern, upright model disc and repeated header discs compete around it";
beside robin-a "less separation between subject and surrounding
information". "Holds at V21 and V32" is now met.

**2 UI flow, raw 8.** Not met: "Current place is always shown". E1's
band selects ABOUT; E3 selects PROJECTS "although this is the desk, not
the list"; E5a and E5c keep the same active destination "without
explicitly identifying CRATE versus DECK". Also the lower anchor's "no
signal of the next action": in the crate the lifted sleeve and its proof
show "no choose/open instruction or Enter legend". All other clauses of 9
met (cue, hover, three inputs, labelled returns, direct routes, E10).

**3 UI uniqueness, raw 9.** Every furniture crop on the six sheets
opened passes; H8 passes ("an ink-rendered Chongqing record desk whose
navigation and documents use records, needles and liner-note indexing").
Holding 10: "the idiom reaches states usually left default": "standalone
focus and scrollbar evidence is not available".

**4 Interaction, raw 9.** Holding 10: the notes landing, where the end
"replaces the scene with a document layout" (the build after this
capture answers it; not yet scored).

**5 Projects, raw 9.** (a) to (e) all met, (e) on both first screens.
Holding 10: "each captured project page has a composed element
particular to that project": "Both E6 scrolled screens use the same
enlarged cover/first-outcome arrangement … Swapping artwork and outcome
text is not enough"; Tencent's three public sub-projects get no
composition of their own.

**6 Aesthetics, raw 7.** Met: palette, one light direction, two type
scales. Not met: "Every required capture stands as a still"; "an ink
treatment a viewer would place with Chinese ink painting" ("E3 light
ground shadow and background shadow read as repeated hatch strokes,
while steam reads as hard ribbons"); "Subject in deliberate empty field"
at V16; "No finish defect at 100%" (E3 light lower right, "mechanically
parallel scratch fringes"; E9, "soft circular smudges" on the large
Chinese name; E3 dark, sleeve and desk supports "lose tonal separation").

**7 Consistency, raw 10.** Three places searched for a break and found
holding: READY on the loading deck (E1), the renderer-unavailable label
(E9), the smallest `RECORDS` label and disabled numerals (E3).

## Ranked defects, the two lists merged

1. H6: 熊浩辰 is not in the fact files (axis 5 held at 3). Owner only.
2. Axis 6: the dry breaks are a comb ("repeated scratch fringes"); wanted,
   "varied, directionally coherent dry/wet ink edges".
3. Axes 1 and 6: the bamboo masses and the shadow band crowd the player;
   wanted, a "substantially quieter field around the platter/record
   silhouette".
4. Axis 2: the band's present mark names a destination, not the place
   (ABOUT on the summary, PROJECTS on the desk; crate and deck alike);
   wanted, the actual state shown, with the next action.
5. Axis 2: the crate does not say how to choose.
6. Axis 6: soft smudges on 熊浩辰 on E9; dark sleeve and supports merge;
   the steam is "broad angular white ribbons".
7. Axis 5 (for 10): a composed element particular to each project.
8. Axis 4 (for 10): the notes landing (built after this capture).
9. Axis 3 (for 10): focus and scrollbar states in evidence.

Keep, by both: the platter and sleeve silhouette; the groove-and-needle
controls; Chinese track indexing; working jade; matched theme geometry;
the fallback's full system; the three-input road; labelled nested
returns; hover outlines; the question single; the title and author loop;
the six-cover comparison; the neighbours on the first screen; complete
first-screen metadata.

## Orchestrator's audit against the captures

The round jumped (three caps cleared, a 10 on axis 7), so the passes were
checked as hard as the fails.

- H2 pass: opened `E9-summary-first-V32-dark.png` and
  `E5c-deck-V21-dark.png`. The plate's pool is a whole ellipse and ends
  inside the plate; the single and the `RECORDS` caption stand whole
  under the band; supports and their shadows show. Round 3's two findings
  are gone. Holds. Not opened by me: E5c at V32 dark, E3 at V21.
- H5 pass and axis 3 at 9: not re-derived crop by crop; the reviewer
  lists positions on six sheets. One caution kept: amendment 04 §1 test 1
  in its first wording still fails by script on captions (56 of 887,
  111 of 905); the reviewer, cropping on the T17 grid, found no failing
  tile. Both are true; the rubric scores the reviewer's crops.
- Axis 7 at 10: the three searched places are real frames and I have no
  capture that contradicts them. The same reviewer put the E9 smudges and
  the comb fringes on axis 6, by rule 5 (one observation, one axis). A 10
  from one reviewer on one run is fragile: treat it as 9 or better, and
  expect it to be tested again next round.
- Axis 6's three finish defects: opened `E3-main-V16-light` (the comb
  under the table and crate, lower right: holds), `E9-summary-first-V16-
  dark` (soft dark blots on 熊, 浩 and 辰: holds, and blur is forbidden
  by `DESIGN.md`), `E3-main-V16-dark` (sleeve front and table legs close
  in value: holds).
- Axis 2: `E3` shows the Arm on 唱片 PROJECTS at the desk; `E9` shows it
  on ABOUT on the summary; `E5a-crate-V16-dark` shows a lifted sleeve, a
  proof and no word on how to choose. All three hold.
- H6: unchanged from review 15's audit. Only the owner can clear it.
- Not judged by either reviewer: motion live, phone frames, most light
  frames, focus and scrollbar states, the landing.
- Nothing is relabelled.

## What the round shows

Raw 8, 8, 9, 9, 9, 7, 10; capped the same but for axis 5. Four axes are
at 9 or above; flow and impact are one under; aesthetics is two under and
is now the long pole. The single cap left is the owner's to clear.
