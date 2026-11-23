# Prompt for the first cut: the two engineers, then the checkpoint

Written 2026-11-23, when the design spec (`direction-04.md`) came back.
The owner asked for this prompt to start the two engineers in a new
conversation. Paste the block below into a new orchestrator session. If
the session ends early, paste it again: it resumes from the resume file.
Earlier prompts are in Git history.

```
Continue Redesign v4: build the first cut of direction 04 with the two
engineers, then stop at the checkpoint for me.

Read, in this order: docs/redesign-v4/RESUME.md (the section "Run B:
direction 07, rubric 3" first; everything under "History" is the earlier
run), docs/redesign-v4/owner-direction-07.md (my words; they win over
every other document), docs/redesign-v4/direction-04.md (the spec for
the first cut; its section 10 is the checkpoint set), AGENTS.md "Active
task override — Redesign v4", CLAUDE.md. Check git status and the last
ten commits. You are the orchestrator; you never author product code.

Step B2, the first cut. Launch both engineers in one message, in the
background, each told to read its brief file first and follow it:
- portfolio-engineer (Fable 5.2) on
  docs/redesign-v4/briefs/r15-scene-first-cut.md. It owns
  components/feed/scene/**, components/feed/contract.ts,
  public/v4/plate-*.png and the two scene spike scripts.
- portfolio-engineer-astra (GPT-6 Astra) on
  docs/redesign-v4/briefs/r15-stage-first-cut.md. It owns
  components/feed/stage/**, components/notes/**, app/**, tests/unit/**,
  capture-v4.cjs, capture-v4/** and the chrome spike script.
The scene brief is more than one turn of work: when that engineer
returns part-way, commit what compiles and relaunch it on the same
brief, telling it to continue from
docs/redesign-v4/captures/b2-scene/PROGRESS.md, until its items are
done. If Fable is out of usage, give the scene brief to
portfolio-engineer-astra instead (one writer per set of files at a
time). When the scene is in, relaunch the stage engineer once more for
whatever waited on the scene and for the checkpoint stills.

Every time an agent returns: confirm from its session log which model
ran (grep the "model" fields of
~/.claude/projects/c--Users-alexx-Documents-portfolio3-0/<session>/subagents/agent-<id>.jsonl);
run npm run lint, npx tsc --noEmit and npm run test:unit yourself; open
the frames it names; commit its own files only, on redesign/v4, with
every measured fail kept as a fail in the message. Never stage
docs/agent-handoff.md. Keep RESUME.md current after every step.

Step B3, the checkpoint: STOP HERE. When the twelve stills of
direction-04 section 10 exist in
docs/redesign-v4/captures/b3-checkpoint/ (with sheet.html), open them
yourself, run the production build once
(NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me npm run build), and show
me: the link to sheet.html, the live routes on http://localhost:3000,
what was built and what was left out, every kept fail, and the five
questions of direction-04 section 10. Launch nothing further and score
nothing until I answer. I said: "Do a checkpoint before I finalize, and
then I will do fully unattended again."

After I answer the checkpoint, record my words in
docs/redesign-v4/owner-direction-08.md and carry on with Run B's step
B4 as RESUME.md describes it (unattended, to every axis of rubric
revision 3 at 9 or above, scored by fresh portfolio-reviewer agents
confirmed as claude-gpt-6.1-sol).

Never push, publish, deploy, use Kimi, edit the facts in
lib/projects/catalog.ts or lib/portfolio/profile.ts, touch
content/portfolio-approvals.json or the recovered 8A trees, start a
second dev server, or work around a permission denial (a denial stops
that step only).
```
