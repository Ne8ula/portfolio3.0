# Lower-gourd jade material

The lower bulb now carries a soft milky patch above and to the right of the slot. The stone shader samples a curved layer at two depths along a refracted ray. Its density varies across the flank and falls away before the silhouette, waist and foot. The source change is confined to the gourd path in candidate B. [Material source](../../../components/feed/scene/jade.ts)

## Native comparison

The final blind reviewer chose the revision in all four pairs. In dark CONTACT the cloud curls beside and below the slot. In light CONTACT it spreads through the center-right and meets deeper green near the boundary. Dark MAIN still leaves room to read it as a soft reflection. The reviewer found the upper bulb, silhouette, disc material and slot legibility preserved. The record label rotated between captures. [Full verdict](../captures/loop/r16-lower-bulb-blind-06.report.md)

| View | Baseline | Final | Reviewer chose |
| --- | --- | --- | --- |
| MAIN dark | [Before](../captures/lower-bulb-r16/before-settled/MAIN-dark.png) | [After](../captures/lower-bulb-r16/after-06/MAIN-dark.png) | A |
| MAIN light | [Before](../captures/lower-bulb-r16/before-settled/MAIN-light.png) | [After](../captures/lower-bulb-r16/after-06/MAIN-light.png) | B |
| CONTACT dark | [Before](../captures/lower-bulb-r16/before-settled/CONTACT-dark.png) | [After](../captures/lower-bulb-r16/after-06/CONTACT-dark.png) | B |
| CONTACT light | [Before](../captures/lower-bulb-r16/before-settled/CONTACT-light.png) | [After](../captures/lower-bulb-r16/after-06/CONTACT-light.png) | A |

The first three reviews identified a bounded reflection on the central-left belly. Moving the cloud toward the shaded flank brought it closer to the photograph. The fourth review found the resulting crescent too regular, and the fifth found that stronger variations made the lower-right area spotty at desk size. The final version broadens these transitions and lowers their contrast. [Owner photograph](../refs/owner/d09-2-jade-vinyl-material.png) · [Fourth review](../captures/loop/r16-lower-bulb-blind-04.report.md) · [Fifth review](../captures/loop/r16-lower-bulb-blind-051.report.md)

## Verification

- All four native PNGs are 1920 × 1080 at DPR 1 on the NVIDIA GeForce RTX 5080 through ANGLE D3D11. The capture used clear weather, an offstage pointer and the same interaction sequence. The complete saved state records match, including the slot, gourd and platter anchors. Both error lists are empty. [Baseline state](../captures/lower-bulb-r16/before-settled/states.json) · [Final state](../captures/lower-bulb-r16/after-06/states.json)
- The five key labels read from each settled CONTACT PNG were **LinkedIn**, **Instagram**, **Email**, **alexxiong0522@gmail.com** with **COPY**, and **RÉSUMÉ · PDF**. In light CONTACT the compared 120 × 29 pixel rectangle across the inset and collar matched exactly. The inset at (1478, 713) was RGB (234, 229, 214) and the collar at (1415, 713) was RGB (53, 73, 63) in both images. The same two night samples were (10, 19, 16) and (24, 24, 19). [Region measurements](../captures/lower-bulb-r16/diagnosis-06/regions.json)
- Native inspection preceded the 200% nearest-neighbor crops from the same saved PNGs. Each review received the owner photograph and eight neutral native files, with the A/B key stored outside the packet. The final reviewer’s session `4c5b7da3-7393-4c2b-addc-d099f2abab29` recorded only `claude-gpt-6.1-sol`, used only Read and received all nine images. The packet files matched the source hashes. [Diagnostic crops](../captures/lower-bulb-r16/diagnosis-06/) · [Runtime record](../captures/loop/r16-lower-bulb-blind-06.model.txt) · [Answer key and image hashes](../captures/lower-bulb-r16/answer-06.json)
- Both shader programs linked in fresh profiles. The D3D compiler emitted the same `f_sampleIn` warning on the original shader. File lint, `npm run lint`, standalone TypeScript and the Next.js production build with `NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me` passed. The build generated all 18 static pages. The reviewed source blob is `d41a30958e54bf095e69f213f1f13eee5d8ab1e8`.
