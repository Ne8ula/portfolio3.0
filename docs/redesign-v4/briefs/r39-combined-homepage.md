# R39 · Combined homepage

Alex chose “Make the combined design the homepage default.” The shared nameplate on the desk reads 熊, Alex Xiong and Creative Technologist. About from that desk should open the porcelain tile and cup, with the three sips leading back to the desk. R38 already names the tea and awning design brief. This combined version is R39.

## Stage engineering

Work from the current branch and its latest shared nameplate, Contact, jade and theme control. Change the public stage so a clean visit to `/` and a direct About scene link select the existing tile interaction. Keep the normal URL free of a required or injected `tile` query parameter during navigation. Existing explicit `?tile=1` bookmarks must work. Keep `?tile=0` as an explicit comparison with the previous tea view and preserve it across stage history. The standalone printed About page already uses the porcelain design. The diagnostic renderer harness has its own capture contract.

The engineer owns the necessary stage files and a narrowly scoped existing/new unit test if it covers an actual regression. Read the applicable local Next guide. Check stage entry, history, fallback and existing callers. No changes to source facts, approval records or the owner loop. Use this brief for the stage lane, leave all unrelated work in place, and report changed paths and checks. The coordinator handles browser evidence, independent review, and the local checkpoint.

## Verification

On the ordinary homepage, inspect the combined desk and exercise About, all three sips, the empty cup and return in both themes. Check the cleaned-up URL, explicit comparison/bookmark paths and browser history. Retain the printed page and reduced-motion path. Review criteria are readable shared identity on MAIN, legible porcelain content and controls on TEA, and continuity on return to MAIN. Each requires 9/10 in a fresh read-only visual review. This is a focused review of the R39 change.

## Local result

The default path on the RTX 5080 completed all three sips and returned to `/` in light and dark themes, under ordinary and reduced motion. Each walk also opened the record crate and placed the Tencent Games record on the deck. Direct About links, bookmarks, Back, Forward, refresh, and switching themes on Skills passed. [Visitor traces](../captures/r39-combined-homepage/visits-release/results.json) · [Navigation checks](../captures/r39-combined-homepage/links-release/results.json)

| Native view | Light | Dark |
| --- | --- | --- |
| Homepage | [Desk](../captures/r39-combined-homepage/visits-release/light-ordinary-main.png) | [Desk](../captures/r39-combined-homepage/visits-release/dark-ordinary-main.png) |
| Porcelain About | [First sip](../captures/r39-combined-homepage/visits-release/light-ordinary-layer-1.png) | [First sip](../captures/r39-combined-homepage/visits-release/dark-ordinary-layer-1.png) |
| Skills at 1366 × 768 | [Tile](../captures/r39-combined-homepage/fit-release/light-layer-2.png) | [Tile](../captures/r39-combined-homepage/fit-release/dark-layer-2.png) |
| Empty cup | [Return control](../captures/r39-combined-homepage/visits-release/light-ordinary-layer-4.png) | [Return control](../captures/r39-combined-homepage/visits-release/dark-ordinary-layer-4.png) |

The first review flagged the small position markers and Skills type at 1366px. In R39 the marker glyphs measure 21.1 screen pixels tall, up from 12.6. The full Skills paragraph clears the controls with both Autarchist and the Archivo fallback. The four controls keep their original hit areas, and clicking the fourth opens the empty cup. [Compact measurements](../captures/r39-combined-homepage/fit-release/measures.json) · [Font and pointer checks](../captures/r39-combined-homepage/compact-release/results.json)

The full-size sip and return labels use 20-unit lettering. A close-fitting background keeps the light-theme instruction readable as it crosses the gourd. The final read-only reviewer gave the desk identity, tea interaction, and return continuity 9/10 each. Its runtime recorded GPT-6.1 Sol in session `f6ca47e1-d040-44f3-81a9-3c713010b98b`. [Light action details](../captures/r39-combined-homepage/actions-release/light-layers.png) · [Dark action details](../captures/r39-combined-homepage/actions-release/dark-layers.png) · [Independent review](../captures/loop/r39-combined-release.report.md)

Lint, standalone TypeScript, the configured production build, the 90-view layout check, all 18 plate seams and 96 printed About checks passed. The full unit suite passed 240 of 241 tests. The existing owner profile approval hash remains outstanding. [Layout results](../captures/r39-combined-homepage/gates-release/GATE.txt) · [Printed About results](../captures/r39-combined-homepage/gates-release/about-checks.txt)
