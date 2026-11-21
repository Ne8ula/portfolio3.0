# Review 11 — attack on direction 03 before building (2026-11-21)

Not a scoring round; nothing is entered in `scores.md`. Reviewer: a fresh
`portfolio-reviewer`, GPT-6.1 Sol (`claude-gpt-6.1-sol`, confirmed from the
session log; about 102k tokens). Read-only. It read `direction-03.md`
(6485274), `rubric.md`, `owner-direction-final.md`, `catalog.ts` and
`profile.ts` in full and opened 15 images: eight reference captures, five
round 4c spike stills and the owner's two lettering references. It gave no
scores. A cap finding below means the spec permits a build that trips the
cap, not that a build has tripped it.

## Findings, ranked by the reviewer (21)

| # | Kind | Rubric words | Spec | Finding | Smallest change |
|---|---|---|---|---|---|
| 1 | cap | H2 "a clipped object or chrome" | §3, §13.4 | The slab is called a ground and may run out of frame; a table slab is an object. Exposure is DECK (E5c) at V21 and V32 and the summary plate. Track crops are outside H2's evidence. | In H2 captures only wall and floor cross the frame; fit DECK on that before fixing the disc's size; add E9 V21 to the H2 checks. |
| 2 | cap | H5 "it fails axis 3's crop test" | §9, tests 17, 47 | A scrolled crop of the summary's rows, capability list or mono links can be ordinary editorial furniture; `data-device` shows nothing. | One visible record-derived construction for every furniture-bearing region of the scrolled summary; approve real 400×300 crops before the whole page is built. |
| 3 | contradiction | axis 6 "True in light and in dark" | §2, §6, §12 | Light `jade` on `bed` is about 2.7:1 and dark `row` on `bed` about 2.5:1, yet small words must turn jade or `row` and labels must hold 4.5:1. | Jade and `row` as marks, not as the colour of small words; or contrast-qualified text tokens. |
| 4 | cap | H6 "any title, role, date, client, metric, outcome or link it states" | §10 | The improvised-answer guard checks numbers, links and titles only. | Keep live improvised display off until every fact class is grounded; build the unavailable state and the pressed answers. |
| 5 | contradiction | H9 "a second design rather than a re-toning" | §2, §4, §12, test 43 | Day removes the halo and wash, yet the edge masks of both themes must be equal and Arrive lights the lantern. | Say which masks must match (hardware and chrome, not light); define Arrive by day. |
| 6 | contradiction | axis 7 "the chrome keeps its V16 margins" | units, §3, §6, test 46 | With u = min(vh/1080, vw/1500) "under 1500u wide" can never occur; at 1024×768 a 44u pitch is 30 px against 44 px targets; 48u is 64 px at V21. | Breakpoints in CSS px or aspect ratio; say whether margins are px or u; a real 1024×768 layout. |
| 7 | under 9 | axis 5(d) "the first screen of E6 gives title, what it is, role, date and a link" | §8 | No bounded layout: a 96u title, tagline, role, meta, links and the composed element with no budget; the 440u sleeve and half-out disc exceed the 560u column. | Fix the two E6 projects and their first-screen rects from the real strings; composed elements below the facts; give the disc's diameter. |
| 8 | contradiction | H2; axis 6 "Every required capture stands as a still" | §9, §11 | One 3840×600 plate must be `cover`, "never scaled up", 800 px tall at V21, and a 4:3 phone crop with the whole desk. | Give the desk's bounds and the header's safe bounds per use, or a second phone plate; "never scaled up" as a source-resolution rule. |
| 9 | untestable | L5 "Three questions put to the model object" | §10 | With no key the blank band opens no input, so the typed question cannot be put. | Let the question be typed with no key; on send, the no-groove response and the unavailable line. |
| 10 | under 9 | axis 4 "answers in kind"; axis 6 | §10, §3 | The longest pressed answers have no reading mechanism in ASK's 640u zone. | Specify the answered frame, its bounded area and an object-operated continuation; capture the longest answer. |
| 11 | contradiction | axis 2 "E10 lands where the visitor left" | §7 | Browser back cannot mean "DECK, same record" on a directly loaded page. | Separate the in-app return from native history; a labelled link with a default state on direct loads. |
| 12 | under 9 | axis 2 "Current place is always shown" | §6, §7, §9–11 | No activation rule for the records index off the desk, no ASK rail, no canvas-free Ask on desktop failure, no key exclusion while typing. | A small activation and state table; reuse the phone's SVG Ask. |
| 13 | cap | H8 "a governing device has no such source" | §1, §6 | The place rail is a breadcrumb justified as "the road a record takes"; key legends risk reading as generic HUD. | The rail as a visible player-derived position marking, the same in DOM-only pages. |
| 14 | under 9 | axis 5(b) "covers are different compositions in one language" | §9, test 29 | Six different hashes do not show six compositions. | Name each cover's composition; inspect the six together. |
| 15 | contradiction | axis 5(c) | §8, §3 | The handoff requires the cover painting in E5c, but DECK is overhead with no cover. | Drop the painting-in-E5c demand; the title carries it (the rubric allows art, colour or title). |
| 16 | contradiction | axis 6 "No finish defect at 100%" | §6, test 41 | The no-overlap test forbids the fused lettering the owner asked for. | Test the outer bounds of each composed group; exempt overlap inside a group only. |
| 17 | untestable | axis 4 "answers in kind" | §4, test 22 | Unique `Cut.kind` and changed cells do not show an object-specific response; the ring ban contradicts Ask's ring and the loading ring. | A named middle-frame requirement per device: cause, object and consequence together. |
| 18 | under 9 | axis 6 "an ink treatment a viewer would place with Chinese ink painting" | §2, tests 36, 38, 39 | Absence of dots and line fields is not ink painting; no shadow direction is stated. | Close-up review of deck, crate and table for brush and wash; one shadow direction per theme. |
| 19 | untestable | "a view that exists but was not captured gives no score" | §14 | The tests are not the evidence manifest: E6, E9 and E11 matrices, L4 and L2's method are not required as files. | Reproduce the evidence matrix as a manifest; the capture run fails when an item is absent. |
| 20 | untestable | E12 "two frames about 2 s apart" | §6, test 26 | At 1.8 s a turn two frames 2 s apart may show the same string. | Take the first frame at a known phase boundary; log phase and angle. |
| 21 | contradiction | axis 1 "E1–E2 set up the same idea" | §4, test 5 | First paint already holds the name, Arrive then schedules it at 0.5 s and its start frame is "lantern only". | Keep the server-painted name and role through Arrive; correct the start-frame test. |

Also noted: 熊浩辰 at 168u from L+120 ends at L+624, past MAIN's zone
(L+600); "one label style" needs a shared construction, not only the mono
face; the black numeral tab on the sleeves is a filled label form and the
blanket "no solid label chip" rule should say so.

## Caps as specified

H1, H3, H4, H7 safe; H10 safe for the no-key behaviour; H2, H5, H6, H8 and
H9 at risk for the reasons above. The drafted pressed answers, the composed
elements' string counts, `NOT YET PRESSED`, `A1`–`A4` and the scope lines
were checked against the two files and are not H6 findings.

## Weakest point per axis if the spec is built to the letter

1 measured disc brightness does not ensure the turntable is the recognised
subject at 320 px; 2 control and history contracts off the vinyl road; 3 a
furniture crop of a scrolled DOM view loses every record cue; 4 Arrive's or
Track to track's middle frame stays a generic reveal; 5 the first project
screen is a list, not a fitted screen; 6 light-theme text colours against
the spec's own contrast, and negative tests for the ink look; 7 the
summary's lower furniture and the viewport and theme equality rules.

The four redesigned devices: Arm cursor is the strongest (stylus, leader,
enlarged row); Ask is specific if the frame shows the single's flight and
landing, not the light patch alone; Arrive and Track to track are at risk
of reading as a shader reveal and a camera move.

## Orchestrator's audit

- Checked by arithmetic: finding 6 (vw/u is never under 1500 with that
  unit) and finding 3 (light `jade` `#0E9F6E` on `bed` `#EAE5D6` is 2.7:1).
  Both hold.
- Checked against the spec: findings 15, 16 and 21 quote it correctly.
- Finding 1 is a literal reading: the rubric's H2 does not exempt a slab.
  Taken as given.
- Not judged by anyone: every pixel. The spec is unbuilt.

Next: one design pass answers these 21 in `direction-03.md` and writes the
new `DESIGN.md`.
