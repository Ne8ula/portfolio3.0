# R41 · The signature, glazed awning and projected ASK

## Implemented on the R40 checkpoint

The R40 parent is `71d7078`. For comparison the tagged R39 tree at `4b8bd7a` ran on the same RTX 5080 with the same camera, DPR, viewport, theme and weather. The marked edge at y≈541 in the supplied desktop crop is the physical screen base. The second edge near y≈562 came from the added shore blend and crests. R41 removes them and takes the position of the upright ink and first reflected marks from the projected screen base. The cap height locates the cinnabar seal. Only the lower reflected strokes drift. The daytime blue is mixed in the water pass. [Supplied reference sheet](../captures/r41/reference-sheet.png) · [Marked crop matched to R40](../captures/r41/crop-match.png)

| Native viewport | Last upright / first reflected row, both themes | Sampled bamboo regions vs. R39 |
| --- | --- | --- |
| 1366 × 768 | 383 / 384 for both names | Zero changed pixels in the left and right regions |
| 1920 × 1080 | 540 / 541 for both names | Zero changed pixels in the left and right regions |

The R40 gap ranged from 22 to 61 pixels. The 熊 reflection keeps its longer broken strokes and the English reflection ends closer to shore. [Painted-pixel measurements](../captures/r41/candidate-c/ink.json) · [Night contact](../captures/r41/candidate-c/dark-1366x768-contact.png) · [Day contact](../captures/r41/candidate-c/light-1920x1080-contact.png) · [Matched bamboo and waterline comparisons](../captures/r41/candidate-c/comparisons)

Two grounded pillars carry a shallow seven-bay glazed roof with four linked stepped frets. The pillars and perimeter draw first, followed by the stepped lattice and translucent panes. The nearby shadow in ASK uses the roof's lattice. Softer shadows come from branches at different depths. The field opens after the panda forms and changes shape for answers. The panda's ears, muzzle, paws and shoulders are all particle strokes. They carry their motion into the next question and ease back on exit. Night rain has sparse highlights near the canopy and lantern, with subdued streaks around the reading area. [Roof under construction](../captures/r41/candidate-c/walk/03-lattice.png) · [Completed rainy ASK](../captures/r41/candidate-c/dark-1366x768/ask-rain.png) · [Dry daytime ASK](../captures/r41/candidate-c/light-1366x768/ask-dry.png) · [Revised scene measurements](../captures/r41/scene-revision/MEASUREMENTS.md)

## Hardware and interaction checks

The 29.3-second ordinary-motion walkthrough covers construction, rain, formation, questions, rapid retargeting, pointer exit, selection, and the first click back to the questions. The close recording shows individual flecks moving while the figure holds its pose. [Walkthrough](../captures/r41/candidate-c/walk/walkthrough.mp4) · [Panda close-up](../captures/r41/candidate-c/walk/panda-detail.mp4) · [Native motion frames](../captures/r41/candidate-c/walk) · [Formation and opening times](../captures/r41/candidate-c/walk/arrival.json)

All four native size/theme combinations passed keyboard selection, prior-row focus restoration, touch selection and contact-link checks. The longest approved answer is the two-field, 512-character ProcGenDungeon response to “What is this record?” Both fields are visible together at 1366 × 768 in day and night. NYU Welcome exercises the nine-field layout. Direct entry through `/?ask=1` produced exactly the same reduced-motion panda crop as entry from MAIN in both laptop themes after scene readiness. [Laptop answer by day](../captures/r41/candidate-c/light-1366x768/longest-answer-dry.png) · [Laptop answer by night](../captures/r41/candidate-c/dark-1366x768/longest-answer-rain.png) · [Nine-field answer](../captures/r41/candidate-c/dark-1366x768/nine-field-answer.png) · [Interaction checks](../captures/r41/candidate-c/checks.json)

Framing checks covered 768 × 1024, 1024 × 768, 3440 × 1440 and 3840 × 1080. At 1024 × 768 the frame crops the outermost left twig of the projection. The text and main lattice remain visible. At 768 and 1024 pixels wide the questions and answers scroll within the projected light. The host traversed 28 answer cases per width in both themes and weather states, including keyboard page-down and return to the triggering question. About completed its forward, reverse and empty-cup sequence and returned to the desk. The compact summary retained the nameplate, and choosing a record from the crate put the disc on the deck. [Framing and preservation captures](../captures/r41/candidate-c/framing-and-preservation)

Lint, standalone TypeScript and the configured production build passed. The build generated 18/18 pages. The independent weather-clock test also passed. The unit suite passed 251/252. The single failure is the existing profile approval hash at `tests/unit/content-approval.test.ts:363`. The approval record retained its startup SHA-256. [Exit codes](../captures/r41/candidate-c/checks/results.json) · [Unit output](../captures/r41/candidate-c/checks/unit.log) · [Production build](../captures/r41/candidate-c/checks/build.log)

## Changed paths

- `components/feed/contract.ts` carries the projected reading-area and attention data.
- `components/feed/scene/{cast,feed-scene,gourd,light,passes,roof,shots,weather}.ts` implement the scene changes. `cast.ts` is new. `cloth.ts` was removed with the fabric awning.
- `components/feed/stage/ask-layout.ts` and `components/feed/stage/needle-stage.tsx` position the accessible reading area and route input.
- `components/notes/{ask-sheet.tsx,ask.css,landscape-signature.tsx,landscape-signature.css}` contain the ASK controls, name, seal and reflections.
- `components/feed/scene/weather.test.ts` and `tests/unit/{landscape-signature,main-chrome}.test.ts` cover the weather clock, contact geometry and ASK behavior.
- `docs/redesign-v4/{r41-design.md,RESUME.md,briefs/r41-desk.md}` hold the design order, resume entry and implementation record. Native evidence is local under `docs/redesign-v4/captures/r41/`.

## Independent review

The six axes were fixed before implementation. The first full review accepted the R39 bamboo match and called for changes to the seal, individual-looking roof panels, panda anatomy, narrow ASK framing and stray bright rain. The revision centred the seal on painted capitals, replaced the inserts with shared glazing, redrew the face and wrist in brush particles, placed narrow text inside the projected bounds and restricted the brightest rain to the lamp and canopy. Paint measurements put the seal centre within half a native pixel of the capitals at 768, 1366 and 1920 pixels wide. In sixteen ordinary desktop and laptop frames, a pixel count found zero conspicuous orange pixels in the sampled upper-canopy region. [First full review](../captures/loop/r41-release-sol.report.md) · [Seal measurements](../captures/r41/stage-revision/seal-centred) · [Revised scene against the references](../captures/r41/scene-revision)

| Axis | Fresh review after revisions |
| --- | --- |
| Waterline, painted contacts and typography | 9/10 |
| R39 bamboo and daytime water | 9/10 |
| Awning architecture and clearance | 9/10 |
| Particle panda anatomy and motion | 9/10 |
| Projected ASK, transcription and accessibility | 9/10 |
| Night rain, framing and preserved interactions | 9/10 |

The final reviewer identified the panda immediately in both laptop themes and described flecks shifting inside its ears, cheek and shoulder. It located the single shore, found the face clear in the sampled build frames and transcribed the full laptop answer in both themes. It found the portrait scroll easy to overlook. The review used chronological stills for motion. The host exercised live input and recorded the walkthrough separately. The reviewer also noted a development badge in the tea captures. Presentation copies were captured with that badge hidden. [Full review and transcription](../captures/loop/r41-revised-sol.report.md) · [Presentation captures](../captures/r41/presentation/framing-and-preservation)

Runtime session `48cccad6-28dc-4778-acef-8f91aba91219` used `claude-gpt-6.1-sol` with read and file-list operations only. It opened 65 distinct images. The captured product and test sources retained fingerprint `5f312a7b6e19fef2bc549904c77351b6652b938aeeb48ae115e09004811370a0` throughout the capture. Work and evidence remain local, with the owner loop stopped. [Runtime verification](../captures/r41/candidate-c/review-runtime.json) · [Source fingerprint](../captures/r41/candidate-c/source-after.json)

<details>
<summary>Original owner brief</summary>

Implement R41 on redesign/v5-jazz-bar in C:\Users\alexx\Documents\portfolio3.0. Start from the current branch and verify it against the local R40 checkpoint 71d7078. Use R39 at r39-combined-homepage, 4b8bd7a, as the visual and geometric reference for the bamboo screen and its physical intersection with the water.

Follow AGENTS.md. Preserve existing uncommitted work, keep the owner loop stopped, and keep all work, captures, and checkpoints local. Preserve the approved profile and project copy, the R40 tea-set About experience, the vinyl interaction, and the compact summary nameplate. Leave the owner-only approval record untouched.

1. Seat the MAIN signature directly on the R39 waterline

Trace where the screen actually meets the water in R39. Use that physical intersection as the single origin for the upright signature and its reflections across camera framings, aspect ratios, and themes. Use the crop with two red marks to reproduce the current problem. Identify what produces each apparent edge and fix the competing boundary at its source. A visitor should see one convincing meeting of screen and water.

Keep 熊 beside Alex Xiong. Move Creative Technologist above the English name and align its left edge with the A in Alex. Place the cinnabar 渝 seal immediately beside the English name. Optically center the seal against the visible capital letters and give it deliberate spacing from the final g.

Bring the lowest visible ink of both names into contact with the first reflected marks. Check the rendered glyphs themselves: font boxes and SVG bounds can align while leaving a visible strip of air. In a close crop, the eye should be able to follow the foot of 熊 or Alex straight into broken ink on the water. Keep the upright lettering, role, seal, and contact points steady. Let the lower reflected strokes drift subtly. Preserve the longer, stronger 熊 reflection and the lighter, shorter English one.

Match the R39 bamboo’s apparent density, placement, depth, and contrast behind the screen in both themes. Compare the same camera, theme, weather, and viewport side by side. Check lighting and compositing as well as geometry. Give the daytime water a slight light-blue tint, especially where it meets the screen. Keep that tint confined to the water so the bamboo, desk, porcelain, and jade retain their colors.

2. Rebuild the rain awning around the first reference

Use the reference’s shallow roof, slim dark perimeter, translucent panes, and open rectangular lattice. Adapt its stepped, interlocking lines into a restrained contemporary Chinese window-lattice pattern. Give the structure fine detail at its joints, pane edges, and pillar connections. Keep the large silhouette simple enough to recognize from the normal desk view.

Support it on two or four slender, visibly grounded pillars. Choose their positions from the actual MAIN and ASK cameras. Omit the suspension wire and wall brackets. Preserve the wireframe construction sequence: let the supports and perimeter establish the shape, then draw the lattice and resolve the panes.

Keep the panda’s ears, eyes, muzzle, and body silhouette clear during the entire build and in the finished rainy ASK view. Check intermediate frames. A beam that crosses an eye for half the reveal still breaks the composition.

3. Make the panda feel alive within its existing brush strokes

Keep the ink-brush panda emerging from the 问 gourd. Refine its rounded ears, eye patches, muzzle, shoulders, and paws so the animal reads immediately at laptop size. Preserve the open spaces that make it feel drawn in ink.

Build the visible animal entirely from particles. Remove solid fills, backing silhouettes, opaque sprite rectangles, and any depth-writing surfaces that conceal overlapping flecks. Inspect the panda against both light and dark backgrounds, especially around its head and chest.

Give each brush stroke a shared direction and each particle freedom within its assigned region. For example, the eye-patch flecks can follow the same turn of the head while drifting along different short paths and settling at slightly different times. The brush gesture and anatomy should hold together while the individual marks continue to move. A close recording should show motion within the ear, cheek, and shoulder even while the panda holds one pose.

When the pointer or keyboard focus moves between questions, carry the panda’s current pose and velocity into its next response. When the visitor leaves the questions, let attention ease back to rest. Test crossing several questions quickly and leaving halfway through a turn. Reduced motion should give the visitor a stable, fully formed panda.

4. Reveal ASK through projected light and shadows

Use the second image for placement. After the panda forms on the right, use the open screen above the turntable and left of the lantern for the questions and answers. Remove the current fog backdrop.

Use the third image for the behavior of light: a shaped field of illumination, recognizable lattice shadows, and foliage at different apparent distances. Let a nearby lattice edge cast a sharper shadow and a farther bamboo branch cast a softer one. Borrow the geometry of the redesigned awning so the two areas belong to the same place. A few well-placed shadows are enough. Keep the reference’s bird, decorative lettering, and sepia treatment out of the portfolio scene.

Choreograph the reading experience:
- The panda appears first. A light opens across the screen and reveals the existing questions in a quiet, legible part of the projection.
- Hovering or focusing a question draws the panda’s attention. A small shift in light or shadow acknowledges the active question while the words stay steady.
- Selecting a question opens enough illuminated space for its complete approved answer. Move the shadows toward the margins, let the text settle, and provide a clear way back to the questions. Keep the panda visible throughout.
- Make ASK work in dry weather as well as rain. The lattice motif should remain available to the projection when the physical awning is stowed.

Preserve the existing general and project-specific questions, answers, and links. Keep real accessible text and controls, visible keyboard focus, touch selection, and reduced-motion framing. Verify the longest answer at 1366 × 768 in both themes. The projection should feel like light falling on the existing screen, with bamboo still perceptible outside it.

5. Make night rain easier to see

During the existing rainy weather state, increase the visible night rain enough that a visitor can recognize rainfall in an ordinary desktop or laptop shot. Use varied depths and sparse brighter streaks where drops catch the lantern or canopy light. Keep the signature, panda face, and ASK reading area clear. Preserve dry weather and honor reduced motion.

Verification and handoff

Use the local hardware renderer. Capture MAIN and ASK at 1920 × 1080 and 1366 × 768 in both themes. Include matched R39/R41 bamboo and waterline comparisons, native signature-contact crops, dry and rainy ASK, the awning mid-build and complete, the full panda, and the longest answer. Check the signature and pillar placement at the narrowest 3D desk width and at ultrawide.

Record an ordinary-motion walkthrough showing the wireframe build, night rain, panda formation, internal particle movement, projected questions, rapid hover changes, a mid-turn pointer exit, answer selection, and return. Check keyboard, touch, reduced motion, the R40 tea sequence, the summary nameplate, and crate → record → deck.

Use a fresh read-only GPT-6.1 Sol reviewer and verify the model from its runtime record. Ask the reviewer to locate the single waterline and both name-to-reflection contact points, compare the bamboo with R39, identify any awning obstruction, describe motion inside individual panda strokes, and transcribe a laptop-size question and answer. Ask what makes the ASK area read as projected light and whether night rain is visible without interfering with reading. Address material defects and obtain fresh review after revisions.

Run npm run lint, standalone TypeScript, the full unit suite, and the configured production build with NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me. Report the known owner-only approval-hash failure separately if it remains. Finish with a focused local checkpoint, changed paths, links to the native comparisons and walkthrough, review findings, check results, and any unresolved issue.

</details>
