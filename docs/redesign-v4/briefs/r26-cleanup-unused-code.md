# Brief: remove the earlier sites' code from this branch (portfolio-engineer)

You are the engineer for Redesign v4 ("Needle Drop"), on branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The
owner authorized this task (AGENTS.md "Active task override — Redesign
v4"; `docs/redesign-v4/owner-direction-14.md`, his answer 4A and 1A).
State in your report which model you are. For this one task you own all
product code; nobody else is writing.

## Goal

His words: "the new branch should not have any other files so that
agents dont have to waste extra tokens browsing through previous
iterations (the cockpit, and the printing concept). remove all other
unneeded files." The site is the record player in a Chongqing tea room
(CLAUDE.md "Flow and URLs"). Remove every source file the site, its
kept tests and its capture harness do not reach, and change nothing a
visitor sees. Deletion, not refactoring: no renaming of what stays, no
tidying of live code.

## What goes

1. `components/print/**`: the earlier site's library. The scene's
   sleeves and other mounted code still use its covers painter: move
   only what is still reached to the nearest place that uses it
   (smallest move; say where), fix the imports, remove the rest.
2. In `components/feed/stage/`: every file no mounted route reaches
   (the earlier stage: `feed-stage`, `spike-stage`, `machine` and
   whatever only they use). `needle-stage.tsx` is the mounted stage.
3. The specimen routes `app/v4-print/**`, `app/v4-lettering/**`,
   `app/v4-bakeoff/**`, and `components/notes/bakeoff/**` if only they
   use it. **`/v4-scene` stays** (the capture and plate harness), with
   its `?ink=` and `?jade=` switches.
4. `scripts/phase-runner/**`, `tests/unit/phase-runner.test.ts`,
   `tests/unit/phase6-manifest.test.ts`, and the `phase:*` lines of
   `package.json`'s scripts (those lines only; no dependency change,
   no `npm install`, `package-lock.json` untouched).
5. Anything else under `components/`, `lib/`, `app/`, `tests/unit/`,
   `public/` and `e2e/` that nothing reaches: CSS of removed
   components, helpers only removed files used, a test whose only
   subject is removed. If a file is not plainly dead, leave it and
   list it.

How to decide "reached": from `app/**` (pages, layout, routes, error,
not-found, robots, sitemap) less the three specimen routes; from the
kept unit tests; and by URL and DOM hook from the capture scripts
(`docs/redesign-v4/capture-v4.cjs`, `capture-v4/**`,
`spikes/capture-d03c-stage.cjs`, `spikes/capture-d03c-chrome.cjs`,
`spikes/make-plate.cjs`), which you do not edit. Work from the import
graph, not from names.

## What you never touch

`lib/projects/catalog.ts`, `lib/portfolio/profile.ts`,
`content/portfolio-approvals.json`, `scripts/record-approvals.ts`,
`scripts/agent-handoff.mjs`, `docs/**`, `AGENTS.md`, `CLAUDE.md`,
`DESIGN.md`, `README.md`, `.claude/**`, `.github/**`,
`package-lock.json`, the dependencies in `package.json`, and
`public/v4/plate-*.png`. Do not weaken a kept test: if a kept test
fails only because it names a document or file that is gone, leave it
failing and report its name and lines.

## How

- Remove with `git rm -q` (for this task you may stage deletions; do
  not commit). If a removal is refused, stop that step, write the list
  of what you would have removed into
  `docs/redesign-v4/captures/r26-cleanup/NOT-REMOVED.txt`, and report:
  no other way round.
- Before removing anything: one frame each of `/` (MAIN), `/?view=crate`
  and `/?record=song-of-maka` at 1920×1080 by night, reduced motion,
  into `docs/redesign-v4/captures/r26-cleanup/before/`. After: the same
  into `after/`, and the pixel difference in one line each (the moved
  covers painter must print the same sleeves; MAIN's own repeat noise
  is up to 8 px at 1/255).
- After: on the dev server, `/`, `/?view=crate`, `/?record=<slug>`,
  `/?about=1`, `/?ask=1`, `/projects`, `/projects/<slug>`, `/about`,
  `/summary` and `/v4-scene` load with no page error and reach ready;
  the three specimen routes answer 404; the road check on `/` you ran
  in scene run 8 still passes.
- `npm run lint` and `npx tsc --noEmit` clean; the unit run from a
  capital-`C:` directory (`cmd.exe //c "cd /d
  C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit" 2>&1 |
  tail -12`; 237 passed before, including the tests you remove: report
  the new count and what each removed test file counted).
- The owner is using this dev server on `http://localhost:3000`
  (`localhost`; never start another; never `next build`: the
  orchestrator runs one). One capture at a time; close every Playwright
  browser in a `finally`; none of yours alive when you report; touch no
  process that is not yours. Do not commit or push. A permission denial
  stops that step. You do not score. Keep your context small: one line
  per check, no long logs. If you pass two thirds of your context, stop
  where lint and tsc are clean and report.

## Report (short)

Model; the count removed per folder and the full list in
`docs/redesign-v4/captures/r26-cleanup/REMOVED.txt`; what moved where;
every edit to a file that stays; what you left because it was not
plainly dead; lint, tsc, the unit count; the pixel differences; the
routes; any kept test now failing, by name; what you did not check.
