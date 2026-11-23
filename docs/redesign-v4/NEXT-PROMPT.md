# Prompt for the run under direction 07 and rubric revision 3

Written 2026-11-23 after the owner's answers (`owner-direction-07.md`).
Paste the block below into a new orchestrator session. If a session ends
before the finish line, paste the same block again: it resumes from the
resume file. The earlier prompt (rubric 2.3, the automated run of
2026-11-21) is in Git history.

```
Continue Redesign v4 under my direction 07 and rubric revision 3.

Read, in this order: docs/redesign-v4/RESUME.md (the section "Run B:
direction 07, rubric 3" first; everything under it is history),
docs/redesign-v4/owner-direction-07.md and owner-direction-06.md (my
words; they win over every amendment), docs/redesign-v4/rubric.md
(revision 3), AGENTS.md "Active task override — Redesign v4", CLAUDE.md.

Carry out Run B from its first step not marked DONE.

Until the checkpoint is marked DONE in RESUME.md: build the first cut,
then STOP and show me the checkpoint set (the stills and the live
routes), with at most five questions. Change nothing further until I
answer. I said: "Do a checkpoint before I finalize, and then I will do
fully unattended again."

After I have answered the checkpoint: run fully unattended. Do not stop
to show me anything and do not ask me questions: where something is
undecided, take the reading closest to owner-direction-07.md, write the
assumption into RESUME.md and go on. Stop only when one of these is true:
1. A fresh portfolio-reviewer, confirmed from its session log as
   claude-gpt-6.1-sol, has scored every axis of rubric revision 3 at 9 or
   above after caps on a full capture set, and you have audited that
   round's caps and every 9 and 10 against the captures.
2. Six scored rounds in a row have improved no axis. Report why.
3. A permission is denied. Stop that step only, never work around it, and
   carry on with whatever does not depend on it.

Every time an agent returns: confirm from its session log which model
ran; run lint, tsc and the unit tests yourself; open the frames it
names; commit its own files only, with every measured fail kept as a
fail in the message. You never author product code. Engineers:
portfolio-engineer (Fable 5.2) and portfolio-engineer-astra (GPT-6
Astra) with disjoint files; when Fable is out of usage Astra may take
its brief. Design rulings: portfolio-design, one document per ruling.
Scoring: two fresh portfolio-reviewer agents per round, split by axis,
on the round briefs. A look is settled by building candidates side by
side and reading them cold (reviews 21 to 23 show how), not by ruling
one treatment at a time and waiting for a full round.

Never push, publish, deploy, use Kimi, edit the facts in
lib/projects/catalog.ts or lib/portfolio/profile.ts, touch
content/portfolio-approvals.json or the recovered 8A trees, or work
around a permission denial. Keep RESUME.md current after every step.
```
