# Redesign v4 — the unattended loop and the tracks (owner direction 19, 2026-11-24)

You are one session of a loop. `loop/run-loop.ps1` started you with an
empty context and starts the next session after you end. Nobody is
watching; nobody answers a question. `RESUME.md` is the loop's only
memory: what you do not write there is lost. `NEXT-PROMPT.md` is no
longer pasted by anyone; this file replaces it.

## Done for you before you started (do not repeat it)

- The owner's dev server answered 200 on `http://localhost:3000`.
- No run is alive: every run launched before you has ended.
- `captures/loop/checks.txt` holds lint, `tsc` and the unit run on the
  tree exactly as it stands now. One unit fail is known and his alone:
  `content-approval.test.ts` "hash matching the CURRENT content". Any
  other fail belongs to the last runs.

## One step, in this order

1. **Read:** `RESUME.md` from "START HERE" (and "This branch" above
   it); the owner-direction files it names as open; `owner-direction-19.md`
   "What it orders"; `git status --short`; `git --no-pager log --oneline -5`.
   Keep your context small: never print a long log or a JSON; open only
   the frames a report names.
2. **Collect** every run RESUME.md does not record yet
   (`captures/loop/<name>.done.txt`, and `captures/run-d/<name>.done.txt`
   from the session before the loop):
   - `<name>.model.txt` must end in `OK`. `MISMATCH`, or no file for an
     agent run: do not rely on it, do not commit it, record it. (Run D's
     files have no model file: read the model from the session log as
     RESUME.md "Practice" says.)
   - `<name>.report.md` is the agent's report; `checks.txt` is the state
     of the tree after it. Open the frames it names.
   - Good: commit that lane's own files only, fails kept in the message.
   - `DIED`, no report, or a broken tree: save its edits as a patch
     (`git --no-pager diff --output=docs/redesign-v4/captures/loop/<name>.patch -- <its files>`),
     then `git restore -- <its files>`; the lane's next brief says to
     read the patch first. Never restore a file before its patch exists.
3. **Decide and launch** what comes next, briefs first, as many runs at
   once as the lanes allow (see "Launching"). Choose the track below
   that fits; never a heavier one than the work needs.
4. **Record and end:** update RESUME.md's "START HERE" log (short: what
   came in, what was committed, what is running under which name, what
   the next session does first), commit it, and end. End while runs are
   alive: the script waits for them at no cost. A session that commits
   nothing and launches nothing stops the loop.

## Launching (from the repository root; never `cd`)

```
powershell -NoProfile -File docs/redesign-v4/loop/launch-agent.ps1 -Lane design -Name <id> -Brief docs/redesign-v4/briefs/<file>.md -Writes docs/redesign-v4/<the one file it writes>.md
powershell -NoProfile -File docs/redesign-v4/loop/launch-agent.ps1 -Lane scene  -Name <id> -Brief docs/redesign-v4/briefs/<file>.md
powershell -NoProfile -File docs/redesign-v4/loop/launch-agent.ps1 -Lane stage  -Name <id> -Brief docs/redesign-v4/briefs/<file>.md
powershell -NoProfile -File docs/redesign-v4/loop/launch-agent.ps1 -Lane review -Name <id> -Brief docs/redesign-v4/briefs/<file>.md
powershell -NoProfile -File docs/redesign-v4/loop/launch-agent.ps1 -Lane job    -Name <id> -Job gate
powershell -NoProfile -File docs/redesign-v4/loop/launch-agent.ps1 -Lane job    -Name <id> -Job build
powershell -NoProfile -File docs/redesign-v4/loop/launch-agent.ps1 -Lane job    -Name <id> -Job round -Round round-14
```

- Each call returns at once. Every run takes a new `<id>` (lower case,
  digits, hyphens), for example `scene-r33`, `review-14a`.
- Lanes: `design` is portfolio-design (it writes the one `-Writes` file);
  `scene` is portfolio-engineer (`components/feed/scene/**`,
  `components/feed/contract.ts`, `public/v4/**`, `spikes/**`); `stage` is
  portfolio-engineer-astra (`components/feed/stage/**`,
  `components/notes/**`, `app/**`, `tests/unit/**`, the capture scripts);
  `review` is a fresh portfolio-reviewer (read only; its report is its
  review, which you write into `reviews/`).
- The launcher refuses a second writer in a lane, and a job beside an
  engineer or another job. A refusal is not a denial to work around: do
  the other thing first.
- A brief is the agent's whole context. Every brief carries the rules in
  RESUME.md "Practice that cost a run when forgotten", and: never `cd`;
  every command from the root; no heredoc; its own files only.

## Committing

Write the message with the Write tool to
`docs/redesign-v4/captures/loop/msg.txt`, then
`git add <paths>` and `git commit -F docs/redesign-v4/captures/loop/msg.txt -- <paths>`.
Name every path; never `git add -A`, `git add .` or `git commit -a`.
The message ends with `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.

## The tracks (choose the lightest that fits)

- **Short track (a small fix).** One lane, no new object, view or
  composition: write a one-page brief straight from the owner's sentence
  or the reviewer's finding, one engineer, then a cold `review` probe of
  the affected frames. No amendment.
- **Full track.** A new object, view or composition, or anything two
  lanes must agree on: `design` writes an amendment first, then two
  briefs from its "Order" with his sentences quoted in each item.
- **Content change.** Facts change only by the owner's own edit of
  `lib/projects/catalog.ts` or `lib/portfolio/profile.ts`; never an
  agent's. When `checks.txt` or `git status` shows he changed one: no
  design run and no scored round. Launch the `gate` job, then capture
  only the views that show the field (`node docs/redesign-v4/capture-v4.cjs
  <name> --list` names the groups; an engineer's short-track brief runs
  `--only=<groups>`), a cold probe if a line broke or was cut, and
  record that his approval is his to renew (`scripts/record-approvals.ts`,
  never run by an agent).
- **Bake-off.** When a thing can go two or three ways and no sentence of
  his chooses (the tea view, the name block), the brief asks for the
  candidates behind a switch on `/v4-scene` or a query flag, as
  `?jade=0|a|b|c` was done, one frame of each at V16. A fresh reviewer
  reads them cold and ranks them; the build takes the first.
- **Picture sheet for him.** When a choice is his and not a reviewer's
  (taste, a fact, a reversal of his own words), do not stop the loop:
  build the reviewer's first, and write
  `docs/redesign-v4/questions/NN-<subject>.md`: one sentence of
  question and a Markdown table of the candidate frames lettered A, B,
  C. He answers with a letter when he looks. No script.

## A scored round

As RESUME.md "Next" describes it, with the long commands as jobs and one
job at a time: `gate` (it must pass before any scored capture), `build`
(one), `round` with the round's name. Then the two review briefs and two
`review` runs at once; in a later session the audit of every cap and
every 9 or 10 against the frames, the review file and the row in
`scores.md`. Then fix and score again.

## Stops: write the reason into `docs/redesign-v4/captures/loop/STOP` and end

- Every axis of rubric revision 3 at 9 or above after caps. First bring
  DESIGN.md and CLAUDE.md in line (CLAUDE.md at 9,000 characters or
  fewer) and commit.
- Six scored rounds in a row with no axis improved, after the audit and
  a change of approach were tried.
- An agent's first request fails on the key or the gateway (a run that
  ends at once with an API error), or two runs in a row of one lane come
  back `MISMATCH` or `DIED`.
- A permission denial that blocks every lane. (One blocked step is a
  kept fail, not a stop.)
- Anything that would need the owner's files, a push, or a new package.

The loop also stops by itself when the dev server is down, when a
session fails or does nothing, and at its session limit. Only the owner
starts it again.
