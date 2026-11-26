**PASS for A13 at `e226678`. No new blocking UI defects found in `ec23a86..HEAD`.**

| Choice | Result |
|---|---|
| P1 A | Pass. Title above the divider; quarter-record motif below. |
| P2 B | Pass. Cream lettering and record on the ink ground. |
| P3 A, tighter text | Pass. Native settled Work is deliberate and legible: smaller record, adjacent text, roughly 8.5px between contributions. |
| P4 C, front to rear | Pass. Native frames show the former front crossing behind the incoming sleeve and settling at the rear. The current front is identifiable by artwork, jade emphasis and visitor title. |
| P5 B + Arabic | Pass. `拾 / 10`, `拾壹 / 11`, `拾贰 / 12` appear correctly. |
| P6 B | Pass. Seven-to-nine records wrap after six; twelve forms two rows of six. Compact rows remain readable. |

The hash-verified [matrix](../captures/a13/choices-e226678/matrix.json) records 66 passing cases. Complete rings restore their starting state; sampled motion settles within 528ms. Visitor first-row deals align within 1px. Twelve-record offscreen destinations correctly take the direct route. All 59 six-record comparisons pass; only two scene stills differ, by at most 1/255 per channel.

Source and actual static SSR output use the committed cover, numbering and layout choices; these are shared with the visitor components. SSR lettering is simplified, rather than pixel-identical. A fresh browser launch was denied by read-only Temp permissions, so browser conclusions rely on the supplied captures/traces.

Separately, the existing owner-profile approval failure remains at [content-approval.test.ts:363](../../../tests/unit/content-approval.test.ts), leaving units at 236/237. Shanghai’s prior bespoke Work observation is unchanged; its text is reachable by scrolling and is not an A13 regression.