# Brief: stage and pages turn for amendment 07 (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are. HEAD is `7a06b73`.

## Goal

Round 5 scored 8, 9, 9, 9, 10, 8, 8. Build the DOM side of
`docs/redesign-v4/direction-03-amendment-07.md`: §3 (axis 7), §2 and
§6(c) (axes 1 and 2), §5's header and note (axis 6), then §6(a) and
§6(b) (the 10s on axes 3 and 4), and three additions to the official
capture.

## Read first

- `docs/redesign-v4/direction-03-amendment-07.md` §2, §3, §5, §6, "Not
  checked", "Assumed". It is the spec; its numbers decide.
- `docs/redesign-v4/reviews/17-round-5.md` (the findings, quoted, and the
  audit).
- `docs/redesign-v4/direction-03-amendment-06.md` §3, §4 (the place
  Player and the crate's cue you built last turn).
- Frames in `captures/round-5/`: `E3-main-V16-dark`, `E3-main-V21-dark`,
  `E1-first-paint-V16-dark`, `E9-summary-first-V16-dark`,
  `SEQ-open-notes-half-V16-dark`, `EX-focus-band-V16-dark`.

## Files you own (edit nothing else)

`components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs` (add `--r7`; leave
earlier modes).

Another engineer (Fable 5.2) is editing `components/feed/scene/**`,
`components/feed/contract.ts`, `public/v4/plate-*.png` and
`spikes/capture-d03c-stage.cjs` at the same time, on the same dev
server, and is rewriting how the scene is drawn: the canvas will change
under your captures and may briefly fail to compile. Judge DOM, not
canvas pixels; retry a capture that hits a scene error and report it; do
not edit a scene file. If you need a scene change (an anchor, a mask),
say so in your report.

## Items, in this order (stop at a clean point if you run short)

1. **§3 Chrome in V16 pixels.** Two units: u stays for the scene
   (`app/globals.css` `--u`), c = min(u, 1 px) for everything in the DOM.
   The amendment lists what is in c, what stays in u and what lies
   between (position from `anchors()`, size and offsets in c). Tests at
   V21 and V32 against V16: sizes within 0.5 px, pinned distances within
   1 px (band 128 px, identity margin 48 px), leaders' ends within 2 px,
   and "at V16 no chrome rect differs from round 5 but §2's and §5's".
   Widths under 1920 keep working (1280, 1024, 768, phone).
2. **§2 The band at rest.** No parked Arm on any loose Side, anywhere; in
   MAIN the place is a fifth loose Side captioned `DESK`, no Plinth, no
   Arm; every other place keeps the way-back Player whole. "The crop
   test beats the band's weight": no Side shrinks or loses its label.
3. **§6(c) First paint says `DESK`.** On `/` the server HTML paints the
   place as §2's Side and it holds its rect through E1, E2 and E3;
   `SUMMARY` only once the WebGL probe has failed; `/summary` reads
   `SUMMARY` from first paint. The amendment leaves open what
   `BACK TO THE DESK` does once the probe has failed: keep today's
   behaviour and say what it is.
4. **§5 The summary's first screen.** Header b is MAIN's component at
   MAIN's sizes on the plate's flank, over one hex, 48c above the wall's
   foot line; the WebGL note moves to the cue slot as the caption of a
   not-yet-available Side. The plates are being re-rendered by the scene
   engineer this turn: test against today's plate and say which numbers
   depend on it.
5. **§6(a) Focus is a ring.** The square outline goes everywhere; the
   ring, the drawn-out record on a sleeve unit, the small ring where
   there is no Side. The test that guards visibility is part of the
   item: "focused minus rest adds at least the `jade` pixels of a 1.5c
   outline round the target's rect, at 3:1 or more against what it
   crosses". Keyboard focus must be findable on every focusable of E3,
   E6, E7, E9 and contact, both themes; if the ring fails that
   somewhere, keep that control visible and report it.
6. **§6(b) The notes are drawn from the sleeve.** Replaces the landing
   you and the Fable engineer built (amendment 04 §5): twelve steps at
   24/s, the cover travels, the disc slides half out, the blank inner
   sleeve with its thumb cut follows, no page text before step 11, back
   in reverse, reduced motion one cut. Escape, browser back and
   `BACK TO THE DECK` still restore the deck exactly.
7. **The official capture** (`capture-v4.cjs`, no existing ID changes):
   (a) the time from first paint to `data-ready="true"` and to the end
   of Arrive, measured on the page's clock on a first visit with no
   input, written into `L1-input-log.md` and `INDEX.md` (axis 2's 10:
   "first paint to interactive E3 needs at most one input and about five
   seconds"); (b) `SEQ-open-notes` and `SEQ-back-notes-deck` sample step
   6 of 12 as their `half`; (c) `EX-focus-…` frames follow the ring.
   The capture already holds E3's weather CLEAR; do not add holds to the
   road: the scene engineer is making the weather's clock stand still
   outside MAIN.

Held from last turn, to re-measure and report, never relabel: the 70
legacy scroll-F2 samples; the intermittent Enter miss in the crate
(cause not established: if you see it again, capture what state the
stage was in); the nine band states; the crate's cue; the six
`[data-own]` elements; `data-fact` strings equal to the fact files.

## Evidence

`docs/redesign-v4/captures/r7-stage/` (`checks.json`; the band at rest
in MAIN and in two other places, both themes; E3 chrome at V16, V21,
V32; E1 with `DESK`; E9 first screen; every focus kind; the twelve notes
steps for two records) and `docs/redesign-v4/captures/r7-dryrun/` for
the official script with `--only=` on what you changed.

## Rules

- The dev server is on `http://localhost:3000` (use `localhost`; never
  start another; never run `next build`). Playwright: `channel:
  'chromium', headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`.
- `npm run lint`, `npx tsc --noEmit` and `npm run test:unit` clean at the
  end (run unit tests from a capital-`C:` working directory). Do not
  commit or push. Never touch `lib/projects/catalog.ts`,
  `lib/portfolio/profile.ts`, `content/portfolio-approvals.json`,
  `scripts/**`. If a permission is denied, stop that step and report it;
  no workaround.
- You do not score. Where a ruling cannot be met as written, build the
  nearest thing that keeps its intent, say exactly what differs, and
  keep the test's fail as a fail.

## Report (short)

Model; files changed; each item done, partly done or not, with its
numbers; every test that fails, as a fail; what you saw in the frames;
what you need from the scene engineer; what you did not check.

## Continuation (2026-11-23, after the first run was cut short)

The first run's shell stopped executing part-way (its safety classifier
timed out; not a permission denial), so its edits were never run in a
browser. They are committed as a checkpoint, `HEAD` at the time of this
note, labelled "not verified at runtime": type-check, lint and 193 unit
tests pass; `/`, `/summary` and `/projects/songofmaka` answer 200.
Nothing else is known about them. What that run reported:

- Items 1 to 4 and 7 "implemented, unverified"; item 5 partial (in light
  `jade` on `bed` is 2.69:1, so rings have a thin ink backing; the
  visibility test has not run; long rows and sleeves may fail it); item 6
  partial with a known fail: steps 1 to 3 do not travel, because the
  scene's handoff already ends at the page's cover slot
  (`notesTravel.pass=false`).
- Evidence so far: `captures/r7-stage/chrome-before.json` only (V16
  before: band 128 px, identity x 48, name block 360 × 191.953 px).

This run: **verify first, then finish.**

1. Run lint, tsc and the unit tests; then the `--r7` chrome capture and
   look at the frames: MAIN at V16, V21 and V32 in both themes, the band
   in two other places, E1 with `DESK`, E9's first screen, each focus
   kind, the twelve notes steps for two records, and 1280, 1024, 768 and
   phone widths. Fix what is broken before adding anything.
2. Run every test the amendment gives for §2, §3, §5, §6(a), §6(c) and
   report each number; keep each fail as a fail.
3. Item 6's travel: within your files, the nearest thing that keeps the
   ruling's intent ("a record and its inner sleeve are being drawn from a
   record sleeve"). If it truly needs a scene pose, say exactly what
   (name, where, when) so it can be given to the scene engineer; do not
   edit a scene file. The mid-frame (`SEQ-open-notes-half`, step 6) is
   what the reviewer is shown alone: the cover whole and square, the disc
   half out, the blank inner sleeve with its thumb cut, no page text.
4. The official script with `--only=` into `captures/r7-dryrun/`; then
   the held items of the brief (the nine places, the crate's cue, the six
   `[data-own]` elements, facts equality, reduced motion, exact
   restoration by Escape, browser back and `BACK TO THE DECK`).

The scene engineer is starting its turn at the same time (its first run
was cut off before it changed any file), so the canvas will change under
you as the brief says.
