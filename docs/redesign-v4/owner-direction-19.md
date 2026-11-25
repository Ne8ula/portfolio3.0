# Redesign v4 — owner direction 19 (2026-11-24): the unattended loop in fresh contexts; the shorter tracks; a seventh project by its catalogue entry

Given in a second conversation on 2026-11-24, late evening, while Run D's
session had scene run 22 (third attempt) and the stage run for direction
18 alive in the tree. Quoted in full, unedited. It outranks every
amendment, every reviewer's finding and every agent's reading.

## His words

First, a question:

> Can we figure out more efficient ways to increase creative output and
> shorten the amount of implementation steps needed for further fixes,
> as well as adding projects, changing content, etc.

The orchestrator answered with four findings (below, "What was put to
him"). Then:

> I want all of the fixes implemented. I also want to update the
> workflow so that the consistent rerun without me interfering, the
> handsoff rubric review and reiteration, I want everytime a new run to
> be launched, as a separate conversation context window (automated,
> dont just give me a prompt and ask me to paste it in, do so
> automatically), so that the tokens are not being wasted on this.

Before these he had asked twice whether n8n would improve the workflow.
The answer given was no (its agents have no repository, lanes, shell or
captures; it would be a second controller) and he did not order it.
n8n is not adopted.

## What was put to him ("the fixes" he orders)

1. **Changing content** is one edit in a fact file, since every word on
   screen is read from the two fact files; what remains is his approval
   and a check that the longer or shorter text still fits. Proposed: one
   fixed short checklist, no design run and no scored round.
2. **Adding a project** is expensive: a hand-written cover layout per
   slug in `components/notes/covers.ts` (and more in
   `components/feed/scene/covers.ts`), a per-slug switch and slug lists
   in `components/notes/project-insert.tsx`, a crate sized for six with
   keys 1 to 6 and a deal that expects six boxes, tests and capture
   scripts that name the six slugs. Proposed: a default cover layout and
   a default inside element, so that a new project works from its
   catalogue entry and one image, with its own art added later; and one
   ruling on what a seventh record does to a six-record crate.
3. **Further fixes** take too many steps when they are small. Proposed:
   a short track (his sentence, a one-page brief, one engineer, a cold
   read of the affected frames) with amendments kept for new objects and
   views; and one current build spec folded from `direction-04.md` and
   its amendments.
4. **Creative output** is limited by choosing, not by volume. Proposed:
   bake-offs behind a switch, as `?jade=a|b|c` was done; and lettered
   picture sheets he answers with a letter.

## The reading

- **"All of the fixes implemented":** all four, including the second,
  which the orchestrator had advised leaving until a seventh project
  exists. He heard that and said all.
- **"The consistent rerun without me interfering, the handsoff rubric
  review and reiteration":** the fix, capture, fresh review, audit, fix
  cycle of AGENTS.md's override runs with no question put to him and no
  message waited for. It stops only where `WORKFLOW.md` "Stops" says.
- **"Everytime a new run to be launched, as a separate conversation
  context window (automated ...)":** every orchestrator step is its own
  new Claude Code session with an empty context, started by a script
  and never by a pasted prompt. `NEXT-PROMPT.md` is retired.
- **"So that the tokens are not being wasted":** no model session waits,
  polls or re-runs fixed commands. The script waits for the runs, checks
  the dev server and runs lint, `tsc` and the unit tests.

## What was built for it in that conversation (documents and scripts; no product code)

- `docs/redesign-v4/loop/run-loop.ps1`: the loop. Before each session it
  waits until no run is alive (its own, and Run D's in
  `captures/run-d/`), checks the dev server, writes
  `captures/loop/checks.txt`, then starts one
  `portfolio-orchestrator-loop` session. It stops on a `STOP` file, a
  failed session, a session that commits nothing and launches nothing, a
  dev server that is down, a run alive for six hours, and at 40
  sessions; each session is capped at 20 US dollars.
- `docs/redesign-v4/loop/launch-agent.ps1`: one detached run per call in
  a lane (`design`, `scene`, `stage`, `review`) or a job (`gate`,
  `build`, `round`). The lanes' tool and path lists are Run D's
  `launch.ps1` lists unchanged. It refuses a second writer in a lane and
  a job beside an engineer, and writes each run's models from its
  session log with `OK` or `MISMATCH`.
- `.claude/agents/portfolio-orchestrator-loop.md`: the loop's
  orchestrator. Unlike the stored orchestrator it has Write and Edit,
  granted by the script on `docs/redesign-v4/**`, `CLAUDE.md` and
  `DESIGN.md` only, and no Agent tool; the rubric, his direction files
  and the loop's scripts are denied to it.
- `docs/redesign-v4/WORKFLOW.md`: what one step is, and the tracks.

## What it orders (the loop takes these in this order; direction 18 and the scored rounds keep the first claim on each lane)

1. **In force at once, no build:** the short track, the content-change
   track, bake-offs and the picture sheet, as `WORKFLOW.md` states them.
2. **One current build spec** (design, a document only):
   `docs/redesign-v4/SPEC.md`, folded from `direction-04.md` and
   amendments 01 and 03 to 12 with a later one winning and his
   directions 07 to 19 above them all; each rule keeps the number of the
   amendment it comes from. The old files stay as history. Briefs cite
   SPEC.md from then on. When the design lane is next idle.
3. **A project from its catalogue entry** (full track):
   - design, amendment 13: the default cover layout (from the fields the
     catalogue already has and one image, or none), the default inside
     element, and the seventh record's rule for the crate, the keys and
     the deal. Where a choice is his, the amendment builds the design
     lead's first choice and a picture sheet is written for him.
   - stage and scene: the painters and the inside page take the default
     for any slug without its own case; no count of six outside the
     catalogue's own length; the six existing projects unchanged to the
     pixel.
   - proof: a seventh entry as a fixture in `tests/unit` only. No fact
     file is edited and no project is invented on the site.

## Assumptions in force (taken unattended; his to overturn)

- A new stored profile and a script that grants it file edits were made
  to carry out his order of an automatic launch. Nothing in
  `.claude/settings*.json` was changed, no bypass flag is used, and the
  stored orchestrator profile is unchanged.
- The loop was NOT started in the conversation that built it, because
  Run D's session was alive with two engineers writing; two controllers
  in one tree would commit over each other. It starts when he says that
  session is finished or stopped.
- The session limit (40) and the cap per session (20 US dollars) are the
  orchestrator's numbers. Engineer, design and reviewer runs have no
  cap, as in Run D: a run cut off mid-edit can leave his dev server
  broken.
- Item 3 cannot be seen on the site until a real seventh project exists;
  it is proven by the fixture and by the six unchanged.
- Each loop session begins by loading its whole base context (0.39 US
  dollars for a session that did nothing, measured once).
