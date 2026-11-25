# Brief: direction 04, amendment 12: the tea view, the name block and the awning's cloth (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. State in
your report which model you are. One design document; no code; you do
not score.

## Goal

The owner has given direction 18 (`docs/redesign-v4/owner-direction-18.md`:
read all of it; his words win over every amendment, every reviewer and
you). Three of its points need a ruling; write
`docs/redesign-v4/direction-04-amendment-12.md`, 90 lines at most, so
two engineers build them without a further question. The run is
unattended. **Write the file in stages: save after the head and after
each section.** If the file exists when you start, continue from where
it stops.

His words on the three:

> The cup animation is not what im expecting, do a redesign but in
> similar interaction flow to make it look better and polished like
> the gourd cartridge flow (which is a great example). Can we also
> change it so that the camera zooms into the teacup with the similar
> blur effect as the cartridge as well. This means make the cup more
> detailed as well.

> The teapot pour directly clips into the cup, please fix that.

> For the awning, take a look at this cloth physics and try to add it
> (it doesnt have be text/typography, it can just be lines or whatever
> you feel fits best):
> https://threeui.com/text-animation/globe-study/cloth-study

> The image attached also feels off, can you do a redesign, maybe add
> some more details, motion graphics (small but creative ones), etc.

(The attached image is the name block as built,
`docs/redesign-v4/refs/owner/d18-1-name-block-as-built.png`.)

## Read (keep it to this)

- `owner-direction-18.md`; in `owner-direction-13.md` his point 2 and
  answers 2A, 3A (the tea) and his point 10 and answers 11D, 12B (the
  name block); `owner-direction-15.md`.
- Your own `direction-04-amendment-09.md` sections 2 and 9 (the tea and
  the name block as ruled), `direction-04-amendment-11.md` (the
  cartridge he now calls "a great example": what made it one),
  `reviews/28c-probe-cartridge-2.md` (a cold reader's words on it).
- DESIGN.md sections 5 to 8 and 12 (the line, the light, materials,
  the room and weather, motion).
- In `docs/redesign-v4/captures/b5-scene/PROGRESS.md`: notes 8 and 9
  and the newest run's section (what the scene can do now: the focus
  pass, `setTeaLayer`, `tea()`, the print fragment at 1,428 slots by
  night; nothing may be added to it).
- Images, ten at most: his `refs/owner/d18-1-name-block-as-built.png`;
  `refs/owner/d13-1-layered-stained-glass.png` (his picture for the
  tea's layers), `d13-3`, `d13-4`, `d13-5` (his pictures for the name
  block); the cartridge he praises,
  `docs/redesign-v4/captures/b9-scene/run19/SITE-CONTACT-dark.png`;
  the tea view as built,
  `docs/redesign-v4/captures/r28-stage-run10-visitor-final/1920-dark-visitor.png`
  (the TEA tiles; MAIN's tile shows the name block on the desk) and
  `docs/redesign-v4/captures/b9-scene/item3/SEQ-tea-dark.png` (the
  pour and the sips); the awning as built,
  `docs/redesign-v4/captures/b9-scene/water2/MAIN-V16-dark-rain.png`.
  The page he names for the cloth cannot be opened by you (no web
  tool): rule the cloth from his sentence and from what cloth does
  (hung from an edge, sagging between its supports, billowing and
  rippling under gusts, a free hem that flutters), and say so under
  "Not checked".

## What to rule

1. **The tea view, redesigned on the cartridge's model.** Say first
   what makes the cartridge's flow "a great example" (one thick, lit
   object that arrives by a physical move, rests turned in a close
   view with the room out of focus, carries its words printed on its
   own faces, and answers a press by moving) and what the tea view as
   built lacks beside it (a flat round seen straight down that fills
   half the frame; rings like a target; small words adrift in a dark
   field; a pour that passes through the cup's wall). Then rule:
   - **The view:** "the camera zooms into the teacup with the similar
     blur effect as the cartridge": the lens close on the cup where it
     stands (or lifted a little), seen at an angle that shows it as a
     vessel (its wall, lip, foot, the tea's surface as an ellipse),
     the cup and the tray under it sharp, the room soft by the focus
     pass; where the kettle is; what else is in frame; the pose in
     degrees and u, the same at V16, V21, V32.
   - **The cup, more detailed:** its form (wall thickness, a turned
     foot, a rolled lip, the glaze's crackle or pooling, a maker's
     mark if any: nothing that states a fact), its material and its
     one crisp highlight, the tea's surface (meniscus, a reflection of
     the lantern, a leaf), the steam.
   - **The pour, fixed and made a pleasure to watch:** the kettle's
     lift and tilt, the stream's arc from the spout INTO the cup's
     mouth (never through its wall: say the clearance), its thickness
     and break-up, the splash and the level rising, the kettle set
     down; beats in ms.
   - **The layers and the sip, in the same interaction flow** (arrows,
     wheel, click, the numerals; four layers; a step down is a sip;
     the last is the empty cup; the return): how his "multilayered
     glass" depth is seen in a cup viewed at an angle (the tea's depth
     through its surface, the wall's tide lines, the panes as levels);
     what a sip looks like now; and **where the words are**: every
     word stays DOM text from `lib/portfolio/profile.ts` with its
     `data-fact` (draft B's three paragraphs, the names, `targetRole`,
     the four `capabilities`), as on the cartridge either printed in
     perspective on a surface of the scene by `matrix3d` (which
     surface: the tea's own surface, a card or a tea tag beside the
     cup, the tray) or level beside the cup; their sizes, so that the
     about text is read comfortably (his earlier complaint: "too many
     texts and feels static").
   - The plain `/about` page follows in the same manner (a picture of
     the cup printed by the scene with the words by it, or its three
     panes kept: rule it).
2. **The name block, redesigned** ("feels off ... add some more
   details, motion graphics (small but creative ones)"). Open his
   image and say what is off in it (for example the flat red blob of a
   lantern, emblems that are specks, a table that reads as a
   spreadsheet, two weights of type fighting, no motion, no relation
   to the desk). Then rule a block that is still "not too large, the
   desk is still the main focus" and "more design-focused rather than
   listing the three texts": its composition, the details added (from
   the scene's own things and the record-sleeve's print language:
   numerals, a catalogue line, rules, a seal), each **small motion**
   and what triggers it (on arrival, at rest on a slow clock, on
   hover, with the scene: for example the emblem lantern swaying with
   the real one, a wisp over the cup, the record turning, the line
   being written, a needle of light crossing the rule), its duration
   and that it never tells the visitor what to do (rubric H11: no idle
   cue; one pointer in the chrome) and stops under reduced motion and
   when the tab is hidden. Every fact string whole with its
   `data-fact`; line A stays unless you rule one of your other two.
   Night and day; `/summary` and no-WebGL.
3. **The awning's cloth.** As built it is a stiff roof with a
   scalloped valance. Rule cloth: which parts are cloth (the roof's
   canopy sagging between its poles, the valance's free hem), how it
   moves (a slow billow, ripples running along it, the hem's flutter;
   stronger in gusts with the rain's slant; settling when the rain
   stops), how it is drawn "as lines or whatever fits" in this scene's
   manner (for example the cloth's weave as fine level lines that bend
   with it, its red edge), what it costs (computed in the vertex stage
   from a clock, no per-frame work on the CPU, no new term in the
   print fragment), and what holds still under reduced motion.
4. **Order by lane, Fallbacks, tests and reviewer questions** as in
   your earlier amendments (scene: `components/feed/scene/**`,
   `contract.ts`, the plates; stage: `components/feed/stage/**`,
   `components/notes/**`, `app/**`, `tests/unit/**`, the capture
   scripts). A cold reader will be asked of the tea view what was
   asked of the cartridge (review 28c's questions). Millisecond tests
   are not ruled (owner direction 16).

Not yours to rule (plain, already with the scene engineer): the
gourd's shadow under the lantern; the water (accepted: "Water is
perfect.": nothing you rule may change it).

## Rules

Write only that one file. Edit no other document, no code, no fact
file.

## Report (short)

Model; the file and its length; each section in three lines; the two
rulings most at risk with their fallbacks; what you did not check.
