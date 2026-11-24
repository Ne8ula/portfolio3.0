# Brief: DESIGN.md rewritten to the jazz bar as it stands (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), on branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. State
in your report which model you are. One document; no code; you do not
score and you rule nothing new.

## Goal

The owner opened this branch so that "agents dont have to waste extra
tokens browsing through previous iterations (the cockpit, and the
printing concept)" (`docs/redesign-v4/owner-direction-14.md`, answer
7A). `DESIGN.md` at the repository root is the visual system every
agent reads first, and it still describes the look before direction 04.
Rewrite it, whole, as the present state of the Chinese jazz-bar look:
what an engineer or reviewer must know to work on this site without
opening the amendments. 180 lines at most.

**Write the file in stages: save after the head and after each
section** (an earlier run lost everything to a network timeout). If the
file already has your new head when you start, continue from where it
stops.

## Read (keep it to this)

- The owner's words: "His words" and his answers in
  `docs/redesign-v4/owner-direction-07.md` to `-13.md`. They win over
  every other source.
- The spec as it stands: `docs/redesign-v4/direction-04.md` and
  `direction-04-amendment-01.md`, `-03.md` to `-08.md` (`-02` is
  superseded). A later amendment wins where it says so.
- `app/globals.css` (the tokens: every hex in your document comes from
  there, by its token name; invent none), `CLAUDE.md` ("Flow and URLs",
  "Rules that bite"), the present `DESIGN.md` (for what still holds),
  `docs/redesign-v4/rubric.md` (the caps H1 to H11, by name only),
  `docs/redesign-v4/reviews/27-round-13.md` ("What must not change").
- Images, twelve at most. The site, in
  `docs/redesign-v4/captures/round-13/`: `E3-main-V16-dark.png`,
  `E3-main-V16-light.png`, `E5a-crate-V16-dark.png`,
  `E8-about-V16-dark.png`, `E8-contact-V16-dark.png`,
  `E11-3-ready-V16-dark.png`, `E7-projects-V16-dark.png`,
  `EX-rain-main-V16-dark.png`. His: in `docs/redesign-v4/refs/owner/`,
  `d09-2-jade-vinyl-material.png` and two of `d13-1` to `d13-7`.

## What the document holds

Present state only: no history, no "previously", no ruling of your own,
no number that is not in a source. Each section ends with one line
naming its source (document and section, or file). Sections, in this
order or a better one:

1. The idea in a few sentences, in his words where he has them.
2. The palette: each token, its hex, its role, by night and by day;
   the rule that the hexes are identical in CSS, the shader's ink
   table, the cover painter and the plates.
3. Type: the faces and their roles; Chinese on screen only from the
   owner's confirmed set (name where the set is kept in code).
4. The two units (`--u` the scene's, `--c` the DOM's).
5. The picture: the line, the brushed strokes, the wash, the paper.
6. Light: the lantern, the small warm lights, shadow, the lamp ratio's
   cap.
7. Materials: jade, glass, paper, water.
8. The room and the objects on the table, left to right.
9. The views and their camera: the desk, the crate, the sleeve, the
   tea, the gourd, the contact card; what each shows.
10. The bar and the chrome.
11. The DOM surfaces: the insert, the about text, the contact card,
    the questions, `/projects`, the liner notes, `/summary`.
12. Motion; what may move in a held frame; reduced motion.
13. The rules that cap a score (H1 to H11 in a line each).
14. **Open under direction 13.** For each thing his direction 13
    overtakes (the water, the tea view and its text, the panda, the
    lantern's ribs, the bamboo, the contact card and its mist, objects
    removed in a view, the projects-list transition, the name block,
    speed): one line "as built: ...; he asks: (his sentence, quoted);
    to be ruled by `direction-04-amendment-09.md`". Wherever an earlier
    section describes one of these, mark it "(open: section 14)", so
    that the sections can be exchanged when amendment 09 is built.

## Rules

Write only `DESIGN.md`. Edit no other document, no code, no fact file.
If two sources disagree and neither says which wins, take his words,
then the later amendment, and list the disagreement in your report.

## Report (short)

Model; the file's length; each section in one line; every disagreement
between sources and how you read it; what you could not find in any
source and left out; what you did not check.
