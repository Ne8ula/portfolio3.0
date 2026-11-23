You are the pages engineer for Redesign v4 ("Needle Drop") on branch redesign/v4 in c:\Users\alexx\Documents\portfolio3.0. The owner authorized this task (AGENTS.md "Active task override — Redesign v4"). State in your final report which model you are.

## Where things stand
Round 4 scored raw 8, 8, 9, 9, 9, 7, 10 (`docs/redesign-v4/reviews/16-round-4.md`). The design rulings that answer it are `docs/redesign-v4/direction-03-amendment-06.md`. You build its DOM-page half. Another engineer is working in `components/feed/**`, the capture scripts and `public/v4/` at the same time and will run a full capture of every route while you work: keep every save compiling and every route rendering.

The owner has just added `chineseName: '熊浩辰'` to `lib/portfolio/profile.ts` and re-recorded his approvals (`content/portfolio-approvals.json`). Both are his, uncommitted in the working tree: never edit, revert, stage or reformat either file.

## Read first (these only)
- `docs/redesign-v4/direction-03-amendment-06.md` §5 and §6 (and §3's table, for context only; you do not build §3 this turn).
- `docs/redesign-v4/reviews/16-round-4.md`: "5 Projects" and "6 Aesthetics".
- `DESIGN.md` §6, §7, §13.
- `lib/projects/catalog.ts` and `lib/portfolio/profile.ts`, read only.
- In code: `components/notes/project-sheet.tsx`, `player.tsx`, `chrome.tsx`, `summary-sheet.tsx`, `pages.css`; `app/about/page.tsx`, `app/projects/page.tsx`; `components/notes/README` or index if present.
- Frames: `docs/redesign-v4/captures/round-4/E6-songofmaka-scrolled-V16-dark.png`, `E6-tencentgames-scrolled-V16-dark.png`, `E9-summary-first-V16-dark.png`.

## Files you own
`components/notes/**`, `app/**` except `app/page.tsx`, `tests/unit/**`, `docs/redesign-v4/spikes/capture-d03e-pages.cjs` (add a mode `--r6`; leave earlier modes alone). Nothing else. Never `components/feed/**`, `docs/redesign-v4/capture-v4/**`, `public/v4/**`, the two fact files, the approvals file, `docs/agent-handoff.md`, `DESIGN.md`, `CLAUDE.md`. If a file you own shows an uncommitted change you did not make, stop and report it.

## Items, in this order; finish one before starting the next
**0. The new field.** `npx tsc --noEmit` fails at `tests/unit/profile.test.ts:11` and `tests/unit/serializers.test.ts:63` because `chineseName` is now required on `PublicProfile`; fix the fixtures (the type stays as the owner wrote it). Then every hardcoded 熊浩辰 in the files you own (`components/notes/chrome.tsx`, `summary-sheet.tsx`, `app/about/page.tsx`; the bake-off specimen may stay) reads `PROFILE.chineseName` and carries `data-fact="profile.chineseName"` the way `profile.name` is carried. Do not add the field to `/portfolio.json`, metadata or the serializers.
**1. Amendment 06 §6: Silk is deleted** at every size in the files you own. 熊浩辰 is flat `letter`, whole, nothing over or behind it. Test as §6 writes it, on `/summary` (renderer failure forced, as E9) and `/about`, both themes.
**2. Amendment 06 §5: one element per record.** Build the six as its table rules, from whole catalogue strings only. Before building each, check that the catalogue holds the fields the table names for that record (`outcomes`, `constraints`, `team`, `contributions` and the indices); where one is missing, do not invent or substitute: build the others and report it. Each element carries `data-own`; Song of Maka's is the gatefold as round 4 has it; on the other five pages the gatefold no longer heads Outcomes and outcomes are plain rows unless the table says otherwise. Facts upright, no curved or turned text (amendment 04 §2). Tests as §5 writes them, six pages, both themes, plus: every `[data-fact]` text still equals its catalogue string; one `h1` per page; the first screen of each page unchanged (title, what it is, role, date, link, neighbours).
**3. `/projects` has no `h1`.** Give it one, in the grammar (the `RECORDS` head is the level-1 line).
**4. If there is room: `app/globals.css` still imports the old print CSS.** Remove the import only if no route of the new site changes by a pixel at 1920 (compare `/`, `/summary`, `/projects`, one project page before and after); `/v4-print` may change. Otherwise leave it and say so.

## Evidence
`node docs/redesign-v4/spikes/capture-d03e-pages.cjs --r6` writes frames and `checks.json` into `docs/redesign-v4/captures/r6-pages/`: for each of the six project pages the frame holding its `[data-own]` element, both themes; `/summary` and `/about` first screens, both themes; `/projects`. The dev server runs on `http://localhost:3000` (`localhost`, never 127.0.0.1; never start another; never `next build`). Playwright: `channel: 'chromium', headless: true`, `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`. Open the six element frames (dark) and the summary's name at 200% before reporting. Write a three-line note to `docs/redesign-v4/captures/r6-pages/PROGRESS.md` after each item.

## Rules
`npm run lint`, `npx tsc --noEmit` and `npm run test:unit` (from a capital `C:` path) must pass; a failure inside `components/feed/**` is the other engineer's, report it and go on. Do not delete files. Do not commit or push. If a permission is denied, stop that step and report it; do not work around it. No new palette token, no new control form, no blur, opacity or gradient.

## Final report (short)
Model; files changed; each item done, partly done or not started, with its numbers; every fail kept as a fail; what you saw in the frames you opened; what you did not check.
