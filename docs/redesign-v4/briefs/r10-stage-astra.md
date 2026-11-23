# Brief: stage and pages turn for amendment 10 (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

Round 7 scored 9, 9, 9, 9, 10, 8, 9. Your bar took axis 1 to 9. Build the
DOM side of `docs/redesign-v4/direction-03-amendment-10.md`: §4 (the bar
reads as a record; focus as a grooved record), §3(a) (the contact card
drawn from under the bar), §3(b) (the summary's first screen), §5 and
two changes to the official capture.

What the reviewers and the owner said, for context: the owner asked for
"a unique view of a top menu/navigation bar that usual websites have not
seen before"; as built, from `ABOUT` rightward the rings are nearly
straight and read as slashes. Focus: "a bare single-circle focus marker:
weaker attribution than the grooved controls elsewhere" (this took axis
7 from 10 to 9). Contact: "E8-contact, bottom panel exits the viewport";
"a conventional overlaid contact panel. No intermediate contact frame
establishes a physical transformation." Summary: "E9 first V16 has a
diminished scene and an unusually loose relationship between identity,
illustration and paragraph."

## Keep your context small

- Read only: amendment 10 §3, §4, §5, "Not checked", "Assumed"; this
  brief; the files you edit. Not earlier amendments, reviews or RESUME.
- One line per test in your script's output; never print a checks JSON
  or a long log into your context.
- Open at most twelve images.
- If you pass about two thirds of your context, stop at a clean,
  compiling point and report.

## Files you own (edit nothing else)

`components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs` (add `--r10`).

Another engineer (Fable 5.2) is rewriting how the scene's washes are
drawn in `components/feed/scene/**` and re-rendering
`public/v4/plate-*.png` at the same time on the same dev server: the
canvas and the plates will change under your captures and may briefly
fail to compile. Judge DOM; retry; never edit a scene file. For §3(b)
that engineer writes the summary plate's size, desk box and anchor into
`docs/redesign-v4/captures/r10-scene/PROGRESS.md`.

## Items, in this order

1. **§4 The bar's rings.** The centre rises to C = (−320c, −900c) (or
   whatever centre reaches the ruled outcome): every ring 138c long or
   more in the bar, none leaning between 8° and 22° from the upright,
   the first two bowing 5c or more, leans falling in order from left to
   right, 8c from every glyph. Every word's rect, the stylus, the bands
   and the ground stand. "One gap": 48c in every state, MAIN included,
   so no word moves when the index joins. Look at it in both themes: do
   the long sweeps read as a record's grooves, or as diagonal stripes?
   Say which, plainly. "Which wins": if the longer rings cost the 320 px
   share (5% on chrome) or the 21% loud-ink cap, rings go from the right
   end inward.
2. **§4 Focus is a grooved record**, in every place a bare ring stands
   today (the bar, plain rows, links in running text, numerals): ∅ 32c,
   `jadeDeep`, a `jade` rim, two `bed` grooves, a `sheet` label; round a
   numeral, the rim and one groove with the numeral as the label. Only
   under a key. No single-circle focus mark on any page.
3. **§3(a) The contact card.** It hangs from behind the bar's foot under
   the `CONTACT` band: 760c by 312c at most at V16, one Player with its
   rows in two columns and `ESC CLOSE` inside the same plinth, foot 64c
   or more above the viewport's foot at every height of 720 px and
   over; opened from MAIN it covers no pixel of the disc, platter, Arm,
   single, lantern body or name block. The operation: the head goes to
   `CONTACT`'s post, and as it lands the card is drawn down in four
   steps at 24/s; close reverses it; reduced motion one cut. Escape,
   `CLOSE`, the links and focus order all still work; phones as built.
4. **§3(b) The summary's first screen**: name, rule, role, note and
   paragraph as one column at x 120c with the paragraph 96c or less
   under the note; the plate's desk 1000c wide or more beside it; every
   line of text wholly on one hex. Do the layout now against today's
   plate and re-measure when the scene engineer's new plate lands; say
   which numbers moved.
5. **The official capture** (no existing ID changes): (a) new `E8-mid`
   at step 2 of 4 of the card; (b) new `E3-idle-a` and `E3-idle-b`, 0.5
   s apart, no input, both themes (§5); (c) the L1 road walked with a
   record that is not the default front sleeve (record 叁), so that E10
   and `L1-05` to `L1-07` show a remembered selection; say in
   `L1-input-log.md` which record was used; (d) `EX-focus-…` frames
   follow the new focus mark.
6. **Tests**: 10 §4's and §3's, one line each, in `--r10`; then the
   official script with `--only=` on what changed, into
   `captures/r10-dryrun/`.

Kept fails to re-measure and report, never relabel: 09 test 2 (rings
leaving the left edge before the foot; off-token pixels by the raster
proxy); first paint to frame 0 differing in up to 4.4% of pixels; the
70 legacy scroll-F2 samples.

## If the ruling does not survive the build

The design lead had no render and no font metrics. Its own doubts:
whether rings at 24° to 71° read as grooves or stripes; whether a ring
passes too near the place band's second line (a 16c shift is allowed);
whether the card clears the Arm at 312c tall and fits the address in
two columns (10 gives the order of what goes). Build as ruled, say what
you see, keep each failing test as a fail; do not invent another bar.

## Evidence

`docs/redesign-v4/captures/r10-stage/`: `checks.txt`; the bar in MAIN in
both themes and in DECK; a focused band and a focused link; the card at
rest, mid and open from MAIN and from a project page, at V16 and 1366 ×
768; E9 first in both themes.

## Rules

- Dev server on `http://localhost:3000` (use `localhost`; never start
  another; never run `next build`). Playwright: `channel: 'chromium',
  headless: true`, `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist`.
- `npm run lint`, `npx tsc --noEmit` and `npm run test:unit` clean at the
  end (unit tests from a capital-`C:` working directory). Do not commit
  or push. Never touch `lib/projects/catalog.ts`,
  `lib/portfolio/profile.ts`, `content/portfolio-approvals.json`,
  `scripts/**`, or any scene file. A permission denial stops that step;
  report it; no workaround. If your shell stops executing, stop and
  report where you were.
- You do not score.

## Report (short)

Model; files changed; each item done, partly done or not; each test
with its number, fails as fails; what you saw (the bar: record or
stripes; the card; E9); what you need from the scene engineer; what you
did not check.
