# Brief: design ruling after round 7 — amendment 10 (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

Round 7 scored 9, 9, 9, 9, 10, 8, 9 with no cap. One axis is under 9:
axis 6 (aesthetics), at 8 for the third round. Write
`docs/redesign-v4/direction-03-amendment-10.md`, 110 lines at most, in
the form of amendments 04 to 09: rulings an engineer can build without
asking, each with a script test and a reviewer test.

## What changed since your last ruling: washes may grade

Amendments 07 and 08 treated "no gradient" as the owner's rule and said
in advance that flat steps cannot give wet gradation. The owner's own
words (`owner-direction-02.md`) are: "I like the shader though, make it
more ink like, sort of like chinese traditional painting"; and, asked to
choose between flat ink objects, a glass record player or all
photographic glass, "A is the closest". "Flat ink" named the option he
chose against glass; the ban on gradients is DESIGN.md §2 and §3, written
by agents for the earlier print site. Recorded as an assumption he may
overrule (`reviews/19-round-7.md`, "The rule about flat"): **from this
amendment a wash may grade between token hexes inside a stroke.** What
still stands: token hues only (a gradient runs between two tokens of the
ladder, never to a new hue); no blur or opacity over lettering; one hex
under every word and label; the comb, halftone and line-screen ban;
labels, covers, 问 and the lantern legible; lamp ratio under 1.6;
nothing moves in a held frame.

## Read first

- `docs/redesign-v4/reviews/19-round-7.md` (the findings, quoted, my
  audit, and the assumption). This is the problem statement.
- `docs/redesign-v4/rubric.md`: axis 6 in full; axis 3's and 7's 10
  anchors; "Owner's sources".
- `docs/redesign-v4/owner-direction-05.md` (the top bar).
- `docs/redesign-v4/direction-03-amendment-08.md` §1, §2 and
  `direction-03-amendment-09.md` (your last two rulings);
  `docs/redesign-v4/captures/r8-scene/PROGRESS.md` (what was built of 08
  §1 and how: strokes laid in each face's plane by `scene/strokes.ts`,
  bone strokes by `scene/lines.ts`, slit tails by `scene/breaks.ts`).
- Frames in `docs/redesign-v4/captures/round-7/`: `E3-main-V16-light`,
  `E3-main-V16-dark`, `E5c-deck-V16-dark`, `E8-contact-V16-dark`,
  `E9-summary-first-V16-light`, `EX-focus-band-V16-dark`,
  `E5a-crate-V16-dark`, `T17-E3-main-V16-dark`; in
  `docs/redesign-v4/captures/r8-scene/`: `crop-apron-and-leg-light`,
  `crop-apron-and-leg-dark`, `crop-floor-under-table-light`. Owner
  references: `docs/redesign-v4/refs/owner/owner-6-glass-pagoda-
  silhouette.png`, `owner-2-dragon-tea-poster.png`. 16 images at most.

## The rulings wanted, in order of score at stake

1. **Axis 6: ink wash, not woodcut.** The reviewer: "hard-edged, dry-cut
   cel/ink illustration"; "E3 light, table legs and ground shadows read
   as gouged woodcut shapes, not ink washes or controlled brush
   pressure"; asked: "replace uniformly gouged, polygonal shading with
   controlled ink-wash masses and intentional brush endings", "fluid
   tonal masses and pressure-sensitive brush endings". Fifth wording of
   one fault (halftone, comb, vector, toon, woodcut); this one says what
   is wanted. 08's strokes with slit tails are what reads as gouged: the
   slits are hard, parallel and everywhere. Rule the wash: where a
   stroke grades and between which tokens (loaded and dark where the
   brush lands, thinning as it travels; wet edge; pooling), how a stroke
   ends by pressure (a taper, a lift) and where a dry tail is still
   right (rarely), how many strokes may carry slits at all, and what the
   large flat shapes become (the slab top, the plinth top, the bare
   paper band behind the table with its nearly straight head; the
   engineer named these three as still reading as flat illustration).
   Say what is deleted from 08 §1 as well as what is added. Give
   numbers a shader can meet: gradient lengths, the token pairs, the
   share of a mass that grades, a bound that keeps a wash from reading
   as an airbrushed 3D shade (the opposite failure).
2. **Axis 6: contour and night.** "E3 sleeve edges and table-front
   contours show serrated/doubled strokes; dark supports lose
   separation." By night the bone strokes are `glass`, a pale green that
   may read as jade lines; bare `bed` at the legs' feet reads as black
   gaps. Rule clean single contours and the night's supports.
3. **Axis 6: two stills.** "E8-contact, bottom panel exits the viewport"
   (the slip is a cream sheet about 1200 × 620 that runs off the foot);
   "E9 first V16 has a diminished scene and an unusually loose
   relationship between identity, illustration and paragraph" (a small
   plate floating between the name and the summary). Rule both
   compositions. For contact, the road reviewer also withholds axis 4's
   10 on it: "a conventional overlaid contact panel. No intermediate
   contact frame establishes a physical transformation": if one device
   can cure both (the slip as something of the record or the sleeve,
   opened by an operation), rule it; if not, cure the still.
4. **The bar reads as a record (the owner's ask; axes 3 and 7's 10s).**
   Amendment 09's bar took axis 1 to 9: keep its weight. But as built,
   from `ABOUT` rightward the rings are nearly straight and read as
   slashes between words; only the far left curves; the reviewer called
   them "curved groove divisions" and did not say record. The owner
   asked for "a unique view of a top menu/navigation bar that usual
   websites have not seen before". Rule what makes the record
   unmistakable without adding weight (your own doubt in 09: past a
   radius of 1300c a ring is straight). And the focus mark: "a bare
   single-circle focus marker: weaker attribution than the grooved
   controls elsewhere"; "EX-focus-band's bare ring versus
   EX-focus-project-link's grooved record" (this alone took axis 7 from
   10 to 9). Kept fails of the bar to rule on or accept: words drift up
   to 56 px between states when the index joins; loud ink 20.55% against
   your 20% cap after every permitted reduction.
5. **For 10s, short, only if lines remain.** Axis 1: "the frame is alive
   before any input in a way that is the idea itself" is "not
   established for idle E3" (the disc turns; a still cannot show it:
   rule what an ordered pair of idle frames should show). Axis 2 needs
   no ruling (the capture will walk the road with a non-default record).

## Rules

- You write the one amendment file and nothing else.
- Quote the rubric or the owner where a ruling leans on them; invent no
  fact or imagery.
- Where two rulings pull against each other (a graded wash against the
  lamp ratio; the record reading against the bar's weight) say which
  wins and why.
- End with "Not checked" and "Assumed", honestly: you have no render.

## Report (short)

Model; the file; each ruling in one line; what is most likely to fail in
the build; what you did not open.
