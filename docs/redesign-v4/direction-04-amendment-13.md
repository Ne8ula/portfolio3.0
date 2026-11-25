# Redesign v4 — direction 04, amendment 13: a project from its catalogue entry (2026-11-24)

**Saved so far:** all of it: the head, sections 1 to 5, "For his
picture sheet", "Order", "SPEC section 19, settled", "Not checked" and
"Assumed". The file is complete.

Ruled from `owner-direction-19.md`, "What it orders", item 3, cleared
in `owner-direction-21.md` ("I believe direction 19 is also good to go
as well."). His words, after he was told that adding a project is
expensive and advised to leave it until a seventh exists:

> I want all of the fixes implemented.

What he accepted: "a default cover layout and a default inside
element, so that a new project works from its catalogue entry and one
image, with its own art added later; and one ruling on what a seventh
record does to a six-record crate."

Written by `portfolio-design` on Fable 5.2 (`claude-fable-5-2`), brief
`r34-design-amendment-13.md`. **Nothing below has been rendered.**
Code read, never edited: the `Project` type and one entry of
`lib/projects/catalog.ts`; both cover painters; the per-slug switch of
`components/notes/project-insert.tsx`; searches for six and for slug
lists (listed under "Not checked"). Four frames of round 13 were
opened. The run is unattended: each ruling that may not survive a
render carries a **Fallback** the engineer takes without asking. This
file scores nothing and claims neither QA nor his approval.

**Standing.** SPEC.md and amendments 01 to 12 stand where this file is
silent. Nothing here touches the water, the cartridge's flow, or a
millisecond budget. No new package, no new hue, no new Chinese
character on the site. No fact file is edited.

**Words used below.**
- **N**: `PROJECTS.length`, read where it is used. Today 6.
- **s**: the cover's side. Every cover figure is a fraction of it, as
  both painters already write them (x and y from the top left).
- **mid**: the painters' middle tone (DOM: `row` by night, `topShade`
  by day; scene: `shade`). **ink**, **sheet**, **jade**: the tokens.
- **own case**: a `case` or a slug test written for one project. The
  six have them. **default**: what any other slug gets.
- **the fixture**: the seventh entry, in `tests/unit` only (section 5).

## Sections

1. The default cover
2. The default inside element
3. A catalogue of N records: order, crate, keys, browse, deal,
   `/projects`, navigation
4. What stays
5. Proof
- For his picture sheet
- Order
- SPEC section 19, settled
- Not checked
- Assumed

## 1. The default cover

Owner: "I want all of the fixes implemented."

- **Who gets it.** Any slug with no own case in a painter. **Both
  painters choose by slug, never by place in the list.** The scene's
  painter chooses by index today (`switch (index)`, `[1, 2,
  4].includes(index)`, `index === 0`, `=== 3`, `=== 4` in
  `components/feed/scene/covers.ts`; `GROUNDS[i]` in `crate.ts`): an
  entry added anywhere but last would hand the six each other's
  layouts. Those become slug tests with the same numbers.
- **Fields printed: the title, and the image if there is one.** The
  title as the six print it: `visual.artTitle` when the entry has it
  (its own line breaks kept), else `title` upper-cased. No category,
  date, role, line, status or numeral is printed on the cover: they
  are DOM text beside it, and the numeral is the tab's and the
  strip's. No mark, logo or picture that the entry does not hold.
- **Tones.** Ground `sheet`. Lettering `ink`. The picture in the
  painter's three tones (ink, mid, sheet) at its default thresholds,
  no per-slug threshold. One `jade` line. By day and by night as the
  six: the palette's tokens through the painter, no inversion.
- **Layout, in s.** The same numbers in both painters:

  - *head,* y 0 to .14. Scene: the shared spine band as built. DOM:
    bare ground, as the six.
  - *title,* x .035, the first line's top at y .19, max width .93:
    the painters' `title()` as built (900, ultra-condensed, top
    baseline, flush left).
  - *line,* y .56, x 0 to 1: `jade`, 1.5 px (3 px under 160 px), as
    贰's and 伍's edges are drawn.
  - *field,* x 0, y .56, w 1, h .44: the picture's place.

- **The title's fit, a ladder by `measureText`.** Take the first rung
  on which no line's natural width is over 1.16 (so `fillText`'s max
  width squeezes no line under 80%):
  1. one line, height .30, top y .21 (only if its natural width is
     .93 or less);
  2. two lines, height .17, tops y .19 and .355;
  3. three lines, height .115, tops y .19, .305, .42;
  4. four lines, height .085, tops y .19, .275, .36, .445. This rung
     takes any squeeze.
  With `artTitle` the rung is the one for its line count. Without it
  the title breaks only at its spaces, so that the longest line is as
  short as it can be. Never an ellipsis, a hyphen or a dropped word.
  Every line ends above y .54. Under 160 px the painter's own inset
  clamp applies, inset .06.
- **With an image.** The whole image, cover-fit in the field, centred
  on both axes, clipped to the field.
- **With no image** (`cover.kind` is `generated`, or the default's
  image failed to load: a default slug's failed image never rejects
  `prepareCovers` for the others). The field keeps the ground, and in
  it stands **the record, a quarter of it, cut by the sleeve's two
  edges:** centre on the cover's lower right corner (1, 1).
  - the vinyl: radius .44, `ink`;
  - two groove bands, mid: radius .365 to .385 and .285 to .305;
  - the label: radius .17, mid.
  No spindle, no arm, no highlight, no letter. Under 160 px the two
  groove bands go (the 3 px floor would break them). It is the site's
  own record (the bar's, the `Side`'s), so it states nothing about the
  project.
- **The painters' other modes.** *DOM `gatefold`:* the field alone,
  moved to y .28 to .72, clear outside it. *DOM `paintCoverPicture`:*
  with an image, the field without lettering, true; with none, false
  (Tencent's path: section 2). *Scene `lettering: false`:* the same
  cover with no title; nothing moves.
- **In the crate** the sleeve's top edge and paper take `sheet` (the
  default's `GROUNDS` value).
- **Fallback.**
  - Rung 4 still squeezes a line under 65%: it prints so; the test
    names the slug. The cure is `visual.artTitle`, his to type.
  - The quarter record named a sun, a target, a pie, a loader or a
    missing image: the groove bands go; then the label goes; then
    nothing stands in the field but the ground under the `jade` line.
  - The `jade` line named a second 贰 or a crossing-out: it goes and
    the field's edge is the picture's own.
  - An image printing over 85% one tone in the field: the scene's
    painter takes the DOM painter's rule (the threshold that leaves 30
    to 75% of the field lit); still so: the image prints as it is.
  - The two painters' fields differing by more than the test allows:
    the scene's painter is the one corrected.
- **Tests.**
  - Unit: each painter exports its default numbers as
    `DEFAULT_COVER`; the two are deep-equal. With a recording 2D
    context: the fixture's cover draws its title's lines and no other
    text; each of the six slugs' call log is equal before and after.
    Fixture titles of 4, 16, 32 and 90 characters: the 4 takes rung 1,
    the 90 rung 4, the rung never falls as the title grows, and every
    line lies inside x .035 to .965, y .19 to .54.
  - Script (the harness, 1024 px and 96 px, both painters, night and
    day, image and none): every pixel is one of four hexes (ink, mid,
    sheet, `jade`); no `ink` pixel of the title lies under y .56; with
    no image, no pixel left of x .56 under the line is anything but
    ground; the DOM's and the scene's title boxes, line and field
    agree within .01 s.
  - Reviewer, cold, seven covers in one row at 256 px and at 96 px,
    the seventh unnamed: "Which of these was made without a picture of
    its own? Does any look broken, unfinished or still loading? Is any
    a copy of another?" Passes on: the plainest one may be picked, but
    none broken or loading, none a copy. Fails on "missing image",
    "error", "loading", "the same as" another.

## 2. The default inside element

Owner: "I want all of the fixes implemented."

The five part emblems (`insert-emblems.tsx`) are one per part and the
same on every project: a new slug needs none. Four places do choose by
slug, and each gets a default:

- **(a) Part 叁, `THE WORK`: the composed element** (`RecordElement`
  in `project-insert.tsx`, which returns nothing for an unknown slug
  today). The default, from the player forms that exist:
  - a `figure.player-loose` with `data-own="default"` and
    `id="element"`;
  - at its left one `Side`, 200c, its label carrying **the record's
    numeral** (by its place: section 3.1). A blank label is section
    16's *Empty* sign, so the label is never blank;
  - right of it, 24c off, top-aligned, **`contributions[0]`** as the
    display line (`liner-own-display`, `data-display`,
    `data-fact="projects.<slug>.contributions.0"`), whole, in the 264c
    left of the 488c measure;
  - under the figure, the rest of the contributions as rows from the
    second (`from={1}`), so no string is said twice. An entry with one
    contribution has no rows.
  A display line over 68 characters takes `data-long` as 壹's does and
  stands under the `Side` on the full measure at the body size (19c on
  30c).
- **(b) Part 壹's cover** (`data-cover-size`, a list of four slugs
  today): the default takes **176c**, the size four of the six take.
- **(c) Part 贰** (a list of two slugs that keep `constraints` and
  `team` inside their own element): the default prints `constraints`
  as rows and `team` as a line when the entry has them, as the branch
  already does; an entry with neither prints the Context alone.
- **(d) The gatefold's inside strip** (scene; SPEC 11.2). With an
  image: the default cover's field, lettering and line left out, in
  the cover's `ink` at 0.55 on its ground, by 11.2's own rule (1.6
  times, the densest 140u in the strip). With no image: 11.2's
  Fallback as built for Tencent (the strip keeps its ground and
  carries the record's numeral, 96u, with the tab's dot).
- **(e) Chu Yu Hong's own element** prints `han="贰"` as typed. It
  becomes that record's numeral by its place. Today that is 贰: no
  pixel moves.
- **Optional fields absent.** No `links`: the head's link row and part
  伍's link block are not rendered (not the *Empty* sign: the part
  still holds tools and skills). No `team`, no `constraints`: (c).
- **`/projects/<slug>`** prints the same components whole (SPEC 16):
  the DOM painter's default cover at the left with its tab; the five
  parts open; (a) inside part 叁.
- **Fallback.**
  - (a) named empty, a stub, or "the same as 伍" by the reviewer: the
    element goes and the contributions print whole as rows from the
    first (candidate B below).
  - The display line breaking over four lines beside the `Side`: it
    takes the `data-long` form at any length.
  - (b) crowding the one line under four words a line at 176c: the
    line goes under the cover on the full measure.
- **Tests.**
  - Unit (`ProjectInsert` and the plain page given the fixture):
    exactly one `[data-own="default"]`; its display text equal to
    `contributions[0]` with that `data-fact`; rows start at
    `contributions.1`; every string field of the fixture appears with
    its `data-fact` and none appears twice within a part;
    `project-insert.test.ts.snap` byte-equal for the six.
  - Unit: a fixture with no links, no team and no constraints renders
    no empty list, no empty link row and no *Empty* sign.
  - Reviewer, cold, the fixture's part 叁 beside Shanghai Noir's and
    ProcGen Dungeon's at V16, night: "Is anything missing on any of
    these? Is each finished? Which is the plainest?" Fails on
    "missing", "placeholder", "unfinished" for the fixture's.

## 3. A catalogue of N records

Owner: "I want all of the fixes implemented." Accepted with it: "one
ruling on what a seventh record does to a six-record crate."

**The rule: every count is N.** No file outside
`lib/projects/catalog.ts` holds the number of records, a list of all
slugs, or a place in the list as a literal. Three numbers below are
measures of a thing and not counts of records; they keep their own
names and are never compared with N as a count: the tray's row depth
(220 mm), the open crate's stepped places (6), and the confirmed
numerals (9).

### 3.1 Order and numerals
- A record's place is its place in `PROJECTS`; he may add one
  anywhere. Its numeral is `NUMERALS[place]`, 壹 to 玖 (the confirmed
  set ends at 玖). One list of nine serves the site: the scene's own
  list of six (`crate.ts`) grows to nine.
- **A tenth record and on has no confirmed numeral.** Wherever a
  numeral stands (tab, strip, label, index, neighbours) it prints its
  number in figures, `10`, `11`, `12`, in the label face (IBM Plex
  Mono 500) at 0.8 of the numeral's height, on the numeral's token.
  拾 is not typed anywhere until he confirms it (picture sheet, P5).

### 3.2 The crate at rest (MAIN)
- The tray does not grow. The row keeps its depth: the front sleeve
  where it stands, the back one 220 mm behind it. **Pitch = min(44,
  220 / (N − 1)) mm.** At 6 it is 44, as built; at 7, 36.7; at 9,
  27.5; at 12, 20. Under 6 the pitch stays 44 and the row is shorter.
  N of 1: one sleeve at the front.
- The crate's box, its shadow block and the lens's fit follow from the
  row's depth, not from a count: at N of 6 or more they are today's.

### 3.3 The open crate (CRATE)
- **Six stepped places, and the rest packed behind.** The chosen
  sleeve in front and up to five behind it step as built (SPEC 10: up
  30 mm, right 22 mm; five numeral strips, five slivers). This is the
  frame's capacity: a seventh strip at that step would stand under the
  bar.
- A sleeve further back in the ring stands **packed** behind the
  sixth place: each one up min(6, 30 / (N − 6)) mm and right min(4,
  20 / (N − 6)) mm from the one before it, its band blank as a shut
  sleeve's is, its top edge in its cover's ground. So more than six
  reads as a stack of paper edges behind the last strip: 6 mm each to
  eleven records, the whole never over 30 mm.
- The backmost sleeve's top stays 24c or more under the bar's foot at
  every width.
- A packed edge is not a target (SPEC 1.7): no hover, no click. It is
  reached by the arrows, the wheel and its key.
- The DOM stays as built: the h1 and `ENTER PLAY · ARROWS NEXT`. No
  count is printed.

### 3.4 The keys
- A digit d from 1 to 9 plays record d **when d is N or less**, in
  MAIN and in CRATE. A digit over N keeps what 7 to 9 do today: the
  crate's shake and `NOT YET PRESSED`. With nine records or more, no
  digit shakes.
- A tenth record and on has no key. No two-digit entry, no letter.
- In the sleeve view 1 to 5 stay the five parts; Left and Right go
  round the ring of N, as built.

### 3.5 Browsing
- The order is a ring of N. Next (Right, Down, wheel): the front
  sleeve lifts, passes over the stack and drops in at the back of the
  packed ones; every other sleeve steps one place forward; the first
  packed one steps up into the sixth place and its band prints.
  Previous: the reverse.
- **No beat grows with N.** The five stepped sleeves keep their beats
  (240 ms each, 40 apart); the packed ones move as one group with the
  last of them. Any other stagger of a ms a sleeve across the six
  becomes min(a, 5a / (N − 1)) across N: the lift's, the ink
  effects', the deal's.
- A key or a click on a strip: the sleeves in front of the chosen one
  go to the back as one group in 600 ms or less, whatever N.

### 3.6 The deal
- `dealToList` takes N boxes, one a record, in the catalogue's order,
  and answers false with fewer (it already compares with the crate's
  own length). The sleeves leave min(80, 400 / (N − 1)) ms apart, 300
  each: 700 ms to the landing for any N. Back deals them home in 500.
- The stage calls the deal only when every one of the N cover boxes
  lies whole inside the canvas; else the route as built.
- From `/projects` into the scene (SPEC 11.9): the N columns' words
  go; the N − 1 other covers drop; the rest as built.

### 3.7 `/projects`
- **To nine records, one row,** all compared on one screen. A column
  is min(256c, (1680c − (N − 1) × 28.8c) / N) wide: 256c at six or
  fewer (as built), 215c at seven, 185c at eight, 161c at nine. The
  cover is the column's width; the title, role, date and line keep
  their sizes and wrap.
- Under the row, the places not yet pressed: the numerals from N + 1
  to 玖, each over `NOT YET PRESSED`, as 柒 to 玖 stand today. None
  at nine or more.
- **Ten or more: two rows,** the first holding the greater half, each
  column by the same formula for its row's count; the page scrolls.
- `/summary`'s project rows, the sitemap and `/portfolio.json` follow
  the list (not read: "Not checked").

### 3.8 Navigation and the bar
- Previous and next: the ring of N, as built (`project-navigation`).
- The bar's `RECORDS` index (sleeve view): nine places as built, N of
  them lit, the rest quiet. Ten or more: N places at the same pitch,
  the tenth on in figures, the row ending 24c or more left of the
  Night/Day window.
- Chosen record, saved state, `?record=` and `1..N` all read N.

- **Fallback.**
  - The packed edges named clutter, a glitch or a shadow: they stand
    hidden behind the sixth place, no step; more than six is then
    learnt by browsing.
  - The backmost top nearer the bar's foot than 24c: the packed step
    halves, then is 0.
  - A pitch under 12 mm at rest (N over 19): sleeves past the
    nineteenth stand at the back one's place; ruled no further.
  - `/projects` at seven to nine: a title breaking over three lines or
    a column's foot under the fold at V16: the gap goes to 20c; then
    two rows from that N on.
  - The bar's index over its room at ten or more: its pitch tightens
    to 32c; then it shows nine places, the open record's among them.
  - The deal's boxes not all inside the canvas: no deal, the route as
    built.
- **Tests.**
  - Unit, a search: under `components/`, `app/` and `lib/site/`, no
    `[1-6]`, no `count: 6`, no `repeat(6`, no array of the six slugs;
    a slug literal appears only as an own case.
  - Unit, pure functions the scene exports (`rowPitch(n)`,
    `fanPlace(k, n)`, `dealGap(n)`): at 6 equal to today's numbers; at
    1, 5, 7, 9 and 12 the values above; the row's depth 220 for every
    n of 6 or more; the packed rise never over 30.
  - Unit, the stage's key handler given a catalogue of 7: `7` chooses
    index 6; `8` and `9` shake; given 6: as today.
  - Unit: the fixture placed first, in the middle and last: each of
    the six keeps its own layout, ground and element; only numerals
    move.
  - Script (the harness, the catalogue injected at 7, 9 and 12; V16,
    V21, V32, 1366 by 768): in CRATE five strips and five slivers
    whole, N − 6 packed edges, the backmost top 24c under the bar's
    foot; a full round of Next returns the first frame; the round's
    longest step no longer than at 6.
  - Script (`/projects` printed from the fixture at 7, 9 and 12): N
    boxes; at 7 and 9 one row, every column's foot above the fold at
    V16, 9 − N quiet places; the deal's landing within 1 px of each
    box.
  - Reviewer, cold, CRATE at 8 beside CRATE at 6: "How many records
    are in each crate? How would you reach the last one?" Passes on
    "more in this one" and on the arrows, the wheel or a key.

## 4. What stays

Owner: "I want all of the fixes implemented." Direction 19, item 3
(the orchestrator's reading, cleared by him): "the six existing
projects unchanged to the pixel."

- With the catalogue as it is today, **no pixel of the site moves:**
  the six covers in both painters, their grounds and thresholds, their
  six composed elements, their places and numerals in the crate, the
  pitch (44), the six strips of CRATE, the keys 1 to 6 and the shake
  of 7 to 9, the deal's beats, `/projects`' six columns of 256c and
  its three quiet places, the bar's index, every plate.
- The default is reached only by a slug with no own case. No own case
  is rewritten into the default; none is deleted; no own number
  changes. The six's slug literals stay where they are an own case.
- The fact files, `content/portfolio-approvals.json`, the tokens, the
  print fragment and the plates are not edited. A plate is re-made
  only if its scene pixels moved, and none may.
- **Fallback.** Any of the six differing after the build: that change
  is reverted before anything else is tried; a default is never
  bought with one of the six.
- **Tests.**
  - Script, before the first commit and after the last, the same
    commit of the fact files: the six covers from each painter at
    1024 px and 96 px, night and day (48 pictures): 0 pixels differ.
  - Script: `capture-v4.cjs --only=GATE` passes as before; the round's
    still frames of MAIN, CRATE, each of the six sleeve views,
    `/projects` and two plain pages, taken with the clock held, differ
    from the frames before by 0 pixels (DOM) and by no more than the
    gate's own tolerance (canvas).
  - Unit: every snapshot under `tests/unit/__snapshots__` byte-equal;
    the plates' file hashes equal.

## 5. Proof

Owner: "I want all of the fixes implemented." Direction 19, item 3
(the orchestrator's reading, cleared by him): "a seventh entry as a
fixture in `tests/unit` only. No fact file is edited and no project is
invented on the site."

- **The fixture** lives in `tests/unit/fixtures/` and nowhere else. No
  file under `app/`, `components/`, `lib/` or `public/` names it or
  imports it. Its strings state nothing about him: title `Test
  Pressing`, slug `testpressing`, category `fixture`, date `0000`,
  status `concept`, every sentence saying that it is a fixture. Two
  forms: `cover.kind: 'generated'`, and an image form that points at a
  picture already in `public/vinyl-covers/`. A helper makes a
  catalogue of n from the six and copies of it (new slugs), placed
  first, in the middle or last.
- **Unit tests** (vitest, no pixels) carry sections 1 to 3's unit
  lines. Every component and painter that reads `PROJECTS` takes the
  catalogue from its caller, default `PROJECTS`; the site's callers
  pass nothing.
- **Pictures, on `/v4-scene` only.** The capture script reads the
  fixture file and hands the catalogue to the page before it loads
  (Playwright's `addInitScript`, one global, `window.__ndCatalogue`).
  Only the harness reads that global; `/` and the plain routes never
  do. Without it the harness is as built.
  - `?cover=<slug>`: that cover from both painters side by side, at
    1024 px and 96 px.
  - `?shot=MAIN`, `?shot=CRATE` and the sleeve view, with the injected
    catalogue.
  - `?sheet=projects|insert|page`: the DOM components printed from the
    injected catalogue in the site's own styles: the `/projects` row,
    the inside page at part 叁 and at part 壹, the plain page whole.
- **The set the engineers hand in** (`captures/a13/`, V16 night unless
  said; day for the covers too):
  1. `A13-cover-default-none` and `-image`, both painters, 1024 and 96;
  2. `A13-covers-seven`: the seven in a row at 256c, DOM painter;
  3. `A13-crate-7`, `-8`, `-12`: CRATE at rest, the fixture in front
     in one, at the back in one;
  4. `A13-main-7`, `-12`: MAIN, the row in the tray;
  5. `A13-sleeve-default`: the fixture's sleeve view at part 壹 and at
     part 叁, with and without an image (the inside strip seen);
  6. `A13-projects-7`, `-9`, `-12`, and `-7` at 1366 by 768;
  7. `A13-page-default`: the plain page from the fixture;
  8. `A13-six-before` and `A13-six-after`: section 4's set.
- **Not on the site.** Nothing of this is seen on `/` until he adds an
  entry. No route, link, sitemap line or JSON field names the fixture.
- **Fallback.**
  - Passing the catalogue through the scene costs more than one run:
    the scene's pure functions (section 3's unit line) and the
    painter's `?cover=` are the proof; frames 3 to 5 are owed and
    named owed, not skipped in silence.
  - `?sheet=` cannot print in the site's styles from the harness: the
    stage's proof is the unit tests, and frames 6 and 7 are owed.
  - The global read anywhere but the harness: a failed test, not a
    judgement.
- **Tests.**
  - Unit (`import-boundary`): no import of `tests/` from `app/`,
    `components/` or `lib/`; the string `__ndCatalogue` occurs only
    under `components/feed/scene/scene-harness.tsx`, `app/v4-scene/`
    and the capture scripts; the fixture's slug occurs only under
    `tests/`.
  - Script: `/portfolio.json`, `/sitemap.xml` and `/projects` on the
    built site list the six and nothing else.
  - Script: `content/portfolio-approvals.json` and the two fact files
    are byte-equal before and after; nothing in the build writes them.

## For his picture sheet

The build is A in each. The orchestrator writes the sheet from these
frames; every frame is taken on the harness from the fixture, V16,
night, unless said. A candidate not built is drawn for its frame only
(a flag of the harness), and ships in no path of the site.

- **P1, the default cover with no image.** Frame: the seven covers in
  a row at 256c, and the seventh alone at 512 px, once a candidate.
  - A (built): the quarter record at the lower right, under the line.
  - B: the field bare: title, `jade` line, plain paper.
  - C: no field and no line: the title alone, grown to fill the
    sleeve from y .19 to .94.
- **P2, the default cover's ground.** Frame: the same row.
  - A (built): `sheet` paper, `ink` lettering.
  - B: `ink` paper, `sheet` lettering (the quarter record then in
    `sheet` and mid).
- **P3, the default inside element.** Frame: the inside page at part
  叁, the fixture with an image.
  - A (built): one `Side` with the record's numeral, the first
    contribution in display beside it, the rest as rows.
  - B: no element: every contribution as a row.
  - C: the cover's field printed wide over `outcomes[0]` in display
    (壹's form).
- **P4, more than six in the open crate.** Frame: CRATE at 8 and at
  12.
  - A (built): six stepped places, the rest packed as paper edges.
  - B: every sleeve stepped, the step shrinking so the stack is as
    tall as today's (the strips' numerals are cut).
  - C: six stepped places, the rest hidden behind the sixth.
- **P5, a tenth record's number.** Frame: `/projects`' sheet at 12,
  the tabs of 10 to 12, DOM only.
  - A (built): figures in the label face, `10`.
  - B: 拾, 拾壹, 拾贰. It needs his word first: 拾 is outside the
    confirmed set, and is typed for this frame in the capture script
    alone.
- **P6, `/projects` at seven to nine.** Frame: the sheet at 7 and at
  9, V16 and 1366 by 768.
  - A (built): one row, narrower columns, all on one screen.
  - B: rows of six at 256c, the rest on a second row; the page
    scrolls and the deal lands the first row only.

## Order

One writer per file. Each item quotes him: "I want all of the fixes
implemented." The two lanes share numbers through this file, not
through a module: the scene never imports from `components/notes/`,
nor the stage from the scene's painter.

**Scene engineer** (`components/feed/scene/**`,
`components/feed/contract.ts`, the plates), most valuable first:

1. *Painters by slug, and the default* ("I want all of the fixes
   implemented."): `covers.ts` chooses by slug; the default layout of
   section 1 with `DEFAULT_COVER` exported; `GROUNDS` in `crate.ts` by
   slug, `sheet` for a default. Section 4's 48 pictures before and
   after.
2. *The crate by N* ("I want all of the fixes implemented."):
   `SLEEVE.count` goes; sleeves by the catalogue's length; `rowPitch`;
   the box, the shadow block and the fit by the row's depth
   (`crate.ts`; `feed-scene.ts` near lines 425, 428, 2425 and 2809;
   `vinyl.ts` near 124, 378, 419 and 448; `devices.ts` near 197).
3. *CRATE's six places and the packed sleeves; browsing* ("I want all
   of the fixes implemented."): sections 3.3 and 3.5, `fanPlace`
   exported.
4. *The deal by N* ("I want all of the fixes implemented."): section
   3.6, `dealGap` exported.
5. *Numerals* ("I want all of the fixes implemented."): the scene's
   list to 玖, figures after (`crate.ts`, `sleeve-view.ts`); the
   inside strip for a default, section 2 (d).
6. *The catalogue as an option, and the harness* ("I want all of the
   fixes implemented."): section 5; `scene-harness.tsx` reads
   `window.__ndCatalogue`, takes `?cover=`.
7. *The plates:* none is re-made; their hashes are printed equal.

**Additions to `contract.ts`, all of them:**
- `FeedSceneOptions.catalogue?: readonly Project[]`: the records the
  scene builds, default `PROJECTS`; passed by the harness alone.
- No new event, method or anchor. The comments on `dealToList` and on
  the `deal` event say "six": they are reworded to "one box a
  record"; no type changes.

**Stage engineer** (`components/feed/stage/**`, `components/notes/**`,
`app/**`, `tests/unit/**`, the capture scripts), most valuable first:

1. *The fixture and the failing tests* ("I want all of the fixes
   implemented."): section 5's fixture and helper; the unit lines of
   sections 1 to 5, written before the code they test.
2. *The DOM painter's default* ("I want all of the fixes
   implemented."): `components/notes/covers.ts`, section 1, with
   `DEFAULT_COVER`; one `default` line in `COVER_COMPOSITIONS` and in
   `GATEFOLD_MOTIFS`; a default's failed image.
3. *The inside page's defaults* ("I want all of the fixes
   implemented."): `project-insert.tsx` and its styles, section 2 (a)
   to (c) and (e).
4. *The keys by N* ("I want all of the fixes implemented."):
   `needle-stage.tsx` near lines 345 and 347; section 3.4.
5. *`/projects` by N* ("I want all of the fixes implemented."):
   `notes.css`'s `repeat(6`, `projects-listing.tsx`'s `slice(6)`, the
   two rows at ten, `list-return.tsx`'s whole-box check; section 3.6
   and 3.7.
6. *Numerals past nine* ("I want all of the fixes implemented."): the
   tab (`record-cover.tsx`), the bar's index (`chrome.tsx`), the
   neighbours, a `Side`'s label; section 3.1 and 3.8.
7. *The catalogue from the caller, and the harness's sheets* ("I want
   all of the fixes implemented."): section 5; `?sheet=` under
   `app/v4-scene/`.
8. *The capture scripts* ("I want all of the fixes implemented."):
   `capture-a13.cjs` for section 5's set; any list of the six slugs in
   a script is read from `/portfolio.json` at run time
   (`spikes/capture-d03c-stage.cjs` names them 25 times).
   `capture-v4.cjs`'s `PAGES` is a sample of two and stays.

**Between the lanes.** Scene 1 and stage 2 build from section 1's
layout and are compared by stage 1's test. Scene 6 lands before stage
8 takes a scene frame. `tests/unit/catalog.test.ts` guards the fact
file's own six and stays as it is.

## SPEC section 19, settled

SPEC.md is not edited; these stand beside it until it is next folded.

**U1, what may move at rest in MAIN.** The lantern sways and the
bamboo sways; both join amendment 09 §10's list for MAIN (the record,
the swell and rings, the kettle's two wisps, weather). *The lantern, by
his words:* amendment 12 §2 was ruled from his "maybe add some more
details, motion graphics (small but creative ones)" and his "5D", it
is the later file, and its block's lantern "sways with the real one":
the real one's ±1.5° on 7 s stands. *The bamboo, my ruling, his to
strike:* amendment 09's own ladder of things given up for speed begins
"the bamboo's sway (still)", so 09 did not mean its §10 list to stop
it; §10's list left it out. It sways over 6 to 9 s and is the first
thing stilled when a view misses its frame. Elsewhere §10 stands as
written: nothing moves in the tea view after 4 s, in CONTACT at ready,
on a plain route, with the tab hidden, or under reduced motion.

**U2, the awning's construction lines.** Amendment 12 §3 is the later
and was ruled from his answers; it wins where the two meet. *My
ruling, his to strike:* a drafted line that lies in the cloth (on the
roof or on the valance) stays, and over the fill's last 400 ms settles
from `jade` to the quiet line as 12 §3 says. A drafted line that does
not lie in the cloth (the footprint on the ground, the poles' ticks,
the chord, the dimensions) retracts as amendment 01 §8's step 6 says,
in the order drawn, 200 ms each. The roof ends with 12 §3's weave: 22
lines along its length and 3 on the valance; any of those the drafting
did not draw is drawn during the fill, before the settle. The seven
rafters a slope run across the weave: they stay and settle with it as
its cross lines. Named a grid or a net by a reviewer: the rafters
retract with the other marks and the 22 and 3 stand alone.

**U3, an object cut at one width and not at another.** Amendment 09 §7
(c) stands everywhere but one place: in the tea view the kettle runs
off the frame's right edge at V16 and is whole at V21 and V32, as
amendment 12 §1 rules while citing the rule it leaves. *My ruling, his
to strike* (no sentence of his chooses; 12 §1 came from his "2A" and
"3A", which ask for the close view and not for the cut): it is a soft
thing behind the view's two subjects in a close view, and no subject
of any view (the cup, the tile, the player, the crate, the gourd, the
card) is ever cut at any width. If he strikes it: the tea lens trucks
left at V16 until the kettle is whole, the cup's and the tile's boxes
moving with it.

## Not checked

- **Nothing was rendered.** Every figure in sections 1 to 3 is ruled
  from the code's own numbers and four frames (`round-13`:
  `E5a-crate-V16-dark`, `E5d-notes-V16-dark`, `E7-projects-V16-dark`,
  `E7-covers-V16-dark`). The title ladder's character counts, the
  bar's foot over the crate (read as about 115 px at V16), and the
  256c column on a 1680c measure are read from those frames.
- **Code not read:** `vinyl.ts`, `feed-scene.ts`, `devices.ts`,
  `deck.ts`, `sleeve-view.ts` and `crate.ts` beyond lines 26 to 65
  and 140 to 201 and the searches; `needle-content.ts`,
  `record-flight.tsx`, `record-cover.tsx`, `player.tsx`,
  `summary-sheet.tsx`, `ask-data.ts`, `ask-sheet.tsx`,
  `project-sheet.tsx`, `app/**`, every style sheet but one line of
  `notes.css`, every test and its snapshots. Each imports the
  catalogue or a numeral list and may hold a count this file does not
  name. `ask-data.ts` builds a record's ready questions: whether it
  chooses by slug is not known.
- **The step in the open crate.** SPEC 10 says up 30 mm and right
  22 mm. The code has `FAN.rise: 30` and `RING.slide: 22`, and also
  `RING.rise: 36` and `28 *` in the lens's fit. Section 3.3 says "as
  built" and adds only the packed ones; which constant draws the
  strips was not traced.
- **What `shake(6)` to `shake(8)` move** when no such sleeve stands.
- **The counts of six and the slug lists found** (the report lists
  them): each was seen in a search line, not in its function.
- `lib/projects/catalog.ts`'s `sleeveRecord` and `SLEEVES` carry
  hexes that are not tokens (`#E8E4DC`, `#4B6E4F`). They look unused
  by this site. The default cover reads no `visual.bg`, `accent` or
  `text`.
- Whether vitest's environment gives a 2D context to record; whether
  `fillText`'s max width squeezes the display face as assumed.
- Amendments 01 §6 and §8, 03, 07 and 09 §5, §7 and §8 were not
  opened; of 09 only its "at rest" list and its ladder's first line,
  of 12 only §1, §2 and one sentence of §3.
- **SPEC against its sources, as far as read.** U1's quotation of 09
  §10 is exact. SPEC 16 says `/projects` is "six compared on a single
  screen" and leaves out the three quiet places 柒 to 玖 that
  DESIGN.md and the build have. SPEC 10 gives the keys as "1 to 6"
  and does not say that 7 to 9 shake the crate and print `NOT YET
  PRESSED`, which is built. SPEC 10 and 11.2 hold counts of six
  ("five numeral strips", "壹 to 陆", "the six sleeves"): section 3
  replaces them with N.

## Assumed

- He may add an entry at any place in the list, and its place is its
  numeral.
- The first contribution of an entry is the one to set in display.
- "One image" is the entry's `cover.src`, a file he puts under
  `public/`; the default asks nothing else of him. `visual.artTitle`
  stays optional.
- A plain paper sleeve with the site's own record is not "invented
  imagery": it states nothing about a project. P1 B is the answer if
  he reads it otherwise.
- The harness may grow `?cover=` and `?sheet=` and read one injected
  global, since it is tooling and no visitor's route; the fixture
  itself never enters the bundle.
- Catalogues past twelve are ruled only as far as section 3's
  Fallback goes.
- The run was unattended: every choice of taste above is first choice
  A, his to change from the picture sheet.
