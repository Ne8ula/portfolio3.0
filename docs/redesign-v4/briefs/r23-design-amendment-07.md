# Brief: direction 04, amendment 07, from round 12 (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. State in your
report which model you are. You write one design document; no code; you
do not score.

## Goal

Round 12 (rubric revision 3) scored capped 7, 10, 9, 9, 9, 7, 10. Two
axes are under 9: impact (raw 8) and aesthetics (raw 7). Write
`docs/redesign-v4/direction-04-amendment-07.md`: rulings one scene
engineer and one stage engineer build without a further question, aimed
at exactly the clauses the reviewers marked not met. The run is
unattended; the owner is not asked. His words win over the reviewers'.

## Read (keep it to this)

- `docs/redesign-v4/reviews/26-round-12.md`, all of it.
- The owner's words: `owner-direction-09.md` (his words, answers 5, 7,
  8, 9 and the tenth point), `-10.md` (his answer 5), `-11.md`, `-12.md`
  ("His words" in each).
- `docs/redesign-v4/rubric.md`: axes 1 and 6 and H11.
- Your own `direction-04-amendment-03.md` §4 and §5b,
  `-04.md` §6, `-06.md` §2 to §4 (what was ruled; what follows is what
  the build made of it).
- In `docs/redesign-v4/captures/b5-scene/PROGRESS.md`: search for
  "jade" and read how the disc's and gourd's material is built today
  (the ink family, the terms in `light.ts`), so that your ruling
  changes the construction and not only its numbers.
- Images, eighteen at most. In `docs/redesign-v4/captures/round-12/`:
  `EX-jade-compare.png`, `EX-disc-200.png`, `E3-main-V16-dark.png`,
  `E3-main-V16-dark-320.png`, `E8-about-V16-dark.png`,
  `EX-tea-V16-light.png`, `E11-3-ready-V16-dark.png`,
  `EX-guide-compare.png`, `E11-3-ready-V16-light.png`,
  `E6-songofmaka-first-V16-dark.png`, `E5c-deck-V16-dark.png`. His
  pictures in `docs/redesign-v4/refs/owner/`:
  `d09-2-jade-vinyl-material.png`, `owner-1-glass-turntable.png`,
  `owner-6-glass-pagoda-silhouette.png`, `d07-3-animus-guide-b.jpg`,
  `d09-1-vinyl-insert-liner-sheets.png`.

## What to rule (one section each; the reviewer's or his sentence first)

1. **Jade that is a material.** Reviewer: "Show thickness, milky depth
   and restrained transmitted light, not broad opaque green gradients";
   he: "translucent matte glass or jade stone rather than blender
   default graybox objects with lighting and shaders on it". Three
   builds of amendment 03 §4 (zones, a sheen wedge, a cloud) still read
   as an even bright mint solid. Say what in `EX-jade-compare` makes
   the site's disc and gourd read as paint and his photograph as stone
   (hue and saturation; value range; what is seen THROUGH the disc; the
   edge; the specular's breadth; the grooves), then rule a different
   construction the print pass can do: for one, the disc as a
   translucent body through which the platter, the spindle's shadow and
   the lantern's light are seen dimmed and tinted; its thickness shown
   at the rim as a lit band; value falling with thickness; desaturated
   toward his photograph's grey-green while staying the site's jade by
   hue (his answer 7 kept today's green: say how far saturation may
   fall); the gourd as carved stone with light entering its thin parts.
   Numbers by token and ratio; a script test; the reviewer's question.
2. **The tea view's composition.** Reviewer: "an enormous luminous ring
   surrounding a small rectangular text island"; "the right half is
   largely empty rather than a resolved complementary tea composition";
   he: "The cup's visuals are also quite weak." With his new text (90
   words at most; today 205 words in four pages) the box is small:
   rule the text's size and place on the tea so it is the composition
   (larger type, the name as the display line), the lip's and wall's
   weight against the tea, what the liquid shows, and a right half that
   is a picture (what stands where, its light, its water), in the top
   view he asked for.
3. **The figure's light.** Reviewer: "flat chunky particle masses lack
   the Guide's layered luminous volume"; in light "E11 light loses
   substantial pale-particle definition"; he: "try to make it more
   aesthetic." Keep the panda's form and lazy poses. Rule the
   fragments' size, layering in depth, core-to-edge luminance, halo and
   the light it throws, by night and by day.
4. **E3's field, quieter, with his bamboo kept.** Reviewer: "background
   branches, scattered orange lights and foreground reflection marks
   compete with the objects"; at 320 px "branches and reflected strokes
   subdivide its field". He: "I also like the new bamboo direction" and
   asked for "more, smaller lighting sources" and water. So nothing is
   removed in kind: rule tone, contrast, count and placement (the far
   lamps; the dashes and leaves on the water; the shadows' contrast
   near the player's outline) so that at 320 px the field reads as one
   quiet ground behind one subject. Give the measure (for one: edge
   energy or contrast in the field outside the objects' boxes, against
   a ceiling).
5. **Each project's own identity inside its sleeve.** Reviewer: "Song's
   captured sleeve interior is essentially shared typography and
   navigation around a paragraph". The opened cover's inside strip is
   blank cream. Rule what of each record's cover shows inside (the
   inside face of the cover carrying its art, or the cover's art at the
   head of part 壹), from the covers as painted, no new imagery.
6. **The emblem of THE WORK.** H11 tripped on it: a tonearm pictogram
   in the chrome beside the bar's needle. Name its replacement from the
   scene's own objects (not an arm, a needle or a pointer), one line.
7. One line each: the project list reached as a move of the crate
   (axis 4's 10 anchor); the blank page at the start of a record
   change; empty, error and scrollbar states in the site's material
   (axis 3's 10 anchor).

## Deliverable and acceptance

`docs/redesign-v4/direction-04-amendment-07.md`, 110 lines at most, in
the amendments' form: a head (what it replaces), the sections with
numbers, a script test and a reviewer question each, a **Fallback** on
every ruling that may not survive a render, "Order" by lane, "Not
checked", "Assumed". Nothing in the review's "What must not change" is
touched; nothing the owner approved is undone. Stack as before:
imperative three.js, the light and materials inside the print pass, no
new package; facts untouched; dark first; L2 at 3:1 or less.

Lanes: scene engineer (`components/feed/scene/**`, `contract.ts`,
plates, scene spikes); stage engineer (`components/feed/stage/**`,
`components/notes/**`, `components/print/covers.ts`, `app/**`,
`tests/unit/**`, capture scripts).

## Rules

Write only that one file; save it as soon as its first sections exist.
Edit no other document and no code.

## Report (short)

Model; the file and its length; each section in two lines; the two
rulings most at risk with their fallbacks; what you did not check.
