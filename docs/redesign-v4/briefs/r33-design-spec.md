# Brief: SPEC.md, the one current build spec (portfolio-design; a document only)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The owner
ordered this (`docs/redesign-v4/owner-direction-19.md`, "What it
orders", item 2; cleared by him in `owner-direction-21.md`: "I believe
direction 19 is also good to go as well."). State in your report which
model you are. The run is unattended: nobody answers a question.

## The task

Write **`docs/redesign-v4/SPEC.md`**, and only that file: the build
spec as it stands today, folded from `docs/redesign-v4/direction-04.md`
and its amendments 01 and 03 to 12 (02 is superseded: do not fold it),
so that an engineer's brief can cite one section of one file instead
of thirteen.

His order, as put to him and accepted:

> one current build spec folded from `direction-04.md` and its
> amendments.

## Rules of the fold

1. **A later amendment wins over an earlier one.** Where 09 changes a
   rule of 04, SPEC carries 09's rule only.
2. **His words win over every amendment.** Read "His words" and "His
   answer" (and "The reading" only to place them) in
   `owner-direction-07.md` to `owner-direction-21.md`; a later file
   wins over an earlier one. Rules his words ended are left out and
   listed once in the last section (rule 6). Known ones, to check and
   not to take on trust: direction 16 ("ignore the ms requirement":
   no frame time, stall or time-to-ready rule is in force; `frames()`
   at rest still is); direction 18 ("Water is perfect.": the water is
   closed and never touched); direction 13, point 6, and answer 9A (no
   mist behind ASK); direction 18's answers 1C, 2A, 3A, 4B "and yes",
   5D, which amendment 12 rules.
3. **Every rule keeps the number of the amendment it comes from**, at
   the end of its line or paragraph: `[04]`, `[A09 §3]`, `[A12 §1]`;
   a rule that is his own sentence carries `[D18]` and quotes him
   exactly, never paraphrased.
4. **Nothing new.** You rule nothing here, choose nothing and improve
   nothing: no new value, object, motion or wording. Numbers, names
   (`teaTileTL`, `--u`, `--c`, shot names), hexes and durations are
   copied exactly. Each amendment's **Fallback** ladders and its "His
   to strike" items are kept with the rule they belong to.
5. **Where two rules in force contradict and no later file settles
   it, do not choose:** put both under "Unsettled" with their numbers,
   one line each.
6. **Last section, "Left out":** one line per rule superseded or ended,
   with what ended it (`[04 §x] ended by [A09 §y]`), so nothing is
   lost silently. The old files stay as history; do not edit them.
7. SPEC is the spec, not the state: nothing about what is built, what
   failed or what scored (that is `RESUME.md`'s). Do not read
   `RESUME.md`'s log, the reviews, the captures or any code.

## Form

- Sections by what an engineer builds, numbered and stable so a brief
  can say "SPEC §5.2": for example the system (units, tokens, type, the
  bar, the two lanes' contract), then one section per view or object
  (MAIN, CRATE, SLEEVE and the inside page, TEA, ASK and the figure,
  CONTACT and the cartridge, the name block, weather and the awning,
  the plain routes and plates, phone and ultrawide, reduced motion),
  then "Unsettled" and "Left out". Take the order the sources suggest
  if it is better.
- As short as it can be with no rule in force lost: plain sentences,
  one rule per line or short paragraph, no history, no reasons unless
  the reason is the rule. Aim at 450 lines or fewer; if the rules in
  force need more, they come before the limit: say so in your report.
- Markdown, lines wrapped at about 72 characters like the amendments.

## How to work (each of these cost a run when forgotten)

- **Write the file in stages:** the head and section list first, then
  one section per save, so a cut run leaves a usable part. If you stop
  early, the file's head says which sections are done.
- Read the sources one at a time, in order, 04 first and 12 last; do
  not hold them all open. Of the owner-direction files read only the
  parts named in rule 2.
- Never `cd`; any command from the repository root with paths from the
  root; no heredoc. You need no shell for this task.
- Your one file only. Never touch `rubric.md`, the owner-direction
  files, the amendments, `RESUME.md`, `CLAUDE.md`, `DESIGN.md`, any
  code, the fact files, `.claude/**`. A permission denial stops that
  step: report its exact text; do not find another way.
- No image is needed; open none.
- Stop at about two thirds of your context with the file saved and its
  head saying what is done.

## Report (40 lines or fewer; no long quotation)

Model; the file's line count and its section list; how many rules were
left out and the three largest; every "Unsettled" pair, one line each;
anything in the sources you could not place; what you did not read.
