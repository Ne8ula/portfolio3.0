# Shared nameplate

The desk and summary now show 熊 beside a two-line signature, Alex Xiong and Creative Technologist. The desktop plate occupies 307 × 116 pixels, down from 360 × 256. The narrow treatment uses a 32px name and 16px role. The Chinese surname comes from the existing profile. The greeting, skills grid and animated ornaments have been removed from this component.

## Native captures

| Surface | Captures |
| --- | --- |
| 1920 × 1080 desk | [Dark](../captures/nameplate-nov26/v3/main-dark-1920.png) · [Light](../captures/nameplate-nov26/v3/main-light-1920.png) |
| Compact and ultrawide desk | [1366 × 768](../captures/nameplate-nov26/v3/main-dark-1366.png) · [3440 × 1440](../captures/nameplate-nov26/v3/main-light-3440.png) |
| Summary | [1920px](../captures/nameplate-nov26/v3/summary-dark-1920.png) · [390px](../captures/nameplate-nov26/v3/summary-light-390.png) · [320px](../captures/nameplate-nov26/v3/summary-dark-320.png) |
| Renderer fallback | [1024 × 768](../captures/nameplate-nov26/v3/fallback-light-1024.png) |

All eight captures show the three complete text items. The MAIN frames used an RTX 5080. The capture recorded no browser errors. [Capture measurements](../captures/nameplate-nov26/v3/states.json)

## Independent review

The first reviewer identified the small role lettering at 1366px. The final revision raises its minimum size from 14px to 16px. The fresh final reviewer read all eight captures and both prior desktop frames. It gave content and readability 10/10, hierarchy 9/10, and fit 9/10. The backing rectangle is more apparent on the dark desk and on the light summary. The reviewer found no clipping, crowding or obstruction. The runtime recorded only GPT-6.1 Sol (`claude-gpt-6.1-sol`) in session `c1929618-5b34-4974-8be9-368d14ead35f`. [First review](../captures/loop/nameplate-review-n26.report.md) · [Final review](../captures/loop/nameplate-review2-n26.report.md) · [Model record](../captures/loop/nameplate-review2-n26.model.txt)

Lint, standalone TypeScript, all four nameplate tests and the production build with `NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me` passed. The build generated 18 static pages. The full unit suite passed 237 of 238 tests. Its sole failure was the previously recorded stale owner approval hash for the profile. [Unit results](../captures/nameplate-nov26/final-unit.log) · [Build results](../captures/nameplate-nov26/final-build.log)
