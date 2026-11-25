# Redesign v4 — owner direction 20 (2026-11-24): spend fewer credits while waiting, and everywhere

Given in Run D's session, late evening, while its orchestrator was
checking two running engineers (scene run 22, third attempt; stage
run 12) every two minutes. Quoted in full, unedited. It outranks every
amendment, every reviewer's finding and every agent's reading.
(Direction 19 was given in his second conversation the same evening;
this is the next number.)

## His words

> Also dont waste credits while waiting on the agents to report back,
> if it is wasting tokens. Regardless, try to find ways to limit credit
> usage as much as possible.

## The reading

- **The two-minute checks were waste.** Each one re-sent this
  session's whole, very large conversation and bought nothing. They
  stop: the orchestrator waits in ONE blocking shell command that
  returns when a run's `.done.txt` appears and prints one line.
- **The largest saving is to end this long session.** His direction 19
  already orders it: every orchestrator step in a new session with an
  empty context, started by `loop/run-loop.ps1`, where the script and
  not a model does the waiting and the fixed checks. So Run D's
  session brings in the two runs that are alive, commits them, writes
  RESUME, and stops; the loop goes on from RESUME's "Next".
- **Less is spent wherever the work does not suffer.** The quality
  bar, the order of "Next" and the stop (every axis at 9 or above
  after caps) are unchanged.

## What changes in practice

- Orchestrator: no polling; reports read once; three frames at most
  opened per return; no test agents; RESUME entries short.
- Briefs: a report of 40 lines or fewer, six images at most, only the
  sections of a document the agent builds from, a stop at two thirds
  of its context.
- A lane is not relaunched to polish what a cold reviewer has not
  faulted.
- The four cold probes before round 14 (the tea view, the panda, the
  name block, the cartridge) go to ONE fresh `portfolio-reviewer` in
  one session, questions first and his words after, as one review
  file in four parts. Round 14 keeps its two fresh reviewers, one
  build and one capture.

## Assumptions taken (he is not asked again)

- Ending Run D's session after the two live runs are in is not one of
  his listed stops; it is taken because direction 19, the later word,
  puts each step in a fresh session, and because this session's size
  is itself the waste he names. **Only he starts the loop** (AGENTS.md).
- No cheaper model is put in any role: design and scene stay on Fable
  5.2, the stage on GPT-6 Astra, reviewers on GPT-6.1 Sol.
- Direction 19's own files (`owner-direction-19.md`, `loop/`,
  `WORKFLOW.md`, the loop's profile) belong to the conversation that
  wrote them; Run D's session neither edits nor stages them.
