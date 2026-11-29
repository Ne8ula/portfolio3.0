# R44 · design brief · MAIN's hierarchy (amendment 17)

You are portfolio-design. You write exactly one file, `docs/redesign-v4/direction-04-amendment-17.md`, and touch no other. No code, no scores. Paths below are from the repository root.

## His words (owner direction 25, November 29)

> fix the tea view first, then the main view hierarchy.

He gave no further sentence on MAIN this time. Read `docs/redesign-v4/owner-direction-25.md`, the "His words" sections of `owner-direction-08.md` and `owner-direction-13.md` (the desk "is still the main focus"), `DESIGN.md` sections 5, 6 and 8, and `CLAUDE.md` "Rules that bite".

## The finding

Impact has stood at 8 for Rounds 14 to 17. Round 17's reviewer read the 320 px frame as a turntable with records and found the name and role readable at all three widths. It withheld 9 because the lantern and its orange reflection, the lit gourd, the fascia stripe and the wall lamps compete with the platter and sleeves for first attention. Its instruction: make the platter and sleeves the first fixation with the other lights visibly subordinate, without enlarging the objects or removing the bamboo, the small lamps or the water. The capture's own field-energy measure has failed in every one of those rounds: busy-pixel shares of 23.012% (16:9), 19.444% (21:9) and 21.106% (32:9) against a 5% limit.

## Evidence (open these)

- `docs/redesign-v4/reviews/32-round-17.md` and `docs/redesign-v4/captures/loop/r17-impact.report.md`.
- In `docs/redesign-v4/captures/round-17/`: `E3-main-V16-dark.png`, `-V21-dark`, `-V32-dark`, the three `-light` frames, `E3-main-V16-dark-320.png`, `EX-field-energy-V16.png`, `-V21`, `-V32` with their `-masks.json`, `L2-lamp.md`.
- His reference for a spare field: `docs/redesign-v4/refs/owner/owner-6-glass-pagoda-silhouette.png`; also `owner-8-red-lantern-interior.png`.
- `docs/redesign-v4/rubric.md` axis 1 and caps H2, H4, H11 (read only; never edit).
- How the field-energy number is computed: search `docs/redesign-v4/capture-v4/` for the field-energy check, so that you know exactly which pixels it counts.
- Where the lights live: `components/feed/scene/` (`light.ts`, `kit.ts`, `inks.ts`, the lantern, the lamps, the fascia in the desk's file).

## Decide, with numbers

1. Rank every light and mark in clear dark MAIN that competes with the platter and sleeves, from the frames and the masks.
2. For each one say what changes: value, saturation, extent, count or position, as a number against what is built now, in both themes. Prefer a change of intensity or extent to a change of hex.
3. Predict the effect: which thing is the first fixation at 1920x1080 and at 320 px, and roughly where the busy share lands at each width.
4. Say plainly whether the 5% limit can be met by this scene with the bamboo, the small lamps and the water kept. If it cannot, give the share you judge attainable and why. Never propose changing the check or its limit.
5. The reviewer also named two finish defects in this same view (thin ragged black marks under the player's front edge; the lantern a flat banded shell). Fold one in only where the same edit touches it; otherwise list it as left.

## Rules that bind the design

- The water is accepted and never touched (`WATER2`, `waterPassFrag` in `light.ts`). The lantern's reflection may change only by changing the lantern.
- Nothing is added to the print fragment (1,423 slots by night, 865 by day); constants may change.
- The token hexes are identical in `components/notes/tokens.css`, the ink table, the cover painters and the plates; a hex changes in all of them or not at all.
- The objects are not enlarged or removed; the vinyl interaction and the jade stay.
- Both themes; 16:9, 21:9 and 32:9; the plates are regenerated after any scene change.
- No idle cue that tells the visitor what to do (rubric H11).

## The file you write

Sections, in this order, 1,500 words at most: 1. the ranked competitors with the frame region of each; 2. the changes, one row each (what, from, to, file if you found it); 3. the predicted picture and numbers; 4. the 5% question; 5. Acceptance, numbered, each checkable from a named capture or measure; 6. Order for the scene lane (`components/feed/scene/**`, `public/v4/**`), each item quoting the reviewer's or his sentence it serves; 7. left alone, and why.

Hand back: the path, the changes in one line each, your answer on the 5% limit, and anything you could not determine.
