# Brief: an ink bake-off and the bar's third attempt — amendment 11 (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are. Write the amendment file as
soon as you have the rulings, then refine it.

## Why the way of working changes

Axis 6's ink clause ("an ink treatment a viewer would place with Chinese
ink painting, not with halftone or line-screen print") has failed in six
rounds under six wordings: halftone (3), "comb" (4), "vector-like fills"
(5), "polygonal toon shading with loose contour duplication" (6),
"gouged woodcut shapes" (7), and in round 8, after washes were allowed to
grade, "broad flat cutouts, uniformly wavering edges and airbrushed
internal bands ... a distorted cel illustration"; asked: "replace
uniform edge wobble/soft bands with materially convincing brush edges
and ink-value transitions." Five rulings in a row were written without a
render and tested only by a full scored round. That is what has stopped
working. The furniture bake-off of amendment 02 (three grammars built
side by side, read cold, the winner rolled out) is the one time this
project settled a look quickly. Do that for the ink.

## Goal

Write `docs/redesign-v4/direction-03-amendment-11.md`, 100 lines at
most:

1. **The ink bake-off.** Three candidate treatments, different in kind
   (not three strengths of one), each defined tightly enough that the
   scene engineer can build it as a switch on the scene harness
   (`/v4-scene?ink=a|b|c`) in one turn, on the same geometry, poses and
   tokens. For each: the one idea in a sentence; what a stroke, a line
   and bare paper are; what it deletes from amendment 10 §1; which
   standing rule it needs lifted, if any, and why. You may lift, for a
   candidate, any rule that is the design system's and not the owner's:
   "no noise in a fill" (a static, irregular paper grain or fibre that
   ink density answers to is not a halftone or a line screen; a regular
   screen is still banned), "the tooth moves every edge" (the reviewer
   names "uniformly wavering edges": a uniform wobble reads as a
   filter), the count and place of bone strokes, how much of an object
   is left as paper. What no candidate may do: a new hue outside the
   token ladder's mixes; blur or opacity over lettering; less than one
   flat hex under every word and label; illegible labels, covers, 问 or
   lantern; anything moving in a held frame; a lamp ratio over 1.6.
   Suggested spread, yours to change: one led by line (ink contours of
   varying pressure, objects mostly paper, wash only where shadow falls);
   one led by wash answering to paper (grain, pooling, dry brush that
   comes from the paper, not from cut slits); one led by flat ink
   silhouette (the owner's own reference `owner-6-glass-pagoda-
   silhouette`: black ink shapes against pale layered fields).
2. **The probe.** How the winner is chosen without a scored round: which
   crops (name six, by object, plus the whole main view in both themes
   and at 320 px), what a fresh reviewer is asked (the rubric's clause,
   quoted, and "name the treatment"), with the owner's references
   `owner-2` and `owner-6` beside them and nothing else; what counts as
   a win (for example: the reviewer, unprompted, names it ink, brush or
   wash in every crop and none of halftone, comb, vector, toon, cel,
   woodcut, airbrush, 3D shading or filter; the main view at 320 px is
   still a turntable with records); what happens if two win or none.
3. **The bar, third attempt (the owner's ask).** His words: "the top
   navigation bar should be aesthetic as well a unique view of a top
   menu/navigation bar that usual websites have not seen before." Your
   bar of amendment 09 took axis 1 to 9 by being quiet; amendment 10's
   long rings did not make it a record (the engineer and I both read
   diagonal stripes; round 8's reviewer says "navigation arcs, active
   stylus", and names "the large navigation band" as the main view's
   weakest point). Rings alone, with the centre off the screen, cannot
   say record: you showed that yourself. Rule a bar in which the record
   is actually seen in part (its label, its centre, its edge: your
   call), still one form, still carrying place, the four destinations,
   theme and weather, still quiet by a number (keep 09 §3's loud-ink
   bound or restate it), with every 400 × 300 tile of it attributable
   (round 8 tripped H5 on a tile holding only the rim's two lines; the
   engineer is moving the rim back beside its last word now). Say in one
   sentence what a stranger would call it.

## Read first

- `docs/redesign-v4/reviews/20-round-8.md` (the findings, quoted, and my
  audit) and the "Axis 6" paragraphs of `reviews/18-round-6.md` and
  `reviews/19-round-7.md`.
- `docs/redesign-v4/rubric.md`: axis 6 in full; axis 3's crop test; H5.
- `docs/redesign-v4/owner-direction-05.md`; in `owner-direction-02.md`
  the owner's lines on the shader and on the images.
- `docs/redesign-v4/direction-03-amendment-10.md` §1, §4 and
  `direction-03-amendment-09.md` §2, §3;
  `docs/redesign-v4/captures/r10-scene/PROGRESS.md` (how strokes, lines
  and grades are built today).
- Frames in `docs/redesign-v4/captures/round-8/`: `E3-main-V16-light`,
  `E3-main-V16-dark`, `E5c-deck-V16-light`, `E5a-crate-V16-dark`,
  `T17-E9-summary-first-V16-dark`; `captures/round-7/E3-main-V16-light`
  (the "woodcut" picture) and `captures/round-6/E3-main-V16-light` (the
  "toon" picture), to see what each wording was said of; the owner's
  references `docs/redesign-v4/refs/owner/owner-6-glass-pagoda-
  silhouette.png`, `owner-2-dragon-tea-poster.png`,
  `owner-7-lightbox-bar.png`, `d03-6-brush-and-grotesque.png`. 14 images
  at most.

## Rules

- You write the one amendment file and nothing else.
- Quote the rubric or the owner where a ruling leans on them; invent no
  fact or imagery.
- End with "Not checked" and "Assumed", honestly.

## Report (short)

Model; the file; the three candidates in one line each; the probe in two
lines; the bar in one sentence; what is most likely to fail; what you
did not open.
