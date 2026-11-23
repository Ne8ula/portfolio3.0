# Brief: stage and pages turn for amendment 08 (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

Round 6 scored 8, 9, 9, 9, 9, 8, 10. Axis 1 (impact) has sat at 8 for
three rounds on the top band: "a full-width procession of record
controls, record numbers ... share attention"; "make the upper band
subordinate to the player, without changing its record idiom." Trimming
the band did not move it, so MAIN now has none. Build the DOM side of
`docs/redesign-v4/direction-03-amendment-08.md`: §5's chrome, §4, §6(a),
§6(b), §6(c) and §3's first paint.

## Read first

- `docs/redesign-v4/direction-03-amendment-08.md` §3, §4, §5, §6, "Not
  checked", "Assumed". It is the spec; its numbers decide.
- `docs/redesign-v4/reviews/18-round-6.md` (the findings, quoted, and the
  audit).
- `docs/redesign-v4/direction-03-amendment-07.md` §2, §3, §6 (what you
  built last turn, which §5 and §4 now change in part).
- Frames in `captures/round-6/`: `E3-main-V16-dark`,
  `E1-first-paint-V16-dark`, `E2-arrive-0000-V16-dark`,
  `E4-hover-crate-V16-dark`, `E10-back-main-V16-dark`,
  `E9-summary-first-V21-dark`, `E6-tencentgames-scrolled-V16-dark`.

## Files you own (edit nothing else)

`components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs` (add `--r8`; leave
earlier modes).

Another engineer (Fable 5.2) is rewriting how the scene is drawn in
`components/feed/scene/**`, `components/feed/contract.ts` and
`public/v4/plate-*.png` at the same time on the same dev server: the
canvas will change under your captures and may briefly fail to compile.
Judge DOM; retry a capture that hits a scene error; never edit a scene
file. That engineer writes
`docs/redesign-v4/captures/r8-scene/PROGRESS.md` as it goes: read it for
(a) the `plate-arrive-*` files' names, sizes, scale and anchor, and (b)
any new call in `contract.ts` for the record last played.

## Items, in this order (stop at a clean point if you run short)

1. **§5 MAIN at rest: no strip, the desk list, the corner.** Nothing
   opaque spans the frame in MAIN. Five rows under the role (`DESK`,
   `PROJECTS 唱片`, `ABOUT`, `CONTACT 联系`, `ASK 问`) with one 40c place
   Side that stands on the present row and moves to the hovered or
   focused row, Arm lowered, in one step; `W`, `NIGHT`, `DAY` as three
   48c Sides in the top right corner. The four destination Sides, the
   band's place Side and the `RECORDS` index are not in MAIN at rest;
   the band enters whole on the first step of any change out of MAIN and
   leaves on the last step of the return; the eight other states keep
   round 6's band to the pixel. Number keys still pick a record. One
   click from MAIN reaches `/projects`, one the contact slip. Phone and
   narrow widths keep working (say what MAIN shows there).
2. **§6(a) The legend is the cue.** The floating corner tag goes in
   every shot; while a scene object is hovered or focused the shot's cue
   Side lowers its Arm and its caption reads the object's tag words.
3. **§6(b) The return is E3.** Back to MAIN lands on its rest: the cue
   shown, no sleeve raised, no `jade` strip, no band; the record last on
   the deck is the crate's front sleeve and the platter's label. If that
   needs a scene call that does not exist yet, look for it in the scene
   engineer's `PROGRESS.md`; if it is not there when you reach this
   item, do the DOM side and report exactly what call you need.
4. **§4 A tall screen.** The summary's plate band in u (560u; the
   picture at u), "one viewport tall" deleted so a DOM page is one
   continuous sheet, the fold rule on viewports over 1080 px. Chrome
   stays at its V16 pixels (axis 7 stands at 10 on that: at V16 no rect
   may differ from round 6 except where §5 says).
5. **§6(c) Tencent Games' element.** One sealed sleeve carrying
   `constraints[0]`, three lapped Sides drawn from its edge,
   `contributions[0]` to `[2]` as numbered rows, `[3]` a plain row; every
   text node a whole catalogue string with its `data-fact`.
6. **§3 First paint.** The server's first screen of `/` is MAIN's
   lettering at E3's rects (header b, the list, the corner; the cue not
   yet) over the `plate-arrive-<theme>` plate, laid at the scene's scale
   and anchor; the summary's paragraph leaves that screen; the canvas's
   first frame replaces the plate in one frame; lettering never moves.
   Do this last: it needs the plates. If they do not exist when you get
   here, finish everything else and say so. WebGL off: as 07 §6(c).
7. **The official capture** (`capture-v4.cjs`; no existing ID changes):
   whatever these items change in how E3, E4, E10, E1, E2 and the
   `EX-focus-…` frames are reached; E10 taken after the road as today.

Held, to re-measure and report, never relabel: focus ring added-jade
area (20 of 160 last turn); the weather-caption tile without a whole
Side (does the corner cure it?); amendment 01 C-3; the 70 legacy
scroll-F2 samples; the crate's cue and the intermittent Enter miss; the
six `[data-own]` elements; facts equality; reduced motion; exact
restoration by Escape, browser back and `BACK TO THE DECK`; first paint
to ready and to the end of Arrive.

## Evidence

`docs/redesign-v4/captures/r8-stage/` (`checks.json`; MAIN at rest at
V16, V21, V32 and 1024 in both themes; a hovered row; the band entering;
E4 with the cue's legend; E10 beside E3; E9 at V21 and V16; Tencent's
element; E1) and `docs/redesign-v4/captures/r8-dryrun/` for the official
script with `--only=` on what you changed.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`.
- `npm run lint`, `npx tsc --noEmit` and `npm run test:unit` clean at the
  end (unit tests from a capital-`C:` working directory). Do not commit
  or push. Never touch `lib/projects/catalog.ts`,
  `lib/portfolio/profile.ts`, `content/portfolio-approvals.json`,
  `scripts/**`. A permission denial stops that step; report it; no
  workaround. If your shell stops executing, stop and report where you
  were.
- You do not score. Where a ruling cannot be met as written, build the
  nearest thing that keeps its intent, say exactly what differs, and
  keep the test's fail as a fail.

## Report (short)

Model; files changed; each item done, partly done or not, with its
numbers; every test that fails, as a fail; what you saw in the frames;
what you need from the scene engineer; what you did not check.
