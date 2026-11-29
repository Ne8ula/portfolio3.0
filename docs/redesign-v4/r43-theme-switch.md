# R43 · DAY / NIGHT

Local checkpoint on `redesign/v5-jazz-bar`, based on the owner-accepted R42 at `d873fd6`.

The header, T shortcut and lantern tassel share one theme request. On the desk, visible part boundaries and depth discontinuities trace the current camera view. The lantern globe is traced from its visible pixels, including when it sways. The kettle handle follows its original brush path and the current tea passage stays on its carrier. The desk changes palette under the drawing, then the drawing clears. The active record sheet changes tone with the desk. Documents, compact fallback and reduced motion switch directly.

R42 disposed and rebuilt the renderer's scene on every switch. Its first profiled DAY-to-NIGHT switch at 1366×768 linked 47 programs, created 581 buffers and created 36 textures. The CPU profile included cover quantization, gourd construction and program setup. R43 retains the scene, camera, geometry, water clock, reading and playback state. It prepares alternate materials, textures and actual GPU programs before the desk declares readiness. The initial plate stays available while a nonblocking GPU fence is polled. Once live, the desk can submit source contours immediately and reuse the prepared resources at the palette boundary. The visible Rain control and its tab stop were removed. W and the automatic weather cycle remain.

## Timing and recordings

Native RTX 5080 through Chromium ANGLE/D3D11, device pixel ratio 1. R42 and R43 used the same production webpack compiler and clear weather for timing. Each viewport had 13 ordinary selections across two fresh browser contexts, starting once in DAY and once in NIGHT. The first selection in each context is included. Each recording ends with rapid DAY → NIGHT → DAY input. The H.264 files preserve elapsed time between captured frames, including stalls.

Each cell below gives the median and worst value in milliseconds. First feedback is a measurable change in the recorded room or header above its own pre-input motion. Settlement requires matching destination pixels in both regions after the last overlay draw. Frame intervals come from Chromium presentation events over each switch. The full-content column excludes frames that only updated part of the display.

| Viewport | Build | First feedback | Fully themed | Largest presented interval | Largest full-content interval |
|---|---|---:|---:|---:|---:|
| 1366×768 | R42 | 475 / 3,408 | 576 / >3,628 | 17 / 2,851 | 450 / 3,385 |
| 1366×768 | R43 | 31 / 48 | 292 / 310 | 17 / 34 | 33 / 50 |
| 1920×1080 | R42 | 450 / 597 | 586 / 645 | 17 / 33 | 433 / 584 |
| 1920×1080 | R43 | 31 / 44 | 287 / 318 | 17 / 33 | 17 / 50 |

R42's first 1366×768 NIGHT-to-DAY switch never reached the destination before the next input. Its 3,628 ms figure is a lower bound. On R43 the first DAY-to-NIGHT and NIGHT-to-DAY selections settled in 296 and 285 ms at 1366, and 318 and 310 ms at 1920. The GPU received visible drawing commands within 2.2 ms and before the first renderer swap attributed to each of the 26 inputs. These switches compiled zero shaders. [R42 measurements](captures/r43/reference-summary.json) · [R43 measurements](captures/r43/lantern-summary.json) · [Input-bearing frames](captures/r43/lantern/input-frames.json) · [Presentation intervals](captures/r43/lantern-cadence.json)

The 50 ms full-content intervals occurred around the palette change under the drawing. Across all 26 switches, the full-content presentation interval straddling the first clean destination submission was at most 16.85 ms. The browser recorded zero main-thread long tasks during these switches. [Final-frame boundaries](captures/r43/lantern/settle-intervals.json)

| Ordinary-speed recording | 1366×768 | 1920×1080 |
|---|---|---|
| R42 starting in DAY | [Watch](captures/r43/reference-day/1366/ordinary-speed.mp4) | [Watch](captures/r43/reference-day/1920/ordinary-speed.mp4) |
| R42 starting in NIGHT | [Watch](captures/r43/reference-night/1366/ordinary-speed.mp4) | [Watch](captures/r43/reference-night/1920/ordinary-speed.mp4) |
| R43 starting in DAY | [Watch](captures/r43/lantern-day/1366/ordinary-speed.mp4) | [Watch](captures/r43/lantern-day/1920/ordinary-speed.mp4) |
| R43 starting in NIGHT | [Watch](captures/r43/lantern-night/1366/ordinary-speed.mp4) | [Watch](captures/r43/lantern-night/1920/ordinary-speed.mp4) |

In four additional fresh loads, T was pressed 1–2 ms after the first interactive desk frame. Captured R43 pixels settled in 289–303 ms, against 336–1,956 ms on R42. Initial GPU preparation has a cost. After the first browser context, R43 reached desk readiness in 1.38–1.96 s across three loads, versus 0.91–0.99 s on R42. The first context took 5.89 s on R43 and 6.17 s on R42. [R43 first-usable recordings and timings](captures/r43/lantern/first-usable) · [R42 first-usable recordings and timings](captures/r43/r42-first-usable/first-usable)

## Verification

All 12 interaction cases passed. They covered MAIN in clear weather and rain, the open ASK answer and nonzero scroll, the pot passage, the selected record and spinning platter, keyboard input and browser touch input on the modeled tassel, reduced motion, a document, the compact layout and simulated WebGL failure. The camera, focus and selected content persisted. The water clock advanced, and no panda entrance replayed. Re-selecting the active theme produced zero wire draws. The header had no weather button or tab stop. W held and released the weather. During an automatic weather cycle, the switch preserved the incoming rain through full awning deployment. [Interaction results](captures/r43/lantern/journeys/results.json) · [Four reversal cases](captures/r43/lantern/reversals/results.json) · [Header crops](captures/r43/lantern/headers.png) · [Automatic rain and shore reflections](captures/r43/lantern/automatic-rain.png)

Lint, standalone TypeScript and the production build passed with `NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me`. The full unit suite passed 296 of 297 tests. The sole failure is the existing owner-only stale profile approval hash in `tests/unit/content-approval.test.ts`. The approval record and canonical content were preserved. [Gate logs](captures/r43/lantern)

## Independent review

The final read-only GPT-6.1 Sol review scored 9/10 on each of the five R43 axes. It verified the corrected lantern globe, the tea passage and kettle handle, the R42 landings, and the latest selection through reversals. The reviewer inspected consecutive frames decoded from the ordinary-speed recordings. Its reader could not play MP4 directly. The runtime record confirms `claude-gpt-6.1-sol` and use of Read and Glob only. All four final desktop MP4s passed full-stream decoding. [Sol report](captures/loop/r43-review-lantern.report.md) · [Runtime evidence](captures/r43/lantern/review-runtime.json) · [Recording checks](captures/r43/lantern/recordings.json) · [Lantern repair across consecutive frames](captures/r43/lantern/lantern-1920-dark.png)

The remaining visible compromises are lower contour contrast midway through the drawing and the discrete change in the record insert’s small text backplates. The reviewer found no material correction outstanding. The slowest measured ordinary switch settled in 318 ms.
