# Amendment 15 • rain awning

## Decision before the scene edit

Keep the roof grid fine enough to see the sag. Repair contact between the printed thread and the visible cloth through the bend. Keep the existing tapered widths at or below 1.5u. Use the screen coverage and depth of the visible sheet to seat the thread on the fold. Preserve occlusion by any genuinely nearer surface. Apply the same treatment to other roof threads wherever the same defect occurs.

On the compact sheet, give the weave its subdued printed tone from the first visible cloth sample through removal. The construction pen can still trace the frame and rafters ahead of the wipe. Let the advancing cloth take over that drawing locally. Keep the red piping distinct. The wipe and pen order should make the handoff legible in either direction.

## What the existing frames establish

Thread six is the sixth line from the back. Its 18 segments are numbered 0–17 from the low-x end. At 16:9 the weakest held segment is 11, with an edge-inclusive p75 of 1.088 at night and 1.096 by day. The weak stretch includes segments 5–13 and recurs at 16. At 32:9 segment 10 reaches those same lows and segment 11 returns no detected sample. At 21:9 the whole-thread statistic passes while segment 11 again has no detected sample. A missing sample alone cannot distinguish a hidden thread from a raster gap. [Held frames and segment readings](captures/am15-scene/cloth/weave.txt)

The fully covered thread-six pixels have median contrast of 1.486 at night and 1.480 by day in all three held views. Partial coverage mixes thread and cloth in the 2 × 2 print resolve. The fixed-pose 2,350 ms capture measures a separate effect. At that coordinate the weave still carries 62.5% of the drafting jade. Its core reaches 5.394 at night and 1.579 by day, in both directions. The corresponding edge-inclusive readings are 2.320 and 1.271. [Matched build and removal](captures/am15-scene/cloth/fold-phase.json)

## Acceptance

Compare the same physical bend in MAIN rain at 1920 × 1080, 3440 × 1440 and 3840 × 1080, in both themes. Record the original edge-inclusive p75 and full-coverage median separately, with segment readings, pixel counts and paired crops so a pooled pass cannot conceal a break. Check both directions at 2,350 ms and across the cloth handoff. The target remains 1.25–1.5:1 wherever the thread is visible on the cloth. Account for any missing span using the actual surface visibility. Check the 22 roof lines, three hem lines, fixed supports, dry state, held reduced-motion pose, containment and 2,000-triangle ceiling. The tea view stays opt-in pending acceptance.

### Tip treatment after checkpoint `9f9e421`

The restored yarn reaches across the bend, including the held 21:9 section that previously disappeared. At the moving front a newly exposed section can still contribute a single quarter- or half-covered pixel. At 16:9 these measured 1.088–1.196 at night and 1.216 by day, with zero core pixels. Test coverage compensation in the ink at the advancing yarn ends. Keep the full-coverage swatch, width, centerline, reveal and resolved antialiasing. Apply any compensation from projected coverage in both directions, with the same treatment across sizes. Compare the rendered result against the unthreaded cloth, including the tip samples and the surrounding finish. Keep the new treatment only if its tips meet the band and the visual reading supports it.

### Decision after tracing the four displayed samples on `f28db5d`

Retain the current swatch and footprint. Request owner approval for an awning-specific correction in the existing shared print resolve, with the current two awning draws. Keep the tea view opt-in. The product stays at `f28db5d` while this decision is open.

On RTX 5080/D3D11 the complete scene reproduced all 34 requested pixel observations with only thread six toggled. Reading each finished geometry-buffer texel and each individually shaded print tap reproduced the displayed RGB to within half a code value per channel. At 32:9 night, 2,120 ms arrival, segment 4 has four one-tap pixels, twenty two-tap pixels and six four-tap pixels. The 30-pixel edge p75 is 1.196 and the six-pixel core median is 1.486. At (1588,219) another mark wins three of the four depth-tested samples. The remaining sample alone switches from cloth to yarn. Removing the yarn leaves RGB (36,51,43) here and (16,27,23) on the plain cloth. On 16:9 retraction, night segments 1 and 15 measure 1.088 and 1.196 at 2,115 ms. Day segment 15 measures 1.216 at 2,090 ms. All three retraction segments have zero core pixels. [Four-tap evidence and native crops](captures/am15-awning-resolve/)

The cloth shader writes a single supersampled fragment. Its derivatives can extrapolate across a face boundary, and the cloth draw cannot inspect which later mark will win a neighbouring sample. Increasing the swatch enough for one tap also overexposes a four-tap core wherever the local estimate misidentifies that core. The previous two shader trials measured this overrun. Moving the reveal, widening a row or dropping weak pixels would change the measured footprint.

The shared print shader already calls `sampleAt` on the four completed scene samples and averages their colours in `components/feed/scene/light.ts`. If approved, tag eligible emerging roof yarn in existing material data and use those winning taps and their would-be cloth colour to evaluate the resolved pixel against the complete scene without the tagged ink. Limit correction to partial, visible tips, retaining full cores, occlusion and surrounding ink. Recheck the final canvas after all overlays. This proposal requires a shared shader edit. Its contrast and visual result still need a product trial.
