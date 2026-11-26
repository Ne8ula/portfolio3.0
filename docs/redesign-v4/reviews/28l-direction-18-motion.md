# Direction 18 visitor checks

The initial product was `e226678`, carried by handoff `cc8e875`. All ASK comparisons used the same daylight camera on the local RTX 5080. Seven matched phases cover 0–8.25 seconds. Separate WebP captures follow the ordinary visitor clock. Each reader received anonymous sequences before the owner reference and design notes. These readings carry no rubric scores.

| ASK comparison | What a first-time reader could distinguish |
| --- | --- |
| [First pair](../captures/d18-round/blind-01/reading.md) | The revised arc touched the crown. Its contour merged with the ear and the reader could give neither stroke a place in depth. [After the reference](../captures/d18-round/blind-01/reveal.md) |
| [Second pair](../captures/d18-round/blind-02/reading.md) | The inward sweep crossed the right side of the face and interrupted a facial mark. The reader placed that stroke in front. The outer sweep appeared farther away, although its passage behind the head remained ambiguous. [After the reference](../captures/d18-round/blind-02/reveal.md) |
| [Third pair](../captures/d18-round/blind-03/reading.md) | The paler band crossed the crown near the ear. Dark and pale marks blended at their junction and the reader could infer two layers without confidently establishing their order. [Seventeen head positions](../captures/d18-ask/runs/blind-03/after/head-strip.png) |
| [Fourth pair](../captures/d18-round/blind-04/reading.md) | The reader placed the gray arc behind the intact upper-right oval and tracked its rise, descent and return. They traced the dark stroke through the lower-right facial patch and identified it as the nearer candidate. Its broken edge and similar color left more uncertainty at the front crossing. The ordinary-motion samples supported the same observations before the reader received any design notes. [Ordinary motion reading](../captures/d18-round/blind-04/live-reading.md) · [After the reference](../captures/d18-round/blind-04/reveal.md) |
| [Final pair](../captures/d18-round/blind-05/reading.md) | The reader saw a pale rear ribbon rise over the crown and slide right behind the intact ear. A nearer dark sweep crossed the right eye and cheek, broke up that patch and curled downward. They described a wrapping motion. The exact edge of the front sweep remained harder to trace through the sparse ink. On the original, the same reader could see rippling but could assign neither stroke a reliable depth. |

The selected ASK product is `b3f7b71`. Its final adjustment is confined to two lines affecting the eye patch. The full change retains one instanced panda draw. The fixed camera is at 46° FOV, 31° pitch and −33° yaw. Both recordings use the same 497 × 607 crop. Seventeen close samples are spaced 0.4 seconds apart, and the freely running sequence contains 40 browser frames. The reduced-motion crop was identical on two samples 1.25 seconds apart. [Original ordinary motion](../captures/d18-ask/runs/blind-04/before/live.webp) · [Selected ordinary motion](../captures/d18-ask/runs/blind-05/after/live.webp) · [Reference, original, selected](../captures/d18-round/blind-05/reference-baseline-candidate.png) · [Final camera and product bytes](../captures/d18-ask/runs/blind-05/after/capture.json)

## Desk, materials and navigation

The [initial visitor captures](../captures/d18-focus/run-3cNgAU) include MAIN, CRATE and CONTACT in both themes at 1920 × 1080, 3440 × 1440 and 3840 × 1080. The crate, cartridge, five keys and eject remained within all tested viewports. The reader saw the housing supported by two brackets on the plinth, distinct key edges and a recessed bed. The pale faces read flatter than the neighboring gourd. Its right flank graded smoothly around the bulb and a tight shadow sat below its foot. The daylight record read as jade-colored vinyl or cloudy resin, with a darker groove field and pale outer rim. The reader could not infer transparency. [Cold reading](../captures/d18-round/desk-reading/reading.md) · [Measured frames and controls](../captures/d18-focus/run-3cNgAU/measurements.json)

With ordinary motion, a pointer selection on the Chu Yu Hong row opened its matching sleeve and DESK returned to `/` with MAIN settled. With reduced motion the same row opened `/projects/chuyuhong` with heading “Chu Yu Hong”. [URL, actions and destinations](../captures/d18-focus/run-3cNgAU/evidence.json)

In the daylight arrival frames the reader looked first at the name, then at the record sleeve and disc. The jade rule drew their eye back to the introduction. The measured name block occupied 4.44% of the viewport throughout the sample. The visual observation prompted a change to the timing of the first arrival.

At `ee64eaf` the ordinary introduction waits for the opening camera to settle. The name first became visible 2,031 ms after scene readiness by day and 2,046 ms by night. Reduced motion showed it on the first sample. Returning to the desk skipped the reveal and the summary showed it immediately. All 80 settled-name checks passed. The fresh reader looked first at the lantern, then at the record and sleeve. The name drew their attention on its appearance in the third frame and they subsequently returned to the objects. [Four daylight frames and traces](../captures/d18-focus/run-3Pdmle/arrival.json) · [Cold reading](../captures/d18-round/arrival-reading/reading.md) · [Four sizes and two themes](../captures/d18-focus/run-3Pdmle/name-checks.txt)

The revised cartridge grades the label toward the incident light and shades its recessed edge. The key rims, bevels and lower faces now have distinct tones. An independent reader saw the keys projecting from the darker bed in both themes, identified both support brackets, and described the revised rims and shadows as giving the keys greater thickness. The flat paper faces and rounded gourd still receive light differently. The reader could not locate a different light source in the comparison. Its observation about the gourd slot records a difference between these frames; the material correction changes the cartridge. [Before and after reading](../captures/d18-round/material-reading/reading.md)

At `18c5e7e`, all eight CONTACT sizes/themes and all 80 hover/press readings passed. The run saved an inked frame and a bare backing for every key in each state. Text clearance uses the projected rectangle with its full 8c margin, with the old screen-aligned rectangle retained as a diagnostic. The corrected harness opens each theme in a fresh context and records the rendered font. On the compact key the résumé text uses Archivo. The wide keys use Autarchist. Minimum measured contrast was 9.328:1. The greatest neighboring-pixel luminance step was 1.058 against 1.06, and the greatest whole-paper ratio was 1.292 against 1.80. [All native measurements](../captures/d18-contact-r5/cartridge-checks.txt) · [Before at night](../captures/d18-focus/run-3cNgAU/contact-V16-dark.png) · [After at night](../captures/d18-contact-r5/CONTACT-V16-dark.png) · [Compact depressed résumé key by day](../captures/d18-contact-r5/CONTACT-1366x768-light-key5-down.png)

## Local reruns

Use PowerShell in the repository root with the dev server on localhost:3000 serving this checkout. Run GPU commands in sequence. The fresh label keeps the original evidence. The ASK baseline was captured with the identical runner and the original `cc8e875` gourd source, SHA-256 `3e046be4485397bef5bfe62b86dabfc8a17da75e767d62c89a2dc649bb66295e`. On that source use `before` in place of `after`.

```powershell
$label = 'rerun-' + (Get-Date -Format yyyyMMdd-HHmmss)
node docs/redesign-v4/capture-v4/d18-ask.cjs after $label --detail
node docs/redesign-v4/capture-v4/d18-ask.cjs reduced $label
node docs/redesign-v4/capture-v4/d18-focus.cjs
node docs/redesign-v4/capture-v4/d18-focus.cjs --arrival-only
node docs/redesign-v4/capture-v4.cjs "contact-$label" --only=CONTACT --allow-absent
```
