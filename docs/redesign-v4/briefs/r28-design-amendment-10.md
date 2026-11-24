# Brief: direction 04, amendment 10: the contact cartridge as a scene object (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. State in
your report which model you are. One design document; no code; you do
not score.

## Goal

The owner looked at the contact object built from your amendment 09
section 6 and said (`docs/redesign-v4/owner-direction-15.md`, all of
it; his words win over every amendment, every reviewer and you):

> The skeuomorphism could be much stronger. The cartridge could have
> the same shader as the other objects as well.

Write `docs/redesign-v4/direction-04-amendment-10.md`, 70 lines at
most: ONE build spec so two engineers build it without a further
question. The run is unattended: nobody asks him anything more.
**Write the file in stages: save after the head and after each
section.** If the file exists when you start, continue from where it
stops.

## Read (keep it to this)

- `owner-direction-15.md`; in `owner-direction-13.md` his point 6 and
  answers 8A, 9A; in `owner-direction-10.md` "His words" on the contact
  card (the five distinct links).
- Your `direction-04-amendment-09.md` section 6 and section 10 (the
  speed budget and the print fragment's ceiling), and
  `direction-04-amendment-04.md` sections 1 to 3 and 5 (the slot, the
  flight, the handoff, the plain routes).
- DESIGN.md sections 2, 5, 6 and 7 (the palette, the line, the light,
  the materials: "every object is a material a viewer could name, set
  in the print pass by four terms").
- In `docs/redesign-v4/captures/b5-scene/PROGRESS.md`: note 8 at the
  top and the newest run's section (what the print pass can carry: it
  stands at 2,399 slots by night; nothing may be added that the link
  limit cannot carry; first visit is at 2.6 to 2.9 s against 3).
- Images, eight at most: the object as built,
  `docs/redesign-v4/captures/r27-stage-run4/CONTACT-V16-dark.png` and
  `CONTACT-V16-light.png`; the room behind it,
  `docs/redesign-v4/captures/b9-scene/itemB/SHEET-contact-on.png`; the
  scene's other objects for their materials,
  `docs/redesign-v4/captures/b9-scene/item2/SITE-MAIN-dark.png` and
  `item2/MAIN-V16-light.png`; his reference for the stone,
  `docs/redesign-v4/refs/owner/d09-2-jade-vinyl-material.png`.

## What to rule

1. **The object, in the scene's world** (mm, and the screen size it
   takes at the contact view's landing pose): the shell, the label
   window, five keys of one make in one row and the eject slider as
   real forms with depth (how proud each key stands, its chamfer, its
   well, the shell's thickness and edge, the cut corner, the grip),
   each a material a viewer could name from the scene's own family and
   tokens (say which of the print pass's existing materials each part
   takes: nothing new in the fragment), lit by the lantern and rimmed
   by the wall like the gourd beside it. What makes it read as made
   and pressable at a glance, at 100% and at 320 px, by night and by
   day. Where the `jade` and the one `warm` are.
2. **Where it rests and how it gets there:** the flight from the
   gourd's slot stands (amendment 04); the object now STAYS a scene
   object at its landing pose instead of being swapped for a DOM card.
   Its pose facing the lens (so its faces are near enough flat-on for
   lettering), its size against the gourd, the gourd still sharp, the
   room soft behind (amendment 09 section 6 "Behind it" stands).
3. **The words and the hit targets (DOM over the object):** every word
   is DOM text from `lib/portfolio/profile.ts` with its `data-fact`,
   placed from the scene's anchors (name each anchor the contract
   needs: the label window's box, each key's top-face box, the
   slider's); the tone under each word is one flat tone of that face
   with 7:1 for body and 4.5:1 for labels at the worst pixel, so say
   how the light is kept even across a word (a key's top face lit
   flat, the shading on its chamfer and sides). Numerals, marks, the
   names, the address with `COPY`.
4. **Press, hover, focus, keys:** the key travels in the scene (mm and
   ms), its shadow and side face change, then the link acts; hover and
   focus (the `jade`; the square focus ring in the DOM); `1` to `5`,
   Tab, Escape, the slider; reduced motion. The view draws nothing at
   rest: a press renders only its own frames.
5. **The plain routes** (no canvas): the same object as a picture
   rendered from the scene (a plate per theme, in the plates' family)
   under the same DOM words, or another ruling of yours; under 1,100
   px.
6. **Cost and Fallback:** what this costs in a frame and at first
   visit; what is given up first; a Fallback on every ruling that may
   not survive a render (above all: lettering over a lit face failing
   contrast; the object's faces not flat-on enough to carry DOM text
   without perspective mismatch; the handoff seam now that nothing is
   swapped).

## Deliverable and acceptance

In the amendments' form: a head (what it replaces of amendment 09
section 6 and what stands), the sections with numbers (mm, u, c,
tokens by name, ms), a script test and a reviewer question each, a
**Fallback** where a render may not survive, "Order" by lane (scene:
`components/feed/scene/**`, `components/feed/contract.ts`, the plates;
stage: `components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, the capture scripts), "Not checked", "Assumed". His
two sentences quoted at the head. Stack: imperative three.js, no new
package, no new term in the print fragment.

## Rules

Write only that one file. Edit no other document, no code, no fact
file.

## Report (short)

Model; the file and its length; each section in two lines; the ruling
most at risk with its fallback; what you did not check.
