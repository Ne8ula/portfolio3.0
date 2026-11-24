# Prompt for a new conversation: build owner direction 13, then score

Written 2026-11-24, on branch `redesign/v5-jazz-bar`. The owner asked
for this prompt because the conversation that took his direction 13 had
grown too large. Paste the
block below into a new orchestrator session. If that session ends early,
paste it again: it resumes from the resume file. Earlier prompts are in
Git history.

```
Continue Redesign v4: build my direction 13, unattended, then go back to
scored rounds until every axis is at 9 or above.

The work now lives on branch redesign/v5-jazz-bar: I had it cut from
redesign/v4 and cleaned of earlier iterations
(docs/redesign-v4/owner-direction-14.md). Wherever your profile or an
older file says redesign/v4, use redesign/v5-jazz-bar; never commit to
redesign/v4. Do not go looking for the cockpit or the print concept:
they are off this branch on purpose.

Read, in this order: docs/redesign-v4/RESUME.md (short: "This branch"
and "Run C: direction 13 (START HERE)"); docs/redesign-v4/owner-direction-13.md, all of it
(my ten points, the twelve questions and my answers, the seven pictures
in docs/redesign-v4/refs/owner/d13-*; my words win over every amendment,
reviewer and agent); AGENTS.md "Active task override — Redesign v4";
CLAUDE.md; DESIGN.md. Check git status and the last ten commits. You are the
orchestrator: you never author product code, and you keep your own
context small (agents report short; never print a long log or a JSON;
open only the frames an agent names).

Step C0. My dev server must be running on http://localhost:3000 before
anything else (it was down when the branch was cleaned, so the removal
of the old code has lint, unit tests and a build behind it but no
frame). If nothing answers there, stop and tell me to start it; never
start one yourself. With it up, do RESUME.md's step C0 (tsc, the cap
gate, five routes opened by you), then go on.

Step C1. Launch three agents in one message, in the background, each
told to read its brief file first and follow it. The briefs are written
and committed; files are disjoint:
- portfolio-design on docs/redesign-v4/briefs/r26-design-amendment-09.md
  (writes docs/redesign-v4/direction-04-amendment-09.md only).
- portfolio-engineer-astra on
  docs/redesign-v4/briefs/r26-stage-about-text-and-speed-astra.md (the
  stage, pages, unit tests and capture scripts; and, by my explicit
  word, exactly draft B typed into PROFILE.about in
  lib/portfolio/profile.ts, that one field and nothing else in either
  fact file).
- portfolio-engineer on
  docs/redesign-v4/briefs/r26-scene-speed-and-plain-points.md
  (components/feed/scene/**, components/feed/contract.ts, the plates,
  the two scene spike scripts).

Every time an agent returns: confirm from its session log which model
ran (grep the "model" fields of
~/.claude/projects/c--Users-alexx-Documents-portfolio3-0/<session>/subagents/agent-<id>.jsonl;
design and scene must be claude-fable-5-2, the stage engineer
claude-gpt-6-astra, a reviewer claude-gpt-6.1-sol); run npm run lint,
npx tsc --noEmit and the unit tests yourself (the unit run only from a
capital-C directory: cmd.exe //c "cd /d C:\Users\alexx\Documents\portfolio3.0 && npm run test:unit");
open the frames it names; look for capture browsers it left running and
stop only those; commit that lane's own files only, on redesign/v5-jazz-bar,
with every measured fail kept as a fail in the message. Never stage
docs/agent-handoff.md. Keep RESUME.md's Run C section current after
every step and commit it.

After draft B is typed, the approvals no longer match that text: the
tests that say so stay failing, are named in the commit, and you tell me
the one command I run to re-record them. No agent touches
content/portfolio-approvals.json or scripts/record-approvals.ts.

Step C2. When amendment 09 is in: read it, commit it, and write two
briefs from its "Order" (docs/redesign-v4/briefs/r27-scene-*.md and
r27-stage-*-astra.md), my sentences quoted in each item, the same file
ownership as above, the same rules as the r26 briefs. Launch both
engineers. Each lane is more than one run: when an engineer returns
part-way, commit what compiles and relaunch it on the same brief from
its PROGRESS.md until its items are done. If Fable is out of usage, give
the scene brief to portfolio-engineer-astra (one writer per set of files
at a time); design work waits for Fable. Two things every scene brief
must say: the print shader is near the compiler's link limit (check each
shader change compiles before saving; never leave the scene blank,
I am using this dev server), and the speed budget is part of the task
(a frame within 16.7 ms at 1920×1080 in every view, ready within 3 s on
a first visit, nothing rendered while nothing moves). Run the speed
measure (node docs/redesign-v4/capture-v4.cjs speed --only=SPEED) before
and after each scene run and keep the numbers in RESUME.md.

Step C3. The jade bake-off, as RESUME.md's Run C section describes it
(amendment 08 section 1; the ?jade=0|a|b|c switch on /v4-scene; one
fresh portfolio-reviewer reading the four columns cold under shuffled
letters beside refs/owner/d09-2; reviews/28-probe-jade.md; the winner
becomes the build). A probe is not a scored round. It may run beside
step C2 if the scene lane is free.

Step C4. When my ten points are built in both lanes, with nothing else
running: lint, tsc, unit; the cap gate (node
docs/redesign-v4/capture-v4.cjs gate --only=GATE); ONE production build
(NEXT_PUBLIC_SITE_URL=https://www.alexxiong.me npm run build); then
node docs/redesign-v4/capture-v4.cjs round-14 --allow-absent. Open E9 at
V21 and V32 yourself before releasing the round. Set
briefs/round-review-stills.md and briefs/round-review-road.md to ROUND
14 and add the quoted "His words" and "His answer, in his words" of
owner-direction-13.md to the owner's sources they already carry (08 to
12). Launch two fresh portfolio-reviewer agents; audit every cap and
every 9 or 10 against the frames; write reviews/29-round-14.md and the
row in scores.md. Then fix and score again, round after round.

Stops: every axis of rubric revision 3 at 9 or above after caps; a
permission denial (that step only); six scored rounds in a row with no
axis improved (round 13 was the first of the count). Do not stop to ask
me anything else: where something is undecided take the reading closest
to my words, record the assumption in RESUME.md and go on. When a
round is scored, tell me in a few lines which routes on
http://localhost:3000 show what changed, so I can look while you carry
on.

My GPU is short: one capture at a time, every Playwright browser closed
when its run ends, no preview left open that is not in use.

Never push, publish, deploy, use Kimi, edit the facts in
lib/projects/catalog.ts or lib/portfolio/profile.ts (the one exception
is draft B in PROFILE.about, above), touch
content/portfolio-approvals.json or the recovered 8A trees, start a
second dev server, run more than one next build per round, or work
around a permission denial (a denial stops that step only).
```
