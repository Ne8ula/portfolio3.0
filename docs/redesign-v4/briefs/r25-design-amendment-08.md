# Brief: direction 04, amendment 08, from round 13 (portfolio-design)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. State in your
report which model you are. One design document; no code; you do not
score.

## Goal

Round 13 scored capped 6, 10, 9, 8, 9, 6, 6 (raw 8, 10, 9, 8, 9, 7, 8):
no axis improved. Read `docs/redesign-v4/reviews/27-round-13.md`, all
of it, including "Change of approach". Write
`docs/redesign-v4/direction-04-amendment-08.md`, 100 lines at most,
ruling exactly these five things for two engineers. The run is
unattended; the owner's words (`owner-direction-08.md` to `-12.md`, "His
words" in each) win over the reviewers and you.

## Read (keep it to this)

The review; `rubric.md` axes 1, 4, 6; your amendment 07 §1 and
direction 04 §7 (mist); in
`docs/redesign-v4/captures/b5-scene/PROGRESS.md` the run 6 and run 7
sections on how the jade is built and what was departed from. Images,
sixteen at most: in `docs/redesign-v4/captures/round-13/`
`EX-jade-compare.png`, `EX-disc-200.png`, `EX-gourd-200.png`,
`E3-main-V16-dark.png`, `E3-main-V16-light.png`,
`E11-3-ready-V16-light.png`, `SEQ-contact-1000.png`,
`E8-contact-V16-dark.png`, `E11-3-ready-V16-dark.png`,
`E3-water-0.png`, `SEQ-part-0240.png`,
`E9-summary-first-V16-dark.png`; in `docs/redesign-v4/refs/owner/`
`d09-2-jade-vinyl-material.png`, `owner-1-glass-turntable.png`,
`owner-6-glass-pagoda-silhouette.png`.

## What to rule

1. **The jade, as three candidates for a bake-off.** Four builds have
   each been marked opaque ("opaque shaded solids, not depth-bearing
   jade"; he: "translucent matte glass or jade stone rather than
   blender default graybox objects"). Do not rule one answer. Define
   three candidates DIFFERENT IN KIND for the disc and the gourd (for
   one: a thin translucent slab whose colour is carried by what is
   under and behind it; a carved stone with subsurface glow and a matte
   skin; a frosted glass with a clear refracting rim), each buildable
   in the print pass WITHOUT enlarging the shader much (it is at the
   compiler's link limit: say what each costs and what it replaces),
   each in under twelve lines with its numbers. Then the probe: the
   three and the present build photographed at 200% beside `d09-2`
   under random letters; the cold questions a fresh reviewer is asked
   ("What is each made of? Which is nearest the photograph? Which looks
   painted?") and the words that win.
2. **The light theme, tuned.** It was ruled second; its turn is now.
   The reviewer: in light "hard-edged foreground bamboo, wall
   silhouettes and the full-width horizon remain separate graphic
   events around the station"; the kettle and cup are "nearly flat
   filled shapes"; the figure was fixed last round. Rule the day's
   wall, bamboo, horizon, water and object shading as constants and
   ratios so the record station leads by day as by night.
3. **Mist that is mist.** "an essentially opaque green masking panel
   with a softened boundary". Direction 04 §7 ruled level bands,
   feathered, solid only behind the component, one lit thing showing
   through, drifting. Rule its form so a stranger says mist or fog on
   the contact frame and on ASK's left field: what is seen through it
   and where, the bands, their edges, their motion, how text keeps one
   flat hex at 7:1 where it stands.
4. **The sheet turns.** His answer 4B: "dropping the needle on a band
   turns the sheet to that part"; the reviewer: "content replacement,
   not a convincing sheet turn". Rule the inside page's turn on a part
   change (what turns, about what edge, beats in ms, what the DOM text
   does meanwhile, reduced motion), cheap in geometry and adding
   nothing to the print shader.
5. **The water and the stems' leaves, one line each**: "isolated orange
   slits on near-black ground communicate water weakly; the table's
   contact lacks a convincing water boundary/reflection"; "repeated
   spear-like planar blades still read diagrammatically".

## Deliverable

`docs/redesign-v4/direction-04-amendment-08.md`: a head, the five
sections with numbers, a script test and a reviewer question each, a
Fallback on each risky ruling, "Order" by lane (scene:
`components/feed/scene/**`, plates, scene spikes; stage:
`components/feed/stage/**`, `components/notes/**`, `app/**`, capture
scripts), "Not checked", "Assumed". Nothing in the review's "What must
not change" is touched. Save early. Edit no other file.

## Report (short)

Model; the file and its length; each section in two lines; the ruling
most at risk; what you did not check.
