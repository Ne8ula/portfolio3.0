# Brief: direction 04, amendment 04: the contact card from the gourd, and the figure as a panda (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. State in your
report which model you are. You write one design document; you write no
code and you do not score.

## Goal

The owner gave two more instructions (`docs/redesign-v4/owner-direction-
10.md`: his words, three pictures, the orchestrator's reading and five
assumptions). Another instance of you is at this moment writing
`direction-04-amendment-03.md` from his direction 09 (the sleeve view,
the tea view, materials, bamboo, water); it does not know of direction
10. You write `docs/redesign-v4/direction-04-amendment-04.md`, a short
spec for exactly two things, which wins over amendment 03 where they
differ. Two engineers build from 03 and 04 together without a further
question. The run is unattended.

## Read (keep it to this)

- `docs/redesign-v4/owner-direction-10.md`, all of it; his words win.
- `docs/redesign-v4/owner-direction-09.md`: "His words", his answers 7
  and 8 (material: the gourd is to be jade stone with a faint inner
  light) and the tenth point; `owner-direction-07.md` answer 2 (the
  gourd and its figure); `owner-direction-08.md` "His words".
- `docs/redesign-v4/direction-04-amendment-01.md` §9 (the figure as
  built) and `direction-04-amendment-02.md` §6 and §7 (the figure's
  refinement; the contact card it placed, now overtaken).
- `docs/redesign-v4/direction-04.md` §7 (mist) and §8 (the gourd, ASK's
  beats and interface).
- `docs/redesign-v4/rubric.md`: axis 3, axis 4, caps H6, H8, H10, H11.
- `lib/portfolio/profile.ts` lines 85 to 105 (the links; read, never
  edit).
- Images, fourteen at most. In `docs/redesign-v4/refs/owner/`:
  `d10-1-sd-card-rabbit-label.png`, `d10-2-sd-card-robot-label.png`,
  `d10-3-floppy-disk-label.png`, `d07-6-gourd.png`,
  `d07-3-animus-guide-b.jpg`, `d07-4-animus-guide-c.jpg`,
  `d09-2-jade-vinyl-material.png`. In
  `docs/redesign-v4/captures/round-11/`: `E8-contact-V16-dark.png`,
  `E11-1-rest-V16-dark.png`, `E11-3-ready-V16-dark.png`,
  `E11-3-ready-V16-dark-320.png`, `E11-4-answer-V16-dark.png`,
  `E3-main-V16-dark.png`.

## What to rule

1. **The slot.** "Add a visible SD card slot in the gourd." Where on
   the gourd (it must not fight the 问 on the upper bulb, the stopper,
   the cord or the stroke on its flank), its size, what shows of the
   card at rest, how it reads at MAIN's size and at 320 px, hover and
   focus, its tag.
2. **The move.** "the camera zooms into the gourd (i dont want any
   resolution loss here of the object gourd), the SD card pops out, and
   it expands (full resolution)". The camera's pose and path, the beats
   in ms, what the lantern and the room do, where the bar's pointer
   goes, the URL (contact has no route today; say whether it gains a
   query state so back works), the close (the card back into the slot),
   reduced motion, any key cutting to ready. What "no resolution loss"
   asks of the gourd at the close pose: its segments, the 问's
   resolution, its line weight, its material; and of the card: the grown
   card is DOM or vector, never a scaled bitmap. The handoff from the
   card in the canvas to the card in the DOM in the same place (as the
   sleeve handoff does).
3. **The card.** "it does not need to follow what a traditional SD card
   looks exactly like, since we should have 5 distinct looking
   links/buttons/ui so that the user can distinguish where they are
   clicking or if they want to quit"; "it could look like a nintendo
   cartridge or something". Rule ONE object of this site's own (say what
   a stranger would call it), after the manner of his three pictures
   (a moulded shell with notches and embossed marks, a printed label
   with a side tab and a strip): its outline and size grown and at rest,
   its shell and label in the site's tokens in both themes, and the
   five controls: LinkedIn, Instagram, Email, the address itself, the
   résumé PDF. Each control's own form, place, drawn mark and word, so
   that no two can be confused, with 44 px targets, visible focus and
   keys 1 to 5; and the way out (the card's eject or lock switch, say),
   distinct from all five, with Escape. Every fact (the labels, the
   address) is DOM text from `profile.ts` with its `data-fact`,
   unmodified, on one flat hex. No third-party logo, no invented
   mascot or artwork, no barcode that encodes anything, no lettering
   that states a fact not in the fact files; Chinese only from the
   confirmed set (联系, 问, 熊浩辰, the numerals). The label may carry
   his name in both scripts and the site's own drawn line.
4. **What lies behind the grown card.** He approved mist ("Mist
   works"). Rule mist behind the card, the gourd still in view, and
   what is inert.
5. **The fallback.** Without WebGL and on the plain pages: the same
   card as DOM, opened from `CONTACT 联系`, with no camera.
6. **The figure as a panda.** "the gourd figure should resemble a
   panda, since my last name is Xiong, and panda fits the scene and is
   a type of bear." Rule the form in the fragments already built
   (amendment 01 §9; 02 §6's finer fragments carry): what makes a
   stranger say panda at 320 px (the round head, the two round ears,
   the dark eye patches, the dark ears, shoulders and arms against a
   pale body, the build), how the two tones are made from the site's
   tokens (pale fragments and dark gaps or dark fragments), the head's
   halo, how it rises on its tail from the mouth, how it holds, turns
   to a hovered question, answers, and closes. It resembles; it is not
   a cartoon, a mascot or any film's or game's character, and it has no
   drawn mouth or expression. Say exactly where that line runs. Keep
   H10 (the figure rises from the gourd and answers) and the manner of
   his Guide frames (glowing fragments that form and shift).
7. One line each: how ASK and contact share the gourd without
   confusion (two targets on one object; which click does what; what
   the tag says); what replaces `E8-contact` and `E8-mid` in the
   evidence and which new frames a reviewer needs.

## Deliverable and acceptance

`docs/redesign-v4/direction-04-amendment-04.md`, 110 lines at most, in
amendment 01's form: a short head (it overtakes amendment 02 §7 and
whatever amendment 03 carries of it, and amendment 01 §9's form), the
sections above with numbers (u, c, mm, tokens by name, ms, counts), a
script test and a reviewer question for each, a **Fallback** on every
ruling that may not survive a render, then "Order" by lane, "Not
checked", "Assumed". Every sentence of his two messages is quoted at
the head of the section that answers it. Where the orchestrator's five
assumptions in direction 10 seem wrong to you, say so and rule the
other way with your reason. Stack as before: imperative three.js, no
new package; facts untouched; dark first.

Lanes: scene engineer (`components/feed/scene/**`, `contract.ts`,
plates, scene spikes); stage engineer (`components/feed/stage/**`,
`components/notes/**`, `app/**`, `tests/unit/**`, capture scripts).

## Rules

Write only that one file; save it as soon as its first sections exist.
Do not edit `rubric.md`, the owner-direction files, any other
amendment (amendment 03 is being written by another instance: do not
open or create it), DESIGN.md, RESUME.md or any code.

## Report (short)

Model; the file and its length; each section in one line; the two
rulings most at risk with their fallbacks; where you departed from the
orchestrator's assumptions; what you did not check.
