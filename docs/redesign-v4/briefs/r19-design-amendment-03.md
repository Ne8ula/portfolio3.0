# Brief: direction 04, amendment 03: owner direction 09 with round 11's rulings (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. State in your
report which model you are. You write one design document; you write no
code and you do not score.

## Goal

While you were writing amendment 02, the owner gave a new direction
(`docs/redesign-v4/owner-direction-09.md`: his words, two pictures, and
his answers to nine multiple-choice questions). It replaces how a
project and the about text are shown, changes what the disc, the gourd
and every object are made of, and overrules amendment 02's bamboo. Write
`docs/redesign-v4/direction-04-amendment-03.md`: ONE build spec that
rules direction 09 and carries what survives of amendment 02, so two
engineers can build it without a further question. It replaces
amendment 02 as the thing to build from. The run is unattended again:
nobody asks him anything more.

## Read (keep it to this)

- `docs/redesign-v4/owner-direction-09.md`, all of it: his words win
  over this brief, the reviewers and you.
- `docs/redesign-v4/owner-direction-02.md` lines 245 to 275 (where he
  first asked for "Persona or Metaphor's UI interaction flow"), and
  `owner-direction-08.md`, `-07.md` (short).
- Your own `direction-04-amendment-02.md` and `-01.md`, and
  `docs/redesign-v4/reviews/25-round-11.md`.
- `docs/redesign-v4/rubric.md`: "Evidence set" (E5a to E5d, E6, E7, E8,
  E9), axes 2, 4, 5 and 6, caps H1, H5, H6, H8, H11.
- `CLAUDE.md` sections "Flow and URLs" and "Rules that bite" (the site
  as it stood before direction 04; the fact rules still hold).
- Images, eighteen at most. His two new pictures in
  `docs/redesign-v4/refs/owner/`: `d09-1-vinyl-insert-liner-sheets.png`,
  `d09-2-jade-vinyl-material.png`; also `owner-1-glass-turntable.png`,
  `owner-3-bamboo-glass-tearoom.png`. From
  `docs/redesign-v4/captures/round-11/`: `E3-main-V16-dark.png`,
  `E5a-crate-V16-dark.png`, `E5c-deck-V16-dark.png`,
  `E5d-notes-V16-dark.png`, `E6-songofmaka-first-V16-dark.png`,
  `E6-tencentgames-scrolled-V16-dark.png`, `E8-about-V16-dark.png`,
  `E9-summary-first-V16-dark.png`, `E11-3-ready-V16-dark.png`,
  `EX-t1-V16-dark.png`, `E3-main-V16-light.png`.

## What to rule (one section each, his sentence quoted first)

1. **The sleeve view: one view for a project.** His answers 1 to 4.
   Choosing a record flies the disc to the platter and that record's
   sleeve comes to fill half the screen: "the cover first, then it turns
   or slides to show the insert". The insert tells the whole project
   "one part at a time"; the needle on a band turns it to that part;
   "also an easy to read inside the insert, to quickly navigate through
   the sections"; "If one section is more than the ppage, then scrolling
   is allowed". The other half shows "the vinyl player, the crate"; "the
   right side's view of the crate should be the user to click on to view
   all of the projects". Dark sheet with pale and jade ink at night,
   cream with dark ink by day. Rule:
   - the camera's move and pose, the beats in ms (the manner he names:
     "the classic ATLUS UI inspiration from Metaphor and Persona (the
     camera movement, the different interactions of UI and the objects,
     etc.)": staged camera moves, interface and objects answering each
     other; never a copy of those games' screens);
   - the cover's turn or slide into the insert, and what of the cover
     stays in view (axis 5 asks that the chosen record's art, colour or
     title stay on screen);
   - the insert's layout after `d09-1` (what a part looks like: its
     emblem, title, text; what stands at the top: title, what it is,
     role, date, the link, the neighbours), its index, the needle and
     band relation, scrolling inside a part, focus and keys;
   - what every part contains, mapped from what the project page shows
     today (all of it must still be reachable: nothing is cut), and the
     composed element particular to each project (axis 5's 10 anchor);
   - emblems: which, how many, drawn how. They must state no fact and
     invent no imagery about a project; Chinese only from the confirmed
     set (the numerals 壹 to 玖 are confirmed);
   - what is canvas and what is DOM (every fact is DOM text from the two
     fact files with its `data-fact`, on one flat hex), positioned from
     the scene's anchors;
   - the URL and history (today `/?record=<slug>` is DECK, `&track=1..5`
     the track shots, `/projects/<slug>` the notes), what `F`, Escape,
     back and the crate click do, what becomes of the five track shots
     and of the twelve-step notes opening;
   - reduced motion, V21 and V32, the light theme.
2. **The tea view: about.** His answer 5: the camera goes over the cup,
   "the round of jade tea grows to fill the left half and the text
   stands on it"; "ensure the view is aesthetic for the right half".
   The move, the beats, the round's form and edge, the text on it (the
   about facts, all of them, as DOM), what the right half shows and why
   it is a picture, the URL, the return.
3. **The plain pages as fallback.** His answer 6: kept for direct loads
   and no WebGL, "restyled to match the new sleeve and tea views".
   `/projects/<slug>`, `/about`, `/summary`, `/projects`: what each is
   now, with the least new design that makes them the same sheet and
   the same round without a canvas.
4. **Material.** His answers 7 and 8: "keep everything we have, but ...
   make the materials feel more realistic and translucent matte glass or
   jade stone rather than blender default graybox objects with lighting
   and shaders on it"; the disc keeps "a faint inner light". Rule the
   disc and the gourd as jade after `d09-2` (say what in that photograph
   makes it read as that material: the milky body, the broad soft
   sheen, the darker thick middle, light through the thin edge), the
   bar's record with them, and then every other object: the one
   material a viewer would name for each (table, sleds, plinth, arm,
   kettle, cup, tray, lantern, post, crate, sleeves) and the two or
   three things in the print pass that give it (how its fill answers
   the light, its sheen, its edge, a fine grain if any). The ink line,
   the strokes, the tokens and the layout stay. Hold L2 at 3:1 or less,
   nothing clipped, and H11 (nothing busy).
5. **The bamboo.** "I also like the new bamboo direction, make the
   bamboo leaves more realistic"; his answer 9: "a few real stems in
   front, shadows behind". Amendment 02 §2's reduction to one stand is
   void. Rule the shadows (real leaf shapes: sizes, overlap, twist, no
   repeated fan) at about the cover built now, and the real stems
   (how many, where, how lit, their line), off the name block; and the
   rain's counts beside it.
5b. **The water.** His tenth point, given right after his answers: "Also
   make the ground feel more like the tablet is directly on a water
   surface." (the table). In round 11 the ground read as a gloss floor
   with faint mirrored line work. Re-rule amendment 02 §5 against his
   sentence: what makes a stranger say water in MAIN, CRATE, the sleeve
   view and the tea view in clear weather (the surface itself: a slow
   swell, the mirror image broken as water breaks it, where the sleds
   and the post meet it, what the lantern and the valves do on it), at
   320 px too, without business (H11) and with no edge inside any frame
   at V16, V21 and V32 (H2). Rain's rings stand as built.
6. **What carries from amendment 02**, stated by section number with
   any change the new views force: §1 the bar's ground (now also for the
   insert's scrolling part), §3's lantern and table-top light (its
   record ruling is replaced by section 4 here), §4 dark detail, §6 the figure, §7 the contact card, §8, §9. One line each.
7. **Evidence.** How the rubric's E5c, E5d and E6 ("Project page, first
   and one scrolled screen, two different projects") are to be captured
   now that the sleeve view is the project page, and what E8-about
   shows; plus the frames a reviewer needs for the new moves.

## Deliverable and acceptance

`docs/redesign-v4/direction-04-amendment-03.md`, 200 lines at most, in
amendment 01's form: a short head (what it replaces: amendment 02 as
the build document; which sections of direction 04 and amendment 01),
the sections above with numbers (u, c, mm, tokens by name, ms, counts),
a script test and a reviewer question for each, a **Fallback** on every
ruling that may not survive a render, then "Order" by lane with the
most valuable first, "Not checked", "Assumed".
- Every sentence of direction 09, his nine answers included, is quoted
  at the head of the section that answers it.
- Nothing in round 11's "What must not change" is lost without saying
  so: where his direction replaces a thing that list protects (the
  sleeve-to-notes move, the grooved DOM panels of the project page),
  say what carries its score now.
- Each ruling can be built without another question. Stack as before:
  imperative three.js `^0.184`, the light and materials inside the
  print pass, no React Three Fiber, WebGPU, TSL or new package; facts
  untouched; dark first.
- You have no render. Name the three rulings most likely not to
  survive the build, each with its Fallback.

Lanes for "Order": scene engineer (`components/feed/scene/**`,
`components/feed/contract.ts`, plates, scene spikes); stage engineer
(`components/feed/stage/**`, `components/notes/**`,
`components/print/covers.ts`, `app/**`, `tests/unit/**`, capture
scripts).

## Rules

Write only that one file; save it as soon as its first sections exist.
Do not edit `rubric.md`, the owner-direction files, the review,
amendment 02, DESIGN.md, RESUME.md or any code.

## Report (short)

Model; the file and its length; each section in one line; the three
rulings most at risk with their fallbacks; what you did not check.
