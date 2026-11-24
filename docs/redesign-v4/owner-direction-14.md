# Owner direction 14: a clean branch for the jazz bar (2026-11-24)

Not a design direction: a housekeeping order for the repository. His
words are quoted whole; they win over the "Preserved, do not touch"
lists for THIS BRANCH ONLY, as answered below. Nothing is erased: every
file removed here stands untouched on branch `redesign/v4` (tip
5794672 when this branch was cut) and in Git history.

## His words

> Also before I do the next prompt, I want to open a new branch (with
> only the files and images, and everything else that's related to the
> new overall direction of this chinese jazz bar look), the new branch
> should not have any other files so that agents dont have to waste
> extra tokens browsing through previous iterations (the cockpit, and
> the printing concept). remove all other unneeded files. Ask any
> clarifying questions.

## The questions and his answer

His answer, in his words: "1A, 2A, 3A, 4A, 5: remove all, 6A, 7A".

1. **Protected files** (the approvals file, the phase runner, the
   recovered 8A evidence, the historical phase documents). **A:** keep
   `content/portfolio-approvals.json` and `scripts/record-approvals.ts`;
   remove the phase runner, `docs/baselines/`, the phase plans and the
   cockpit handoff from the new branch. (B: keep all. C: remove all.)
2. **Redesign v4 documents.** **A:** keep only the jazz-bar line
   (direction 04 with its amendments, his directions 07 to 13, the
   rubric, the scores, reviews 25 to 27, the r26 briefs, the two
   round-review briefs, the capture scripts) and rewrite RESUME.md down
   to the Run C section. (B: the same with RESUME.md whole. C: keep
   everything.)
3. **Local captures and references (5.4 GB, untracked).** **A:** move
   the older capture folders to an archive folder outside the
   repository, nothing deleted; keep in place what the current briefs
   point at. (B: leave them. C: delete the older ones.)
4. **Unused product code** (`components/print/`, the unmounted earlier
   stage files, the specimen routes `/v4-print`, `/v4-lettering`,
   `/v4-bakeoff`). **A:** an engineer removes it, the cover painter
   moved to where it is used, proved by lint, tsc, unit tests and one
   build. (B: leave all code alone.)
5. **Loose files** (the root screenshots and `debug.log`,
   `.playwright-mcp/`, `frontend-ui/`, `frontend/`, `backend/`,
   `database/`, `screens/`, `3DModels/`, `References/`,
   `HANDOFF-PROMPT.md`, `.agents/`, `.codex/`). **"remove all".**
6. **Branch.** **A:** `redesign/v5-jazz-bar` from the tip of
   `redesign/v4`; all work continues there; `redesign/v4` is left
   untouched as the archive; AGENTS.md, CLAUDE.md and the next prompt
   name the new branch.
7. **DESIGN.md and CLAUDE.md.** **A:** both rewritten on the new branch
   to the present state as part of this cleanup.

## What the orchestrator kept that he did not name, and why

- `docs/content-inventory.md` and `docs/responsive-system.md`: the two
  fact files and `scripts/record-approvals.ts` (which no agent may
  edit) cite them for the content rules and for the approval workflow
  he runs himself (section 9). Everything else in the second file is
  the cockpit's and rules nothing here.
- `docs/agent-handoff.md`, `docs/astra-orchestration.md`,
  `scripts/agent-handoff.mjs`, `.claude/`, `.github/`: session and
  workflow files, not an earlier iteration's design.
- `scores.md` whole (the record of every scored round) and `rubric.md`
  unedited (frozen). Where a kept document names a file that is not on
  this branch (`rubric-2.3.md`, `owner-direction-02.md` and `-06.md`,
  reviews before 25), that file is on `redesign/v4`.
