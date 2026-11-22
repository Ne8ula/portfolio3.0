# Review 15 — Round 3, the first scored round on Needle Drop (2026-11-22)

Rubric revision 2.3. Captures `captures/round-3/` (commit `d8afa49`, 174
items, none absent; the E12 pair is from a second pass at the same commit,
see the note in its `INDEX.md`). The set is too large for one reviewer, so
it was split by axis between two fresh `portfolio-reviewer` agents, each
with the whole site in view and the references, neither given a builder's
claim. Models confirmed from the session log: both `claude-gpt-6.1-sol`
(stills half 137 messages, about 149k tokens, 56 images; road half 135
messages, about 170k tokens, 56 images and seven text files). Condensed;
the reviewers' wording is kept where quoted.

## Scores

| Axis | Raw | Capped | Cap |
|---|---|---|---|
| 1 Impact | 8 | 6 | H2 |
| 2 UI flow | 8 | 8 | none |
| 3 UI uniqueness | 8 | 7 | H5 |
| 4 Interaction | 9 | 9 | none |
| 5 Projects | 8 | 3 | H6 (H5 would hold it at 7) |
| 6 Aesthetics | 7 | 6 | H2 |
| 7 Consistency | 8 | 6 | H2, H5 |

Minimum capped axis: **3**. Caps: H1 pass, **H2 fail**, H3 pass (A:B 1.21
dark, 0.92 light), H4 pass, **H5 fail**, **H6 fail**, H7 pass, H8 pass,
H9 pass, H10 pass.

## The three caps that tripped

- **H2, "a clipped object or chrome" and "a floor or backdrop edge ending
  inside the frame".** At V21 and V32 the opaque top band cuts what lies
  under it: the `RECORDS` caption in E3 V21, the jade single in E5c V21
  and V32. On E9 at V21 and V32 the floor's oval pool "ends in a straight
  horizontal image cutoff" at the plate band's lower edge. Desk, sides,
  supports and ground contact pass.
- **H5, "it fails axis 3's crop test".** One crop: `T17-E9-summary-first`
  at (800, 0), the text-only end of the way-back plinth. Every other
  furniture crop on both E9 sheets passes; palette, type roles and label
  style are present.
- **H6, "a project or profile fact … not in `catalog.ts` / `profile.ts`".**
  熊浩辰 is shown as the owner's name (E1, E3, E8-about) and is in neither
  fact file. Everything else checked matches: L3 is empty; E6 and E7's
  titles, roles, dates and wording; every sentence of the Ask answers
  against `PROFILE.summary`, `songofmaka.role` and
  `songofmaka.contributions[0–7]`.

## Axis by axis

**1 Impact, raw 8.** Met: one idea in under ten words ("Jade records
playing beside tea and a lantern"); name and role readable; E1 and E2 set
up the same idea; the subject is the player and its records, and at
320 px the frame reads as a turntable with records. Not met: "One subject
on an uncluttered field" (giant navigation records, giant name, crate,
player, tea, single and lantern "occupy almost the entire frame"; beside
robin-a's isolated desk "the candidate has less hierarchy"); "Holds at
V21 and V32".

**2 UI flow, raw 8.** Met: one short cue; hover signals; project content
in three inputs; labelled returns; contact and the list one input from
E3; E10 lands where the visitor left. Not met: "Current place is always
shown": in the crate the lifted, titled sleeve is NYU Welcome 2022 and
the click then chooses Song of Maka. Also: the notes' return says `DESK`
though the first Escape restores DECK.

**3 UI uniqueness, raw 8.** The record-and-tonearm navigation is
distinctive and H8 passes: idiom "a jade-and-bone Chinese record catalogue
operated through discs and tonearms", every device traced to the owner's
sources. Crop failures, all of one kind (a text end with its record out of
the crop): the way-back plinth's end at (800, 0) on E5c, E6, E9-first and
E11; unmarked list-label fragments on E5c (200, 400 to 780) and E11
(200, 400); the `CUT A NEW QUESTION` control (E11, 0, 600); a plain
divider with a text tail on E6 (1520, 200). All furniture crops pass on
E3 (both themes) and E9-scrolled.

**4 Interaction, raw 9.** Every clause of 9 met: the road's four physical
responses, E1 and E2 in the same fiction, the model object "operated as
an object in the same fiction", the title and author looping, and a
further response of the site's own (needle drop to track, the awning).
Weakest point: the notes landing, where the sleeve's turn "terminates …
in a conventional full-page document replacement" (this holds 10, not 9).

**5 Projects, raw 8.** Met: six in one view with distinct covers and
names; covers as different compositions in one language; the cover and
title carried from E5c to E5d and E6; E6's first screen gives title, what
it is, role, date and a link. Not met: (e) "Next or previous project from
the page" is in no captured screen. Also: both scrolled pages use the
same giant record with facts on its rings, which "impede reading" (text
"sideways and upside down").

**6 Aesthetics, raw 7.** Met: palette with jade doing work; one readable
light direction, nothing clipped; two type scales. Not met: "an ink
treatment a viewer would place with Chinese ink painting" (the table,
steam and kettle "read as hard polygon silhouettes with uniform grain,
not brush/wash"); "Subject in deliberate empty field"; "No finish defect
at 100%" (in light the wall edge crosses the role line in E3 and the
backdrop edge crosses the metadata in E5c).

**7 Consistency, raw 8.** Met: the contact sheet reads as one set; three
type families; 3D and DOM share the palette. Not met: E9's crop test;
"at V21 and V32 the chrome keeps its V16 margins" (the records index
drops below the band and loses its caption).

## Ranked defects, the two lists merged by cap and score

1. H6: 熊浩辰 is not in the fact files (axis 5 held at 3).
2. H2: the band clips labels and objects at ultrawide; the plate's pool
   is cut (axes 1, 6, 7 held at 6).
3. H5 and axis 3: text ends of plinths and unmarked list rows read as
   plain labels once the record is out of the crop.
4. Axis 2: the crate's lifted and titled sleeve is not the one a click
   chooses.
5. Axis 5: no next or previous in a captured screen; facts set round a
   disc are hard to read; one composed figure for every project.
6. Axis 6: the rendering is grained hard polygons, not brush and wash;
   scene edges cross text in light.
7. Axis 1: no quiet field round the player.
8. Axis 7: the chrome's place drifts at V21 and V32.

Keep, by both reviewers: the record-and-tonearm controls; the Chinese
indexing; active jade; the readable name and role; the paired palettes;
the six distinct covers; the restrained table-top light; the three-input
road; the direct `PROJECTS` and `CONTACT` routes; hover outlines; the
staged Escape; the cover and title handoff; the platter and track
coupling; the jade single as the model object; the honest unavailable
state for a typed question.

## Orchestrator's audit against the captures

- H2: opened `E5c-deck-V32-dark.png` and `E9-summary-first-V32-dark.png`.
  The single's top disappears under the band and the index's caption is
  cut; the pool ends in a horizontal line at the plate's lower edge. Both
  findings hold.
- H5: opened `T17-E9-summary-first-V16-dark.png`. The crop at (800, 0)
  holds "E DESK" on the tail of a plain rectangle and a strip of wall.
  Holds.
- H6: 熊浩辰 occurs in neither `lib/portfolio/profile.ts` nor
  `lib/projects/catalog.ts` (0 matches each). It is the owner's own name,
  supplied and confirmed by him in session (`owner-direction-final.md`,
  the confirmed Chinese set), and the rubric's exemption covers only
  "in-world decoration that cannot be read as a claim about the owner".
  The cap stands as given. Only the owner can clear it, by adding the
  name to `profile.ts`; agents may not edit the fact files, and removing
  the name would remove a thing he asked for.
- Axis 2: `L1-input-log.md` says it itself: pointer "moved onto sleeve 1
  (songofmaka)", heading "NYU Welcome 2022", click, `/?record=songofmaka`.
  A hit-testing fault, or the script's sleeve anchor; either way the
  capture shows the mismatch. Holds.
- Axis 5 (e): the pages do have a previous and next group at their foot
  (built in pass 2); it is in neither captured screen, and the rubric
  scores captures. Holds as scored.
- Not opened by either reviewer: most light frames beyond those listed,
  the phone frames, the rain sequence. Not judged: motion live.
- Nothing is relabelled.

## What the round shows

Without H6 the minimum is 6, held there by H2. Raw scores are 8, 8, 8, 9,
8, 7, 8: one axis at the finish line, five one point under, aesthetics
two under. The furniture question that stopped the rollout for three
reviews now passes H8 and fails the crop test on one kind of fragment.
