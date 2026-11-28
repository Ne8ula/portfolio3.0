# R42 desk and ASK

Based on the local R41 checkpoint `f86a04e` on `redesign/v5-jazz-bar`. This round uses the owner's ink painting at `docs/redesign-v4/refs/owner/d13-2-ink-stroke-panda.png` as the panda underlay.

## Interaction

The seated figure emerges from 问 before the directional ASK light switches on. The cast silhouettes and the wall pool arrive together. Opening an answer gives the words more room. Reduced motion presents the finished figure and light immediately.

The panda uses 6,242 sampled marks from the painting and 6,397 rendered particle instances. Where particles overlap on the forelimb or haunch, they sample the same continuous field of ink values measured from the painting. The loaded portions are matched to the matte ink values in the painting at native subject height. The back fragment has a pointed tip and a notched end. The lower fragment has an oblique, torn end. Each moves inside its dry brush gesture. Multiple overlapping particles follow the contours of the larger drops. The local generator verifies the sampled data with `node docs/redesign-v4/spikes/sample-r42-panda.cjs --check`. It requires the supplied painting at its original path. The near lattice edge and the farther bamboo sprig use the same geometry for their ambient shapes and illuminated shadows. The cast direction on the wall is down-left.

The permanent left inscription and the active right-hand words meet the projected waterline. Their reflected letters use the same camera rays, wave field and local rain as the water. Pointer and keyboard select the visible right-hand inscription. Touch activates the object directly. In portrait rain the lettering fits outside the right awning pillar.

The reflected words use masks painted from the visible glyphs and their font metrics. The stage pins each mask to its own point on the shore. The water pass and the ink pass share the same shader section for the surface. Each falling raindrop keeps its landing position when the visitor changes the word.

Each of the six objects uses two-tone open corners anchored to its physical extent for keyboard focus. The slot and tassel have their own marks that distinguish them from the larger objects they overlap. Forced-colors mode uses the system outline. The hit areas and accessible names remain the controls for pointer, touch and keyboard.

## Local verification

The hardware captures include ordinary-speed video and native stills. Each theme has a dry and rainy MAIN and ASK frame at 1366 × 768 and 1920 × 1080. Additional views cover the narrowest 3D desk and ultrawide cameras. The preservation evidence compares the bamboo, tea sequence, compact summary and record flow with previous local checkpoints. The owner-only approvals and canonical profile and project facts are protected by byte comparisons against the beginning of this round.

On the RTX 5080, the final 1366 × 768 entrance recording shows the seated figure in ambient light on scene frame 140. Frame 141, 16.4 ms later, contains the pool and the lattice, bamboo and panda shadows. At 768 px the right inscription uses 22 px lettering and a 12 px action cue. Its outer edge is 30.6 px from the viewport edge in either weather. To make physical room on the right, the dry MAIN camera shows the desk about 14% smaller in this framing. The rainy framing moves the desk to the left and leaves 130 px outside the pillar.

| Evidence | Local files |
| --- | --- |
| ASK switch | [Entrance recording](../captures/r42/candidate-j/evidence/01-ask-switch.mp4) · [Consecutive switch frames and settled shot](../captures/r42/candidate-j/evidence/switch-sequence.png) |
| Panda | [Painting, day and night at matched height](../captures/r42/candidate-j/evidence/02-painting-day-night.png) · [Held pose, rapid questions and return](../captures/r42/candidate-j/evidence/02-panda-motion.mp4) · [Daytime flecks](../captures/r42/candidate-j/evidence/individual-flecks-light-1x.png) · [Nighttime flecks](../captures/r42/candidate-j/evidence/individual-flecks-dark-1x.png) |
| Name reflections | [Calm](../captures/r42/candidate-j/evidence/03-name-clear.mp4) · [Rain](../captures/r42/candidate-j/evidence/03-name-rain.mp4) · [One crest crossing 熊](../captures/r42/candidate-j/rings/han-crossing.mp4) · [Native shoreline contact](../captures/r42/candidate-j/evidence/shore-contact-clear.png) |
| Active inscription | [Full-width pointer and keyboard recording](../captures/r42/candidate-j/evidence/04-main-labels.mp4) · [Longest dry label](../captures/r42/candidate-j/evidence/longest-label-clear.png) · [Longest rainy label](../captures/r42/candidate-j/evidence/longest-label-rain.png) · [Physical margins at three widths](../captures/r42/candidate-j/evidence/shore-widths-native.png) |

Direct touch was exercised through Chromium touchscreen input on the desktop GPU. The narrowest desk and its rainy pillar were checked at 768 × 1024. The ultrawide frames cover 3440 × 1440 and 3840 × 1080. The full ProcGenDungeon answer fits the laptop reading area. The contact answer retains its approved links.

At 768 px the answer body scrolls inside the lit wall area. “READ MORE ↓” appears while more text remains and clears at the end. Touch, wheel and keyboard each reached the final sentence. [Open narrow answer](../captures/r42/narrow-reading/768-light-rain-open.png) · [Ending by touch](../captures/r42/narrow-reading/768-light-rain-touch-reached.png) · [Contact links](../captures/r42/narrow-reading/768-light-rain-links-reached.png)

At 768 and 1366 px the live reduced-motion ASK switch was exercised from day to night and back, and from night to day and back. Each presented frame was checked for the correct palette and complete seated figure. [Live theme checks](../captures/r42/candidate-j/theme-live/checks.json)

The final source passed lint, standalone TypeScript and the production build with `NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me`. The full unit suite passed 270 of 271 tests. The remaining failure is the known stale profile hash at `tests/unit/content-approval.test.ts:363`. The profile, project catalog and owner approval record match their starting bytes. [Check logs](../captures/r42/candidate-j/checks/results.json) · [Unit output](../captures/r42/candidate-j/checks/unit.log)

The capture gallery includes the native comparison sheets and all four recordings. The frame folders also contain the original MAIN, ASK, dry, rainy, longest answer and reduced-motion frames for each desktop size and theme. [Gallery](../captures/r42/candidate-j/README.md) · [1366 day](../captures/r42/candidate-j/light-1366x768) · [1366 night](../captures/r42/candidate-j/dark-1366x768) · [1920 day](../captures/r42/candidate-j/light-1920x1080) · [1920 night](../captures/r42/candidate-j/dark-1920x1080) · [Narrow and ultrawide frames](../captures/r42/candidate-j/framing-and-preservation)

The extended matrix records all three project-specific questions at the two narrow sizes, plus the five global questions, in both themes. It also records dry and rainy MAIN and ASK in each ultrawide framing and theme. The local water clips include twelve consecutive frames showing a crest traverse the reflected ink. [Extended native frames](../captures/r42/candidate-j/extra-frames) · [Left crest](../captures/r42/candidate-j/evidence/continuous-crest-han.png) · [Right crest](../captures/r42/candidate-j/evidence/continuous-crest-label.png)

At rainy 3840 × 1080 the last two ASK controls have 8 px between their hit areas and 35 px between the painted words in both themes. [Day footer](../captures/r42/ultrawide-footer/after/3840x1080-light-global-rain-footer-1x.png) · [Night footer](../captures/r42/ultrawide-footer/after/3840x1080-dark-global-rain-footer-1x.png)

The checkpoint uses the measured matte ink treatment. A subsequent experiment sampled finer grain from the painting. The scene lane required approval to compile the generated data in an offline simulation, and stopped before applying it to the site. [Installed ink swatches and measurements](../captures/r42/matte-ink/README.md) · [Experiment status](../captures/r42/ink-grain/README.md)

The back and lower brush fragments travel 47.1 px and 40.5 px at 1366, along the direction of their strokes. Six reduced-motion comparison frames matched the preceding seated figure exactly. [Native motion in daylight](../captures/r42/fleck-read/loop-after-light.gif) · [Native motion at night](../captures/r42/fleck-read/loop-after-dark.gif) · [Travel and bounds measurements](../captures/r42/fleck-read/README.md)

The five-question laptop list has a separate clipping issue. At 1366 × 768 its scroll region cuts through the lower edge of “ASK YOUR OWN” in clear weather and places the action below the initial view in rain. The stage engineer measured both themes. Its noninteractive session required approval for the proposed local CSS trial and stopped before changing the layout. The answer-reading view and the rainy 3840 footer have separate passing checks. [Dry laptop footer](../captures/r42/list-cut/before/1366x768-light-global-clear-footer-1x.png) · [Rainy laptop footer](../captures/r42/list-cut/before/1366x768-light-global-rain-footer-1x.png) · [Glyph and scroll bounds](../captures/r42/list-cut/before/measurements.json)

## Independent review and handoff

The fresh read-only GPT-6.1 Sol review identified scene frame 141 as the first lit frame, saw the down-left cast, followed crests into both inscriptions, and read the pointer and keyboard sequence. It inspected the native painting comparison and all 64 additional matrix PNGs. The runtime record reports only `claude-gpt-6.1-sol` for session `d9664d9d-9d0b-4122-99f1-a29bade7d668`, with Read and Glob as the tools used. The reviewer could inspect consecutive native frames, but could not play the videos. All nine MP4 exports decoded locally. [Independent report](../captures/loop/r42-review-j.report.md) · [Verified runtime](../captures/r42/candidate-j/review-runtime.json)

| Criterion | Score |
| --- | --- |
| Switch and cast shadows | 9/10 |
| Panda pose and loaded ink | 8/10 |
| Particle motion, clearance and reduced motion | 8/10 |
| Ripple correspondence and shore contact | 9/10 |
| Right-hand labels, focus and taps | 9/10 |
| Preservation and hardware evidence | 7/10 |

Visual acceptance remains open. The reviewer found broader patches inside the loaded strokes than in the painting, could track the two moving fragments once located but wanted them easier to discover in the whole composition, and confirmed the clipped laptop list footer. The longer motion trial put part of the lower fragment beyond its brush bundle. The checkpoint keeps the shorter travel to hold the painted silhouette. The next decisions are permission for the separate scene grain audit and stage CSS trial, and whether further emphasis on the resting flecks fits the intended subtle movement. All captures and the checkpoint stay local.
