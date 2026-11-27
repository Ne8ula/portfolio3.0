# R40 · Leaves on the tea set and the signature at the water

The owner selected these two changes for the ordinary homepage on redesign/v5-jazz-bar, starting at the local R39 tag 4b8bd7a. The owner loop stays stopped. Preserve unrelated work, canonical profile and project files, approval records, and the summary nameplate. All evidence and commits stay local.

## About

Use the existing planted cup, broad tray and stationary teapot as the reading surfaces, in that order. Remove the porcelain reading tile. Preserve the introduction with its identity, the four Skills labels and paragraph, and the Now passage, taking the text from PROFILE. Initially frame a full cup with a loose, irregular pile of dried curled leaves. Their muted olive-brown and ink faces, little folded edges and contact shadows should read at actual size. Show the first recognizably whole leaves lifting and dividing into flecks as the camera leads toward the cup. Flecks catch up and form solid, crisp, stationary strokes on the front of the cup. Some leaves remain on the table. Each sip lowers the level of clear, level tea without moving the vessels. No kettle tip, lifted/tipped cup, orange strokes, floating leaves, or leaves on the empty floor.

Transfer flecks directly from cup introduction to tray Skills, then to the visible front of the pot for Now, clear of handle and spout. The camera leads before particles follow, close to the objects. On the third sip, show the visibly empty cup and let the lettering fall back to the original pile. The return control works from the instant the visitor requests empty. Text must fit its surface at 1366 × 768 and stay still at rest. Reverse restores passage and liquid. Rapid input retargets the current pose and particles. Reduced motion immediately settles the entire experience. Preserve history, keyboard, screen reader and touch access. Keep the printed /about complete and readable with scripting off.

## MAIN

Remove the MAIN nameplate backing. Set 熊 beside Alex Xiong in the open landscape at every desk width. Creative Technologist sits below the English name. Place a small traditional cinnabar seal with 渝 beside the signature. The reference shows readable upright forms over a horizontal waterline with irregular broken strokes underneath. Reflect both names, extending 熊 farther and more strongly. The English reflection is shorter and lighter. Lines thin, break apart and fade with depth. Only reflected strokes drift. Reduced motion stills them. Compose against the actual waterline in both themes and leave clearance from navigation and desk contents.

## Ownership and interface

The scene engineer owns components/feed/scene, components/feed/contract.ts and scene-specific assets under public/v4. The scene supplies the visible lettering directly from PROFILE, its glyph masks and particles, the pile, object geometry, liquid and camera. Stage calls setTeaTile(true) for the normal R40 path and setTeaLayer(layer, {instant}) for target changes. Keep these existing calls compatible. Stage no longer supplies DOM line boxes or depends on tile-corner projection or waits for text measurement. Preserve the explicit legacy comparison and other callers unless they directly conflict with the new default. Keep roundHome usable as the settled-state signal. Notify coordinator of any additional interface needed. Scene engineer owns feed-scene.ts exclusively.

The stage engineer owns components/feed/stage, components/notes, app/about, and narrowly relevant tests/unit files. Implement MAIN, accessible text and usable tea controls, interaction routing and printed fallback. The scene owns all visually rendered passage lettering on the live desk. Stage presents that same approved text to assistive technology and on the printed sheet. Keep the return available during final flight and navigation active during all transitions. Use hidden semantics only for hidden content and keep controls visible and usable. Retain narrow summary design.

Both lanes read AGENTS.md, the applicable local Next.js guide and relevant R39 files. Re-read files before editing. Keep the local working tree and owner files intact. Report concrete changes and anything unverified. No commits by engineers. Make no changes to loop state or configuration.

## R40 evidence and frozen review criteria

At native 1920 × 1080 and 1366 × 768, in each theme, capture MAIN, cup, tray, teapot, a transition and the empty-cup return. Record an ordinary-motion walkthrough on local hardware and verify the GPU string. Exercise forward, reverse, rapid input, reduced motion, keyboard, touch, immediate return, and script-free printed text. Run lint, standalone TypeScript, units and the production build with the owner's site URL. Report the existing owner hash separately.

Fresh read-only GPT-6.1 Sol review uses five axes, each 9/10 or higher: signature and seal transcription, waterline composition and reflection hierarchy, source and motion continuity, object identification and laptop passage legibility, and empty/return clarity. Read the laptop passages and identify the source and carriers from evidence. Cite images and motion frames, and distinguish visible details from inference. Require fresh review of revised captures after specific defects. Confirm runtime model independently.

## Native captures

These frames use the public homepage in local Chromium with an NVIDIA GeForce RTX 5080 and Direct3D 11. Each settled passage is drawn on its physical surface. The transition column captures the first sip in progress.

The poster and native crops show how the steady signature sits over the water. The central reflected strokes swell sideways before splitting into finer marks. The English reflection occupies a shallower band. Each letter has its own painted contact strokes, gaps and fading fragments. [Poster beside the day and night signature](../captures/r40/letter/signature-comparison.png) · [Original leaf-pile reference](../captures/r40/owner-reference-1.png)

| Theme and viewport | Signature | Arrival | Cup | Motion | Tray | Teapot | Return control | After return |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| light · 1920 × 1080 | [MAIN](../captures/r40/letter/native/light-1920x1080/main.png) | [Pile and cup](../captures/r40/letter/native/light-1920x1080/entry.png) | [Introduction](../captures/r40/letter/native/light-1920x1080/cup.png) | [Transfer](../captures/r40/letter/native/light-1920x1080/transition.png) | [Skills](../captures/r40/letter/native/light-1920x1080/tray.png) | [Now](../captures/r40/letter/native/light-1920x1080/teapot.png) | [Empty cup](../captures/r40/letter/native/light-1920x1080/empty-cup.png) | [Desk](../captures/r40/letter/native/light-1920x1080/returned.png) |
| dark · 1920 × 1080 | [MAIN](../captures/r40/letter/native/dark-1920x1080/main.png) | [Pile and cup](../captures/r40/letter/native/dark-1920x1080/entry.png) | [Introduction](../captures/r40/letter/native/dark-1920x1080/cup.png) | [Transfer](../captures/r40/letter/native/dark-1920x1080/transition.png) | [Skills](../captures/r40/letter/native/dark-1920x1080/tray.png) | [Now](../captures/r40/letter/native/dark-1920x1080/teapot.png) | [Empty cup](../captures/r40/letter/native/dark-1920x1080/empty-cup.png) | [Desk](../captures/r40/letter/native/dark-1920x1080/returned.png) |
| light · 1366 × 768 | [MAIN](../captures/r40/letter/native/light-1366x768/main.png) | [Pile and cup](../captures/r40/letter/native/light-1366x768/entry.png) | [Introduction](../captures/r40/letter/native/light-1366x768/cup.png) | [Transfer](../captures/r40/letter/native/light-1366x768/transition.png) | [Skills](../captures/r40/letter/native/light-1366x768/tray.png) | [Now](../captures/r40/letter/native/light-1366x768/teapot.png) | [Empty cup](../captures/r40/letter/native/light-1366x768/empty-cup.png) | [Desk](../captures/r40/letter/native/light-1366x768/returned.png) |
| dark · 1366 × 768 | [MAIN](../captures/r40/letter/native/dark-1366x768/main.png) | [Pile and cup](../captures/r40/letter/native/dark-1366x768/entry.png) | [Introduction](../captures/r40/letter/native/dark-1366x768/cup.png) | [Transfer](../captures/r40/letter/native/dark-1366x768/transition.png) | [Skills](../captures/r40/letter/native/dark-1366x768/tray.png) | [Now](../captures/r40/letter/native/dark-1366x768/teapot.png) | [Empty cup](../captures/r40/letter/native/dark-1366x768/empty-cup.png) | [Desk](../captures/r40/letter/native/dark-1366x768/returned.png) |

The [15.2-second ordinary-motion recording](../captures/r40/letter/native/light-1366x768/walkthrough.mp4) follows the actual visitor input from MAIN through all three passages and back. [Time-ordered native frames](../captures/r40/letter/native/light-1366x768/motion/) and [input and liquid levels](../captures/r40/letter/native/results.json) accompany the movie.

All 32 native stills were checked against their requested dimensions and hashed. The film is 1366 × 768 at 25 fps. [Dimensions, hashes and video metadata](../captures/r40/letter/verification.json)

## Verification

At the night waterline, the distant water now meets the reflected wall at the same tone. At x=800 in the 1920 × 1080 image, rows 539 and 541 both read RGB (52, 85, 69). By row 570 the water reaches (44, 72, 59). Seven short, broken crests flank the names in the open water. They give the reflection a visible surface while the distant shore stays continuous. [Native waterline measurements](../captures/r40/letter/waterline.json)

On entry, the pile and full cup share the frame at 540 ms. The camera starts moving closer at 630 ms, and whole leaves begin lifting at 680 ms. They break into flecks as the cup grows in frame. The camera arrives at 2700 ms and the introduction locks at 2880 ms. [Opening sequence from the ordinary-motion capture](../captures/r40/letter/native/light-1366x768/motion/about-timeline.png)

The four forward levels were 0.850, 0.567, 0.283 and 0.000. Reverse restored each previous level. The rapid keyboard sequence settled on its last target. Three text regions remained pixel-identical after 420 ms at rest in both themes and motion modes. Reduced motion reached the requested pose and liquid level by the next animation frame. The return control was available 21–38 ms after the third sip in the four native runs. Touch selection worked during travel, including the return action while the last leaves were settling. Theme change and reload retained Skills. Escape, history navigation, the explicit comparison route and crate → record → deck passed. [Interaction and stillness checks](../captures/r40/letter/checks/results.json) · [Touch and history](../captures/r40/letter/navigation/results.json)

Across six tested desk widths from 768 to 3840 px, both upright names shared a row, the role sat beneath the English name, and the reflections began at the projected waterline. The summary kept its compact nameplate. The printed sheet showed all three passages and four Skills labels with scripting disabled. The server-rendered sheet uses the site's default night theme. [Signature measurements](../captures/r40/letter/main/results.json) · [Script-disabled sheet](../captures/r40/letter/printed/printed-dark.png) · [Fallback results](../captures/r40/letter/printed/results.json)

Lint, standalone TypeScript and the configured production build passed. The build generated 18/18 pages with `NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me`. The full unit suite passed 248/249. The sole failure was the existing owner-only profile hash at `tests/unit/content-approval.test.ts:363`. The approval record retained its startup SHA-256. [Lint](../captures/r40/letter/lint.log) · [Check exit codes](../captures/r40/letter/host-checks.json) · [Build](../captures/r40/letter/build.log) · [Unit suite](../captures/r40/letter/unit.log) · [Product source hashes](../captures/r40/letter/source.json)

## Independent review

Fresh read-only GPT-6.1 Sol scored **9/10 on each of the five R40 axes**. The runtime recorded `claude-gpt-6.1-sol` in session `72d2cf10-01a2-4f97-bde4-f2575a34a768`. It used only Read and Glob and opened 35 visual evidence files. [Runtime verification](../captures/r40/letter/review-runtime.json) · [Independent report and full transcription](../captures/loop/r40-letter-sol.report.md)

The reviewer read 熊, Alex Xiong, Creative Technologist and 渝 in both themes. It identified the whole leaves lifting beside the cup, the introduction forming on the cup exterior, Skills on the tray, and Now on the teapot. All four Skills labels and every word of the three passages were visible at 1366 × 768. It saw the camera moving ahead of the transferring flecks and the return control appearing before the leaves settled. It judged motion from time-ordered frames extracted from the recording. The hardware input checks separately exercised the controls, reduced motion and early exit.

The review reported no material defects. A minor typographic refinement remains possible on the cup, where “City.” occupies the last line by itself.

## Changed paths

| Area | Files |
| --- | --- |
| Tea set, leaf motion, liquid, camera and waterline | `components/feed/scene/tea-reading.ts`, `components/feed/scene/tea.ts`, `components/feed/scene/feed-scene.ts`, `components/feed/contract.ts` |
| Distant water in dark MAIN | `components/feed/scene/light.ts`, `components/feed/scene/passes.ts` |
| Scene navigation, touch controls and assistive transcript | `components/feed/stage/needle-stage.tsx`, `components/notes/tea-tile.tsx`, `components/notes/tea-tile.css` |
| Historical fixed-corner fixture compatibility | `components/notes/tea-tile-legacy.tsx`, `components/notes/tea-tile-legacy.css` |
| MAIN signature, seal and water strokes | `components/notes/landscape-signature.tsx`, `components/notes/landscape-signature.css` |
| Script-disabled illustrated sheet | `components/notes/about-plates.tsx`, `components/notes/about-sheet.css` |
| Regression tests | `tests/unit/about-tea.test.ts`, `tests/unit/tea-tile.test.ts`, `tests/unit/landscape-signature.test.ts` |
| R40 brief, results and handoff | `docs/redesign-v4/briefs/r40-tea-landscape.md`, `docs/redesign-v4/RESUME.md` |
