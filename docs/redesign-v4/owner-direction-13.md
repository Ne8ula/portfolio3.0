# Redesign v4 — owner direction 13 (2026-11-24): ten points after testing the 3D preview

Given in session after he tested the live site (the build round 13
scored, e72556a, with two engineers' later edits). Quoted in full,
unedited. It outranks every amendment, every reviewer's finding and
every agent's reading; where it and the earlier owner-direction files
differ, this one wins.

**He asked for questions first: "Ask any clarifying questions with the
choices Claude UI popping up (those types of questions) before
implementing these changes now or next." Nothing of these ten points is
designed or built until he has answered. His answers are appended below
when given.** (This session has no tool that opens a choice dialog; the
questions were put to him as multiple choice in text, and he was told
so.)

## The images he attached (kept locally in `refs/owner/`, not tracked)

| File | What it shows |
|---|---|
| `d13-1-layered-stained-glass.png` | A Minecraft shaft seen from above, lined with stone, filled with stacked panes of purple stained glass: each layer a translucent sheet with a lighter frame, the colour deepening and glowing toward the bottom. His reference for the tea's liquid. |
| `d13-2-ink-stroke-panda.png` | A panda made of a few black brush strokes on white: two ear blots, two eye patches, a nose and mouth mark, and sweeping dry-brush strokes for the body, with spatter. His reference for the figure. |
| `d13-3-humankind-lettering.png` | The Humankind site's first screen: the name as huge textured block letters with drawn characters sitting in and on them, small emoji scattered, two buttons under one line. |
| `d13-4-robin-annotated-name.png` | A portfolio first screen: the name in a pixel face inside a hand-drawn box, with small tags and arrows pointing at it, a one-line statement, taped photographs, coloured skill tags. |
| `d13-5-kevil-darji-grid.png` | A poster-like first screen in blue and red on cream: ruled cells with small labels, a drawn figure, a two-line slogan in very large type, a slider. |

References for manner. Nothing from them is reproduced on the site.

## His words

> Okay, a few things that also need to be addressed:
>
> 1. Water is too dark, I can barely see the reflections and ripples,
> the desks did not fully reflect.
> 2. The cup should be empty now, the about page should add a new
> pouring animation, and then expand on the teacup. The actual teacup
> about me is too many texts and feels static. The liquid should feel
> like those multilayered glass effects in minecraft (I've attached the
> first image as a reference). And rearrange the texts creatively, to
> indicate my skills, my introduction, etc.
> 3. The Panda feels off. It should be an abstract panda with the
> particles comprising the ink strokes like the second reference image
> here:
> 4. Also the lines on the lantern make it less realistic.
> 5. Add more short bamboos on the screen, keep the ones already here.
> 6. Redesign the Contacts UI, it looks way too messy. It should have a
> Skeuomorphism feeling. The Fog behind it feels cheap and fake.
> 7. None of the objects should be deleted when the user clicks on the
> vinyl crate, or the gourd, etc. The rest of the objects should stay
> in the scene, just render it unclickable unless the user presses ESC,
> or navigates from the top bar.
> 8. There should be a clean transition between the project's page to
> any of the 3D scene, especially a transition between the project's
> page to taking the vinyl out.
> 9. Remove the 3D bamboo on the right side, the scene feels too busy
> especially when its raining.
> 10. Can we redesign the main desk page Alex Xiong, 熊浩辰, Creative
> Technologist text display, it feels boring. Take a look at the 3rd
> reference image and on, this is how other people design their stuff,
> make it as impactful and creative as these, while fitting to our
> aesthetic.
>
> Ask any clarifying questions with the choices Claude UI popping up
> (those types of questions) before implementing these changes now or
> next.

## What is already plain (no question needed)

- **1.** The water is lighter and the table's whole mirror image and
  the ripples are plainly seen.
- **4.** The lantern's ribs go (they were added after round 11's
  reviewer called it "a flat orange polygonal mass"; his word wins).
- **7.** In the crate, gourd, tea and contact views every object stays
  drawn where it stands; the others are simply not clickable until
  Escape or the bar. The scene's rule of not drawing a neighbour the
  frame would cut is withdrawn; an object may run off the frame's edge.
- **9.** The three real bamboo stems at the right (his own answer 9C in
  direction 09) are removed. Amendment 08 §5's ruling on their leaves
  is void.
- **6.** The contact card is redesigned again, and the mist behind it
  goes. Amendment 08 §3 (mist as veils) is held for the contact view.
- **2.** The cup stands empty on the tray at rest; opening about pours
  tea from the kettle and then the cup grows. The about text is cut
  down and re-arranged (the text itself is in a fact file: his to
  approve).
- **3.** The figure's form changes again: an abstract panda whose
  particles make a few brush strokes, after `d13-2`.

## What this overtakes

Amendment 04 §3 to §4 (the cartridge and its mist), amendment 06 and 07
§2 (the tea view's cup full of tea with a text box), amendment 04 §6
and 07 §3 (the panda's solid form), amendment 03 §5 and 08 §5 (the real
stems), amendment 02 §3's lantern ribs, amendment 01's name block as
built, and every "not drawn" rule for neighbours in amendments 03, 05
and 06.

## The questions put to him (2026-11-24), and his answers

Listed in the session's reply; his answers go here.
