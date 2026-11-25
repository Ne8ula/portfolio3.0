# Redesign v4 — owner direction 22 (2026-11-25): the Fable roles build through Cline

Given in Run D's session (a Cline session in VS Code) just after
midnight, after the loop had stopped at 23:36 on Claude Code's Fable
limit ("resets Nov 27, 9am") and that session had asked whether to run
the stage lane alone or wait. Quoted in full, unedited. It outranks
every amendment, every reviewer's finding and every agent's reading.

## His words

> The fable should be building using Cline. The API usage is different.

## The reading

- **The work Fable was doing is done through Cline from now**, because
  Cline is billed apart from the Claude Code allowance that ran out.
  The Fable roles are the scene engineer, the design lead and the
  orchestrator. Run D's session IS a Cline session, so it takes them:
  it writes scene code itself, in the scene lane's files, under that
  lane's brief and rules.
- **This sets aside, for this purpose, "you never author product
  code"** from his start prompt and AGENTS.md's orchestrator rule: his
  later word wins. Everything else of the scene lane's rules stands
  (every save compiles and renders; nothing added to the print
  fragment; the water untouched; no millisecond measuring; one capture
  at a time; never `next build` outside a round).
- **The stage lane stays where it is:** `portfolio-engineer-astra`
  (GPT-6 Astra through the gateway), which was still answering at
  23:35. Reviewers stay fresh `portfolio-reviewer` processes (GPT-6.1
  Sol): a builder never scores, and now that the orchestrator builds,
  it scores nothing and judges no frame of its own as good.

## Assumptions taken (he is not asked again)

- **The model cannot be confirmed.** A Cline session has no session
  log this session can read, so "which model ran" for Cline-built
  scene commits is recorded as "Cline session, model as he configured
  it, not verified", never as `claude-fable-5-2 confirmed`.
- The loop (`loop/run-loop.ps1`) is not restarted by this session: its
  orchestrator profile is Fable through Claude Code and would fail
  again. Only he starts it. While it is stopped, this session is the
  one orchestrator.
- Design rulings, if one is needed before Fable returns, are written
  by this session as amendments and marked as such.
- Direction 20 still holds: no polling, short reports, few frames
  opened.
- The next direction number is 23.
