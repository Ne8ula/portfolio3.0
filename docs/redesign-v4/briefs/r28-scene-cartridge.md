# Brief: the contact cartridge as a scene object (portfolio-engineer; relaunched from PROGRESS.md until done)

You are the scene engineer for Redesign v4 ("Needle Drop"), branch
`redesign/v5-jazz-bar`, in C:\Users\alexx\Documents\portfolio3.0. The owner
authorized this task (AGENTS.md "Active task override — Redesign v4").
State in your report which model you are.

The owner looked at the contact object and said
(`docs/redesign-v4/owner-direction-15.md`; his words win over every
amendment, this brief and you):

> The skeuomorphism could be much stronger. The cartridge could have
> the same shader as the other objects as well.

The build spec is `docs/redesign-v4/direction-04-amendment-10.md`
(read its head, the section of the item you are on, "Order", "Not
checked"; not the whole file at once). Each section's **Fallback** is
yours to take without asking, by the script's numbers and never by
eye; say which rung you stand on. First read
`docs/redesign-v4/captures/b5-scene/PROGRESS.md` (note 8 for the stage,
the newest run, where the next run starts) and continue from there.

Files you own: `components/feed/scene/**`, `components/feed/contract.ts`
(additions only), `public/v4/plate-*.png`,
`docs/redesign-v4/spikes/capture-d03c-stage.cjs`,
`docs/redesign-v4/spikes/make-plate.cjs`.

## Three things that hold through every item

- **The print shader is near the compiler's link limit** (2,399 slots
  by night, 1,319 by day). The cartridge is geometry that takes
  material ids the pass ALREADY has: no new term, branch, uniform or
  material. Print the slot counts before and after; a changed count is
  a build to undo. Check each shader-adjacent change links, in a new
  profile, in both themes, before saving. **Never leave the scene
  blank or the tree uncompiled: every single save must compile** (add
  the new beside the old, move the callers, then remove the old; `npx
  tsc --noEmit` after any save that changes a shared shape). The owner
  is using this dev server.
- **Milliseconds are not measured now** (`owner-direction-16.md`: a
  game is running on his GPU). Do not measure frame time, stalls or
  time to ready, and do not chase a millisecond number; amendment 10's
  timing tests in section 6 are not run. What stands: the mesh is
  built after `ready` (never before it), nothing is drawn at rest
  (`frames()` equal 3 s apart at ready in CONTACT), a press draws only
  its own frames, and no per-frame work goes on the CPU.
- **Every word stays DOM**: the scene prints no lettering on the
  object. Your part of the words is the anchors and an even, flat tone
  under each (section 3).

## Items, in the amendment's order (a cut loses the end)

1. **The contract's note first**, in PROGRESS note 8, exactly as the
   stage must use it: section 3's anchors (`cartMin`/`cartMax`,
   `cartLabelMin`/`Max`, `cartKey1Min`/`Max` to `cartKey5Min`/`Max`,
   `cartSliderMin`/`Max`, `cartEjectMin`/`Max`), `cartridge?()`,
   `setCartridgeKey?()`, the `cartridge` event; where the contract
   already names one otherwise (the `card` anchor), keep one name and
   say which.
2. **Section 1, the object:** the shell 72k thick, the label sunk, the
   key bed, five keys 36k proud with chamfers and skirts, five pips,
   the slider, the ribs and the bar, each on a material the pass has
   (the headshell's black, the sleeves' printed card, the arm's
   aluminium, the gourd's stone, the tassel's `warm`), lit by the
   lantern and rimmed by the wall like the gourd beside it. His "much
   stronger" is thickness, keys that stand proud, slits, a sunk label
   and computed light. Look at it at 100% and at 320 px in both themes
   beside `captures/r27-stage-run4/CONTACT-V16-dark.png` (what he saw).
3. **Section 2, where it rests:** one mesh from the slot to rest and
   back, no swap for a DOM card, the rest pose in the built card's box
   with its 12 degree lean, the keys flush in flight and rising as it
   lands, the gourd and the object sharp and the room soft, still at
   ready.
4. **Section 3's scene half:** the anchors sent with every print that
   moves one, each the largest level rectangle inside its face's flat
   top; the evenness under each text rect (1.10:1 or less) and the
   contrast the words need, climbing the ladder by the numbers.
5. **Section 4:** hover (the pip to `rain`), the press (28k of travel),
   the slider, by `setCartridgeKey`; a press prints only its own rect.
6. **Section 5:** the plates for the plain routes
   (`plate-cartridge-<night|day>-<up|down>.png`, then the stack) and
   `components/feed/scene/cartridge-box.ts` (no three.js);
   `make-plate.cjs` gains their alpha test. The landscape pair first.
7. **Closing each run:** each amendment script test for what you
   built as one line in `captures/b9-scene/checks.txt`, fails kept and
   never relabelled (a changed test method says so and gives the old
   number); PROGRESS.md updated.

## Rules

A stage engineer is editing `components/feed/stage/**`,
`components/notes/**`, `app/**`, `tests/unit/**` and
`docs/redesign-v4/capture-v4/**`: never touch its files. One capture
at a time; close every Playwright browser in a `finally`; none of
yours alive when you report; touch no process that is not yours. Dev
server on `http://localhost:3000` (`localhost`; never start another;
never `next build`; never a full round capture). `npm run lint` and
`npx tsc --noEmit` clean at the end; the unit run from a capital-`C:`
directory (`cmd.exe //c "cd /d C:\Users\alexx\Documents\portfolio3.0 &&
npm run test:unit" 2>&1 | tail -12`; `content-approval.test.ts` is the
owner's to clear: name it, leave it). Do not commit, stage or push; do
not delete files; never touch the fact files, the approvals file,
`docs/agent-handoff.md`, `scripts/**`, `rubric.md`, `CLAUDE.md`. A
permission denial stops that step; report it; do not find another
way. You do not score. **At about two thirds of your context, stop
where lint and tsc are clean and the scene renders in both themes,
write where you are in PROGRESS.md, and report.**

Report (short): model; files changed; each item done, part done or
not, with numbers (the parts and depths from the handle, section 1's
four ratios, the box and lean, the evenness and contrast per face with
the rung taken, `frames()` at ready and for a press, triangles and
draws); the slot counts beside 2,399 and 1,319; whether the dev server
ever failed to build; each Fallback taken; every failing check kept as
a fail, one line each; exactly what the stage can bind; the frames I
should open (full paths, six at most); what you did not check.
