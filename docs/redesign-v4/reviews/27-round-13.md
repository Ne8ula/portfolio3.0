# Review 27 — Round 13 (2026-11-24): rubric revision 3, the third scored round

Captures `captures/round-13/` (341 captured, 23 absent, 0 missing, exit
0; its two logged errors are the deliberate 404 for the not-found
state), taken at `e72556a`, with one production build passing at that
commit. The site is round 12's with amendment 07 built: jade as a body
seen through, a quieter field with the bamboo kept, the tea view at 64
degrees with the name large, the figure in layers with a halo, each
record's cover inside its sleeve, THE WORK's emblem as the table,
states in the site's material. Two fresh `portfolio-reviewer` agents on
the round briefs at `cb2827b`, split by axis; each read the quoted
sections of owner directions 08 to 12. Models confirmed from the
session log: both `claude-gpt-6.1-sol` (stills 222 model fields, about
179k tokens, 85 images; road 229 model fields, about 208k tokens, 80
images and the fact files; Read, Grep and Glob only). Condensed; the
reviewers' wording is kept where quoted.

## Scores

| Axis | Raw | Capped | Cap | Round 12 capped |
|---|---|---|---|---|
| 1 Impact | 8 | 6 | H2 | 7 |
| 2 UI flow | 10 | 10 | none | 10 |
| 3 UI uniqueness | 9 | 9 | none | 9 |
| 4 Interaction | 8 | 8 | none | 9 |
| 5 Projects | 9 | 9 | none | 9 |
| 6 Aesthetics | 7 | 6 | H2 | 7 |
| 7 Consistency | 8 | 6 | H2 | 10 |

Minimum 6. **No axis improved on round 12; four fell** (1, 4, 6, 7).
The count of scored rounds in a row with no axis improved is 1 (the
stop is six). Raw, against round 12's raw 8, 10, 9, 9, 9, 7, 10: axes 4
and 7 fell, the rest are equal.

## Hard caps

- **H2 FAILS** (stills): "a floor or backdrop edge ending inside the
  frame": "E9 summary first V21 dark, right image bottom around y=928;
  also V32 dark around y=928. The illustrated ground terminates in a
  rectangular boundary inside the page." Caps axes 1, 6 and 7 at 6.
- **H11 passes** (it failed in rounds 11 and 12): "one chrome pointer
  per opened view; clean rather than squiggly chrome edges".
- H1, H3 (L2 dark 2.48:1, light 1.00:1), H4, H5, H6, H7, H8, H9, H10
  pass.

## What each axis under 9 lacks, in the reviewers' words

- **1 Impact (8).** "One subject on an uncluttered field" and "as
  spare": not met in the light theme: "E3 main V16 light, upper/right
  half: hard-edged foreground bamboo, wall silhouettes and the
  full-width horizon remain separate graphic events around the
  station." "The requested bamboo and lamps belong; their visual
  loudness is the issue."
- **4 Interaction (8).** "an overlay arrives on mist, not on a shade":
  not met. "SEQ-contact-1000, left roughly three-fifths, is an
  essentially opaque green masking panel with a softened boundary;
  E11's left field uses the same solid masking behavior." The 10
  anchor's "no step ... falling back to a generic page transition":
  not met (Projects).
- **6 Aesthetics (7).** Not met: "the floor is one clean ground" (the
  E9 boundary); "No finish defect at 100%" and the light theme
  defect-free: "E11 ready light, lower-right kettle/cup: nearly flat
  filled shapes; E5a/EX-focus-crate, right of sleeves: an isolated
  record-label oval without its disc; EX-jade-compare: disc/gourd read
  as opaque shaded solids, not depth-bearing jade." Partly met: the
  light's material richness beside owner-8 and owner-1.
- **7 Consistency (8).** "A contact sheet ... reads as one set": not
  met: "E9 dark first/scrolled has large light blocks and a rectangular
  scene illustration, versus the integrated dark sleeve in E5c."

## What keeps axis 5 from 10

"Song's first screen remains the common cover–tagline–paragraph
arrangement, with no further project-specific composition beyond its
already-required cover."

## Ranked defects

Stills: (1) E9 wide, the illustration's bottom edge (H2); (2) the jade
(`EX-jade-compare`): "Show milky depth, transmitted edge light and
convincing volume, not opaque mint shading"; (3) E11 light, kettle and
cup flat; (4) E5a and `EX-focus-crate`, a "detached floating oval" on
the table right of the sleeves; (5) E3 light, the field's hard
silhouettes.
Road: (1) opaque "mist"; (2) Projects switches to a document; (3) part
changes "mostly replace content ... rather than physically turned";
(4) "Unadvertised text cutoff" at the foot of Song of Maka's summary in
the sleeve; (5) Song's interior interchangeable.

## Short of the owner's later words

- "both the gourd and the vinyl disk itself should feel like the second
  image for the material": "neither has the reference's milky
  translucency."
- "make the ground feel more like the tablet is directly on a water
  surface": "isolated orange slits on near-black ground communicate
  water weakly; the table's contact lacks a convincing water
  boundary/reflection."
- "make the bamboo leaves more realistic": "repeated spear-like planar
  blades still read diagrammatically" (the real stems' leaves, light
  theme).
- "Mist works.": what `SEQ-contact-1000` shows is an opaque field.
- "dropping the needle on a band turns the sheet to that part":
  "selector/leader movement and content replacement, not a convincing
  sheet turn."
- The about text: four pages; the owner's to replace.

## What must not change

The single-pointer record header; the bilingual type roles; jade as
selection; the distinct covers; the half-screen sleeve with the player
in view; the cartridge's differentiated controls; the quiet warm accent
on dark green; the two-input road; the played record kept on return;
labelled returns; the neighbour controls; the six-up comparison; the
gourd-origin figure; the cartridge's ejection; the overhead tea move.

## The orchestrator's audit (frames opened; nothing relabelled)

- **H2 holds.** `E9-summary-first-V21-dark.png`: the plate's water is
  lighter than the page's ground, so its lower boundary shows as a
  level line across the right half at about 65% of the height. New
  this round: the plates were re-rendered after the far water began to
  mirror the wall (scene run on amendment 07). The same trip, a plate
  edge on the recruiter page, capped rounds 8 and 11: this page has
  now tripped a cap three times after a scene change, and nothing
  checks it before a scored capture.
- **The mist: the frame is the same as round 12's.**
  `SEQ-contact-1000.png` of both rounds shows the same flat, opaque
  dark-green field over the left three fifths with a soft right edge;
  `mist.css` has not changed since `0be995b`. Round 12's reviewer
  passed it as mist; round 13's fails it as a shade. On the frame the
  field is flat and opaque and the scene is not seen through it, so
  round 13's reading is the stricter and the fairer one; round 12's 9
  on axis 4 is not disturbed. A difference between two reviewers, not
  a regression in the build.
- **Axis 7, 10 then 8, on the same page.** Round 12's reviewer read
  E9's cream panels as belonging "to the sleeve/cover material system";
  round 13's as "large light blocks ... versus the integrated dark
  sleeve". The page changed only in padding. A difference between
  reviewers; the finding is still useful: at night the sleeve's page is
  dark and the recruiter page's panels are cream.
- **The "detached floating oval" is not confirmed.** In
  `E5a-crate-V16-dark.png` the orchestrator finds no oval right of the
  sleeves. Not opened: `EX-focus-crate`. Unverified; to be looked for.
- **The jade holds as a finding** for the fourth build; not re-opened
  this round beyond the engineer's own sheet.
- Not audited: the T17 sheets, the light frames, the SEQ frames other
  than the contact one.

## Kept fails carried (not from the reviewers)

`T-fit`; the field's edge energy at 0.84 of round 12's against 0.55
(the bamboo he asked to keep); the jade's narrow misses; the NYU and
Shanghai Noir strips showing enlarged pieces of their art's lettering;
the print shader near the compiler's link limit; amendment 07 §7's deal
not built; the rail on narrow layouts; frame cost parked by the owner.

## Change of approach (the override's rule when a round fails to improve)

1. **A cap gate before every scored capture.** Three caps in three
   rounds came from one page changing as a side effect (round 8, 11,
   13). The capture gains a pre-check that fails loudly on the known
   trip points (a plate edge visible against the page at V16, V21, V32
   in both themes; more than one pointer; a wavering chrome edge), and
   the orchestrator opens E9 at V21 and V32 itself before releasing a
   round.
2. **The jade by bake-off, not by another ruling.** Four builds on
   paper rulings have each been marked "opaque". Three candidates
   different in kind are built and photographed beside the owner's
   picture, and a fresh reviewer reads them cold; the winner is kept.
3. **The light theme is tuned now.** It was ruled "second"; two of this
   round's findings on axes 1 and 6 are the light theme's.
4. **Shader headroom first.** The print shader failed to link three
   times; nothing more is added to it before it is made smaller.
