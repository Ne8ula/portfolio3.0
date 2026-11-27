# Shared day/night switch

DAY and NIGHT stay in place. A jade marker moves under the selected label on a thin rail. Each label selects its mode directly, and pressing the middle switches modes. The control is 112 × 44 pixels on the 1920px desk and 100 × 44 pixels at compact sizes. [Native details](../captures/theme-toggle-n26/v3/day-and-night-detail.png)

| Surface | Captures |
| --- | --- |
| Desktop in light mode | [Before](../captures/theme-toggle-n26/v0/desk-1920-light.png) · [After](../captures/theme-toggle-n26/v3/desk-1920-light.png) |
| Desktop in dark mode | [Before](../captures/theme-toggle-n26/v0/desk-1920-dark.png) · [After](../captures/theme-toggle-n26/v3/desk-1920-dark.png) |
| Compact and ultrawide desk | [1366px](../captures/theme-toggle-n26/v3/desk-1366-dark.png) · [3440px](../captures/theme-toggle-n26/v3/desk-3440-light.png) · [Ultrawide detail at native size](../captures/theme-toggle-n26/v3/ultrawide-native-detail.png) |
| Mobile summary | [320px](../captures/theme-toggle-n26/v3/summary-320-dark.png) · [390px](../captures/theme-toggle-n26/v3/summary-390-light.png) · [Keyboard focus](../captures/theme-toggle-n26/v3/focus-mobile-light.png) |
| About and renderer fallback | [768px About](../captures/theme-toggle-n26/v3/about-768-light.png) · [1024px fallback](../captures/theme-toggle-n26/v3/fallback-1024-dark.png) |

The switch takes one Tab stop. Enter, Space and the existing T shortcut change the theme. Browser checks verified direct selection, repeat selection, center activation, persistence after reload, visible keyboard focus, reduced motion and the separate weather action. In the first version the DAY target covered part of ASK at 768px and 800px. The final hit areas cleared the navigation at every one of the nine viewport sizes tested. The desktop captures used an RTX 5080. The final capture and interaction checks recorded no browser errors. [Interaction checks](../captures/theme-toggle-n26/v3/interaction.json) · [Hit-area measurements](../captures/theme-toggle-n26/v3/clearance.json) · [Capture states](../captures/theme-toggle-n26/v3/states.json)

Lint, standalone TypeScript and all three focused tests passed. The production build with `NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me` generated all 18 static pages. The full unit suite passed 240 of 241 tests. Its only failure was the previously recorded stale owner approval hash for the profile. [Unit results](../captures/theme-toggle-n26/v3/unit.log) · [Build results](../captures/theme-toggle-n26/v3/build.log)

A fresh read-only GPT-6.1 Sol reviewer identified the selected mode in both desktop frames and scored clarity, visual balance and fit 9/10 each. It found both alternatives readable and the mobile focus outline distinct from weather. Its optional refinements were slightly larger labels, closer optical centering of the marker and a thicker focus outline. The runtime for session `11f1ac00-99a9-49b3-ace4-9488131a411c` recorded only `claude-gpt-6.1-sol` and confirmed all thirteen source and comparison images were opened. [Independent review](../captures/loop/toggle-review-focus-n26.report.md) · [Runtime model record](../captures/loop/toggle-review-focus-n26.model.txt)
