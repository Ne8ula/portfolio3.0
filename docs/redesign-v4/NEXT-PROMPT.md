# Prompt for the automated run

Paste the block below into a new orchestrator session. If a session ends
before the finish line, paste the same block again: it resumes from the
resume file.

```
Continue Redesign v4, unattended, to the finish line.

Read docs/redesign-v4/RESUME.md (the "Automated run" section first, then
the rest), docs/redesign-v4/owner-direction-final.md, AGENTS.md "Active
task override — Redesign v4" and docs/redesign-v4/rubric.md. My direction
is final and is in owner-direction-final.md; the rubric is frozen.

Carry out the Automated run from its first step not marked DONE, and keep
going through every later step in the same session. Run R1 and R2 in
parallel. Do not stop to show me anything and do not ask me questions:
where something is undecided, take the reading closest to
owner-direction-final.md, write the assumption into RESUME.md and go on.

Stop only when one of these is true:
1. A fresh portfolio-reviewer, confirmed from its session log as
   claude-gpt-6.1-sol, has scored every rubric axis at 9 or above after
   caps on a full capture set, and you have audited that round's caps
   against the captures.
2. Six scored rounds in a row have improved no axis. Report why.
3. A permission is denied. Stop that step only, never work around it, and
   carry on with whatever does not depend on it.

Every time an agent returns: confirm from its session log which model ran,
look at its actual frames yourself, commit only its paths, and mark the
step in RESUME.md with the commit before launching the next agent. Build
once per round yourself; engineers never run the build. Keep every measured
fail recorded as a fail. Tell me the token cost of each round in your
closing report, not before launching.

If the Fable usage limit kills or blocks an agent, move engineering to
portfolio-engineer-astra and carry on; design work waits for Fable. When
rounds stop improving, audit the scores against the captures, change the
approach and continue.

Never push, publish or deploy, never use Kimi, never touch
content/portfolio-approvals.json or the recovered 8A trees.

When you stop, end with a Handoff: scope, changed files, checks and
results, the scores per axis with the review file, unresolved decisions,
what is waiting on me, and the next role.
```
