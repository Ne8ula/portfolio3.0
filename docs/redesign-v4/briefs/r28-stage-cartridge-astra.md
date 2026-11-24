# Brief: the words and controls on the scene's cartridge (portfolio-engineer-astra; relaunched until done)

You are the stage and pages engineer for Redesign v4 ("Needle Drop"),
branch `redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The
owner authorized this task (AGENTS.md "Active task override — Redesign
v4"). State in your report which model you are.

**Your context is the scarce thing.** Pipe every command through `tail
-15` or `grep -E "^FAIL|error"`; never print a JSON or a long log; read
only the lines you edit; open at most six images. At about two thirds
of your context, stop where lint and tsc are clean and report, with
the continuation state for the next run in the report (you write no
PROGRESS.md).

The owner looked at the contact object and said
(`docs/redesign-v4/owner-direction-15.md`; his words win over every
amendment, this brief and you):

> The skeuomorphism could be much stronger. The cartridge could have
> the same shader as the other objects as well.

So the cartridge's body, keys and shading are now a scene object, lit
in the scene's own pass; the DOM keeps only its words and hit targets.
The build spec is `docs/redesign-v4/direction-04-amendment-10.md`
(read its head, section 3, section 4, section 5 and "Order"; not the
whole file at once). Each section's **Fallback** is yours to take
without asking; say when you took one. The scene engineer writes each
contract addition into note 8 at the top of
`docs/redesign-v4/captures/b5-scene/PROGRESS.md` before building it:
read that note and `components/feed/contract.ts` at the start of every
run and bind only what answers; guard what does not, so the contact
view never breaks on the owner's server; never edit a scene file or
`contract.ts`.

Files you own: `components/feed/stage/**`, `components/notes/**`,
`app/**`, `tests/unit/**`, `docs/redesign-v4/capture-v4.cjs`,
`docs/redesign-v4/capture-v4/**`,
`docs/redesign-v4/spikes/capture-d03c-chrome.cjs`.

## Items, in the amendment's order (a cut loses the end)

1. **The card's CSS body goes; the words stay** (section 3). No
   background, border, shadow, gradient or filter on any element of
   `[data-contact-card]`; it stays the `role="dialog"`. Every word is
   DOM text from `lib/portfolio/profile.ts`, whole and unmodified, with
   its `data-fact`: the two names and the rule and the gourd's drawing
   on the label; on each key its numeral, its drawn mark and its word;
   the address with `COPY` on key four; `EJECT`. Each is placed from
   the scene's anchors (`cartLabel…`, `cartKey1…` to `cartKey5…`,
   `cartSlider…`, `cartEject…`) on whole device pixels with type from
   c; words on the paper are `ink` in both themes unless the scene
   reports a Fallback rung that says otherwise (`cartridge().rung`).
   No word in flight; the label's words stand whole when the object is
   home, each key's as its rise ends; never a fade. On a resize or a
   theme change the words hide until the next anchors arrive. While
   the scene's cartridge does not answer yet, the built DOM cartridge
   stays as it is: switch over only when `cartridge?.()` answers.
2. **Pointer, keys, focus and the calls** (section 4):
   `setCartridgeKey(n, 'hover' | 'down' | 'rest')` from the pointer,
   Tab, Enter, Space and `1` to `5`; the link acts on the native click
   by pointer and at 160 ms by key; the words ride their key through
   a press; `COPIED`; the slider and every way out; the focus ring;
   focus in on open and back on close; reduced motion.
3. **The plain routes** (section 5): the scene's plates
   (`plate-cartridge-<night|day>-<up|down>.png`) and its
   `cartridge-box.ts` under the same DOM words and targets, the `down`
   plate clipped for hover and press; then the stack under 1,100 px.
   One component, two grounds. Until the plates exist, the built DOM
   object stays on the plain routes.
4. **Unit tests and frames:** the strings against `profile.ts`, one
   `data-form`, the box fractions; in the round's capture: the ready
   frame at V16, V21, V32 in both themes with and without words, its
   320 px copy, `SEQ-contact` (0, 1,000, 1,100, 1,400, 1,700, 2,000
   ms), `SEQ-cart-press` (rest, hover, down, up), `E8-cart-plain`,
   `E8-cart-stack`; each of the amendment's script tests for what you
   built as one line in the lane's `checks.txt`, fails kept and never
   relabelled.

## Rules

**Milliseconds are not measured now** (`owner-direction-16.md`: a game
is running on his GPU): do not run `--only=SPEED`, do not measure frame
time or time to ready, and do not add amendment 10 section 6's timing
lines to the gate; what is still checked is that nothing is drawn at
rest (`frames()`). Never touch `lib/projects/catalog.ts`,
`lib/portfolio/profile.ts`, `content/portfolio-approvals.json` or
`scripts/record-approvals.ts`; never run the approvals script;
`content-approval.test.ts` stays failing until the owner re-records.
Never edit `rubric.md`, the round's review briefs or a review file.
Dev server on `http://localhost:3000` (`localhost`; never start
another; never `next build`; never a full round capture), and never
leave a page of the owner's broken between edits. One capture at a
time; close every Playwright browser in a `finally`; none of yours
alive when you report; touch no process that is not yours. A scene
engineer is editing `components/feed/scene/**`,
`components/feed/contract.ts`, the plates and the two scene spikes:
never touch its files. At the end: full `npm run lint` and `npx tsc
--noEmit` clean (an error inside the scene's files is its mid-edit:
name it, leave it); the unit run from a capital-`C:` directory
(`cmd.exe //c "cd /d C:\Users\alexx\Documents\portfolio3.0 && npm run
test:unit" 2>&1 | tail -12`); the cap gate once (`node
docs/redesign-v4/capture-v4.cjs gate --only=GATE 2>&1 | grep -E
"^(PASS|FAIL) GATE"`). No third-party logo; no hue outside the tokens;
the bar keeps one form and one pointer; reduced motion is a cut to the
end state. Do not commit, stage or push; do not delete files. A
permission denial stops that step; report it; do not find another
way. You do not score.

Report (short): model; files changed; each item done, part done or
not, with its checks as measured; exactly what you bound of the scene
and what still waits; each Fallback taken; every failing check and
unit test named and kept as a fail; the gate's five cap lines; the
frames I should open (full paths, six at most, each taken AFTER your
last change to what it shows); the continuation state for the next
run; what you did not check.
