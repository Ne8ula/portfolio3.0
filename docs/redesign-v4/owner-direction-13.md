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

## The twelve questions as put to him (2026-11-24)

1. How light is the water? A still night-dark, like black glass, a clear
   full mirror and visible ripples; B noticeably lighter and
   jade-tinted, reading as water at a glance.
2. The tea: what do the "layers of glass" hold? A looking down into the
   cup, three or four translucent jade layers, each carrying one block
   (introduction, skills, what he is doing now); B the layers are only
   the liquid's look, the text in one arrangement on top.
3. How does the layered text move? A step down through the layers one
   at a time, by scroll or arrows, the camera sinking into the cup; B
   all layers visible at once.
4. The about text. A draft A (about 82 words), and an agent may type
   exactly that into the file; B draft B (about 63 words), same
   permission; C he writes or pastes his own; D keep the text, only
   rearrange it.
5. The panda's strokes are made of: A pale jade glowing particles at
   night, ink-black by day, as a few brush strokes; B black ink
   particles in both themes.
6. Does the stroke-panda still move? A the strokes slowly redraw and
   drift, and it turns toward a hovered question; B it forms once and
   holds still.
7. "More short bamboos on the screen": A more short bamboo as shadows
   on the glass wall; B short real plants along the wall's foot.
8. The contact object: A keep a cartridge or card from the gourd,
   rebuilt as a physical object with five pressable buttons; B another
   object.
9. Behind the contact object: A nothing over the scene, the camera
   close on the gourd, the object held in front, the room out of focus;
   B the room dims.
10. "The project's page" in his point 8: A the `/projects` list of
    six; B the plain single-project page; C both.
11. The name on the desk: A huge lettering with the scene's things in
    and on the letters; B the name boxed and annotated; C a ruled
    poster grid; D a mix: a large brushed or blocky name with a few
    scene objects on it and small labelled cells for role and skills.
12. May the name block carry a line of his own? A only the fact file's
    strings; B he gives a short line.

Draft B, as shown to him in the session (three paragraphs):

> I'm Alex, a creative technologist and product designer based in New
> York City.
>
> Games taught me to watch people. At NYU I co-founded Silverjay Studio
> and co-directed Song of Maka, and the playtests hooked me more than
> the game did.
>
> Today, at Cornell Tech, I build AI characters that talk back instead
> of reciting lines. I make things for impact, and for beauty.

## His answer, in his words (with two more images)

| File | What it shows |
|---|---|
| `d13-6-water-frame-reflection.png` | A painted flat sea under towering clouds with an upright rectangular frame standing in it: the frame's mirror image is whole and wavers in level bands, the clouds' reflection breaks into bright horizontal ripples that stretch toward the viewer, and the far water is a calm sheet. |
| `d13-7-water-paper-boat-ripples.png` | The same manner of sea with a paper boat: concentric rings spread from the boat, its reflection lies under it, and the sky's reflection is cut into soft level ripples that grow larger near the viewer. |

> I've attached the reference photos for the water and what it should
> feel like (not the color) but the reflections, the water ripples, how
> the water actually looks like:
>
> 1B (ensure the lighting is also properly reflected), 2A (make the
> interaction feel like the user is drinking the tea slowly, also fix
> the steam, it's weird), 3A, 4B, 5A, 6A (Idle look), 7A, 8A, 9A (Like
> blurred out of focus), 10A, 11D (not too large, the desk is still the
> main focus, I just want it to be more design-focused rather than
> listing the three texts), 12B (make it sound personable and not AI
> jargon, make it introductory, like Hi! Welcome to my portfolio or
> something like that, or something on theme, like welcome to my
> project player, or something).
>
> Also the website currently runs laggy, I have GPU acceleration on,
> and with no games running. So ensure it optimize it.

## What the answers settle (the orchestrator's reading)

- **Water (1B):** noticeably lighter and jade-tinted; the table's whole
  mirror image; ripples and reflections in the manner of `d13-6` and
  `d13-7` (level bands that break and stretch toward the viewer; rings
  round what stands in it); and "the lighting is also properly
  reflected": the lantern, the valves and the far lamps lie on the
  water as they would. The colour of his pictures is not taken.
- **Tea (2A, 3A):** looking down into the cup, three or four
  translucent jade layers, each carrying one block; the visitor steps
  down through them one at a time, the camera sinking, and it is to
  "feel like the user is drinking the tea slowly" (the level falls as
  one reads). The steam is "weird" and is fixed. The cup is empty at
  rest and is poured before it grows (his point 2).
- **The about text (4B): draft B, and an agent may type exactly that
  text into `PROFILE.about` in `lib/portfolio/profile.ts`.** This is
  his explicit word for this one string array and nothing else in the
  fact files. He re-records his approvals himself afterwards (the
  approvals file is his alone).
- **Panda (5A, 6A):** an abstract panda of a few brush strokes made of
  particles, pale jade and glowing at night, ink-black by day; it has
  an idle look (the strokes slowly redraw and drift) and turns toward a
  hovered question.
- **Bamboo (7A):** more short bamboo as shadows on the glass wall, the
  present shadows kept; the three real stems go (his point 9).
- **Contact (8A, 9A):** still a card or cartridge out of the gourd,
  rebuilt as a physical object with five pressable buttons
  (skeuomorphic); nothing laid over the scene; the room behind "blurred
  out of focus".
- **Transition (10A):** the `/projects` list flows into the scene
  taking that record out.
- **Name block (11D):** a mix, "not too large, the desk is still the
  main focus", "more design-focused rather than listing the three
  texts".
- **A line (12B):** an introductory, personable line, "not AI jargon",
  such as "Hi! Welcome to my portfolio" or on theme, "welcome to my
  project player". He leaves the wording to be proposed. A greeting
  states no fact about him or a project, so it is interface wording
  (as `ENTER PLAY · ARROWS NEXT` is), not a fact-file string; the
  design lead proposes three and one is built, his to change.
- **Speed:** "the website currently runs laggy ... ensure it optimize
  it." This withdraws his earlier "Frame time not important right now":
  frame time and first load are now requirements.

## Assumptions taken (he is not asked again; the run is unattended)

- "Idle look" is the stroke-panda's resting motion; the four lazy poses
  of direction 10 are replaced by it.
- Blur behind the contact object is allowed although the site's rule
  has been "no blur": his word wins, for that view only.
- Skeuomorphic shading (bevels, soft shadows, highlights) is allowed on
  the contact object only.
- Amendment 08's jade bake-off, light-theme tuning and sheet turn are
  not touched by these points and go on; its mist for the contact view
  and its stems' leaves are void.

