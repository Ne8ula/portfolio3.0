# Brief: direction 04, amendment 05: the sleeve opens like a book; the disc leaves it believably (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. State in your
report which model you are. You write one short design document; you
write no code and you do not score.

## Goal

The owner looked at the sleeve view on the live site and said
(`docs/redesign-v4/owner-direction-11.md`, his words in full):

> It should be flipped, like a book, not taken out. Also the vinyl is
> being clipped with the vinyl cover, try to make it more realistic. Its
> glitching and clipping.

Amendment 03 §1 took "the slide" (the insert leaves the sleeve's mouth
and comes back over the cover, an L of the cover left showing). He
rules the other way. Write
`docs/redesign-v4/direction-04-amendment-05.md`: a short spec that
replaces amendment 03 §1's "The frame" (as far as the L and the two
squares go), "Beats" from 300 ms on, and "The slide", and rules the
disc's leaving of the sleeve. One scene engineer builds it without a
further question. The run is unattended.

## Read (keep it to this)

- `docs/redesign-v4/owner-direction-11.md`; `owner-direction-09.md`
  answers 1 to 4 (the view he asked for; the ATLUS manner).
- `docs/redesign-v4/direction-04-amendment-03.md` §1 only.
- In `docs/redesign-v4/captures/b5-scene/PROGRESS.md`, section "### 1.
  The sleeve view" of the note for the stage (what the scene gives the
  stage today: `insertMin`/`insertMax`, `sleeve*`, `insertHome()`, the
  `busy` window, `info().sleeve.phase`).
- Images, eight at most: `docs/redesign-v4/captures/b5-owner-11/
  sleeve-open-sheet.png` (twelve frames of the opening as built, read
  left to right, top to bottom; the first shows the disc cutting
  through the cover's right edge; the third shows white square specks
  in the air over the table; the fifth the blank insert sliding out),
  `flight-1138ms.png`; `docs/redesign-v4/captures/b5-stage-run2/
  E5c-sleeve-dark-V16.png` (the view at rest as built);
  `docs/redesign-v4/refs/owner/d09-1-vinyl-insert-liner-sheets.png`.

## What to rule

1. **The book.** "flipped, like a book, not taken out". What the object
   is now (a gatefold sleeve: a cover that opens on a spine, with the
   project's text printed inside it; say what a stranger would call
   it), where its spine is, which way the cover turns, how far, and
   what is seen of it once open, given that the view keeps half the
   screen with the player and the crate in the other half (direction
   09): the opened cover may swing past the frame's edge, or stand
   foreshortened at the spine, but the open page keeps the text's
   place. What is printed on the cover's inside face (nothing that
   states a fact; the canvas carries no lettering). How the chosen
   record's identity stays on screen once the cover has turned (rubric
   axis 5: "the chosen record's art, colour or title is on screen").
   The turn itself in the manner he named (staged, with weight: the
   lift at the fore edge, the swing, the settle, the camera answering),
   beats in ms, easing; the page's shading as it turns; closing it
   (back to the crate; the next record); any key cutting to the end;
   reduced motion as a cut.
2. **Keep the stage's contract.** The stage's DOM text sits on a box
   the scene names `insertMin`/`insertMax` and shows only while
   `insertHome()` is true, after `busy` falls. Keep those names, that
   box at rest (or say exactly how it moves, in u at V16) and those
   signals, so the DOM needs no rebuild; say what the box now is in the
   fiction (the inside page). Say what replaces the L in the stage's
   layout if anything of the DOM depended on it.
3. **The disc.** "the vinyl is being clipped with the vinyl cover ...
   Its glitching and clipping." Rule the record's leaving of its sleeve
   and its flight to the platter so that no surface of one passes
   through the other in any frame: the order (it is drawn straight out
   of the sleeve's mouth until wholly clear, then turns flat, then
   travels and lowers onto the spindle), clearances in mm, timings,
   what the arm does meanwhile, and how this fits before or with the
   cover's turn. One disc only on screen (the first frame as built
   shows a disc's outline at the sleeve and a second on the platter):
   say where the single disc is at each beat. The white square specks
   in the air during the flight: say whether they go (the brief's view:
   they read as a glitch) or what they become.
4. **Tests and frames.** A script test for each (no pixel of the disc's
   mask inside the sleeve's mask except within its mouth while leaving;
   one disc mask per frame; the cover's turn monotonic; the text box
   unmoved at rest), the ordered frames a reviewer needs, and the
   reviewer's question ("How does the text appear?" passes on opened,
   turned or flipped like a book or a gatefold; fails on slides out,
   pulled out, a panel).

## Deliverable

`docs/redesign-v4/direction-04-amendment-05.md`, 60 lines at most, in
the amendments' form: a head (what it replaces in amendment 03 §1; what
of §1 stands: the insert's layout, index, parts, scrolling, needle and
band, the arc, records and the crate, URL, focus), the sections above
with numbers, a **Fallback** for each ruling that may not survive a
render, "Not checked", "Assumed". His sentence is quoted at the head of
each section it governs. Stack as before: imperative three.js, no new
package. Nothing else of amendment 03 or 04 is touched.

## Rules

Write only that one file; save it as soon as its first section exists.
Do not edit any other document or any code.

## Report (short)

Model; the file and its length; each section in two lines; the ruling
most at risk with its fallback; what you did not check.
