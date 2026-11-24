# Brief: direction 04, amendment 01, from the owner's checkpoint answer (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. State in your
report which model you are. You write one design document; you write no
code and you do not score.

## Goal

The owner looked at the first cut of `direction-04.md` at the checkpoint
and answered. His answer is `docs/redesign-v4/owner-direction-08.md`: his
words are quoted there in full and they win over everything else. Write
`docs/redesign-v4/direction-04-amendment-01.md`: the build spec that turns
every sentence of his answer into something two engineers can build
without asking a further question. After it the run is unattended: nobody
asks him anything, and fresh reviewers score the result against
`rubric.md` (revision 3) until every axis is 9 or above.

## What he said, in short (read the file for his words)

Stands: the header ("feels nice"), the table's layout ("right place,
enough air"), mist ("works"). Changes: the rain ("does not feel
realistic": more detailed ASCII, or another kind of rain); the CRATE view
("the covers should be directly facing the viewer"); the bamboo ("too
cartoonish"); the two free panes behind the table ("two weird silk
screens ... strange"); the table ("too simple and minimal, make it
retrofuturist, and modern in that way"; "more creative"); the awning
(the lantern's light shows on it though it blocks the lantern; its
building animation "smoother, with more blueprint lines"); the figure
("doesn't have a form, and does not look like the ac shadows guide
reference image ... more aesthetic"); strokes ("a bit more"); light
("more, smaller lighting sources, also warm lighting like the lantern";
"more cinematic"; "considering replacing the foreground (maybe ... a
reflective pool that the table is standing on"); the bar's needle ("more
realistic").

## Read (keep it to this)

- `docs/redesign-v4/owner-direction-08.md`, all of it; then
  `owner-direction-07.md` (his earlier words; 08 wins where they differ).
- `docs/redesign-v4/direction-04.md` (what was built from; you amend it).
- `docs/redesign-v4/rubric.md`: "Owner's sources (revision 3)", axes 1, 3,
  4 and 6, the hard caps H2, H3, H9, H10, H11, and "Reviewer rules".
- `docs/redesign-v4/RESUME.md`, only the section "Run B" (its B2 entries
  list what was built, every kept fail and what the orchestrator saw).
- `docs/redesign-v4/captures/b2-scene/PROGRESS.md`: its top note and the
  list of what exists (how the light pass, the gourd and the figure are
  built), so that your rulings fit the scene as it is.
- Images, twenty at most. The first cut, in
  `docs/redesign-v4/captures/b3-checkpoint/`: `C1.png`, `C2-right.png`,
  `C3.png`, `C4-about.png`, `C5.png`, `C6.png`, `C8.png`, `C9.png`,
  `C12.png`. The rain and awning he saw, in
  `docs/redesign-v4/captures/b4-owner-08/`: `MAIN-rain-dark.png`,
  `awning-build-3500ms.png`. His pictures, in
  `docs/redesign-v4/refs/owner/`: `d07-2-animus-guide-a.jpg` to
  `d07-5-animus-guide-d.jpg` (the figure), `owner-8-red-lantern-interior.png`
  and `owner-1-glass-turntable.png` (the light), `owner-3-bamboo-glass-
  tearoom.png` and `owner-5-bamboo-shadow-blur.png` (the bamboo),
  `d03-5-rain-lines-ripples.png` (rain), `d04-2-lit-roof-on-poles.png`
  (the awning), `owner-6-glass-pagoda-silhouette.png`.

## Deliverable

`docs/redesign-v4/direction-04-amendment-01.md`, 200 lines at most, in
direction-04's form: a short head (standing; what it replaces in
direction 04, by section), then one section per subject, each opening
with his sentence quoted, then the ruling in numbers (sizes in u or mm,
tokens by name, timings in ms, counts), then its tests (one line a script
can measure; one question a cold reviewer is asked and the words that
pass or fail). Then: "Order" (the build split into the two lanes below,
most valuable first so a cut loses the end), "Not checked", "Assumed".

Sections it must have:
1. **The table**, retrofuturist. Its form, parts and detail, what makes
   it this site's and not a stock sci-fi desk; it still carries crate,
   player, gourd and tea, left to right, with the air he approved; it is
   fully modelled (sides, back, supports, ground contact) for H2.
2. **The light**: the small warm sources (what each is, where, how
   bright against the lantern), and what "cinematic" means here in
   things one can build (contrast, depth, where the eye lands first).
   Hold H3 (L2's A:B at 3:1 or less; aim 2.6) and no clipping.
3. **The foreground.** Rule on the reflective pool: take it, or say what
   else and why. If taken: its extent at V16, V21 and V32 (a pool whose
   edge ends inside the frame at one width and not another trips H2),
   what it reflects, how rain meets it, how it reads in the light theme,
   and the cheapest honest construction in imperative three.js inside
   the print pass (no new package, no post-processing library).
4. **The room**: the two free panes go (or say what replaces them); the
   bamboo no longer cartoonish (what changes: proportion, leaf size and
   count, softness, tone, movement), after his two bamboo pictures.
5. **Strokes**: "a bit more" than four: which, where, how many; still
   far from H11 (strokes on every face).
6. **CRATE**: the covers face the viewer. The pose, how the sleeves are
   browsed and one chosen, what else is in frame, the title said once.
7. **Rain**: choose one of his two roads and rule it fully (form, size,
   density, speed, depth, how it meets the table, the pool and the
   awning, where it keeps off the lettering). It must read as rain to a
   stranger at a glance.
8. **The awning**: correct occlusion of the lantern and its light; what
   the lantern lights when the awning is up; the build animation
   (blueprint lines: which lines, in what order, over how long, eased
   how), and its removal.
9. **The figure**: a readable form in the manner of his four Guide
   frames (open them; say what in them makes the Guide read as a figure
   and as beautiful: silhouette, density, light, colour, motion), built
   as this site's own figure from the gourd. No game's or film's
   character is copied; say exactly where that line runs.
   Rise, hold, the answer to a chosen question, close. Shard count,
   sizes, colours, glow, its light on the scene.
10. **The bar's needle**, more realistic; nothing else of the bar moves.
11. **What stands**, and which of direction-04's tests are replaced
   (for one: "three things glow and no fourth", "four strokes", the
   one-hex floor, if your rulings change them).

Also rule, in a line each, on these left open at the checkpoint: the tea
set built at 1.55 times in place of a smaller player; DECK showing no
wall; the band's leader crossing the crate in DECK; the contact card's
panel cutting the lantern; T1 and T2 cutting the gourd and the lantern.

## Acceptance criteria

- Every sentence of his answer is quoted at the head of a section that
  answers it. Nothing he did not mention is redesigned.
- Where his sentences pull against each other or against directions 06
  and 07 ("too busy", "minimal and modern", "just some of them placed
  strategically" against "more creative", "a bit more", "more lighting
  sources", "more cinematic"), say which wins and why. His later word
  wins, but H11 still caps a busy picture.
- Each ruling can be built without another question and has a script
  test and a reviewer question.
- Stack: imperative three.js `^0.184`, the light inside the print pass;
  no React Three Fiber, WebGPU, TSL or new package. Facts untouched.
  Dark first; the light theme gets constants and is tuned second.
- You have no render. Say what you could not check, and name the two or
  three rulings most likely not to survive the build, with the fallback
  for each.

## The two lanes (for "Order")

Scene engineer: `components/feed/scene/**`, `components/feed/contract.ts`,
`public/v4/plate-*.png`, the scene spike scripts. Stage engineer:
`components/feed/stage/**`, `components/notes/**`, `components/print/
covers.ts`, `app/**`, `tests/unit/**`, the capture scripts.

## Rules

Write only `docs/redesign-v4/direction-04-amendment-01.md`. Do not edit
`rubric.md`, the owner-direction files, DESIGN.md, RESUME.md or any code.
Save the file as soon as its first sections exist and keep saving, so a
cut loses the end and not the whole.

## Report (short)

Model; the file and its length; each section in one line; the rulings
most at risk; what you did not check.
