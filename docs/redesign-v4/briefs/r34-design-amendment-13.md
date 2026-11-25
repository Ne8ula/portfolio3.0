# Brief: amendment 13, a project from its catalogue entry (portfolio-design; a document only)

You are the design lead for Redesign v4 ("Needle Drop"), branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The owner
ordered this (`docs/redesign-v4/owner-direction-19.md`, "What it
orders", item 3; cleared by him in `owner-direction-21.md`: "I believe
direction 19 is also good to go as well."). State in your report which
model you are. The run is unattended: nobody answers a question.

## The task

Write **`docs/redesign-v4/direction-04-amendment-13.md`**, and only
that file: the ruling two engineers build from, so that a seventh
project works on the site from its catalogue entry alone.

His words (direction 19), after he was told that adding a project is
expensive and was advised to leave it until a seventh exists:

> I want all of the fixes implemented.

What was put to him and he accepted, word for word:

> **Adding a project** is expensive: a hand-written cover layout per
> slug in `components/notes/covers.ts` (and more in
> `components/feed/scene/covers.ts`), a per-slug switch and slug lists
> in `components/notes/project-insert.tsx`, a crate sized for six with
> keys 1 to 6 and a deal that expects six boxes, tests and capture
> scripts that name the six slugs. Proposed: a default cover layout and
> a default inside element, so that a new project works from its
> catalogue entry and one image, with its own art added later; and one
> ruling on what a seventh record does to a six-record crate.

## What the amendment rules (each with its Fallback and its Tests)

1. **The default cover layout:** the sleeve's front for any slug
   without a layout of its own, made only from fields the catalogue
   entry already has and one image, or none. The same layout in the DOM
   painter and the scene's painter (they print the same cover). Say
   which fields, where, at what size in the cover's own unit, on which
   tokens, and what stands in the picture's place when there is no
   image. No invented fact, number or imagery; no third-party logo; no
   hue outside the tokens; Chinese only from his confirmed set
   (DESIGN.md section 3).
2. **The default inside element:** what the gatefold's inside page and
   the project's plain page show where the six have their own emblem
   or picture strip (`components/notes/insert-emblems.tsx`,
   `project-insert.tsx`), for a slug without one.
3. **The seventh record:** what a seventh (and an eighth, a twelfth)
   does to the crate (it is sized for six), to the keys (1 to 6 play
   today), to browsing by arrows and wheel, to the deal (`/projects`
   to a record and back: six sleeves dealt onto the list), to
   `/projects` (six compared) and to the project navigation. One rule
   by the catalogue's own length: no count of six anywhere outside it.
4. **What stays:** the six existing projects unchanged to the pixel
   (their own layouts, emblems and places in the crate are untouched;
   the default is reached only by a slug with no case of its own).
5. **Proof:** a seventh entry exists as a fixture in `tests/unit`
   only. No fact file is edited and no project is invented on the
   site, so nothing of this can be seen on `/` until he adds a
   project: say what the engineers capture instead (the default cover
   and inside element printed from the fixture on the `/v4-scene`
   harness or in a unit test's own page; the six before and after).
6. **Where the choice is his and not yours** (taste, or a thing that
   could go two or three ways and no sentence of his chooses): rule
   your first choice as the build and name the other candidates A, B,
   C in one line each under "For his picture sheet", with the frame
   an engineer must take of each. The orchestrator writes the sheet
   from those frames; you do not.
7. **"Order":** the items for the scene engineer
   (`components/feed/scene/**`, `components/feed/contract.ts`, the
   plates) and for the stage engineer (`components/feed/stage/**`,
   `components/notes/**`, `app/**`, `tests/unit/**`, the capture
   scripts), most valuable first, his sentence above quoted in each
   item, and every addition to `contract.ts` named. One writer per
   set of files: say which lane owns each thing you rule.
8. **Last, a short section "SPEC section 19, settled":** SPEC.md's
   three unsettled pairs (read its section 19, about 22 lines from the
   heading `## 19. Unsettled`), one paragraph each: the rule that
   stands, by his words where a sentence of his settles it, else your
   ruling marked "his to strike". Do not edit SPEC.md.

## What to read (one at a time; with offset and limit; never a whole long file)

- `docs/redesign-v4/SPEC.md` is the current build spec (2,439 lines:
  **never read it whole**). Find a section with a search for its
  heading and read only it: `## 10. CRATE` (50 lines), `## 11. SLEEVE
  and the inside page` (the parts on the cover and the inside page),
  `## 16. The plain routes and the plates` (50 lines), `## 19.
  Unsettled`. It has not been proofread: where a rule looks wrong,
  open the amendment its tag names and say so in your report.
- Read only, never edited: `lib/projects/catalog.ts` (the entry's type
  and ONE entry, to know the fields a project has);
  `components/notes/covers.ts` and `components/feed/scene/covers.ts`
  (how one slug's cover is laid out; search for the slugs, do not read
  the files whole); `components/notes/project-insert.tsx` and
  `insert-emblems.tsx` (the per-slug switch); a search for the count
  of six and for the slug lists in `components/feed/scene/crate.ts`,
  `components/feed/stage/` and `components/notes/`.
- At most four images: frames of the crate and of two covers as built,
  from `docs/redesign-v4/captures/round-13/` (list the folder; open
  the V16 night frames of CRATE and one sleeve view).
- `owner-direction-19.md`: "His words" and "What it orders" only.
- Not needed, do not open: `RESUME.md`, the reviews, `rubric.md`, the
  other amendments whole, `RUN-C-LOG.md`, PROGRESS.md.

## Form

- The form of amendments 10 to 12: a head (what it rules, his words),
  numbered sections, each ending with **Fallback** (a ladder an
  engineer climbs without asking, by a script's numbers) and **Tests**
  (script lines an engineer can write; reviewer questions asked cold),
  then "For his picture sheet", "Order", "SPEC section 19, settled",
  "Not checked", "Assumed".
- Short: every size, place and token an engineer needs, no history,
  no reasons unless the reason is the rule. **Lines wrapped at about
  72 characters** (amendment 12's long lines cost its readers their
  context).
- Nothing here re-opens a thing he closed: the water ("Water is
  perfect."), the cartridge's flow ("a great example"), milliseconds
  ("ignore the ms requirement"). No new package; no new hue.

## How to work (each of these cost a run when forgotten)

- **Write the file in stages:** the head and the section list first,
  then one section per save, so a cut run leaves a usable part; the
  head says which sections are done.
- Never `cd`; any command from the repository root with paths from
  the root; no heredoc; no `$` variable, no `tee`, no `>` into a file.
  You need almost no shell for this task.
- Your one file only. Never touch `rubric.md`, the owner-direction
  files, the other amendments, `SPEC.md`, `RESUME.md`, `CLAUDE.md`,
  `DESIGN.md`, any code, the fact files, `.claude/**`. A permission
  denial stops that step: report its exact text; do not find another
  way.
- You do not score, and you claim neither QA nor his approval.
- Stop at about two thirds of your context with the file saved and
  its head saying what is done.

## Report (40 lines or fewer; no long quotation)

Model; the file's line count and its section list; each ruling in one
line (the default cover, the default inside element, the seventh
record's rule for the crate, the keys, the deal, `/projects`); the
candidates you left for his picture sheet; how you settled U1 to U3;
every place you found the count of six or a slug list in the code;
anything in SPEC that looked wrong against its source; what you did
not read or check.
