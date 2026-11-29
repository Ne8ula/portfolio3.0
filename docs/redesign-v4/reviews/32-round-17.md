# Round 17

Four fresh local reviewers scored the product at `a806244`, captured with the harness at `6d87ef2`, against rubric revision 3 on November 28 and 29, 2026. All eleven hard caps passed. The overall result is **7**, the minimum capped axis, set by Overall aesthetics. This is the first round since Round 15 with all seven axes scored, and the first on the R39 to R43 build.

| Axis | Round 16 raw | Round 17 raw | Round 17 after caps |
| --- | ---: | ---: | ---: |
| 1 · Impact | 8 | 8 | 8 |
| 2 · UI flow | 8 | 10 | 10 |
| 3 · UI uniqueness | Unscored | 9 | 9 |
| 4 · Interaction uniqueness | 8 | 9 | 9 |
| 5 · Project presentation | 9 | 10 | 10 |
| 6 · Overall aesthetics | 7 | 7 | 7 |
| 7 · Visual consistency | Unscored | 8 | 8 |

Three axes are below the finish line of 9: Overall aesthetics (7), Impact (8) and Visual consistency (8).

The stills work was split three ways so that the crop test would be finished. Each of the four session logs names only `claude-gpt-6.1-sol` and shows only read, glob and search tools. A first stills session opened 74 full-size images and was cut off by a request-size limit before it replied; nothing from it is used, and its work was re-issued as the impact and aesthetics reviews with limits of 45 and 48 files. `INDEX.md` was too large for the reviewers' read tool; the road reviewer read its notes by extraction and the others did not need it. [Impact report](../captures/loop/r17-impact.report.md) · [Aesthetics report](../captures/loop/r17-aesthetics.report.md) · [Chrome report](../captures/loop/r17-chrome.report.md) · [Road report](../captures/loop/r17-road.report.md) · runtimes beside each as `.model.txt` · briefs: [impact](../briefs/round-review-impact.md), [aesthetics](../briefs/round-review-aesthetics.md), [chrome](../briefs/round-review-chrome.md), [road](../briefs/round-review-road.md)

## Where the next edit belongs

**The tea view first: it holds down two axes.** The aesthetics reviewer ranked the tea close-up as the most damaging defect: a broad plain cup with a stepped rim and base, angular leaf pieces and an oversized pot behind, a tier below the main view. The chrome reviewer independently held Visual consistency at 8 on the same frame: the cup carries a serif name and a broad sans body, which breaks "At most three type families" and "one label style". That lettering is not a capture artifact. `components/feed/scene/tea-reading.ts` draws it in Georgia, Arial and Microsoft YaHei, and has since R40. The cartridge's face lettering was cited beside it. [Tea view](../captures/round-17/E8-about-V16-dark.png) · [Light](../captures/round-17/EX-tea-V16-light.png) · [Cartridge](../captures/round-17/E8-contact-V16-dark.png)

**Then the remaining finish defects on axis 6**, in the reviewer's order: jade on the disc and gourd reads as coated plastic beside the owner's pictures; thin ragged black marks under the player's front edge; the sleeve's summary stops mid-sentence at the bottom of its column; the lantern is a flat banded shell. [Jade comparison](../captures/round-17/EX-jade-compare.png) · [Materials at 200%](../captures/round-17/EX-materials-200.png) · [Sleeve](../captures/round-17/E6-songofmaka-first-V16-dark.png) · [Lantern](../captures/round-17/E13-lantern-left-V16-dark.png)

**Impact is a hierarchy question.** The reviewer read the 320 px frame as a turntable with records and found name and role readable at all three widths. It withheld 9 because the lantern and its orange reflection, the lit gourd, the fascia stripe and the wall lamps compete with the platter and sleeves for first attention. The capture's own field-energy measure fails at all three widths for the same reason. The reviewer's instruction is to make the platter and sleeves the first fixation with the other lights visibly subordinate, without enlarging the objects or removing the bamboo, the small lamps or the water. [Main view](../captures/round-17/E3-main-V16-dark.png) · [320 px](../captures/round-17/E3-main-V16-dark-320.png) · [Field energy](../captures/round-17/EX-field-energy-V16.png)

Not blocking a 9, but named: the cold flight from the project list drops the room and inserts it at readiness, and the return from the list shows Song of Maka before restoring Tencent Games. Both cost Interaction uniqueness its 10. [Cold flight](../captures/round-17-supp-flight/SEQ-projects-record-cold-1.png) · [Return, midway](../captures/round-17/SEQ-projects-to-desk-half-V16-dark.png)

## Audit of the caps and of every 9 and 10

- **Axis 3 at 9 holds.** The E9 crop sheet and the main frame were opened. The 22 crops the reviewer marked not applicable hold only the scene plate; the rest carry the bar, the name block and the site's type. The reviewer judged 349 crops on 13 sheets with no failure, which also settles H5. [E9 crops](../captures/round-17/T17-E9-summary-first-V16-dark.png)
- **Axis 4 at 9 holds.** The clause Round 16 could not confirm, the title and author looping on the platter, was checked on a 400% crop of both E12 frames: the label reads SONG OF MAKA and ALEX XIONG and has turned between them. It is about 6 px tall at V16, so it reads only under magnification. [First turn](../captures/round-17/E12-turn-1-V16-dark.png) · [Second turn](../captures/round-17/E12-turn-2-V16-dark.png)
- **Axis 2 at 10 holds on the anchor's words.** The log shows project content in two inputs, a labelled return on the sleeve (BACK TO THE RECORDS, ESC), named neighbours at its foot and the Tencent pressing restored on return. The reviewer judged E5a to E5d, E10, E1 and E2 from the contact sheet and from the L1 frames of the same states, not from each original. [Visitor inputs](../captures/round-17/L1-input-log.md)
- **Axis 5 at 10 is the generous reading.** The 9 clauses are all visible: six distinct covers compared by title, role, date and one line on one screen; title, kind, role, date and a link on the sleeve's first screen; named neighbours. The 10 rests on counting the cover, and the three-record figure on Tencent's third part, as each page's project-particular element. Rounds 15 and 16 read the same pages as 9, and the Song sleeve's summary is cut mid-sentence. It is recorded as scored; either way it is above the finish line and does not move the minimum. [Listing](../captures/round-17/E7-projects-V16-dark.png) · [Tencent sleeve](../captures/round-17/E6-tencentgames-first-V16-dark.png) · [Tencent plain page](../captures/round-17/E6p-tencentgames-first-V16-dark.png)
- **Caps.** H1 to H11 all pass. H3 measures 1.95:1 dark and 1.00:1 light against the 3:1 limit. For H6 the 3,047-byte L3 diff matches a fresh `git diff main` byte for byte and is identical to Round 16's, and the rendered fact sets are exact for all six records and for the profile across the tea view and the plain page. The gate passed on 90 views with all 18 plate seams at 0/255, and no print-era node or fact outside the fact files was found. [Luminance](../captures/round-17/L2-lamp.md) · [L3 diff](../captures/round-17/L3-facts.diff) · [Rendered comparisons](../captures/round-17/L3-fact-sets.txt) · [Gate](../captures/round-17/GATE.txt)

## Capture and kept fails

The RTX 5080 run took 1,453 seconds and recorded 463 items, 27 documented absences and 4 missing. It exited 5. [Manifest](../captures/round-17/manifest.json) · [Capture log](../captures/loop/r17-round.out.txt)

- **Field energy fails at all three widths**, as in Rounds 14 to 16. The clear dark MAIN busy-pixel shares were 23.012% at V16, 19.444% at V21 and 21.106% at V32 against the 5% limit; the subject-to-field ratios were 3.465, 5.802 and 7.348.
- **The TEA return word stays ink in the light theme** during inert feedback on the tray, kettle and cup, where it should turn jade. This is a product defect first seen in this round; the harness engineer traced it to selector specificity at `components/notes/record-bar.css` lines 24 and 25. It was left in so the round scores the build as it stands.
- **Two held-clock stalls cost four items** in the full run and in the dry run before it: the loading screen at ready (with its two derived items) and the project-list-to-record flight. The loading frame captured cleanly alone and is in `captures/round-17-supp-e1/`. The flight passed every check for the first record alone and stalled on the fourth; the first record's frames are in `captures/round-17-supp-flight/`. The fourth and both warm flights are a gap. Whether the stall is the harness or the product is not established.
- The two browser entries both belong to the deliberate 404 visit.

Lint, standalone TypeScript and the capture self-check pass. The production build passes with 18 pages. Units are 296 of 297 on the owner-only profile approval hash. [Build](../captures/loop/r17-build.out.txt)
