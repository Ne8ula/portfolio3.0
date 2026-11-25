# Brief: amendment 14, the name block's four failing checks and the tea tile as built (portfolio-design; a short document only)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The owner
ordered the work this serves (`docs/redesign-v4/owner-direction-18.md`;
`owner-direction-21.md`: "Continue until direction 18 is set"). State
in your report which model you are. The run is unattended: nobody
answers a question.

## The task

Write **`docs/redesign-v4/direction-04-amendment-14.md`**, and only
that file: a SHORT ruling (aim at 150 lines, wrapped at about 72
characters) that two engineers build from. It rules two things your
amendment 12 left failing or built otherwise. It re-opens nothing
else.

### A. The name block fails four of its own checks, and its Fallback ladder is spent

His words (direction 18, and his answer "5D"):

> The image attached also feels off, can you do a redesign, maybe add
> some more details, motion graphics (small but creative ones), etc.

and from direction 13, still standing: "not too large, the desk is
still the main focus, I just want it to be more design-focused rather
than listing the three texts".

The block is built as amendment 12 section 2 rules it (the greeting,
the paper strip with 熊浩辰 and the 渝 seal, the name, the lantern
emblem, the rule and cup, the role, four capability tags). The stage
engineer then tried busy rungs 1 to 4 and strip rungs 1 and 2 of SPEC
9.2's ladder one at a time: **none cured anything; the shipped rung is
0.** Measured, before and after alike (its report:
`docs/redesign-v4/captures/loop/stage19.report.md`, 53 lines, read it
whole):

| Size, theme | Crate gap px | Least contrast | Background span | Seal contrast |
|---|---:|---:|---:|---:|
| V16 night | 3.1 | 5.79 | 1.727 | 3.64 |
| V21 night | 588.3 | 9.18 | 1.242 | 3.64 |
| V32 night | 952.3 | 9.18 | 1.260 | 3.64 |
| 1366 night | 2.2 | 5.91 | 1.637 | 3.64 |
| V16 day | 3.1 | 7.37 | 1.691 | 5.54 |
| V21 day | 588.3 | 7.37 | 1.700 | 5.54 |
| V32 day | 952.3 | 7.37 | 1.696 | 5.54 |
| 1366 day | 2.2 | 10.32 | 1.202 | 5.54 |

- `name-clearances` (48c or more from every object, 24u from the
  crate's box) fails at V16 and 1366 in both themes: the block's foot
  stands 3.1 px and 2.2 px over the crate. The engineer's figure: a
  correction of the crate alone, downward, would be about 44.9 px at
  V16 and 31.9 px at 1366.
- `name-contrast` fails at V16 and 1366 by night: the least is
  `profile.capabilities.3` at 5.79:1 and 5.91:1.
- `name-background-span` fails in all eight (one flat hex under every
  DOM word; the wall under the block carries no shadow over 1.06:1):
  the lettering outside the paper strip lies on the scene's wall with
  its bamboo shadow.
- `name-seal-contrast` fails in all eight. The engineer: the required
  `warm` cannot reach 7:1 against any ground the block has; on
  `topShade` it fell to 2.52 and 2.73.

**Rule each of the four**, so that no check is loosened, dropped or
renamed to pass: either a change to the block (its box, its ground,
its sizes, what the seal is set in and on), or a change the scene
makes (the crate's place in MAIN, the wall's tone under the block), or
both, with exact numbers in c and u for V16, V21, V32 and 1366 by 768
and a **Fallback** ladder for each. Weigh the cost: moving the crate
in MAIN changes every MAIN frame and plate; "the desk is still the
main focus"; the rubric caps a failed lettering contrast (read
`docs/redesign-v4/rubric.md`'s caps H1 to H11 only, with offset and
limit; never edit it). If the seal is a mark and not lettering by the
rubric's own words, say which rule then holds it and at what ratio;
if it is lettering, give it a ground and a hex that reach 7:1. Tokens
only (`components/notes/tokens.css`); no new hue; no blur or opacity
over lettering.

### B. The tea tile was built otherwise than section 1 ruled

His answer "2A" (the words "printed in perspective on something
physical beside the cup") and "polished like the gourd cartridge flow
(which is a great example)". The scene engineer built the lens, the
cup and the tile (its report:
`docs/redesign-v4/captures/loop/scene33.report.md`, 90 lines, read
"Decisions for you" and "Items"), with two readings of its own:

- **Size:** 132 by 88 by 11 mm with the same 600k by 400k face, not
  the ruled 105 by 70 by 9: "the ruled tile prints 0.59 to 0.82u a k
  wherever it can stand, and neither Fallback rung reaches 0.90". As
  built it prints 0.93 to 0.95u a k.
- **Place:** on the table left of the tray and in front of the gourd,
  not on the tray ("the cup is 50 mm from the tray's left edge"); it
  lies flat there at rest. So at V16 its face is in y 598 to 1,014u,
  where 300 to 800 was ruled: corners TL 420.2, 598.5; TR 985.0,
  636.0; BR 965.6, 1014.0; BL 412.5, 966.2. Turn 13.45 degrees as seen
  (16 ruled, 10 to 22 allowed), lean 24 degrees.

Open its frames (three, no more):
`docs/redesign-v4/captures/b9-scene/run24/tile/READY-V16-dark.png`,
`READY-V16-light.png` and `MAIN-dark.png` (in MAIN the tile is a bare
pale slab between the gourd and the tray until the dabs are built).

**Rule it:** the two readings stand (then give the stage its column
for the box as built: the four layers' sizes and measure in k, the
numerals' and the sub line's place, at V16, V21, V32 and 1366), or
strike one with the exact size and place to build instead and what
the lens does. Say whether anything in the frame is wrong enough to
re-build before the words go on (the tile over the gourd's foot, the
kettle cut at the right, the blank lower left); a thing you would
only polish, leave. The stage engineer is binding the words to the
tile as built while you write: a struck reading costs a run, so
strike only what his words require.

## What to read (one at a time; with offset and limit; never a whole long file)

- The two reports named above.
- `docs/redesign-v4/direction-04-amendment-12.md`: its headings are at
  lines 7 (section 1), 24 (section 2), 33, 44. **Its lines are very
  long:** read section 2 and, of section 1, only the bullets on the
  tile and the words.
- `docs/redesign-v4/SPEC.md` section 9.2 (from line 830, 80 lines):
  the name block's box, sizes and ladder as folded.
- The name block as built, one frame:
  `docs/redesign-v4/captures/r34-stage/E3-V16-dark.png`; and by day
  `E3-V16-light.png` in the same folder if it exists (list the folder
  first).
- `components/notes/name-block.css` and `tokens.css` for the hexes and
  sizes as built (search them; do not read them whole).
- `owner-direction-18.md`: "His words" and "His answer" only.
- Not needed, do not open: `RESUME.md`, the reviews, the other
  amendments whole, `RUN-C-LOG.md`, PROGRESS.md.

## Form

- A head (what it rules, his words), section 1 the name block's four
  checks (each with its ruling, **Fallback** and **Tests**), section 2
  the tile (ruling, the stage's column, **Fallback**, **Tests**),
  then "Order" (one list per lane, most valuable first, his sentence
  quoted in each item; which files; what the scene adds to
  `contract.ts`, if anything), "Not checked", "Assumed".
- Every size, place and token an engineer needs; no history; no
  reasons unless the reason is the rule.
- Nothing here re-opens a thing he closed: the water ("Water is
  perfect."), the cartridge's flow ("a great example"), milliseconds
  ("ignore the ms requirement"). No new package; no new hue; Chinese
  only from his confirmed set (DESIGN.md section 3).

## How to work (each of these cost a run when forgotten)

- **Write the file in stages:** the head and the section list first,
  then one section per save, so a cut run leaves a usable part; the
  head says which sections are done.
- Never `cd`; any command from the repository root with paths from
  the root; no heredoc; no `$` variable, no `tee`, no `>` into a file,
  no shell loop. You need almost no shell for this task.
- Your one file only. Never touch `rubric.md`, the owner-direction
  files, the other amendments, `SPEC.md`, `RESUME.md`, `CLAUDE.md`,
  `DESIGN.md`, any code, the fact files, `.claude/**`. A permission
  denial stops that step: report its exact text; do not find another
  way.
- You do not score, and you claim neither QA nor his approval. A
  frame that looks right to you is not evidence.
- Stop at about two thirds of your context with the file saved and
  its head saying what is done.

## Report (30 lines or fewer; no long quotation)

Model; the file's line count; each of the four name-block rulings in
one line (who changes what, by how much); the seal's rule; the tile's
two readings kept or struck, and the stage's column; whether the scene
must re-build anything before the words go on; what each lane does
first by "Order"; what you did not read or check.
