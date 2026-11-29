# R44 · design brief 2 · the tea view after its cold probe (amendment 16b)

You are portfolio-design. You write exactly one file, `docs/redesign-v4/direction-04-amendment-16b.md`, and touch no other. No code, no scores. Write the file in stages. Paths are from the repository root.

## His words (owner direction 25; they win over everything here)

> fix the tea view first, then the main view hierarchy. I agree the fonts off, even the animation, transitions, the way that the text placement feels super normal with a header and normal text below, it should be more creative, like a blow of wind bringing the tea leaves to different places.

## Where it stands

Amendment 16 (`docs/redesign-v4/direction-04-amendment-16.md`) was built in two scene runs. A fresh reviewer then read the frames cold: `docs/redesign-v4/captures/loop/r44-tea-probe.report.md`. Read it whole. Its verdicts:

- The serif-over-sans finding is gone. The type is right.
- **Placement: partly met.** "The resulting destinations still read as conventional chunks": a name, title and bio split across two surfaces in the first step; "a quote and paragraph decorated with leaf bullets" in the second; "two centered blocks on the kettle" in the third. "A different location alone is not a sufficiently different composition."
- **Motion: partly met.** The frames "primarily communicate a typographic particle dissolve, not one coherent gust carrying the tea leaves to new places"; "broad, locally boiling text-shaped clouds".
- **Finish: still a tier below MAIN and below the contact view.** A cropped anonymous kettle owns the first two frames; the spout reads as a closed flat bar; schematic handle attachments; a pale patch on the cup's rim, diagrammatic interior rings, a plain exterior; leaves repeat as icons with heavy offset shadows.
- **A defect:** by day in the second step the bar's `ABOUT` and `PROJECTS` stand in ink on the dark slate and are lost.

Open the frames it judged, in `docs/redesign-v4/captures/r44-tea/`: `B-L1-1920x1080-dark.png`, `B-L1-1920x1080-light.png`, `B-L2-1920x1080-dark.png`, `B-L2-1920x1080-light.png`, `B-L3-1920x1080-dark.png`, `B-L3-1920x1080-light.png`, `B-SHEET-sip-dark.png`, `B-200-objects-dark.png`; and his model of quality, `docs/redesign-v4/captures/round-17/E8-contact-V16-dark.png`.

What the engineer found that binds you (measured on the scene): the strip of slate before the kettle is 52 mm deep; looked at square with the ruled lip and pitch the kettle is never under 21% of the first frame; the focus pass blurs only the print pass's frame, and the tea view's cup, kettle and slate are drawn after it, so the kettle cannot be softened that way; every landing is solved from one `wall(vessel, height)` function on the passage's own lens, so words can follow any curve on a vessel; flecks are 4,608 slivers and nine whole leaves.

## Decide, with numbers an engineer can build

1. **Placement that is not a small article on a surface.** For each of the three passages, a reading path that the wind and the vessels' contours make: where each phrase lies, along what curve, at what size, in what order the eye takes it, and what the leaves do in it. No stack of two blocks; no leaf used as a bullet. The floors stand: every word readable, x-height 14 px at 1920 x 1080 and 10 px at 1366 x 768, 7:1, lines broken at spaces only, every fact string whole and in order, nothing typed into scene code.
2. **The frame.** What the kettle is in the first two steps: whole, out of frame, or a deliberate part; never an anonymous cropped mass. What fills the wide frames.
3. **The bar's band.** A rule that keeps every word of the bar at contrast in every step and both themes. Prefer a rule for the poses (what may stand under the band) over a change to the bar, which is one form on every view.
4. **One gust.** What ties leaves, slivers and arriving words into one trajectory that a still at 30%, 50% and 70% of a flight shows as wind and not as dissolving type.
5. **Finish.** The few details that bring the cup, kettle and leaves level with the contact cartridge's construction, in the order of their value: at most six, each a thing a 200% crop shows.

## Rules

The same as amendment 16's: the fact files' own text; the token hexes; nothing added to the print fragment; the water untouched; no new package; nothing rendered while nothing moves; reduced motion one cut; no idle cue (rubric H11); the bar one form, no word of it moving. Where 16b is silent, amendment 16 stands; say which of its numbers and acceptance items you change.

## The file you write

1,200 words at most: 1. what the probe changes in amendment 16 (one line each); 2. the three passages, each a small table of phrases with place, curve, size and order; 3. the frame and the bar's band; 4. the gust; 5. finish, six details at most; 6. acceptance items changed or added, each checkable from a named frame or the handle; 7. order for one scene run, each item quoting his sentence or the reviewer's.

Hand back: the path, each decision in one line, and anything you could not determine.
