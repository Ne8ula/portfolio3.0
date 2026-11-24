# Brief: direction 04, amendment 02, from round 11 (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. State in your
report which model you are. You write one design document; you write no
code and you do not score.

## Goal

Round 11 was the first scored round of your amendment 01 (rubric
revision 3; two fresh reviewers). Capped 7, 9, 8, 9, 10, 7, 8: impact,
UI uniqueness, aesthetics and consistency are under 9. Write
`docs/redesign-v4/direction-04-amendment-02.md`: rulings, buildable
without a further question, for the defects that need a design decision.
The run is unattended and the owner is not asked; he is looking at the
live site and has said one thing since: "Frame time not important right
now, I just want to see the visuals first." Visuals first.

## Read (keep it to this)

- `docs/redesign-v4/reviews/25-round-11.md`, all of it (the reviewers'
  words, the ranked defects, what must not change, the orchestrator's
  audit).
- `docs/redesign-v4/owner-direction-08.md` and `-07.md` (his words; they
  win), and your own `direction-04-amendment-01.md` (what was built
  from; you amend it).
- `docs/redesign-v4/rubric.md`: axes 1, 3, 6 and 7 and the caps H2, H3,
  H11. Aim every ruling at a clause quoted in the review.
- Images, eighteen at most. In `docs/redesign-v4/captures/round-11/`:
  `E3-main-V16-dark.png`, `E3-main-V16-dark-320.png`,
  `E3-main-V16-light.png`, `EX-rain-main-V16-dark.png`,
  `EX-focus-project-link-V16-dark.png`,
  `EX-focus-summary-row-V16-dark.png`, `E9-summary-first-V16-dark.png`,
  `E8-contact-V16-dark.png`, `E11-3-ready-V16-dark.png`,
  `E5a-crate-V16-dark.png`. The owner's pictures in
  `docs/redesign-v4/refs/owner/`: `owner-6-glass-pagoda-silhouette.png`,
  `owner-8-red-lantern-interior.png`, `owner-1-glass-turntable.png`,
  `owner-3-bamboo-glass-tearoom.png`, `owner-5-bamboo-shadow-blur.png`,
  `d07-3-animus-guide-b.jpg`. Two references of your choice from
  `docs/redesign-v4/refs/` (the bar a 9 is judged beside).

## What to rule (one section each, his or the reviewer's sentence quoted first)

1. **The bar over scrolled content.** On a scrolled project page the h1
   runs through `CONTACT`, `ASK` and the records index; on the scrolled
   summary the covers stand behind the bar's words. Direction 04 §5 gave
   the bar "no ground of its own". The owner: "The current header design
   feels nice." Rule how the bar stands when page content passes under
   it, without changing its form (candidates: a ground of mist that is
   there only when content lies beneath; a reserved band; the bar
   leaving with the page), on DOM pages and over the canvas alike. The
   rubric's axis 3 names glass panels and blur as the standard kit.
2. **The bamboo.** Three sentences pull: direction 07, "why did the
   bamboo screen just disappear, there's just a few leaves in the
   background"; direction 08, "Bamboo feels too cartoonish"; the
   reviewer, "repeated bamboo leaf fans ... substantially more
   patterned, less spare" than owner-6 and "separated stems and leaf
   fans against a wall-like field, not a clearly legible screen
   structure". Rule a bamboo screen that a stranger calls a screen, that
   is spare beside owner-6, neither cartoon nor wallpaper: its
   structure, where it stands in the frame and where it leaves the wall
   bare, how many forms, how they differ, tone and softness; and what
   rain may add to it before the frame is "busy" (streak and ring
   counts).
3. **Light that has shape.** The reviewer: the lantern is "a flat orange
   polygonal mass" beside owner-8's "luminous lantern and articulated
   shadows"; the record "reads as opaque mint bands rather than
   owner-1's luminous glass depth". Rule the lantern's body (ribs,
   gradient, core, what its paper shows) and the record's glass (depth,
   rim, what shows through it, its highlight) in things the print pass
   can do; hold L2 at 3:1 or less and no clipping. The table top's
   light still reads orange-brown: say whether its hue or its extent
   changes.
4. **Dark detail.** "E3's standing sleeve, table supports/reflection":
   the front cover is nearly illegible at night and the sleds merge with
   the dark. Rule how much light the front sleeve's cover gets and from
   where (the cover is the record's identity: axis 5), and how the sleds
   and their mirror image separate from the pool, without losing the
   dark.
5. **The pool in clear weather** reads as a gloss floor (the builder's
   own account; the reviewer accepted it as "one clean ground"). Rule
   one thing that makes it water without rain and without business.
6. **The figure's fragments** are "coarse" beside the Guide frame;
   "refinement, not removal". Rule the refinement (size, count, edge,
   the light on them), keeping head, shoulders and taper.
7. **The contact card** lies over the gourd and the tea at V16 (it was
   moved to clear the lantern and the player), and the road reviewer
   calls contact "predominantly a panel reveal rather than an object
   transformation". Rule where it stands at V16, V21 and V32 so that it
   covers no object, and whether something in the scene answers when it
   opens.
8. **The recruiter page's picture**: its wavering left and lower edges
   tripped H11 ("a wavering or squiggly edge on any chrome"). Rule the
   edge (clean, or edgeless mist), the same on every plate.
9. One line each: the answer's write-in ("words sliced horizontally"
   mid-way); the records index asking the visitor to decode numerals;
   `/projects` rows losing alignment where a role wraps.

## Deliverable and acceptance

`docs/redesign-v4/direction-04-amendment-02.md`, 140 lines at most, in
amendment 01's form: a short head (what it replaces in amendment 01 and
direction 04), the sections above with numbers (u, c, mm, tokens by
name, ms, counts), a script test and a reviewer question for each, a
**Fallback** on every ruling that may not survive a render, then "Order"
by lane, "Not checked", "Assumed". Nothing the review lists under "What
must not change" is touched. Nothing the owner approved (the header's
form, the table's layout, mist, the pool, the console table, the small
lamps, the square crate, streak rain, the drafted awning) is redesigned;
rulings refine. Stack as before: imperative three.js, the light inside
the print pass, no new package; facts untouched; dark first.

Lanes for "Order": scene engineer (`components/feed/scene/**`,
`contract.ts`, plates, scene spikes); stage engineer
(`components/feed/stage/**`, `components/notes/**`,
`components/print/covers.ts`, `app/**`, `tests/unit/**`, capture
scripts).

## Rules

Write only that one file; save it as soon as its first sections exist.
Do not edit `rubric.md`, the owner-direction files, the review, DESIGN.md,
RESUME.md or any code.

## Report (short)

Model; the file and its length; each section in one line; the two
rulings most at risk with their fallbacks; what you did not check.
