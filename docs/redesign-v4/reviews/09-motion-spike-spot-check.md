# Motion spike spot check — fresh reviewer (GPT-6.1 Sol), 2026-11-20

Not a scoring round. A read of the Needle Drop motion spike
(`captures/d02-motion-r2/`, HEAD 97b3f37, `/v4-scene?look=ink`, one project)
before the owner tries it. Model confirmed from the session's subagent
record: `claude-gpt-6.1-sol`, 60 turns; its log shows it opened all nine
stills, all five strips, the light still from round 1, eight references,
`rubric.md` and `owner-direction-02.md`. The integers below are provisional
findings for the builders and are not entered in `scores.md`. Strips and the
3440 frame were viewed downscaled; no 100% finish judgment was made on them.

## Is the owner's rejected description still fair?

"The vinyls being placed in the player, and a scroll appears": **No.** The
needle drop (frames 3 to 6) and track to track (frames 3 to 8) open different
staged camera views, not a scroll. "The remaining weakness is repeated
portal-wipe grammar, not literal scrolling."

## Provisional integers (rubric 2.3, quoted clause that holds each)

| Axis | Provisional | Clause | Where |
|---|---|---|---|
| 1 Impact | 7 | "or clutter shares the frame" | MAIN, upper centre: the lit bamboo screen and the lantern rival the player |
| 4 Interaction uniqueness | 8 | partial "The subject is the navigation and answers in kind" | Choose supports it; the other four changes are the same iris |
| 6 Aesthetics | 7 | "a secondary view or theme is a tier below" | T1 left rim (wash); DECK band 3 upper right (chrome on hardware) |
| 7 Consistency | 7 | "chrome margins and scale drifting at V21/V32" | MAIN-3440: name and navigation sit deep inside the frame |

Not judgeable in the spike: entry, model object, project page, themes, other
destinations. Caps: H2 passes on MAIN-3440 (slab thickness, support, plinth
and ground shadow visible; the field reads as deliberate). H8 passes on all
stills (no printing furniture; sleeve indices, bands, Chinese lettering and
seal trace to the owner's sources).

## The wash

Reads as **damage**, not brushwork, on MAIN (the glass's left edge and the
sleeve tops under the cue), T1 (the vinyl's left rim ends in scallops) and T3
(the plinth's outline is severed). On DECK and ASK it reads as opaque masking
beside a ruler-straight jade edge. Only on CRATE does it harm nothing, and
there it shows no brush gesture either.

## Transitions, from the strips

| Change | Verdict in axis 4's words | Weakest frame |
|---|---|---|
| Crate open | generic page transition (record-like circles decorate a portal) | 4: the seam doubles the scene |
| Choose | response specific to this site | 5: disc, arm and platter overlap is hard to parse |
| Needle drop | generic page transition with a site-specific origin | 8: the text field is still empty |
| Track to track | generic page transition | 8: a blank opaque panel replaces the text |
| Back from a track | generic page transition | 5: the cartridge is doubled across the circle |

## Finish defects at 100%, by still

- MAIN: the wash bites the screen's left edge; pedestal and supports collapse
  into near-black masses.
- CRATE: `CONTACT` and `LIGHT` lose contrast on the lit screen.
- DECK: ragged mask against the straight jade edge, lower left.
- DECK band 3 and ASK: the arm's pivot and counterweight collide with the
  top-right navigation.
- T1: the wash eats the vinyl rim; broken orange slivers under the tonearm.
- T3: a severed outline segment at the lower-left of the plinth.

Weaknesses that are not finish defects: the DOM's five-row menu competes with
the record as menu and doubles the selection; large vacant text fields on
CRATE, T1 bar 2 and T3; cropped hardware in the overhead shots; the edge-on
sleeve reading as a stray mast in T1.

## Ranked changes (reviewer)

1. Replace the destructive washes with camera fields that are really empty.
2. Replace the repeated irises with differentiated physical transitions.
3. Bring the arriving lettering inside the captured transitions.
4. Separate the hardware from the persistent navigation.
5. Subordinate the screen and separate the pedestal's values on MAIN.

## Orchestrator's audit

Confirmed on the captures: the wash damage on MAIN (glass edge, sleeve tops);
the navigation over the counterweight on DECK band 3; the iris from the
stylus tip in the needle drop. Not audited: the T1 "orange slivers", the CRATE
contrast, the 3440 chrome position (it follows from the spec's centred 1776u
block, which contradicts axis 7's "the chrome keeps its V16 margins").
Finding 3 is partly an artefact: the strips end when the scene's clip ends,
and the lettering arrives after it by design; whether that pause reads as
dead time is for the owner's live try. Findings 1, 2, 4 and 5 are changes to
the spec (`direction-02.md` §3, §4, §6), so they go to `portfolio-design`
before an engineer.
