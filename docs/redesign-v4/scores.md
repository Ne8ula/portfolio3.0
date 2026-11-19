# Redesign v4 — scores per round

Scored by a fresh `portfolio-reviewer` (GPT-6.1 Sol) each round against
`rubric.md` (frozen at `6ba81f1`). Finish line: every capped axis at 9 or
above. Model confirmed each round from the session's subagent record and the
gateway route log, not from the reviewer's own statement.

| Round | Captures | 1 Impact | 2 UI flow | 3 UI uniq. | 4 Interaction | 5 Projects | 6 Aesthetics | 7 Consistency | Min | Caps tripped |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline (current site) | `captures/baseline/` | 6 (raw 7) | 7 | 5 | 7 | 6 | 6 | 6 | **5** | H2, H3, H5 |
| Stage 1 checkpoint (partial, no interaction) | `captures/stage1/` | 7 | 7 | 8 | — | 7 | 7 | 8 | n/a | H2 undetermined |
| Stage 1b checkpoint (partial, V1 frame + documents round 2) | `captures/stage1b/`, `captures/stage2/` | 7 | 7 | 8 | — | 8 | 6 | 8 | n/a | H2 undetermined |
| **Round 1** (first complete round) | `captures/round-1/` | 9 | 7 | 7 (raw 8) | 9 | 7 (raw 8) | 7 | 6 (raw 8) | **6** | H5 (crop test on the header) |
| **Round 2** | `captures/round-2/` | 6 (raw 9) | 9 | 7 (raw 8) | 9 | 7 (raw 9) | 6 (raw 8) | 6 (raw 8) | **6** | H2 (applied to the offline view), H5 (listing row interior) |

## Baseline — 2026-11-18

Calibration only; several scores are provisional because the baseline set
lacks E10, a second project page, dark ultrawide E9 and the L2 lamp
measurement (H3 judged visually).

Orchestrator audit: opened `cockpit-rest-light-1920x1080.jpg` and
`boot-ready-light-1920x1080.jpg`. The reviewer's cited defects (lamp pool
left of the deck, PC as the dominant silhouette, role absent from the rest
frame, desk running out of the bottom of the frame) are visible in the first.

Reviewer's five most damaging defects:
1. The object-led world ends at the content boundary: project pages and the
   fallback are an ordinary cream article/list.
2. The main frame has no subject hierarchy: leaves, PC, records, lamp and
   drinks compete.
3. Ultrawide is a wider crop of an unfinished desk with no ground contact.
4. Light-theme interaction labels nearly disappear.
5. The project set is unfinished: two blank covers, a very long index, role
   and link below the first screen.

Worth keeping, per the reviewer: the crate → sleeve → disc → deck sequence,
the cover/title continuity into the project page, the moulded translucent
hardware character, and the semantic content structure.

## Stage 1 checkpoint — 2026-11-18

Partial scores from stills only; see `reviews/03-stage1-review.md`. The
reviewer chose the turned camera over the frontal one and asked for the
sheet/page join to be solved physically before any animation is built.
Orchestrator audit: opened c-home-1920x1080, a-yaw28-1920x1080,
a-alt-1920x1080, a-rest-crop100, b-covers, b-project-songofmaka,
b-listing and b-summary; the blank upper sheet, the streaked ground shadow
and the Tencent cover legibility are visible as described.

## Stage 1b checkpoint — 2026-11-18

See `reviews/04-stage1b-review.md`. V1 kept. Aesthetics fell to 6 on
closer inspection of hatching, grounding, the paper landing, dense display
paragraphs and the unfinished summary plate; projects rose to 8.
Orchestrator audit: opened v1-home-1920x1080, v2-home-1920x1080,
v1-home-3840x1080, the six-project contact sheet, the cover specimen and
the Tencent full page. The small desk under a dominant banner, the blank
stretch before the role and the empty right half are visible as described.

## Round 1 — 2026-11-19

See `reviews/05-round-1.md`. Impact and interaction at 9. H5 trips on the
generic header crop and caps axes 3, 5 and 7. Next: redesign the bail and
tabs, fix the contact slip, the paper bend, the project arrival and
interiors, and open the crate fan.

## Round 2 — 2026-11-19

See `reviews/06-round-2.md`. Raw scores 9, 9, 8, 9, 9, 8, 8; flow and
interaction at the finish line. Two caps hold the minimum at 6. Audit: the
H2 finding rests on a statement that the offline view at 3840 shows no desk,
but the capture shows the desk plate; recorded as given, not relabelled.
Next: make the desk the subject of the offline view, give listing rows and
form cells an owned interior grammar, and fix the project first screens.
