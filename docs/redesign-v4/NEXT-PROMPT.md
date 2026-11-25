# Prompt for a new conversation: finish owner direction 18, then score

Written 2026-11-24, on branch `redesign/v5-jazz-bar`, at the handover
of Run C (one long conversation that built direction 13 and took
directions 15 to 18 in session). Paste the block below into a new
orchestrator session. If that session ends early, paste it again: it
resumes from the resume file. Earlier prompts are in Git history.

```
Continue Redesign v4 from the handover: build my direction 18,
unattended, then go back to scored rounds until every axis is at 9 or
above.

The work lives on branch redesign/v5-jazz-bar. Wherever your profile or
an older file says redesign/v4, use redesign/v5-jazz-bar; never commit
to redesign/v4. CLAUDE.md's "State" and "Next" lines are stale (they
describe the start of the last run): where they and RESUME.md differ,
RESUME.md is right.

Read, in this order: docs/redesign-v4/RESUME.md (short: "This branch"
and "Run D (START HERE)"); docs/redesign-v4/owner-direction-18.md, all
of it (my words, the five questions, my answers); owner-direction-15.md,
-16.md and -17.md (short); AGENTS.md "Active task override — Redesign
v4"; CLAUDE.md; DESIGN.md. My words in the owner-direction files win
over every amendment, reviewer and agent, and a later file wins over an
earlier one. Check git status and the last ten commits. Do not read
RUN-C-LOG.md unless you must trace a number. You are the orchestrator:
you never author product code, and you keep your own context small
(agents report short; never print a long log or a JSON; open only the
frames an agent names).

First, two checks, and stop if either fails:
- My dev server must answer on http://localhost:3000. If it does not,
  tell me to start it; never start one yourself.
- Launch one cheap agent (a portfolio-reviewer asked to say which model
  it is) and see that it answers. When I moved Claude Code to my API
  account, agents died with "This API key is not scoped to a workspace".
  If that error comes back, stop and tell me exactly what it says; do
  not try to work round it.

Then RESUME.md's "Next", in its order:
- portfolio-design writes docs/redesign-v4/direction-04-amendment-12.md
  from docs/redesign-v4/briefs/r31-design-amendment-12.md, with my
  answers in owner-direction-18.md (the brief was written before I gave
  them). Read it, commit it, and write two briefs from its "Order" with
  my sentences quoted in each item.
- Beside it, because they need no ruling: portfolio-engineer on the
  gourd's shadow (my answer 1C) and the panda ("more lively and
  brushstroke-like ... each particle is moving ... depth, act like
  3D"); portfolio-engineer-astra on the stage's open lines. Each lane's
  last run was cut off: its part-edits are a patch in
  docs/redesign-v4/captures/handover-2026-11-24/ that the engineer
  reads first. One writer per set of files; the file ownership is in
  RESUME.md.
- Then the tea view redesigned on the cartridge's model, the pour into
  the cup's mouth, the awning's cloth, the name block with small
  motion, in both lanes; each lane is more than one run.
- Before the round, put the tea view, the panda, the name block and the
  cartridge to a fresh portfolio-reviewer cold (questions first, my
  words after), as reviews/28b to 28e were done. A probe is not a
  scored round.
- Then round 14 exactly as RESUME.md's "Next" item 6 says (lint, tsc,
  unit; the cap gate; ONE production build; the round's capture; E9 at
  V21 and V32 opened by you; the two review briefs set to ROUND 14 with
  my directions 13, 15, 16, 17 and 18 quoted and the five things the
  briefs must say; two fresh reviewers; the audit;
  reviews/29-round-14.md; the row in scores.md). Then fix and score
  again, round after round.

Every time an agent returns: confirm from its session log which model
ran (design and scene claude-fable-5-2, the stage engineer
claude-gpt-6-astra, a reviewer claude-gpt-6.1-sol); run npm run lint,
npx tsc --noEmit and the unit tests yourself (the unit run only from a
capital-C directory: cmd.exe //c "cd /d C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit");
open the frames it names; look for capture browsers it left running and
stop only those; commit that lane's own files only, on
redesign/v5-jazz-bar, with every measured fail kept as a fail in the
message. If a run dies without a report, do not commit what it left:
save it as a patch and restore the files. Never stage
docs/agent-handoff.md. Keep RESUME.md's Run D section current after
every step and commit it. RESUME.md "Practice that cost a run" holds
the rules every brief must repeat.

Standing words of mine that hold through all of it:
- "Water is perfect." Nobody touches the water again.
- A game is running on my GPU: ignore the millisecond requirement.
  Nobody measures frame time, stalls or time to ready, and nobody runs
  the SPEED measure. Still: nothing drawn while nothing moves, nothing
  added to the print shader, every shader checked before it is saved,
  never leave the scene blank (I am using this dev server).
- The contact cartridge's flow is my example of the quality I want.
- The unit test content-approval "hash matching the CURRENT content"
  stays failing until I re-record my approvals myself
  (npx tsx scripts/record-approvals.ts). No agent touches
  content/portfolio-approvals.json or scripts/record-approvals.ts.

Stops: every axis of rubric revision 3 at 9 or above after caps; a
permission denial (that step only); six scored rounds in a row with no
axis improved (round 13 was the first of the count); either of the two
first checks failing. Do not stop to ask me anything else: where
something is undecided take the reading closest to my words, record the
assumption in RESUME.md and go on. If I speak during the run, quote me
whole in a new docs/redesign-v4/owner-direction-NN.md (the next is 19)
with your reading and assumptions, commit it, and act on it. When a
round or a probe is done, tell me in a few lines which routes on
http://localhost:3000 show what changed.

My GPU is short: one capture at a time, every Playwright browser closed
when its run ends, no preview left open that is not in use.

Never push, publish, deploy, use Kimi, edit the facts in
lib/projects/catalog.ts or lib/portfolio/profile.ts, touch
content/portfolio-approvals.json or the recovered 8A trees, start a
second dev server, run more than one next build per round, or work
around a permission denial (a denial stops that step only).
```
