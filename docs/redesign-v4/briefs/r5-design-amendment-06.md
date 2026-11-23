You are the design lead for Redesign v4 ("Needle Drop") in c:\Users\alexx\Documents\portfolio3.0, branch redesign/v4. The owner authorized this task (AGENTS.md "Active task override — Redesign v4"). State in your final report which model you are. An engineer is editing `components/**` while you work; you write documents only.

## Deliverable (one file, nothing else)
`docs/redesign-v4/direction-03-amendment-06.md`, new, 6,000 characters at most, in the form of amendments 04 and 05: one section per question below, each a ruling an engineer can build without asking, with its measurable tests (script and reviewer), then "Not checked" and "Assumed", then the order by score at stake. Do not edit `DESIGN.md` this turn; end the amendment with one line naming the `DESIGN.md` sections it changes.

## Read first (these only)
- `docs/redesign-v4/reviews/16-round-4.md`, whole: round 4's scores and ranked defects. It is the reason for every question.
- `docs/redesign-v4/rubric.md`: axes 1, 2, 5 and 6 in full; "Owner's sources".
- `DESIGN.md` (current, in line with amendments 01 to 05) and `docs/redesign-v4/direction-03-amendment-05.md`.
- `lib/projects/catalog.ts` (read only; question 5 may use nothing that is not in it).
- Frames in `docs/redesign-v4/captures/round-4/` (open at most twelve): `E3-main-V16-dark`, `E3-main-V16-light`, `E5a-crate-V16-dark`, `E5c-deck-V16-dark`, `E6-songofmaka-scrolled-V16-dark`, `E6-tencentgames-scrolled-V16-dark`, `E7-projects-V16-dark`, `E8-about-V16-dark`, `E9-summary-first-V16-dark`; references `docs/redesign-v4/refs/robin-a.jpg` and one more of your choice.

## The questions, by score at stake
1. **Ink edges (axis 6, raw 7, two under).** "E3 light ground shadow and background shadow read as repeated hatch strokes, while steam reads as hard ribbons"; "mechanically parallel scratch fringes"; wanted, "varied, directionally coherent dry/wet ink edges instead of a comb". Rule what a dry break and a wash edge are now, in terms a shader author can build and a script can measure (lengths, widths, spacing and their variation, how many, where none), and what the steam is. Also "E3 dark, sleeve and desk supports lose tonal separation": rule the dark steps so cover, crate, legs and floor part.
2. **A quiet field (axis 1 raw 8, and axis 6's "Subject in deliberate empty field").** "large bamboo silhouettes, their screened shadows, lantern, upright model disc and repeated header discs compete around it"; beside robin-a "less separation". Rule what leaves MAIN, what stays and where, so one silhouette dominates and the owner's sources (bamboo, lantern, tea, the question single) are all still present. Give a measure (for instance the share of the frame's upper half held by leaf masks, the clear margin round the player's silhouette).
3. **Current place (axis 2, raw 8).** "Current place is always shown" fails: the band's Arm is on PROJECTS at the desk and on ABOUT on the summary; crate and deck look alike in the band. Rule, inside the Player grammar (no new form; amendment 03), what tells the visitor DESK, CRATE, DECK, a track, NOTES, ASK, the list, the summary, about: where it stands, its words, and what the Arm in the destinations group rests on in each state.
4. **The next action in the crate (axis 2).** In E5a the lifted sleeve and its proof show "no choose/open instruction or Enter legend". Rule the cue: its words, its form, where it stands.
5. **A composed element particular to each project (axis 5, for 10).** "Both E6 scrolled screens use the same enlarged cover/first-outcome arrangement … Swapping artwork and outcome text is not enough"; "compose Tencent's three public sub-projects as its own element, using only approved facts". For each of the six records, from `catalog.ts` alone, name the one element that is particular to it (what facts it sets, in what arrangement, at what size, where on the page), "while staying of the set". No invented fact, number or image; no fact curved or turned (amendment 04 §2).
6. **The summary's name.** On E9 the large 熊浩辰 carries "soft circular smudges"; `DESIGN.md` forbids blur. Rule what the large characters carry instead (or nothing).

## Rules
Rule from the rubric's words and the frames. Keep everything review 16 lists under "Keep". No new palette token, no new control form, no blur, opacity or gradient. Every ruling carries a test. Where two rulings pull against each other, say which wins.

## Final report (short)
Model; the six rulings in one or two lines each; what you did not check.
