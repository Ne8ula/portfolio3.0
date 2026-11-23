# Brief: direction 04, from the owner's direction 07 (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are. Write the file as soon as you
have the rulings, then refine it, so a cut loses little.

## What happened

After nine scored rounds the owner looked at the site and said: "the
result right now feels too busy. However, I do like the ink shaders,
just make it more minimal and modern like the modern chinese reference
images ive attached as well as remember to retain that jazz bar
lighting, its straying further away from it." He then answered eight
questions in detail, with six images. His words are in
`docs/redesign-v4/owner-direction-07.md`. **That file is your problem
statement and it wins over every amendment you wrote.** He also asked
for a new rubric: `docs/redesign-v4/rubric.md` is now revision 3 and is
the finish line.

## Goal

Write `docs/redesign-v4/direction-04.md`, 170 lines at most: one
document an engineer can build from without asking, replacing
amendments 08 to 11 where it differs and saying so. It is the spec for a
**first cut that the owner will look at before anything is finalized**
(his words: "Do a checkpoint before I finalize, and then I will do
fully unattended again"), so it ends with the checkpoint set.

## Read first

- `docs/redesign-v4/owner-direction-07.md` whole, and
  `owner-direction-06.md`, `owner-direction-05.md`.
- `docs/redesign-v4/rubric.md` (revision 3): "Owner's sources", axes 1,
  3, 4 and 6, the caps H2, H3, H5, H9, H10, H11, and "What revision 3
  changed".
- `docs/redesign-v4/direction-03-amendment-11.md` §1 A (the line
  candidate he picked to start from) and §3;
  `docs/redesign-v4/reviews/21-probe-1-ink.md` and
  `reviews/22-probe-bar.md` (how a cold reader named each candidate).
- `CLAUDE.md` (the site as built: shots, routes, modules).
- Images, 20 at most. His references, in
  `docs/redesign-v4/refs/owner/`: `owner-6-glass-pagoda-silhouette.png`,
  `owner-8-red-lantern-interior.png`, `owner-1-glass-turntable.png`,
  `owner-3-bamboo-glass-tearoom.png`, `d07-1-header-squiggly-foot.png`,
  `d07-2-animus-guide-a.jpg` to `d07-5-animus-guide-d.jpg`,
  `d07-6-gourd.png`. The site now, in
  `docs/redesign-v4/captures/round-10/`: `E3-main-V16-dark`,
  `E3-main-V16-light`, `E5a-crate-V16-dark`, `E5c-deck-V16-dark`,
  `E8-contact-V16-dark`, `E11-2-open-V16-dark`,
  `E6-songofmaka-first-V16-dark`. The line candidate:
  `docs/redesign-v4/captures/r11-bakeoff/src-a/E3-dark.png`,
  `E3-light.png`.

## What the document must rule (his words decide each)

1. **The picture.** "Line but with ink strokes at the important stuff";
   "the ink marks are wayy too much, just some of them placed
   strategically"; minimal and modern after the glass pagoda poster.
   Say exactly which strokes exist in the main shot and where (a count),
   and that nothing else is marked. No wobble on every edge.
2. **The room.** "why did the bamboo screen just disappear, there's
   just a few leaves": the bamboo screen as a screen (his earlier words:
   a wall-to-wall frosted jade glass wall with bamboo leaf shadow, wider
   than the desk); glass with the layered depth of the pagoda poster.
   "the floor is all weirdly colored and shadowed": one clean ground.
3. **The objects.** "objects in the scene is enough, but place it with
   more space between them"; "confused why the vinyl boxes is on the
   ground, the vinyl boxes and the vinyl player is really big". Rule
   where the record boxes stand, the sizes of boxes and player against
   the table and tea set, and the spacing, in the main shot and the
   other shots that show them. The road (crate, record, deck, notes) is
   not cut; say what moves in each shot.
4. **The light.** "Dark by default. Light theme stays but is tuned
   second. The current lighting feels baked in, real time lighting
   might make it look like the jazz bar image": the red lantern
   interior, "with the objects" glowing as the glass turntable does.
   Rule the lights (what is lit, by what, what glows, what falls into
   dark), what moves in real time, and how ink line and flat tone sit
   with real light. Hold: lettering legible; rubric H3 (desk-top ratio
   at most 3:1, nothing clipped); the stack is imperative three.js with
   a custom print pass, no React Three Fiber.
5. **The top bar.** "The squiggly lines of the header ... looks badly
   made"; "I like the vinyl header angle, but make it so that there is
   one big pointer swapping the different selections, instead of
   spawning a small vinyl pointer for each option. and make the vinyl
   spin on the header"; "Make it simple, remember the glass/
   glassmorphism details of the glass pagoda silhouette"; "Night/Day
   toggle could be a unique display rather than bundled up with the
   rest of the choices"; "too many use cases of the turntable pointer".
   Rule the bar, the pointer's travel, the Night/Day display, where
   weather goes, and where else the tonearm may still appear (the fewer
   the better). Hold: rubric H2's bleed rule (a form that runs off the
   edge must do so alike at every width), H5's crop standard, H11.
6. **No idle cue**, and no repeated information: "you repeat a lot of
   the same information when it's viewable on different parts". List
   what is said twice today in each main state and which one goes.
7. **Components in the site's material.** "we can still use UI
   components when needed ... instead of shades, it could be like a
   chinese fog, like those chinese traditional paintings." Rule the
   mist scrim and name the two or three components that use it (the
   contact overlay, the gourd's interface, any lightbox).
8. **The gourd and its figure.** "the user clicks on the 问 ? chinese
   gourd ... imagine a genie (like from Aladdin) coming out of the gourd
   (but with the animation of the animus guide ...), with the
   appropriate camera angle moves, etc, and new interface." Rule the
   gourd on the desk; the rise in ordered beats with times and the
   camera move; what the figure is made of in this site's material (the
   manner of his frames, never their content: no likeness of any
   game's character, no blossom trees); the interface for the ready
   questions and answers (the answers are still the fact files' own
   strings; improvised answers still show a designed unavailable
   state); how it closes; reduced motion; what the URL `/?ask=1` shows.
9. **Pages.** "fine for now, change it to fit the new design
   interactions though if needed": only what items 5 to 8 force.
10. **The checkpoint set**: the eight to twelve stills and the live
    routes the owner will be shown, each with what it is meant to prove,
    and at most five questions to put to him. And **what the first cut
    leaves out** (so two engineers can build it in one turn each: one
    on `components/feed/scene/**`, one on the stage, pages and capture).

## Rules

- You write the one file and nothing else: no code, no edits to the
  rubric, the fact files or earlier documents.
- Quote the owner where a ruling leans on him; invent no fact, number of
  projects or imagery. Chinese on screen only from his confirmed set
  (壹 to 玖, 问, 答, 渝, 熊浩辰, 晴, 雨, 唱片, 联系); the gourd carries 问.
- Minimal is the test of every ruling: where you can rule less, rule
  less. Where two of his sentences pull against each other, say which
  wins and why.
- Give script tests where a number exists and one reviewer test per
  section, as before, but keep them short: the first cut is judged by
  his eye at the checkpoint.
- End with "Not checked" and "Assumed", honestly: you have no render.

## Report (short)

Model; the file; each section in one line; the checkpoint set; the five
questions; what is most likely to fail in the build; what you did not
open.
