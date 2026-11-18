# Redesign v4 — kickoff brief

For the orchestrator starting a new session. The owner (Alex) set this task
on 2026-11-18 and expects it to run without check-ins until it is finished.
The rules for it are in AGENTS.md, "Active task override — Redesign v4";
this brief is the context that section does not carry.

## What the owner asked for

A complete redesign of the portfolio so that it is as striking as the five
reference sites below: the flow, the visual system, the 3D scene, the
loading screen, the door-opening scene, headers, layouts and the document
pages. The traditional UI should become more creative and less expected.
Anything may be changed or removed, AX-01 included, and the result must not
look like the current scene. Only two things are fixed: the vinyl
interaction (crate → record → deck) stays, and jade stays in the palette.

Three specific requests sit inside that:

- **Lamp.** Both the lamp object and its light. The owner called the pool on
  the desk "way too bright"; it last measured about 8:1 against the rest of
  the desk. Redesign the object so it belongs to the new system and light
  the desk without a hot spot.
- **Desk.** Freestanding and fully modelled, because the scene widens on
  ultrawide screens. It must hold at 21:9 and 32:9 with nothing cut off or
  unfinished. The owner's reference is jonatanrobin.com.
- **Recruiter version.** The view shown when the renderer fails becomes a
  condensed version for recruiters, designed in the same new system rather
  than left as a plain document.

The owner's finish line, in his words: at least 9/10 "on all fronts, in
terms of impact, UI flow, the UI uniqueness, the website flow/interaction
uniqueness, how the projects are presented, the overall aesthetics, visual
consistency". Those seven are the rubric axes. He expects about a day of
work and does not want a report before every axis is at 9.

## Where things stand

Branch `redesign/v4`. Only instruction files have changed; no product code
yet. The gates, contracts and old tests are still in the tree and still
wired into `.github/workflows/ci.yml`.

Verified in the setup session:

- The gateway at `127.0.0.1:18764` lists `claude-gpt-6.1-sol[1m]` and
  `claude-gpt-6-astra[1m]`.
- The repo's Playwright renders on the real GPU (RTX 5080, Direct3D 11) when
  launched as `chromium.launch({ channel: 'chromium', headless: true, args:
  ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })`.
  `docs/redesign-v4/refs/capture-refs.cjs` is a working example.
- All five reference sites were captured into `docs/redesign-v4/refs/`
  (local only, not tracked by Git), including the Jonatan Robin desk at
  3440×1440 and 3840×1080.

Not verified, so check these before relying on them:

- **Which model each agent really runs on.** The owner's global settings
  used to force every subagent to Sonnet; he has removed that line. Confirm
  `CLAUDE_CODE_SUBAGENT_MODEL` is unset in the new session, then confirm
  the models from the gateway's route records, not from what an agent says
  about itself.
- **Whether the Sol reviewer can see images.** Give it one reference capture
  and ask for a detail the file name does not give away (the text on the
  yellow sign in `hirotos-b.jpg`, for example). If it cannot see images,
  its scores are worthless; stop and tell the owner rather than letting a
  Claude agent score in its place unannounced.

## What the references have in common

- **jonatanrobin.com** — a complete desk with drawers and a chair on a round
  floor disc in a flat colour field; at 32:9 it just sits in more empty
  field. Two tones plus grain. The lamp throws a soft visible cone. Clicking
  the computer opens a retro desktop that holds the work.
- **matthisgarnier.com** — the whole site is a desktop operating system; the
  name is ASCII art and projects are app icons.
- **hirotos.com** — one hero object (a signpost) on white with large type;
  the signs are the navigation.
- **contra.com/project-rate-hiring-calculator** — one glossy hero device on
  dark, a large serif headline, scroll to explore.
- **Collect UI curation** — the owner's link opens one item, a flow-field
  poster with monospace labels; the rest of the curation was not captured.

Each is one self-contained object in an empty field, with a very small
palette, where the object is the navigation. None is a furnished room. That
is an observation for the design agent, not a decision already made.

## Order of work

1. Run the two checks above.
2. Have an engineer capture the current site as the baseline: every view,
   both themes, at 16:9, 21:9 and 32:9.
3. Have `portfolio-design` write the rubric for the seven axes, with what a
   9 looks like on each relative to the references, and commit it before
   anything is built. It does not change afterwards.
4. Have a fresh `portfolio-reviewer` score the baseline. This calibrates the
   scale and shows whether the reviewer is discriminating at all.
5. Have `portfolio-design` write the new direction: concept, flow from first
   paint to a project, the new `DESIGN.md`, the desk and lamp, the recruiter
   version. Have a fresh reviewer attack the concept against the references
   before any of it is built; a weak concept polished for a day is the most
   expensive way to fail.
6. Build with parallel engineers on separate files. A workable split is the
   3D scene (one owner for `globe-canvas.tsx`), the entry sequence, and the
   document pages with the recruiter version. Deleting obsolete tests and
   contracts and trimming CI to lint and build is its own assignment.
7. Each round: capture, fresh reviewer, fixes, checkpoint commit. Keep the
   scores per round in `docs/redesign-v4/scores.md`.
8. Finish only when every axis is 9 or above, `npm run lint` and
   `npm run build` pass, and `CLAUDE.md` describes the new site. Do not
   push or deploy; the owner ships it.

## Where this is likely to go wrong

- **Inflated or imagined scores.** A reviewer can score from an engineer's
  description, or drift upward as rounds pass. Require every score to cite
  the capture and region it rests on, and open a sample of those captures
  yourself each round. When the lowest score stops rising, the owner wants a
  re-evaluation, not a stop: audit the scores against the captures, change
  the approach, and continue.
- **The vinyl interaction breaking quietly.** It is the one feature that
  must survive, and a scene rebuild touches all of it. Drive it in the
  browser every round: pick a record, play it, open the project.
- **Ultrawide.** Capture 3440×1440 and 3840×1080 every round; an unfinished
  desk edge or an empty void there fails the owner's explicit requirement.
- **Project facts.** Once the contract checks are deleted, nothing guards
  the approved text in `lib/projects/catalog.ts` and
  `lib/portfolio/profile.ts`. Presentation may change; those words may not.
- **Writers colliding.** Several engineers share one working tree and one
  dev server on port 3000. Give each a file list, and commit yourself so no
  engineer stages another's work.
- **The session stopping.** A day of agents can hit usage limits or a closed
  window. Checkpoint commits and the scores file are what let a later
  session pick up where this one stopped.
