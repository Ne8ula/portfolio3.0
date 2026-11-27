# Contact key hover

All five numbered keys sink a quarter of their full travel on hover. The LED changes with the key. Its lettering and icon follow the face, while the clickable area stays at its resting position so a stationary cursor can hold the edge.

| Layout | Email vertical travel, hover / full press | Dark | Light |
| --- | --- | --- | --- |
| Live desk, 1920 × 1080, RTX 5080 | 3.61 / 14.29 px | [Three states](../captures/contact-hover-n26/final-scene/dark-travel.png) | [Three states](../captures/contact-hover-n26/final-scene/light-travel.png) |
| Printed cartridge, 1920 × 1080 | 4.30 / 17.22 px | [All five keys](../captures/contact-hover-n26/solid-plate/dark-all-keys.png) | [All five keys](../captures/contact-hover-n26/solid-plate/light-all-keys.png) |
| Compact document, 700 × 900 | 1.50 / 6.00 px | [Three states](../captures/contact-hover-n26/final-stack/dark-travel.png) | [Three states](../captures/contact-hover-n26/final-stack/light-travel.png) |

The printed key images use the lighting from the original plate at `380f8e9`. Each capture has one key moving and the other four raised. Matching that lighting and keeping the filtered edges opaque removed the doubled bevel and diagonal streaks found in earlier reviews. [Local capture recipe](../captures/contact-hover-n26/bake-solid.cjs)

All five keys were exercised in both themes on each layout. Checks included release over the key, pointer exit, stationary edge hover, a single keyboard activation, reduced motion, synthetic touch cancellation, resizing, and closing and reopening Contact. Lint, TypeScript, all eight focused tests and the configured production build passed. The full suite passed 240 of 241 tests. The outstanding failure is the existing owner profile approval hash in `tests/unit/content-approval.test.ts`.

The final independent reviewer scored depth separation, indicator and lettering alignment, and consistency across layouts at 9/10 each. The light indicator retains its dark-green selected state. The compact key has the subtlest hover. Runtime records confirm GPT-6.1 Sol (`claude-gpt-6.1-sol`), session `e4d8e378-4944-4cfd-92e0-afe694913cdb`, with read-only tools. [Reviewer findings](../captures/loop/contact-hover-solid-n26.report.md)
