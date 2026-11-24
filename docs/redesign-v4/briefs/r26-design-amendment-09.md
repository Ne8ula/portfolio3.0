# Brief: direction 04, amendment 09: owner direction 13 (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. State in your
report which model you are. One design document; no code; you do not
score.

## Goal

The owner tested the live site and gave ten points, then answered
twelve multiple-choice questions and added that the site "runs laggy"
(`docs/redesign-v4/owner-direction-13.md`: his words, the questions with
their options, his answers, seven pictures; they win over every
amendment, every reviewer and you). Write
`docs/redesign-v4/direction-04-amendment-09.md`, 170 lines at most: ONE
build spec for all of it, so two engineers build without a further
question. The run is unattended: nobody asks him anything more.

**Write the file in stages: save after the head and each section** (an
earlier instance on another brief lost everything to a network
timeout). If the file exists when you start, continue from where it
stops.

## Read (keep it to this)

- `owner-direction-13.md`, all of it. For context only, "His words" in
  `owner-direction-09.md` to `-12.md`.
- `docs/redesign-v4/reviews/27-round-13.md` (what the last reviewers
  marked; "What must not change"; "Change of approach").
- Your amendments: `direction-04-amendment-08.md` (what stands of it is
  yours to say), `-06.md` and `-07.md` §2 (the tea view as built),
  `-04.md` §1 to §6 (the contact card, the panda as built), `-03.md`
  §5b (water as built).
- `rubric.md`: axes 1, 4, 6 and caps H2, H10, H11 (the result is scored
  again when built).
- In `docs/redesign-v4/captures/b5-scene/PROGRESS.md`: the newest run's
  section (the print shader's size, what was moved out of it, time to
  ready), so that nothing you rule enlarges the fragment program.
- Images, twenty at most. His: `docs/redesign-v4/refs/owner/d13-1` to
  `d13-7` (seven files; open all), `d09-2-jade-vinyl-material.png`. The
  site, in `docs/redesign-v4/captures/round-13/`:
  `E3-main-V16-dark.png`, `E3-main-V16-light.png`,
  `E8-about-V16-dark.png`, `E8-contact-V16-dark.png`,
  `E11-3-ready-V16-dark.png`, `E5a-crate-V16-dark.png`,
  `E7-projects-V16-dark.png`, `EX-rain-main-V16-dark.png`,
  `E3-water-0.png`.

## What to rule (one section each; his sentence and his answer quoted first)

1. **Water** (point 1; answer 1B "ensure the lighting is also properly
   reflected"; `d13-6`, `d13-7`: "what it should feel like (not the
   color) but the reflections, the water ripples, how the water
   actually looks like"). Noticeably lighter and jade-tinted; the
   table's whole mirror image; reflections broken into level ripples
   that grow toward the viewer; rings round what stands in it; the
   lantern, valves and far lamps reflected as light. Say what in his
   two pictures makes water read (open them) and rule a construction
   that costs little: he also says the site is laggy.
2. **The tea** (point 2; answers 2A "make the interaction feel like the
   user is drinking the tea slowly, also fix the steam, it's weird",
   3A; `d13-1`). The cup empty at rest; the pour from the kettle; the
   cup grows; looking down into it, three or four translucent layers
   like stacked panes (frames, depth, colour deepening downward), each
   carrying one block (introduction, skills, now); stepping down one
   layer at a time while the level falls as if drunk; the last layer an
   empty cup; the return. The steam re-ruled. The text is draft B (in
   the direction file), cut into the layers "creatively, to indicate my
   skills, my introduction": every word still DOM text from
   `lib/portfolio/profile.ts` (`about` paragraphs, `capabilities`,
   `targetRole`, the names) with its `data-fact`; you arrange, you do
   not write.
3. **The panda** (point 3; answers 5A, 6A "Idle look"; `d13-2`). An
   abstract panda of a few brush strokes whose marks are made of the
   particles: which strokes (ear blots, eye patches, nose mark, the
   sweeping body strokes, spatter), how particles make a dry-brush
   stroke, the rise from the gourd as strokes being laid, the idle look,
   the turn to a hovered question, the answer, the close; pale jade and
   glowing by night, ink-black by day. H10 must still pass (a figure
   rises from the gourd and answers).
4. **The lantern without ribs** (point 4), still not "a flat orange
   polygonal mass" (round 11): its shape by gradient and paper alone.
5. **Bamboo** (points 5 and 9; answer 7A). More short bamboo as shadows
   on the glass wall, the present shadows kept; the three real stems
   removed; rain no longer "too busy". Amendment 08 §5's leaves are
   void.
6. **Contact** (point 6; answers 8A, 9A "Like blurred out of focus").
   The card or cartridge from the gourd rebuilt as a physical,
   skeuomorphic object with five pressable buttons and a way out, not
   "messy"; nothing laid over the scene; the room behind out of focus
   (how, cheaply; which pixels blur; the gourd stays sharp). Every
   label DOM text from the profile with its `data-fact`; no third-party
   logo (his earlier answer); 44 px targets; keys; focus.
7. **Nothing is removed** (point 7). In the crate, sleeve, tea, ASK and
   contact views every object stays drawn; the others are not
   clickable until Escape or the bar. Rule each view's pose so that
   what the frame cuts is cut the same way at V16, V21 and V32 (a bleed,
   not a clip, under H2), and how "not clickable" shows.
8. **The projects list into the scene** (point 8; answer 10A): "a clean
   transition between the project's page to any of the 3D scene,
   especially ... to taking the vinyl out". From `/projects`, a click
   on a record becomes the scene taking that vinyl out; and from the
   scene into `/projects` (amendment 07 §7's deal may serve); what is
   seen while the scene loads if `/projects` was loaded directly.
9. **The name block** (point 10; answers 11D "not too large, the desk
   is still the main focus ... more design-focused rather than listing
   the three texts", 12B; `d13-3` to `d13-5`). A designed block: the
   name, 熊浩辰, the role, the capabilities as small labelled cells, a
   few of the scene's things on or beside the lettering, and one
   introductory line. Propose THREE candidate lines in his voice
   ("personable and not AI jargon ... like Hi! Welcome to my portfolio
   ... or something on theme, like welcome to my project player"),
   mark one as the default to build; the line is interface wording that
   states no fact. Its size against the desk; its place; day and night;
   the plain pages.
10. **Speed** ("the website currently runs laggy ... ensure it optimize
    it"). A budget every other section must meet: a frame at 1920×1080
    within 16.7 ms on the owner's machine in every view; ready within
    3 s on a first visit; nothing rendered while nothing moves except
    what must. Say which of your own rulings cost the most and what is
    given up first.
11. **What stands**: of amendment 08 (the jade bake-off, the light
    theme, the sheet's turn stand unless you say otherwise; its mist
    for contact and its stems' leaves are void; rule whether ASK keeps
    any mist), and one line on each kept fail of round 13 that this
    direction cures or leaves.

## Deliverable and acceptance

In the amendments' form: a head (what it replaces), the sections with
numbers (u, c, mm, tokens by name, ms, counts), a script test and a
reviewer question each, a **Fallback** on every ruling that may not
survive a render, "Order" by lane with the most valuable first
(scene: `components/feed/scene/**`, `contract.ts`, plates, scene spikes;
stage: `components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, capture scripts), "Not checked", "Assumed". Every
sentence of his ten points and twelve answers is quoted at the head of
the section that answers it. Nothing in the review's "What must not
change" is lost without saying so. Stack: imperative three.js, no new
package, nothing added to the print shader's fragment program beyond
what the newest PROGRESS section says there is room for.

## Rules

Write only that one file. Edit no other document, no code, no fact
file.

## Report (short)

Model; the file and its length; each section in two lines; the three
candidate lines and which is the default; the two rulings most at risk
with their fallbacks; what you did not check.
