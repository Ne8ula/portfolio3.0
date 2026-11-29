# Redesign v4 — scores per round

Scored by a fresh `portfolio-reviewer` (GPT-6.1 Sol) each round against
`rubric.md` (frozen at `6ba81f1`). Finish line: every capped axis at 9 or
above. Model confirmed each round from the session's subagent record and the
gateway route log, not from the reviewer's own statement.

| Round | Captures | 1 Impact | 2 UI flow | 3 UI uniq. | 4 Interaction | 5 Projects | 6 Aesthetics | 7 Consistency | Min | Caps tripped |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline (current site) | `captures/baseline/` | 6 (raw 7) | 7 | 5 | 7 | 6 | 6 | 6 | **5** | H2, H3, H5 |
| Stage 1 checkpoint (partial, no interaction) | `captures/stage1/` | 7 | 7 | 8 | — | 7 | 7 | 8 | n/a | H2 undetermined |
| Stage 1b checkpoint (partial, V1 frame + documents round 2) | `captures/stage1b/`, `captures/stage2/` | 7 | 7 | 8 | — | 8 | 6 | 8 | n/a | H2 undetermined |
| **Round 1** (first complete round) | `captures/round-1/` | 9 | 7 | 7 (raw 8) | 9 | 7 (raw 8) | 7 | 6 (raw 8) | **6** | H5 (crop test on the header) |
| **Round 2** | `captures/round-2/` | 6 (raw 9) | 9 | 7 (raw 8) | 9 | 7 (raw 9) | 6 (raw 8) | 6 (raw 8) | **6** | H2 (applied to the offline view), H5 (listing row interior) |
| **Round 3** (rubric 2.3; Needle Drop; two reviewers by axis) | `captures/round-3/` | 6 (raw 8) | 8 | 7 (raw 8) | 9 | 3 (raw 8) | 6 (raw 7) | 6 (raw 8) | **3** | H2 (band clips objects and chrome at V21 and V32; the plate's pool is cut), H5 (one crop: the way-back plinth's text end), H6 (熊浩辰 is not in the fact files) |
| **Round 4** (two reviewers by axis; `4585b04`) | `captures/round-4/` | 8 | 8 | 9 | 9 | 3 (raw 9) | 7 | 10 | **3** | H6 (熊浩辰 is not in the fact files); H2 and H5 now pass |
| **Round 5** (two reviewers by axis; `ec99589`) | `captures/round-5/` | 8 | 9 | 9 | 9 | 10 | 8 | 8 | **8** | none; H1 to H10 pass |
| **Round 6** (two reviewers by axis; `b059b4d`) | `captures/round-6/` | 8 | 9 | 9 | 9 | 9 | 8 | 10 | **8** | none; H1 to H10 pass |
| **Round 7** (two reviewers by axis; `20d49a0`) | `captures/round-7/` | 9 | 9 | 9 | 9 | 10 | 8 | 9 | **8** | none; H1 to H10 pass |
| **Round 8** (two reviewers by axis; `bceab72`) | `captures/round-8/` | 6 (raw 10) | 10 | 7 (raw 8) | 9 | 10 | 6 (raw 7) | 6 (raw 8) | **6** | H2 (the summary's plate ends inside the frame at V21 and V32), H5 (the bar's terminal tile on DOM sheets) |
| **Round 9** (two reviewers by axis; `3b29326`) | `captures/round-9/` | 6 (raw 8) | 10 | 7 (raw 8) | 9 | 10 | 6 (raw 7) | 6 (raw 8) | **6** | H2 (the bar's record emblem is cut by the frame's corner at V21 and V32), H5 (the bar's word tiles) |

## Baseline — 2026-11-18

Calibration only; several scores are provisional because the baseline set
lacks E10, a second project page, dark ultrawide E9 and the L2 lamp
measurement (H3 judged visually).

Orchestrator audit: opened `cockpit-rest-light-1920x1080.jpg` and
`boot-ready-light-1920x1080.jpg`. The reviewer's cited defects (lamp pool
left of the deck, PC as the dominant silhouette, role absent from the rest
frame, desk running out of the bottom of the frame) are visible in the first.

Reviewer's five most damaging defects:
1. The object-led world ends at the content boundary: project pages and the
   fallback are an ordinary cream article/list.
2. The main frame has no subject hierarchy: leaves, PC, records, lamp and
   drinks compete.
3. Ultrawide is a wider crop of an unfinished desk with no ground contact.
4. Light-theme interaction labels nearly disappear.
5. The project set is unfinished: two blank covers, a very long index, role
   and link below the first screen.

Worth keeping, per the reviewer: the crate → sleeve → disc → deck sequence,
the cover/title continuity into the project page, the moulded translucent
hardware character, and the semantic content structure.

## Stage 1 checkpoint — 2026-11-18

Partial scores from stills only; see `reviews/03-stage1-review.md`. The
reviewer chose the turned camera over the frontal one and asked for the
sheet/page join to be solved physically before any animation is built.
Orchestrator audit: opened c-home-1920x1080, a-yaw28-1920x1080,
a-alt-1920x1080, a-rest-crop100, b-covers, b-project-songofmaka,
b-listing and b-summary; the blank upper sheet, the streaked ground shadow
and the Tencent cover legibility are visible as described.

## Stage 1b checkpoint — 2026-11-18

See `reviews/04-stage1b-review.md`. V1 kept. Aesthetics fell to 6 on
closer inspection of hatching, grounding, the paper landing, dense display
paragraphs and the unfinished summary plate; projects rose to 8.
Orchestrator audit: opened v1-home-1920x1080, v2-home-1920x1080,
v1-home-3840x1080, the six-project contact sheet, the cover specimen and
the Tencent full page. The small desk under a dominant banner, the blank
stretch before the role and the empty right half are visible as described.

## Round 1 — 2026-11-19

See `reviews/05-round-1.md`. Impact and interaction at 9. H5 trips on the
generic header crop and caps axes 3, 5 and 7. Next: redesign the bail and
tabs, fix the contact slip, the paper bend, the project arrival and
interiors, and open the crate fan.

## Round 2 — 2026-11-19

See `reviews/06-round-2.md`. Raw scores 9, 9, 8, 9, 9, 8, 8; flow and
interaction at the finish line. Two caps hold the minimum at 6. Audit: the
H2 finding rests on a statement that the offline view at 3840 shows no desk,
but the capture shows the desk plate; recorded as given, not relabelled.
Next: make the desk the subject of the offline view, give listing rows and
form cells an owned interior grammar, and fix the project first screens.

## Round 3 — 2026-11-22

See `reviews/15-round-3.md`. The first scored round under rubric 2.3 and
the Needle Drop direction; rounds 1 and 2 were scored under rubric
revision 1 on the earlier FEED TABLE site and are not comparable. Raw 8,
8, 8, 9, 8, 7, 8. Three caps trip: H2, H5 and H6. H6 is the owner's
Chinese name, 熊浩辰, shown on the site but absent from
`lib/portfolio/profile.ts`; only the owner can add it, and until he does
axis 5 is held at 3. Without H6 the minimum is 6. Audit: opened the
frames behind each tripped cap (E5c V32, E9 V32, the E9 crop sheet, the
input log); all hold; nothing relabelled. Next: nothing under the top
band at ultrawide and the plate's pool whole; a label language for the
text ends of plinths and for list rows; the crate's hover and click
agreeing; next and previous in view on a project page with its facts
upright; brush and wash in the rendering; a quiet field round the
player.

## Round 4 — 2026-11-22

Review: `reviews/16-round-4.md`. Both reviewers `claude-gpt-6.1-sol`
(session log). Raw 8, 8, 9, 9, 9, 7, 10. One cap trips, H6, the owner's
Chinese name absent from `lib/portfolio/profile.ts`; only he can add it.
Without H6 the minimum is 7. Improved on round 3 after caps: axes 1, 3, 6
and 7; raw: 3, 5 and 7. Audit: opened the frames behind H2's pass (E9
V32, E5c V21), axis 6's three finish defects and axis 2's place marks;
all hold; the 10 on axis 7 is one reviewer on one run and is to be
tested again. Not in these frames: the notes landing and amendment 05.
Next: ink edges that are not a comb, a quieter field round the player,
the place and the next action shown in the band and the crate, the E9
name without smudges, a composed element particular to each project.

## Round 5 — 2026-11-22

Review: `reviews/17-round-5.md`. Both reviewers `claude-gpt-6.1-sol`
(session log). Raw and capped 8, 9, 9, 9, 10, 8, 8; no cap trips. Against
round 4 after caps: axes 2, 5 and 6 rose, axis 7 fell from 10 to 8 (the
chrome scales with the viewport's height at V21; round 4's reviewer passed
the same behaviour), 1, 3 and 4 held. Audit: opened the frames behind the
10 on axis 5, the V21 margins, the Arrive flecks, the notes opening, the
focus frames; all hold except the scrollbar remark, which misses the
scroll Side that is in the frames. Next: ink as one material over the
whole picture, a band that does not compete with the player, V16 chrome
pixels at V21, Arrive without debris, E9's role clear of the plate.

## Round 6 — 2026-11-23

Review: `reviews/18-round-6.md`. Both reviewers `claude-gpt-6.1-sol`
(session log). Raw and capped 8, 9, 9, 9, 9, 8, 10; no cap trips. Against
round 5: axis 7 rose from 8 to 10 (chrome in V16 pixels at V21, focus
rings, the scroll Side found); axis 5 fell from 10 to 9 on an unchanged
frame (Tencent's three records read as a reusable list by this reviewer);
the rest held. Axes 1 and 6 remain at 8: the band still competes with the
player, and the ink reads as "polygonal toon shading with loose contour
duplication". Audit: opened E3 light at 100%, E2-0000, E9 V21, E5c dark,
the Tencent page; all findings hold; none relabelled. The approach changes
for both axes: masses painted as strokes, and MAIN's chrome restructured.

## Round 7 — 2026-11-23

Review: `reviews/19-round-7.md`. Both reviewers `claude-gpt-6.1-sol`
(session log). Raw and capped 9, 9, 9, 9, 10, 8, 9; no cap trips. Six
axes are at 9 or above; axis 6 alone is under, at 8 for the third round.
Against round 6: axis 1 rose from 8 to 9 (the new top bar no longer
competes with the player), axis 5 from 9 to 10 (Tencent's element); axis
7 fell from 10 to 9 (the bar's bare focus circle). Axis 6: the ink reads
as "gouged woodcut shapes, not ink washes or controlled brush pressure";
the contact slip runs off the frame; E9's first screen is loose. Audit:
opened E3 both themes, E8-contact, E9 first, EX-focus-band; all hold. The
bar's arcs read as slashes right of ABOUT, so the owner's "unique view of
a top menu" is not secured by axis 1's 9. Recorded assumption: from round
8 a wash may grade between token hexes inside a stroke (the owner's own
words are "more ink like, sort of like chinese traditional painting";
"flat ink" was the option he chose against glass).

## Round 8 — 2026-11-23

Review: `reviews/20-round-8.md`. Both reviewers `claude-gpt-6.1-sol`
(session log). Raw 10, 10, 8, 9, 10, 7, 8; capped 6, 10, 7, 9, 10, 6, 6.
Two caps trip, both regressions of this turn: H2 (the summary's enlarged
plate ends in a hard rectangle inside the frame at V21 and V32) and H5
(the bar's rim, moved to the far right, is two bare lines in its own crop
tile on DOM sheets). Axis 2 rose to 10 (the remembered record); axis 1 is
10 raw (the idle pair). Axis 6 fell to 7 raw: the graded wash reads as
"airbrushed internal bands" and "distorted cel", the sixth wording, now
from the other side. Audit: opened E9 at V21, the E9 crop sheet, E5c
light; all hold; nothing relabelled. Round 7 (9, 9, 9, 9, 10, 8, 9) is the
best capped result so far. The approach changes: the two caps fixed at
once; the ink decided by a side-by-side bake-off read cold from crops, not
by another ruling scored by a full round.

## Round 9 — 2026-11-23

Review: `reviews/24-round-9.md`. Both reviewers `claude-gpt-6.1-sol`
(session log). Raw 8, 10, 8, 9, 10, 7, 8; capped 6, 10, 7, 9, 10, 6, 6: the
same capped scores as round 8, so no axis improved (the first such round).
Both caps are the third bar's (amendment 11 section 3): H2 by a literal
reading (its record emblem is cut by the page's corner), H5 by a stricter
reading of the bar's word tiles than rounds 7 and 8 gave. Round 8's two
regressions are cured. The picture is unchanged (the ink bake-off's two
probes were empty, reviews 21 and 23; the bar lost its own probe, review
22): both decisions are with the owner. Audit: opened E3 at V21 and the E3
crop sheet; both caps hold as readings; nothing relabelled. Round 7 (9, 9,
9, 9, 10, 8, 9) remains the best capped result. Next: the bar back to
round 7's rings, keeping what was gained since; the ink as it is until he
decides.

## Rubric revision 3 (from round 11; not comparable with the table above)

Revision 3 of `rubric.md` (e219222; owner direction 07) has eleven hard
caps (H11 "Too busy" is new), E11 as four frames of the gourd and its
figure, and E13. Reviewers are also given the owner's quoted words in
`owner-direction-08.md` as owner's sources later than the rubric's.

| Round | Captures | 1 Impact | 2 UI flow | 3 UI uniq. | 4 Interaction | 5 Projects | 6 Aesthetics | 7 Consistency | Min | Caps tripped |
|---|---|---|---|---|---|---|---|---|---|---|
| **Round 11** (two reviewers by axis; `20d0682`) | `captures/round-11/` | 7 (raw 8) | 9 | 8 | 9 | 10 | 7 | 8 | **7** | H11 (a wavering edge on the recruiter page's picture) |
| **Round 12** (two reviewers by axis; `452f421`) | `captures/round-12/` | 7 (raw 8) | 10 | 9 | 9 | 9 | 7 | 10 | **7** | H11 (a second tonearm in the chrome: THE WORK's emblem) |
| **Round 13** (two reviewers by axis; `e72556a`) | `captures/round-13/` | 6 (raw 8) | 10 | 9 | 8 | 9 | 6 (raw 7) | 6 (raw 8) | **6** | H2 (the recruiter page's picture ends in a visible edge at V21 and V32); H11 now passes |

## Round 11 — 2026-11-23

Review: `reviews/25-round-11.md`. Both reviewers `claude-gpt-6.1-sol`
(session log). Raw 8, 9, 8, 9, 10, 7, 8; capped 7, 9, 8, 9, 10, 7, 8. The
first round of direction 04 with amendment 01 (the owner's checkpoint
answer). One cap: H11, on the brushed left edge of the summary plate, a
leftover of round 8. Ten caps pass, H2 and H3 among them; the pool was
taken as the owner's. Below 9: impact (the bamboo reads as a repeated
pattern, busier than owner-6), UI uniqueness and consistency (that one
edge), aesthetics (content colliding with the bar on scrolled pages; the
bamboo neither spare nor a screen; the lantern and the record flat beside
owner-8 and owner-1; dark detail lost on the sleeve and the supports).
Audit: H11 and the bar collision upheld on the frames; the road
reviewer's one anchor-breaking defect ("wrong platter after return") is
refuted by a 5x crop of E10, whose label reads Tencent Games; its 9 is
kept as given. Next: a design ruling, both engineers, round 12.

## Round 12 — 2026-11-24

Review: `reviews/26-round-12.md`. Both reviewers `claude-gpt-6.1-sol`
(session log). Raw 8, 10, 9, 9, 9, 7, 10; capped 7, 10, 9, 9, 9, 7, 10. The
first round of the owner's directions 09 to 12 (the sleeve opened like a
book as the project view, the tea view, the contact cartridge, the panda,
jade, water). Against round 11: UI flow, UI uniqueness and consistency
improved; projects fell from 10 to 9 (Song of Maka's sleeve interior has
nothing of its own); impact and aesthetics unchanged at 7. One cap: H11,
on a second tonearm in the chrome (the emblem of THE WORK). Under 9:
impact (E3's field busier than owner-6: branches, orange lights,
reflection marks) and aesthetics (jade still opaque beside the owner's
photograph; the tea view's oversized rim and small text; the fallback's
text flush against its panels; the figure's flat fragments). Audit: H11
upheld as a literal reading; the reviewer's "interrupted answers" is a
capture taken during the answer's write-in, kept as unverified; the
flush text, the jade and Song's interior upheld on the frames. Next:
direct fixes, a design ruling for the jade, the tea view, the figure and
E3's field, then round 13.

## Round 13 — 2026-11-24

Review: `reviews/27-round-13.md`. Both reviewers `claude-gpt-6.1-sol`
(session log). Raw 8, 10, 9, 8, 9, 7, 8; capped 6, 10, 9, 8, 9, 6, 6. No axis
improved on round 12 and four fell: the first such round under rubric 3
(count 1 of 6). H11 is cleared; H2 trips on the summary plate, whose
water is now lighter than the page so its lower edge shows at V21 and
V32 (a side effect of the scene's mirrored wall). Interaction fell to 8
on the mist read as "an essentially opaque green masking panel": the
frame is identical to round 12's, which passed it; consistency fell
from 10 to 8 on the recruiter page's cream panels, which round 12's
reviewer accepted: two differences between reviewers, recorded as
given. The jade is marked opaque for the fourth build. Change of
approach: a cap gate before every scored capture; the jade by bake-off;
the light theme tuned now; shader headroom first.

## Round 14 — 2026-11-26

Frozen product `18c5e7e`. Raw **8, 8, 9, 9, 9, 7, 8**. After caps **6, 8, 9, 9, 9, 6, 6**. H2 applies to the SKILLS label under the first chip on the recruiter's name plate, visible in the V21 original. All 18 exterior seams passed. Every other hard cap passed. Interaction improved from 8 to 9, resetting the no-improvement count to zero. Two separately verified read-only GPT-6.1 Sol processes scored the frozen local evidence. [Full review, audit and reruns](reviews/29-round-14.md)

Round 14's later L3 audit retains the reviewers' original scores above. The literal H6 ceiling would give axis 5 a 3. See the clarification in the Round 14 record.

## Round 15 — 2026-11-26

Frozen product `d0b3e27`. Raw **8, 10, 9, 9, 9, 8, 9**. Capped **8, 10, 9, 9, 3, 8, 9**. H2 cleared. The formal road review applies the literal H6 comparison to `main`, which still contains the two owner-authorized historical profile changes. The separate equality checks against the supplied canonical records pass. Two formal GPT-6.1 Sol sessions scored the actual evidence. The first provisional road response exceeded the image budget and its scores were excluded. Improvement resets the no-improvement count to zero. [Scores, findings and exact evidence](reviews/30-round-15.md)

## Round 16 — 2026-11-26

Frozen product `00a4371`, review HEAD `adb0bdf`. Raw scores in axis order were **8, 8, unscored, 8, 9, 7, unscored**. H6 passed under owner direction 24. H5 remains unresolved because the stills reviewer reached its 85-image allowance. The final capped project-presentation score and overall minimum are open. The selected material edit targets the lower bulb of the gourd. [Two reviewer reports, exact frame and CONTACT replay](reviews/31-round-16.md)

## Round 17 — 2026-11-29

Frozen product `a806244`, capture harness and review HEAD `6d87ef2`. Raw **8, 10, 9, 9, 10, 7, 8**. Capped the same: all eleven hard caps passed. Overall **7**, set by Overall aesthetics. First round on the R39 to R43 build and the first since Round 15 with every axis scored; axes 3 and 7 and H5, open in Round 16, are settled. Four GPT-6.1 Sol sessions scored the evidence; a fifth was cut off before replying and is excluded. Kept fails: field energy at all three widths, the TEA return word in the light theme, and four items lost to two capture stalls (two recovered in supplemental folders). Axis 2 rose from 8 to 10 and axis 4 from 8 to 9, which resets the no-improvement count to zero. [Scores, audit and evidence](reviews/32-round-17.md)
