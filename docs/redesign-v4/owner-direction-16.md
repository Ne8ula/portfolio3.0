# Redesign v4 — owner direction 16 (2026-11-24): the millisecond requirement while his GPU is busy

Given in session while Run C was building directions 13 and 15, after
the orchestrator reported its speed measure. Quoted in full, unedited.
It outranks every amendment, every reviewer's finding and every
agent's reading.

## His words

> I have AC Shadows running. So ignore the ms requirement needed, or
> use Modal's setup to test the ms.

## What this settles (the orchestrator's reading)

- A game is running on the same GPU, so a frame time or a time to
  ready measured on this machine now says nothing about the site.
- **Taken: "ignore the ms requirement".** From now, in this run: no
  agent measures frame time, stalls in a move or time to ready, none
  chases a millisecond number, `--only=SPEED` is not run between scene
  runs, and a millisecond line is neither a kept fail nor a pass. The
  last clean measure stands as the record (RESUME.md, "SPEED by the
  orchestrator after scene run 13": cold first visit 2,559 to 2,885
  ms, every view at 16.7 ms, three of nine moves with one or two
  frames over 33 ms).
- **Not taken: Modal.** There is no Modal setup in this repository and
  its command is not on this machine's path (only a credentials file
  in his home folder, which no agent opens). Using it would mean
  sending the repository to a cloud service and measuring another GPU
  than his. It waits for his word.

## Assumptions taken (he is not asked again; the run is unattended)

- What is withdrawn is the measuring in milliseconds, not the care:
  the speed work already built stays, nothing is added to the print
  fragment that the link limit cannot carry, no per-frame work is put
  back on the CPU, and "nothing rendered while nothing moves" is still
  checked by the frame counter, which a busy GPU does not disturb.
- His direction 13's "the website currently runs laggy ... ensure it
  optimize it" still stands as the aim; the numbers are measured again
  when he says the GPU is free or says to use Modal.
- Captures stay one at a time with every browser closed after: his GPU
  is shorter than before.
