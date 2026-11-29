# R44 · design brief · the tea view (amendment 16)

You are portfolio-design. You write exactly one file, `docs/redesign-v4/direction-04-amendment-16.md`, and touch no other. No code, no scores. Paths below are from the repository root.

## His words (owner direction 25, November 29; they win over everything else here)

> fix the tea view first, then the main view hierarchy. I agree the fonts off, even the animation, transitions, the way that the text placement feels super normal with a header and normal text below, it should be more creative, like a blow of wind bringing the tea leaves to different places.

Read `docs/redesign-v4/owner-direction-25.md` whole, then "His words" and "His answer, in his words" in `owner-direction-18.md` (the cartridge flow is his model of quality; "the porcelain pattern restructures itself molecule-ly/particle-ly, into the information"; tea leaves), and the tea lines of `owner-direction-13.md` ("feel like the user is drinking the tea slowly"). `DESIGN.md` sections 3, 9, 11 and 12. `CLAUDE.md` "Rules that bite".

## What is built now (open these; judge the frames, not the code's intent)

- Frames in `docs/redesign-v4/captures/round-17/`: `EX-tea-V16-dark.png`, `EX-tea-V16-light.png`, `EX-tea-V21-dark.png`, `EX-tea-V32-dark.png`, `EX-tea-1366.png`, `EX-tea-320.png`, `EX-materials-200-tea.png`, `EX-tea-lip-200.png`, and the opening `SEQ-tea-close-0000.png` to `-0800.png`. His model of quality: `E8-contact-V16-dark.png`, `EX-contact-ready-V16-dark.png`.
- Code: `components/feed/scene/tea-reading.ts` (the lettering drawn to a canvas in Georgia, Arial and Microsoft YaHei as a heading over a wrapped paragraph; 4,608 flecks that travel between passages; the leaves; the cup), `components/feed/scene/tea.ts` (the vessels), the tea handling in `components/feed/stage/needle-stage.tsx`, `components/notes/tea-tile.tsx`, `components/feed/stage/labels.ts`.
- Round 17's findings: `docs/redesign-v4/reviews/32-round-17.md` "Where the next edit belongs", and the tea paragraphs of `captures/loop/r17-aesthetics.report.md` and `r17-chrome.report.md`: a broad plain cup with a stepped rim and base, angular leaf pieces, an oversized pot, a tier below MAIN; a serif name over a sans body breaking "At most three type families" and "one label style".

## Decide, each with numbers an engineer can build and a capture can check

1. **Placement.** No heading-over-paragraph block. For each of the three passages (cup: Chinese name, name, role, `about[0]`; tray: capabilities, `about[1]`; pot: `about[2]`) say where its words land after the wind, on which surfaces, in what arrangement, at 1920x1080, 21:9, 32:9 and 1366x768, in both themes. Every word stays readable: give the smallest rendered x-height in pixels you accept at 1366x768 and at 1920x1080, and the longest line.
2. **The wind.** Where it comes from, what it carries (leaf, fragment, letter), the path, the order of arrival, what a sip does, what Previous and the return do, a reversal mid-flight, and duration ranges. It reads as one gust, not a crossfade.
3. **Type.** The site's families only. Name family, weight and case for every string, and one label style.
4. **The objects.** The cup (wall, rim, foot, glaze, any pattern), the leaves' form, the pot's share of the frame. Say what "more detailed" means in terms a frame shows.
5. **Interface words.** The step row and its cue: keep, or change, and why.
6. **Open choices.** If a thing can go two ways and no sentence of his chooses, name at most two candidates, A and B, for a bake-off behind a query flag. Otherwise decide.

## Rules that bind the design

- Every fact on screen is the fact files' own text, unmodified, and exists as DOM text with its `data-fact`. No invented facts, numbers or imagery. Chinese only from his confirmed set (DESIGN.md section 3).
- The token hexes only; no other hue; no blur or opacity over finished lettering.
- Nothing is added to the print fragment (`light.ts`); the tea reading is its own last pass and may carry its own shader. The water is never touched. No new package.
- Nothing is rendered while nothing moves. Reduced motion is an instant swap to the settled arrangement. No idle cue that tells the visitor what to do (rubric H11).
- The bar is one form everywhere and no word of it moves. Ultrawide adds field; nothing is clipped.
- The facts files, the approvals file and `rubric.md` are never edited.

## The file you write

Sections, in this order, 2,500 words at most:

1. What is wrong, frame by frame (one line each).
2. The picture: the settled arrangement of each passage.
3. The wind: a timeline.
4. Type.
5. The objects.
6. Reduced motion, no WebGL, the plain `/about` sheet (unchanged unless you say why).
7. Acceptance: numbered, each checkable from a named capture or a DOM measurement.
8. Order: two lists by lane, each item quoting the sentence of his it serves. Scene lane: `components/feed/scene/**`, additions to `components/feed/contract.ts`, `public/v4/**`. Stage lane: `components/feed/stage/**`, `components/notes/**`, the capture scripts. Say so if one lane is enough.
9. Open choices for a bake-off, if any.

Hand back: the path, your six decisions in one line each, and anything you could not determine from the frames or the code.
