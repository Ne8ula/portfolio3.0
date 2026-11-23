# Redesign v4 — owner direction 07 (2026-11-23)

The owner told the orchestrator to "Ask clarifying questions before you
generate a new prompt a fresh new round of rubrics and start implementing
and creating the fixes again", was asked eight, and answered them with
six images. This file quotes him in full. It outranks every amendment,
`rubric.md` revision 2.3 and every agent's reading, and it adds to the
earlier owner-direction files; where it and they differ, this one wins.

## The images he attached (kept locally in `refs/owner/`, not tracked)

| File | What it shows |
|---|---|
| `d07-1-header-squiggly-foot.png` | His own screenshot of the present top bar's wavering lower edge and thin slanted lines |
| `d07-2-animus-guide-a.jpg` to `d07-5-animus-guide-d.jpg` | Four frames of "The Guide" from the Animus scenes of Assassin's Creed Shadows: a figure made of glowing white-blue fragments that form, shift and break apart, on a near-black field with two dark-pink blossom trees, drifting particles, thin reticle marks and one line of caption text |
| `d07-6-gourd.png` | A Chinese bottle gourd on a small black stand, a brushed black 酒 on its upper bulb, an ink figure drawing on its lower bulb, a rope and a small second gourd tied to it |

References only: nothing from them is reproduced on the site.

## The questions and his answers, in his words

**1. Which references?**

> I mainly mean the glass pagoda silhouette. For jazz bar lighting, I
> meant moreso the red lantern interior with the objects have the glowing
> glass turntables.

**2. What is "too busy"?**

> The squiggly lines of the header is certainly unique but looks badly
> made and squiggly. It is unique in a bad way. There is also too many
> use cases of the turntable pointer. Night/Day toggle could be a unique
> display rather than bundled up with the rest of the choices. Pick a
> Record should not be there. As for the ranking, the ink marks are wayy
> too much, just some of them placed strategically. b) objects in the
> scene is enough, but place it with more space between them. Im also
> confused why the vinyl boxes is on the ground, the vinyl boxes and the
> vinyl player is really big for some reason. Also I want to change the
> question single into this interaction loop, the user clicks on the 问 ?
> chinese gourd (6th image), and after the user clicks the gourd, imagine
> a genie (like from Aladdin) coming out of the gourd (but with the
> animation of the animus guide from Assassin's Creed Shadows (2-5th
> image attached), with the appropriate camera angle moves, etc, and new
> interface. c) The interface on the miain the top bar is too busy. I
> like the vinyl header angle, but make it so that there is one big
> pointer swapping the different selections, instead of spawning a small
> vinyl pointer for each option. and make the vinyl spin on the header.
> d) this is fine for now, change it to fit the new design interactions
> though if needed.

**3. Which ink picture?**

> Line  but with ink strokes at the important stuff. Also why did the
> bamboo screen just disappear, there's just a few leaves in the
> background. Also the floor is all weirdly colored and shadowed.

**4. The jazz-bar light.**

> Dark by default. Light theme stays but is tuned second. The current
> lighting feels baked in, real time lighting might make it look like the
> jazz bar image please.

**5. The top bar.**

> Refer above to see my pointer/needle top bar. Make it simple, remember
> the glass/glassmorphism details of the glass pagoda silhouette.

**6. What may be removed?**

> Nothin needs to be cut (besides trhe idle cute, that's not really
> necessary), it's just rearrange the information, and also you repeat a
> lot of the same information when it's viewable on different parts. Take
> a look at this: https://www.nngroup.com/articles/ui-elements-glossary/,
> the UI needs to be create, but we can still use UI components when
> needed, for example, a lightbox/overlays would have a shade below the
> popup to shade the rest of the site, but instead of shades, it could be
> like a chinese fog, like those chinese traditional paintings.

**7. A new rubric, drafted for his approval?**

> Yes, approval not necessary.

**8. How he steers from here.**

> Do a checkpoint before I finalize, and then I will do fully unattended
> again.

## What it settles (the orchestrator's reading)

**The picture**
- Ink: the **line** candidate, "but with ink strokes at the important
  stuff". Ink marks are "wayy too much": "just some of them placed
  strategically".
- The minimal, modern Chinese reference is chiefly
  `owner-6-glass-pagoda-silhouette`; its glass detail is to be remembered
  in the bar too.
- **The bamboo screen comes back**: a screen, not "a few leaves".
- **The floor** is not to be "weirdly colored and shadowed".
- **Objects:** the set is enough; "more space between them". The record
  boxes are not to sit on the ground, and boxes and player are too big.
- **Light:** dark by default; the light theme stays, tuned second.
  Lighting in real time, not "baked in", after
  `owner-8-red-lantern-interior`, "with the objects" glowing as
  `owner-1-glass-turntable` does.

**The interface**
- **The bar:** the squiggly foot goes ("unique in a bad way"). He likes
  "the vinyl header angle". One big pointer that moves between the
  selections, not a small one per option; the vinyl in the header spins.
  Simple, with glass detail. Night/Day is its own display, apart from the
  other choices.
- "Too many use cases of the turntable pointer": the tonearm is used in
  too many places.
- `PICK A RECORD` goes; the idle cue is not needed.
- Nothing else is cut. Information is rearranged, and the same thing is
  not repeated where it is already in view.
- Ordinary interface components may be used where needed, made of this
  site's material: an overlay's scrim, for one, is mist as in Chinese
  traditional painting, not a shade.
- Project and summary pages: "fine for now", changed only to fit the new
  interactions.

**Ask**
- The question single is replaced. The model object is a **问 gourd**;
  clicking it lets a figure out of the gourd, as a genie leaves a lamp,
  animated in the manner of his four Guide frames (a figure of glowing
  fragments forming and shifting), with its own camera move and a new
  interface.

**Process**
- A new rubric, drafted by the orchestrator; his approval is not needed.
- One checkpoint with him before the design is finalized; after it, the
  run is fully unattended again.

## Not opened

His link, https://www.nngroup.com/articles/ui-elements-glossary/: no
agent in this session has a web tool. It is read as the standard
vocabulary of interface components (accordion, breadcrumb, carousel,
lightbox, modal, tooltip and the like).

## Supersedes

- Rubric 2.3's ink clause wording, its lamp method where real-time light
  needs otherwise, its E11 (the question single) and anything that
  rewards the tonearm on every control: see rubric revision 3.
- Amendments 08 to 11 on the bar, the washes, the lit band, the night
  wall and the single; direction 05's bar is refined by "one big
  pointer", "the vinyl spin", "simple", glass.
- `owner-direction-06.md` stands and is made exact by this file.
