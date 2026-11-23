# Brief: the top navigation bar — amendment 09 (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## What happened

Your amendment 08 §5 took the top band out of the main shot (a desk list
under the role and three Sides in a corner). The owner has overruled
that. His words (`docs/redesign-v4/owner-direction-05.md`):

> I do want to overrule the "more interface elements and a livelier top
> line", this rule mainly means that the top navigation bar should be
> aesthetic as well a unique view of a top menu/navigation bar that usual
> websites have not seen before.

So: **the main shot keeps a top navigation bar**, and his rule asks two
things of it, neither of them a count of elements: it is **aesthetic**,
and it is **a unique view of a top menu, one that usual websites have
not seen before**.

## Goal

Write `docs/redesign-v4/direction-03-amendment-09.md`, 70 lines at most,
in the form of amendments 04 to 08: one ruling, the top navigation bar,
that an engineer can build without asking, with a script test and a
reviewer test. It replaces 08 §5's "No strip", "The desk list", "The
corner", "Not in MAIN at rest" and the first sentence of its "Which
wins". 08 §5's scene part (the lit band, leaves and lantern) and its 320
px share test stand, as does the rest of 08.

## The problem to solve, both halves at once

1. **The owner:** a top bar that is aesthetic and unlike a usual
   website's menu. His references for it: `docs/redesign-v4/refs/owner/
   d03-4-english-chinese-fused.png`, `d03-6-brush-and-grotesque.png`,
   `owner-7-lightbox-bar.png`; his sources in the rubric ("Owner's
   sources": records and the player, ink painting, Chongqing, the
   language model).
2. **The rubric, his finish line:** axis 1 has sat at 8 for three rounds
   on this bar and nothing else in the chrome.
   - Round 4: "bamboo masses and shadow band crowd the player" (not the
     bar yet).
   - Round 5: "E3 V16 dark/light, upper band, repeats numerous miniature
     turntables above the actual turntable"; wanted "quieter, less
     pictorial global navigation, leaving the real player as the sole
     instrument-shaped focus."
   - Round 6, after the Arms and the Plinth left MAIN: "a full-width
     procession of record controls, record numbers, large window, bamboo
     silhouette and lantern share attention"; "make the upper band
     subordinate to the player, without changing its record idiom."
   So a row of discs, with or without arms, has failed twice; removing
   the bar is overruled. What is left is a bar that is one thing, not a
   procession of things: a single form drawn from the owner's sources
   that carries the words, is unmistakably this site's, and sits under
   the player in weight. Design that. Do not shrink the old row.

## Read first

- `docs/redesign-v4/owner-direction-05.md`, `owner-direction-final.md`
  ("Lettering and interface").
- `docs/redesign-v4/rubric.md`: axis 1's 9 anchor, axis 3 in full (the
  crop test and "the test never requires hardware or ornament inside a
  paragraph, row or cell"), axis 7's 9 anchor, H5, H8, H9.
- `docs/redesign-v4/direction-03-amendment-08.md` §5 and §3;
  `direction-03-amendment-07.md` §2, §3, §6(a);
  `direction-03-amendment-03.md` §1 (the Side, Arm, Plinth grammar the
  reviewers told us not to change: "the record-derived controls").
- Frames: `captures/round-6/E3-main-V16-dark`, `E3-main-V16-light`,
  `E5c-deck-V16-dark`, `E6-songofmaka-first-V16-dark`,
  `E9-summary-first-V16-dark`, `T17-E3-main-V16-dark`; the three owner
  references above; `refs/robin-a`, `refs/hirotos-a`. 14 images at most.

## What the ruling must hold

- On the bar in MAIN, in view without input: the place ("Current place
  is always shown"), the four destinations with `PROJECTS` and `CONTACT`
  one click away ("Contact and the project list are each one input from
  E3 without the 3D path"), the theme control (H9), the weather hold.
  The `RECORDS` index may stay off MAIN.
- Every other state: the labelled return (`BACK TO THE …`, `ESC`) and
  the place. Say whether the new bar is the same on every state and
  page; one bar everywhere is preferred (axis 7 stands at 10 and MAIN
  must not become the odd one out), with the way back joining it.
- The crop test: any 400 × 300 crop of the bar is attributable to this
  site and to no reference; H8: the device traces to an owner's source;
  the confirmed Chinese set only (唱片, 联系, 问, 熊浩辰, 晴, 雨, the
  numerals).
- 44 px targets; Chinese 14 px or more; mono 11 px or more; legends
  4.5:1; the bar in c (07 §3); the focus ring of 07 §6(a) or its
  equivalent in the new form; hover and present told apart.
- Weight, measured: the 320 px test of 08 §5 ("5% at most on chrome"),
  and a share or contrast bound of your own that makes "subordinate to
  the player" a number. Say whether an opaque strip exists over the
  canvas and why.
- Nine token hexes, flat, no gradient, opacity, blur or rounded chips
  that read as a usual pill menu.

## Rules

- You write the one amendment file and nothing else.
- Quote the owner and the rubric where the ruling leans on them.
- Give the idea in one sentence a stranger would repeat ("the menu is a
  …"), and say which usual patterns it is not (a row of links, pills,
  tabs, a hamburger, an icon dock).
- End with "Not checked" and "Assumed", honestly: you have no render.

## Report (short)

Model; the file; the bar in one sentence; what it replaces in 08; what
is most likely to fail in the build; what you did not open.
