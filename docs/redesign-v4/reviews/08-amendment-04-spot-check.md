# Amendment 04 spot check A — fresh reviewer (GPT-6.1 Sol), 2026-11-19

Not a scoring round. A check of the crop test (axis 3 level 9; cap H5) on the
print engineer's prototype of "the cut" (`captures/stage7/`, HEAD 3badaf9).
Model confirmed from the session's subagent record: `claude-gpt-6.1-sol`,
40 turns. Engineer confirmed the same way: `claude-gpt-6-astra`, 278 turns.

## Result: the crop test FAILS (recorded as given)

All twelve `p04-` crops and four regions of the reviewer's own choosing fail.

| Crop | Result | Reviewer's reason |
|---|---|---|
| `p04-head-cover` | marginal, fail side | Coherent printed object, but an art catalogue or print studio could use the same vocabulary |
| `p04-head-title` | marginal, fail side | Stepped index is individual; identifies "a design family, not this site's mechanism" |
| `p04-v21-head-title` | FAIL | A print-themed editorial layout; the bands do not identify the site |
| `p04-v21-head-cover` | marginal, fail side | Artwork carries more than the furniture does |
| `p04-form01-text` | FAIL | Case-study document with stationery decoration |
| `p04-form02-para` | FAIL | Identity comes only from generic ruled-paper borders |
| `p04-v21-form05` | FAIL | "A print-styled skills matrix" |
| `p04-list-midrow` | FAIL | Row separator is consistent but not exclusive |
| `p04-list-720` | marginal, fail side | Covers make it a set; still a designed publication index |
| `p04-sum-name` | FAIL | Document furniture, no subject, device or image |
| `p04-sum-lead` | FAIL | Conventional personal summary dressed as stationery |
| `p04-sum-contact` | FAIL | Outline buttons, labels and a ruled list inside perforated borders |
| chuyuhong (650, 700) | FAIL | Case-study text and a ruled list |
| projects (900, 200) | FAIL | Interior of any carefully typeset portfolio table |
| summary-offline (1130, 250) | FAIL | Standard document components with a print skin |
| tencent (875, 680) | FAIL | Editorial case study with continuous-form decoration |

The band, in the reviewer's words: "a decorative tear-off/perforated
stationery separator: parallel dark rules, small pale semicircular notches,
rows of pale holes and dashed construction lines." It does not read as a
record being selected, a printer operating or a sheet travelling through a
desk. "Repeating the separator proves consistency. It does not prove
exclusive identity." Identity carriers it named: the green duotone covers,
the cover-label grammar, the heavy condensed titles, the stepped index and
the desk plate. Its proposed fix: a record-to-print feed device (grooved disc
entering a bridge or roller, emerging as the strip) built into every block
boundary; "a larger hole, another rule or more green would not change these
judgments."

Defects it listed: display-title word spaces collapse in the listing
("SONGOFMAKA"); an empty bordered strip under the form 01 text on the Chu Yu
Hong page (x 610-1057, y 630-675); the `SUMMARY` tab has no current state on
the offline view; a large empty bed left of the sheet on direct project
pages.

## Orchestrator audit

Opened: `p04-v21-form05`, `p04-form02-para`, `p04-list-midrow`,
`p04-sum-name`, `p04-frame-chuyuhong-v16`, `p04-frame-summary-offline-v16`.

- The description of the band matches the captures. The 8 px slot of bed
  colour is not distinguishable from the sheet at 1920x1080; the torn edge,
  broken by half-holes, reads as a dashed ink rule above a solid one. This
  is the risk amendment 04 named for itself.
- The empty strip, the title word spacing and the `SUMMARY` tab are visible
  as described.
- The reviewer reported "no unambiguous text collision"; the captures show
  the cut labels (`00 SUMMARY`, `01 PROJECTS`, `01 SUMMARY`, `02 PROBLEM`,
  `03 CONTRIBUTIONS`) sitting across the cut's ink edge and looking clipped,
  and the `ROLE` cell of the meta strip set higher than its neighbours.
  Missed by the reviewer, not invented.
- **Fault in the brief, not in the reviewer.** The rubric's sentence is "any
  400x300 crop containing UI from E3, E5c, E6 and E9 is attributable to this
  site and to no reference." The orchestrator's brief paraphrased it as
  whether "a stranger shown only that crop could attribute it to this
  specific site" or whether it "could plausibly come from any well-made
  editorial, table or documentation site", and did not ask for the reference
  captures to be opened. The reviewer said so itself: "not a
  reference-relative scoring round". The round 2 full reviewer, working from
  the rubric and references, passed crops with the paper devices inside them
  and failed only where "the paper devices [were] outside the crop". This
  check therefore applied a stricter test than a full round is known to
  have applied, and may not predict one.
- The result is not relabelled. A second fresh check (B) is run on the same
  images with the rubric's own words and the references; both are recorded.
