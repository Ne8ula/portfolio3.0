# Brief: direction 04, amendment 11: the cartridge re-ruled after a cold reading (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. State in
your report which model you are. One design document; no code; you do
not score.

## Goal

Your amendment 10 was built (scene run 15, fb3c770) and read cold by a
fresh reviewer (`docs/redesign-v4/reviews/28b-probe-cartridge.md`: read
all of it). Against the owner's words (`owner-direction-15.md`; they
win over every amendment, every reviewer and you):

> The skeuomorphism could be much stronger. The cartridge could have
> the same shader as the other objects as well.

the cold answer was "**Somewhat**" and "**Not convincingly
throughout**": a flat upper panel, minimal visible sidewall, "the
unwavering frontal alignment of the whole object", no convincing light
on the casing, no grounded shadow, "more diagrammatic than the gourd".
Those follow from amendment 10's own rulings (no yaw and no roll so
words sit level; one flat tone under words; the object held at the
lens) and from how they were built (the lean as a shift lens; by night
the paper printed at its flat token because lit it stood in the
lantern's shade at 2.52:1 under `ink` words).

Write `docs/redesign-v4/direction-04-amendment-11.md`, 60 lines at
most: what of amendment 10 it replaces and what stands, so two
engineers build it without a further question. The run is unattended.
**Write the file in stages: save after the head and after each
section.** If the file exists when you start, continue from where it
stops.

## Read (keep it to this)

- `reviews/28b-probe-cartridge.md`; `owner-direction-15.md`; your
  `direction-04-amendment-10.md` (what you ruled and its "Not
  checked").
- In `docs/redesign-v4/captures/b5-scene/PROGRESS.md`: note 8's
  cartridge block and the Run 15 section (what is built, the shift
  lens, the rung taken, the measured tones, the contract as it
  answers: the stage is binding its words to those anchors now, so
  keep their names and say what must be ADDED).
- DESIGN.md sections 5 to 7 (the line, the light, the materials).
- Images, eight at most:
  `docs/redesign-v4/captures/b9-scene/run15/CART-V16-dark.png`,
  `CART-V16-light.png`, `CART-V16-dark-rung0.png` (the paper lit, by
  night), `SEQ-cart-dark.png`;
  `docs/redesign-v4/captures/b9-scene/itemB/CONTACT-dark-1920x1080-on.png`
  (the view without the object: where the lantern, the table and the
  gourd stand); `docs/redesign-v4/captures/b9-scene/item2/SITE-MAIN-dark.png`
  (how the scene's other objects are lit and grounded).

## What to rule

1. **Pose and grounding.** A cold reader's first change: "Turn the
   casing slightly to expose a substantial sidewall and let its bottom
   visibly meet the tabletop." Rule the rest pose so the object is
   SEEN as a solid: turned and pitched (degrees), how much sidewall
   and top edge that shows at V16 (u), where it stands or hangs (on
   the table by the gourd, propped, or held at the lens with a
   grounded shadow: choose and say why), its size against the gourd,
   the landing so it reads as a thing arriving and not "scaling toward
   the viewer". The gourd stays sharp and whole; the room stays soft.
2. **Depth and the press.** Deeper sockets, key side faces that are
   seen at that pose, contact shadows in the bed, the shell's own
   bevels, a press that is "unmistakable without its indicator"
   (travel in k and what is seen to change).
3. **Light: the same shader, seen.** Where the lantern and the wall
   stand against the new pose, so the casing and the keys show a lit
   side, a shade side, a rim and a cast shadow on the table like the
   gourd's; whether the shell stays the headshell's black (which shows
   almost no light) or takes another material the pass already has;
   the upper panel no longer one uniform field. No new term in the
   print fragment (it stands at 2,356 slots by night, 1,282 by day).
4. **Words on a turned, lit face.** Every word stays DOM text from
   `lib/portfolio/profile.ts` with its `data-fact`. On a turned face a
   level rectangle no longer fits: rule how the stage places them (for
   example each face's four corner points as anchors and one CSS
   `matrix3d` per face, text still text), the least size a word may
   print at after the turn, and how contrast is held on lit faces by
   night and by day (which faces are pale with `ink` words and which
   dark with `letter` words in each theme, given that lit `sheet` in
   that light stood at 2.52:1 by night; the rule that stands is 7:1
   for body and 4.5:1 for labels at the worst pixel under each text
   rect; your own 1.10:1 evenness may be loosened if you say to what).
5. **What stands of amendment 10** (the parts list, the materials you
   keep, one mesh from slot to rest, the rise, the calls, the plates
   for the plain routes, now of the new pose) and the three small
   leftovers the reader named (the edge-on triangle read as "a short
   diagonal slash", the two notches read as unexplained, the lines
   under the keys read as "vents").
6. **Fallbacks and order** by lane (scene first; then the stage). A
   Fallback on every ruling that may not survive a render, above all
   words on a turned face (down to a smaller turn, never back to
   square-on) and contrast on lit faces.

## Deliverable and acceptance

In the amendments' form: a head (what it replaces, what stands), the
sections with numbers (degrees, k, u, c, tokens by name, ms), a script
test and a reviewer question each (the cold questions of review 28b
are asked again of the result), Fallbacks, "Order", "Not checked",
"Assumed". His two sentences and the reader's "Somewhat" quoted at the
head. Millisecond tests are not ruled (owner direction 16). Stack:
imperative three.js, no new package, no new term in the print
fragment.

## Rules

Write only that one file. Edit no other document, no code, no fact
file.

## Report (short)

Model; the file and its length; each section in two lines; the ruling
most at risk with its fallback; what you did not check.
