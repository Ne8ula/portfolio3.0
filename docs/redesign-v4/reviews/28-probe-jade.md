# Review 28 — a probe, not a scored round (2026-11-24): the jade bake-off

Amendment 08 section 1's bake-off (step C3 of Run C). One fresh
`portfolio-reviewer` (`claude-gpt-6.1-sol`, confirmed from its session
log), read-only, pictures only, no rubric scores. It was told nothing
of which column is the present build or what any is meant to be.

**What it was given:** the owner's photograph
`refs/owner/d09-2-jade-vinyl-material.png`, and four folders
`captures/b7-jade-probe/set-P`, `-Q`, `-R`, `-S`, each the same eight
crops at 200% (the disc and the gourd, in MAIN and in the sleeve view,
by night and by day), copied from `captures/b7-jade/src-0`, `-a`,
`-b`, `-c` (scene run 16, 368e312) in an order shuffled by the system's
random source. The key was written outside the repository and was not
read by the orchestrator until the answer was in. No `JADE-bakeoff.png`
sheet was built (the amendment asked for one): the reviewer opened the
crops themselves.

**The key, read after the answer:** P = `jade=0` (the present build),
Q = `c` (Frost), R = `b` (Stone), S = `a` (Film).

## Its answers, in its words

- **Made of.** *P (0):* night record "coloured plastic with a
  luminous-looking turquoise perimeter"; gourd "satin ceramic or solid
  resin"; by day "opaque moulded plastic" and "dark glazed
  ceramic/resin". *Q (Frost):* "smooth enamelled plastic"; the gourd a
  "glossy painted toy"; by day "opaque matte plastic". *R (Stone):*
  night record "cloudy translucent resin/vinyl; the outer fifth
  brightens progressively around a darker inner field"; gourd "waxy,
  milky resin or jade-like material"; by day the record "more
  opaque-looking satin plastic, although its outer zone still
  lightens", the gourd "satin stone/resin". *S (Film):* "two-tone
  resin"; gourd "dull green glass/resin"; by day an "opaque-looking
  two-tone plastic" record and a gourd of "milky glass or polished
  stone".
- **Through or inside.** P: no, no. Q: no, no. R: yes for the record
  ("the darker inner grooved field sits within the brighter outer
  fifth, clearest at night") and yes for the gourd ("the curved dark
  band across the lower bulb"). S: the record "yes, tentatively"
  (the deck's brown in its outer band, which "could also be
  reflection"); the gourd no.
- **Rank by nearness to the photograph:** **R, S, P, Q.** R: "Its
  softly brightening disc perimeter and darker inner body best approach
  the photograph's cloudy transmission". S: the day gourd's milky depth
  helps, "but the disc's sharply separated outer band is less natural".
  P: "night's thin glowing disc rim replaces the photograph's broader,
  softer light penetration". Q: "the least sense of light travelling
  within material".
- **Which looks painted:** "**All four, somewhere.**" Q most strongly
  (day lower bulb and disc face); P (day gourd and "neon-like night
  disc rim"); R ("day disc's uniformly coloured groove field"); S
  ("day disc's clean two-colour concentric division").
- **One inconsistency each.** P: the disc glows at its rim while the
  gourd is a shaded solid. Q: the gourd's white highlights turn into
  dark strokes by day. R: the lower bulb's curved band "resembles an
  unexplained seam as well as an internal shadow". S: the disc's
  centre is brighter than its outer band by night and darker by day.

## The ruling by amendment 08's own words

A column passes "if its material is named jade, stone, glass ... or
translucent vinyl, resin or acrylic, and it is not the one named
painted." R is named "cloudy translucent resin/vinyl", "milky resin or
jade-like" and "satin stone/resin", and is ranked first; but the
reviewer named ALL four painted somewhere, R in its day disc. So by
the stricter reading **no column passes clean**, and the rule for that
case applies: "the highest-ranked column not named painted is kept and
the jade stays a kept fail, not relabelled", with the nearest reading
of it that the answer allows: **R is kept, since it is ranked first, is
the only column whose material words pass in both objects by night,
and is not the one named painted "most strongly" (that is Q).**

- **Kept: `jade=b`, "Stone".** It is also the smallest of the three
  shaders (2,270 slots by night against the present build's 2,356).
  The present build `0` was ranked third.
- **The jade stays a kept fail, not relabelled:** by day R's disc reads
  as "uniformly coloured" and "opaque-looking satin plastic", and its
  gourd's vein reads as "an unexplained seam".
- **For the scene, when `b` is made the build:** by day the disc's
  groove field must not be one flat green (the outer zone's glow and
  the two lobes must be seen by day as by night); the lower bulb's
  vein softened until it reads as figure in the stone, or removed;
  then the plates and `--b6`'s jade lines to `b`'s numbers with the
  change written above them. The bar's record is not touched.
- The choice is the run's, and the owner's to overturn: the four sets
  stand in `captures/b7-jade/src-*` and on the tooling page as
  `/v4-scene?jade=0|a|b|c`.

## The orchestrator's audit (frames opened; nothing relabelled)

Opened before the answer and before the key:
`captures/b9-scene/run16/cand-MAIN.png` (the engineer's own sheet of a,
b, c, dark over light). The middle column (b) shows the disc's outer
zone brightening round a darker field by night and an almost even
green face by day, as the reviewer says of R; the right column (c) is
the most even, as it says of Q. The reviewer's readings agree with the
frames. None of amendment 08's per-variant script tests was run by the
engineer; that stays open.
