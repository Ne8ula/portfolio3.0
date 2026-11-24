# Brief: direction 04, amendment 06: the tea view from on top of the cup, with no scroll (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. State in your
report which model you are. You write one short design document; you
write no code and you do not score.

## Goal

The owner looked at the tea view (about) on the live site and said
(`docs/redesign-v4/owner-direction-12.md`, his words in full):

> The cup's visuals are also quite weak. I was hoping for the camera to
> move on top of the cup, and with no scroll. Edit the text to make it
> more concise and personable and change it to a more creative
> technologist, product designer direction.

Amendment 03 §2 ruled the camera rising over the cup and looking down;
the scene engineer took its Fallback (one camera move from the table's
angle, a flat round with a cream rim growing out of the cup). Write
`docs/redesign-v4/direction-04-amendment-06.md`: a short spec that
replaces amendment 03 §2's "The round", "The text", "R's picture",
"Beats" and "Fallback", so that one scene engineer and one stage
engineer build it without a further question. The run is unattended.
The rewriting of the text itself is NOT yours: it is a fact file's and
the owner finishes it; you rule the length it must fit.

## Read (keep it to this)

- `docs/redesign-v4/owner-direction-12.md`; `owner-direction-09.md`
  "His words", answer 5 ("A, but ensure the view is aesthetic for the
  right half.") and answers 7 and 8 (materials: "translucent matte
  glass or jade stone rather than blender default graybox objects").
- `docs/redesign-v4/direction-04-amendment-03.md` §2 only, and §4's row
  for the cup ("glazed celadon"), the kettle and the tray.
- In `docs/redesign-v4/captures/b5-scene/PROGRESS.md`, section "### 2.
  The tea view" of the note for the stage (what the scene gives the
  stage today: `roundCentre`, `roundRadius`, `roundHome()`, the `busy`
  window; the Fallbacks taken).
- Images, eight at most: `docs/redesign-v4/captures/b5-stage-run3/
  E8-about-dark-V16.png` (the view as he saw it),
  `docs/redesign-v4/captures/b5-scene/MAIN-V16-dark.png` (the cup in
  MAIN), `docs/redesign-v4/captures/round-11/E5c-deck-V16-dark.png`
  (how the table reads from a high lens); owner pictures
  `docs/redesign-v4/refs/owner/owner-2-dragon-tea-poster.png`,
  `owner-8-red-lantern-interior.png`, `d09-2-jade-vinyl-material.png`.

## What to rule

1. **The camera on top of the cup.** "I was hoping for the camera to
   move on top of the cup". The move from MAIN (and from a direct load
   of `/?about=1`) to a lens over the cup looking down, and where it
   rests: say whether the resting view is the top-down one (the real
   cup large in the left half, the rest of the table from above in the
   right) or comes back down, and why; his sentence favours staying on
   top. Pose, pitch, field, path, beats in ms, easing, the manner he
   asked for earlier (staged camera moves, with weight); the return;
   any key cutting to the end; reduced motion as a cut; V21 and V32.
2. **The cup, worth looking at.** "The cup's visuals are also quite
   weak." What the left half shows: the modelled cup itself from above
   (its glaze and rim as celadon, the wall's thickness, the tea's
   surface with depth: darker at the centre, a meniscus, the lantern's
   and the wall's light on it, a leaf, slow steam, a ring now and
   then), not a flat disc. How large (it "expands into half of the
   screen", direction 09), what is real geometry and what is a flat
   field under the text, and how the tea stays one flat hex under every
   word (the site's rule: every word on one flat hex at 7:1) while the
   cup round it has material. Where the tray, the kettle and the
   table's edge fall round it.
3. **The right half as a picture** ("ensure the view is aesthetic for
   the right half"), now from above: what is in it, what is whole, what
   the light does, the water under the table's edge, the bamboo.
4. **No scroll.** "and with no scroll". The text box on the tea (size
   in c, type size, line height, measure) and the LENGTH BUDGET the
   owner's new text must meet to fit without scrolling at V16 and at
   1366 × 768: a maximum in words and in lines, for the name block plus
   paragraphs. Rule what the view does if the text in the fact file is
   longer than the budget when it is built (the present text is about
   230 words in four paragraphs and will be replaced by about 60 to 90):
   the type steps down within a stated floor, never a scroll bar, never
   a cut line; if it still does not fit, the script test fails and the
   build says so. The plain `/about` page keeps the same text and the
   same rule.
5. **The stage's contract.** Keep `roundCentre`, `roundRadius`,
   `roundHome()` and `busy` as they are named, or say exactly what
   changes for the DOM.
6. **Tests and frames.** A script test for each (the lens's pitch at
   rest; the cup's rim whole in frame at three viewports; one hex under
   every text rect at 7:1; no scrollable overflow: scrollHeight equals
   clientHeight; the text's `data-fact` set unchanged from the fact
   file), the ordered frames, and the reviewer's questions ("Where is
   the camera? What is the round on the left?": passes on above the
   cup, looking down; a cup or bowl of tea; fails on plate, porthole,
   record, button).

## Deliverable

`docs/redesign-v4/direction-04-amendment-06.md`, 60 lines at most, in
the amendments' form: a head (what it replaces in amendment 03 §2 and
what of §2 stands: the URL `/?about=1`, the place block, entry by ABOUT
or a click on the cup or kettle, the plain page), the sections above
with numbers (u, c, mm, degrees, ms, words), a **Fallback** for each
ruling that may not survive a render (but not one that brings back the
table-angle view he rejected), "Not checked", "Assumed". His sentence is
quoted at the head of each section it governs. Stack as before:
imperative three.js, no new package.

## Rules

Write only that one file; save it as soon as its first section exists.
Do not edit any other document, any code, or the fact files; do not
draft the about text.

## Report (short)

Model; the file and its length; each section in two lines; the length
budget in words and lines; the ruling most at risk with its fallback;
what you did not check.
