# Brief: the first cut, stage and pages (portfolio-engineer-astra)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v4`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

## Goal

The owner looked at the site after nine scored rounds and said it
"feels too busy". Of the interface, in his words: "The squiggly lines
of the header ... looks badly made"; "too many use cases of the
turntable pointer"; "make it so that there is one big pointer swapping
the different selections ... and make the vinyl spin on the header";
"Night/Day toggle could be a unique display"; "Pick a Record should not
be there"; "you repeat a lot of the same information"; overlays on
"chinese fog", not a shade; and the question single becomes a 问 gourd
from which a figure rises "with ... new interface". Build the DOM side
of `docs/redesign-v4/direction-04.md`: the **first cut he will look at
before anything is final**. It is judged by his eye at a checkpoint,
not by a scored round.

## Read first (keep it to this)

- `docs/redesign-v4/direction-04.md`: the head, §5 to §9, §8's
  "Interface", "Unavailable", "Closes" and "Reduced motion" lines, §10,
  "Order". It is the spec; its numbers decide. Where it and
  `docs/redesign-v4/owner-direction-07.md` differ, his words win.
- `CLAUDE.md` (the modules).
- Images (eight at most): `docs/redesign-v4/refs/owner/
  owner-6-glass-pagoda-silhouette.png`, `d07-1-header-squiggly-foot.png`;
  in `captures/round-10/`: `E3-main-V16-dark`, `E5a-crate-V16-dark`,
  `E8-contact-V16-dark`, `E11-2-open-V16-dark`.

## Files you own (edit nothing else)

`components/feed/stage/**`, `components/notes/**`, `app/**`,
`tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs` (add `--b2`).

Another engineer is rebuilding the scene in `components/feed/scene/**`,
`components/feed/contract.ts` and `public/v4/plate-*.png` at the same
time on the same dev server: the canvas changes under you and may
briefly fail to compile. Judge DOM; retry; never edit a scene file.
That engineer writes, at the top of
`docs/redesign-v4/captures/b2-scene/PROGRESS.md`, the scene's anchors
for the gourd, its mouth and the figure, how ASK is opened and closed
and when the rise is ready, and how clicks on the lantern and the gourd
are reported. Until that note exists, build against today's ASK calls
and anchors and mark what waits on it.

## Items, in this order

1. **§5 The bar.** Gone: the band and its foot, every arc, ring, groove,
   divider and dot, the stylus per option, and `W`, `NIGHT`, `DAY` from
   the row. Built: the turning record at the left, whole at every width;
   the row of words; the rail and the one pointer, with its travel on
   hover, focus and place and its rest on the record at the desk; the
   Night/Day window at the right with the weather as its caption. Glass
   is the record, the carriage and the window, flat and hard-edged. One
   `[data-pointer]` per document on every route.
2. **§6 No idle cue, nothing said twice**: the table, state by state
   (MAIN, any sleeve's DOM, CRATE, DECK, CONTACT, ASK, NOTES); the
   records index only in DECK and NOTES.
3. **§7 Mist**: one DOM layer on every route; the contact card on it
   first (straight edges, no title, no Player, `ESC CLOSE`).
4. **§8 The gourd's interface**: rows on the mist in the left column,
   one open at a time under 答, answers the fact files' own strings with
   their `data-fact`; the quiet last row `ASK YOUR OWN` and its
   `NOT AVAILABLE YET`; the clearing round gourd and figure from the
   scene's anchors; closing; reduced motion; `/?ask=1` loaded directly;
   no WebGL. The h1 stays for assistive technology only.
5. **§9 Pages**: no Arm on any Player, list, head, card, stub or
   neighbour; NOTES neighbours are previous and next; the scroll
   gutter's device goes; nothing else changes.
6. **The checkpoint stills** (§10, C1 to C12) by a script, into
   `docs/redesign-v4/captures/b3-checkpoint/`, each named by its
   number, with one `sheet.html` that sets each beside the owner's
   picture where §10 names one. Run it last; it needs the scene
   engineer's work. If the scene is not ready, leave the script
   working on what exists and say which stills wait.

Hold throughout: every fact on screen is DOM text from
`lib/projects/catalog.ts` and `lib/portfolio/profile.ts` with its
`data-fact`; Chinese only from the confirmed set; 44 px targets;
keyboard focus visible on every control; Escape, back and the labelled
returns still restore each state; the vinyl road still runs. The
interface words `ENTER PLAY · ARROWS NEXT`, `ASK YOUR OWN` and
`NOT AVAILABLE YET` are the design lead's and state no fact.

## Keep your context small

Read only what is listed and the files you edit. One line per test;
never print a JSON or a long log into your context. Open at most twelve
images. If you pass about two thirds of your context, stop at a clean
compiling point, write where you are into
`docs/redesign-v4/captures/b2-stage/PROGRESS.md`, and report.

## If the spec does not survive the build

The design lead had no render and no font metrics. Build as ruled, look
at the bar in both themes and say plainly what a stranger would call it
(a record and a needle, or a logo and a slider). Where a number cannot
be met, build the nearest thing that keeps the owner's words, say what
differs, and keep the test's fail as a fail. Do not invent another bar.

## Evidence

`docs/redesign-v4/captures/b2-stage/` (`checks.txt`, `PROGRESS.md`; the
bar alone with the pointer at the desk and on `ABOUT`; the window in
both states; the contact card on mist; the ASK interface with a row
open; a project page's first screen) and
`docs/redesign-v4/captures/b3-checkpoint/` for item 6.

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

Model; files changed; each item done, partly done or not, with its
numbers; every test that fails, as a fail; what you saw of the bar, the
mist and the ASK interface; what you need from the scene engineer;
which checkpoint stills exist; what you did not check.
