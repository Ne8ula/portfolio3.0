# Redesign v4 — direction 04: fewer marks, real light, one pointer, the gourd (2026-11-23)

Ruled from `owner-direction-07.md` (the problem statement: it wins over this file), `-06.md`, `-05.md`, rubric revision 3, amendment 11 §1 A and §3, reviews 21 and 22, round 10's captures and the owner's references. Written by `portfolio-design` on Fable 5.2 (`claude-fable-5-2`). **This is the spec for a first cut the owner looks at before anything is final** ("Do a checkpoint before I finalize, and then I will do fully unattended again"); §10 is what he is shown. Nothing below has been rendered.

**Standing.** direction-03 and amendments 01 to 07 stand where this file is silent. **Replaced:** 08 §5's scene part and its night wall (the lit band, "off by night", the one-step halo); every bar (09, 10 §4, 11 §3); 10 §1 and §2 (washes laid as strokes, bone strokes, the tooth on every edge); 11 §1's B and C, and of A all but "bare tone inside one line"; 11 §2 (no probe before the checkpoint: his eye is the probe). **Lifted in DESIGN.md, only as far as a section here says:** §2 "glass panel", "gradient", "Fog"; §3 "not emissive" and the flat halo; §5.1, §5.2, §5.6; §6's Arm; §7's rows for the top band, weather tag, theme, jade single and scroll; §9 "no ... fade, wash". Units as before (u the scene's, c the DOM's); figures are for V16, 1920 × 1080, unless said.

**Where his sentences pull, and which wins.**
- "Nothin needs to be cut" against "too busy", "too many use cases of the turntable pointer" and "you repeat a lot of the same information": no object, route or fact is cut; a second copy of what is already in view is, and every pointer but one. He said these in one breath, so the copies are what "rearrange" means.
- "I do like the ink shaders" against "real time lighting": the drawing stays ink (line and strokes never answer to light); the fills take the light. Where a lit fill breaks DESIGN §5.1's "one token hex", the light wins: it is his later word.
- "a unique view of a top menu" (05) against "Make it simple" (07): 07 wins. The bar is unique by one mechanism, not by a count of forms.
- "glass/glassmorphism details" against minimal: glass is one wall (§2) and three small things in the bar (§5). No glass panel stands behind text anywhere: rubric axis 3 names "glass panels" as the standard kit.
- "a genie (like from Aladdin)" and the Guide frames against "References only": the manner (leaving a vessel; fragments that form and shift), never a likeness.

## 1. The picture: tone inside one clean line, and four strokes

Owner: "Line but with ink strokes at the important stuff"; "the ink marks are wayy too much, just some of them placed strategically". Start from `/v4-scene?ink=a` as built and take away.
- **Line.** One line on each silhouette edge and crease: 1.5u, one weight, no tooth, no wobble, no taper: straight where the geometry is straight, a true curve where it is curved. `ink` by day, `row` by night. It does not answer to the light.
- **Fill.** Each object's own token, lit as §4 rules. Nothing is laid on a face by hand: no wash, tide line, dry streak, bone stroke, band or second tone.
- **Strokes: four in the whole scene.** `ink`, brushed: 8 to 14u at the widest, a blunt landing, one dry taper over the last third; still. (1) The lantern's post and arm: one bent stroke, the tallest dark form against the lit screen. (2) Under the player: along the plinth's near foot where it meets the table, landing at the near-left corner, dry before 80% of the edge. (3) Under the crate: its near foot, the same way; 2 and 3 are the two things on the road. (4) The table: under the slab's near long edge, landing at the left end, dry by 70% of it: the one line that carries them.
- **Nothing else is marked:** not the tea set, gourd, sleeves, platter, arm, floor or screen. A shot shows whichever of the four are in its frame; no shot adds one.
- **By night** a stroke stands on a lit face (half its length at 2:1 or more against what is beside it). If it does not, move the light, not the stroke's colour.
- Covers, labels, 问, the lantern's body and all DOM lettering stay as built.
- **Tests.** Script, MAIN: `ink` forms wider than 6u outside the protected masks number four; in a frame held 0.5 s only the disc, the steam, the leaves and the lantern with its light change. Reviewer, MAIN beside `owner-6-glass-pagoda-silhouette`: "Point to anything busy, wobbly or overworked." Passes on nothing.

## 2. The room: a screen of layered glass, one clean floor

Owner: "why did the bamboo screen just disappear, there's just a few leaves"; "the floor is all weirdly colored and shadowed". Earlier: a wall-to-wall frosted jade glass wall with bamboo leaf shadow, wider than the desk.
- **The screen** is the whole back wall: frosted jade glass from the floor line to above the frame's top, running off both sides in the same way at V16, V21 and V32 (a bleed under H2, never an edge inside the frame).
- **Layered** as the pagoda's slabs are: three panes at three depths. The back pane is the wall. Two free panes stand in front of it behind the table, upright, widths 3:5, straight hard edges, overlapping each other, 300 mm or more apart in depth so their edges shift against each other when the camera travels. One pane is `glass`; each overlap is one step brighter by night (lit from behind), one step deeper by day; three steps at most. No blur on a pane's edge.
- **Bamboo** is shadow behind the back pane: culms and leaves, soft (with light, the only soft thing in the room). In MAIN five culms and forty leaves or more, over 25 to 45% of the screen in view, dense at the left and thinning to the right; none within 48c of the name. It sways as the leaves do now.
- **The floor** is one material and one hex, `bed`, meeting the screen in one straight level line. It carries the lantern's pool and the cast shadows of §4 and nothing else: no wash shape, second ground tone, torn edge or reflection.
- **Tests.** Script: the screen meets the left and right frame edges at V16, V21, V32; floor pixels outside pool and shadows are one hex within 2/255. Reviewer, MAIN: "What is behind the table?" Passes on a glass wall or screen with bamboo; fails on "a few leaves" or "a wall".

## 3. The objects: one long table, everything off the ground, air between

Owner: "objects in the scene is enough, but place it with more space between them"; "confused why the vinyl boxes is on the ground, the vinyl boxes and the vinyl player is really big".
- **Set** unchanged but for §8: table, crate with its sleeves, player, gourd (in the single's place), kettle and cup, lantern on its post. Nothing is added.
- **One long low table** carries everything but the lantern. Left to right: crate, player, gourd, tea. The crate stands on the table's left end: nothing of the set touches the floor but the table's legs and the lantern's post.
- **Sizes**, on screen in MAIN, against T, the table top's near edge: T is 58 to 64% of the frame's width (now about 40%); the plinth's width 0.30 to 0.34 T (now about 0.65); the crate's front sleeve 0.20 to 0.24 T; the kettle's height 0.36 or more of the plinth's width (now about 0.26); the gourd's height 1.25 × the kettle's. Player and sleeves share one scale factor (the disc must fit both); the tea set is not scaled; the table is lengthened.
- **Air.** Between neighbours' screen boxes 0.06 T or more; crate and tea each 0.03 T or more from the table's ends; the name block 48c or more from every object. DESIGN §5.5 stands (objects 20% of the frame at most).
- **Lantern.** Its post stands behind the table so the lantern hangs over the gap between player and gourd: the disc lies in the inner half of its pool.
- **Shots.** MAIN: the camera keeps its angles and is re-placed to hold the whole table. CRATE: closes on the table's left end; the sleeves fan up out of the crate and the highlighted one lifts until its cover is whole; the player may stand whole at the right. DECK: the player from above as now, the disc's flight a short hop along the table; a neighbour is whole in frame or wholly out, never cut (round 10's DECK cut the single and the kettle). NOTES and the track shots: as built, re-anchored only. ASK: §8.
- **Tests.** Script, from the scene's anchors: every ratio above; no object's box below the table top but legs and post. Reviewer, MAIN at 320 px: "What is this a picture of?" Passes on a turntable or record player, and records.

## 4. The light: a jazz bar at night, computed, not drawn

Owner: "Dark by default. Light theme stays but is tuned second. The current lighting feels baked in, real time lighting might make it look like the jazz bar image"; "the red lantern interior with the objects have the glowing glass turntables".
- **Lantern, the key.** A point light at its body, colour `glow`, and the only light that casts shadows (one map; a shadow is the same fill unlit, its edge soft over 4 to 12u). The body is lit from inside, `warm` at its rim to `glow` at its core, with a soft halo of 1.2 × its height at most in place of the flat one. His list: "Lantern: dark red, with a reddish-orange glow".
- **Disc, the glow.** The record on the platter glows as glass (`owner-1-glass-turntable`): a `jade` body, a brighter rim, a small light of its own on the plinth top round it (radius half the disc's width, no shadow), and one warm highlight on its grooves that stays turned to the lantern while the label turns.
- **Screen, the fill.** Lit from behind, brightest low behind the table, falling to within 1.3:1 of `bed` at the frame's top corners and far ends. It lights itself and adds one even ambient term; no shadows.
- **Three things glow at rest and no fourth:** lantern, disc, screen. The figure of §8 is the fourth, in ASK only.
- **Into the dark** (`bed`, not black; the line stays): the frame's corners, the floor outside the pool, the table's underside and far legs, the crate's back, the kettle's far side.
- **Mixing.** A lit pixel lies between its token and that token moved toward `glow` (lantern) or `glass` (screen, disc), with smooth falloff: no step or band, which is what read as "baked in". No third hue; no hex changes.
- **Real time.** The lantern sways ±1.5° on its hook, period 7 s; a click on it pushes it to ±7°, damped over 5 s; pool, highlight and shadows follow every frame. The tassel still switches the theme, as built. Reduced motion: it hangs still; the light is still computed.
- **Day**, second: the same build with the lantern unlit and the screen as the key. The first cut sets constants and tunes nothing.
- **Holds.** H3: L2's A:B at 2.6 or less (cap 3:1); no region over 0.1% of the frame within 5/255 of clipping but the lantern's core. Lettering: the worst pixel under each DOM text rect gives 7:1 for body and 4.5:1 for labels (this replaces "one flat hex under every word" for lettering over the canvas). Stack: imperative three.js, the light inside the print pass; no React Three Fiber, no post-processing package.
- **Tests.** Script: L2; clipping; contrast under every text rect; E13: between the lantern at −7° and +7° the pool's centroid on the table top moves 24 px or more and line pixels do not move. Reviewer, MAIN beside `owner-8-red-lantern-interior`: "Where does the light come from, and what glows?" Passes on the lantern; and the lantern, the record, the glass wall.

## 5. The top bar: a turning record and one needle on a rail

Owner: "The squiggly lines of the header ... looks badly made"; "I like the vinyl header angle, but make it so that there is one big pointer swapping the different selections, instead of spawning a small vinyl pointer for each option. and make the vinyl spin"; "Make it simple, remember the glass/glassmorphism details". **A stranger would call it:** a record turning in the corner, and one long needle that slides along the top of the page to whatever you choose.
- **Gone:** the band and its foot, every arc, ring, groove, divider and dot, the stylus per option, and `W`, `NIGHT`, `DAY` from the row. The bar has no ground of its own: its words stand on the page.
- **Record.** At the left, whole at every width: a disc seen at the deck's angle, an ellipse 128c × 48c centred at (112c, 56c) with 3c of edge beneath. Jade glass: `jadeDeep` body, a 1.5c `jade` near rim, three grooves at unequal radii in `rule`, a fixed sheen in `glass`, a `sheet` label with one off-centre tick. Label and tick turn once in 4 s, always; the sheen does not. It is the `DESK` choice.
- **Row.** The place block as built, 16c right of the record; then `PROJECTS 唱片`, `ABOUT`, `CONTACT 联系`, `ASK 问` in round 10's size, order and baseline. The records index 壹 to 玖 follows only where §6 keeps it.
- **Rail and pointer.** One straight 1c line in `rule` at y 20c, from over the record's centre to the last choice's right end. On it one carriage (a glass block 20c × 12c) from which one arm hangs 44c at 14° to a `sheet` head 12c × 20c with a 4c `warm` tip: 64c tall, about twice the present stylus. One in any document.
- **Travel.** The tip rests 6c above the cap line, centred on the current place's word; at the desk it rests on the record's outer groove, 8c lower: needle down. On hover or focus of a choice it slides there along the rail in 320 ms whatever the distance; 400 ms after the pointer leaves, it slides back. Sideways only; nothing else in the bar moves. Reduced motion: it cuts.
- **Night/Day: the window.** At the right end, 48c from the edge and 96c or more from the row: two panes 56c × 72c overlapping by 40% on a 12c diagonal, `NIGHT` in `topShade`, `DAY` in `glass`, the overlap one step deeper, each with its word at label scale; the present theme's pane is in front. A click (and the keys as built) slides the front pane behind in 280 ms. "Night/Day toggle could be a unique display rather than bundled up with the rest of the choices."
- **Weather** is the window's caption: `W 晴` or `W 雨` under the panes; click or `W` holds it, as built. A window tells the hour and the weather; neither is a place to go.
- **Glass in the chrome** is these three and no other: record, carriage, window. Flat tints, straight or true-arc hard edges; no blur, rounded corner, shadow, or text on glass but the window's two words.
- **The tonearm elsewhere.** It stays on the deck in the scene, with its stylus leader. It goes from every Player, list, section head, way back, card, cover stub, neighbour and the scroll gutter (§9).
- **Holds.** H2: nothing of the bar is cut by an edge at any width, so no bleed is claimed. H5: a words-only crop is judged as running text, by the rubric's one standard. H11: one pointer, no wavering edge.
- **Tests.** Script: one `[data-pointer]` per document on every route; its x within 2c of the hovered word's centre 400 ms after hover; the label's angle differs between frames 1 s apart; every bar edge fits a line or an ellipse within 0.5c; no bar box cut at V16, V21, V32. Reviewer, cold, the strip alone: "What is this, and what moves?" Passes on a record and a needle (or arm), one of each.

## 6. No idle cue, and nothing said twice

Owner: "Pick a Record should not be there"; "you repeat a lot of the same information when it's viewable on different parts".

| State | Said more than once today (round 10) | Goes | Stays |
|---|---|---|---|
| MAIN | `PICK A RECORD` and its cue disc | both | the turning disc; hover names the action (jade outline, mono tag) |
| Any sleeve | its number three times (`01`, the strip's numeral, the cover's numeral square); its title on strip and cover | `01`; the square; the strip's title where the cover is in view | the strip's numeral; the strip's title only where the sleeve in front hides the cover |
| CRATE | the highlighted title four times (h1, DOM cover plate, strip, cover), its numeral four (index, tab, hint Player, strip) | the DOM cover plate, the tab, the hint Player, the bar's index | the h1; the lifted sleeve; one label line `ENTER PLAY · ARROWS NEXT` |
| DECK | the title three times (h1, label, now-playing line) | the now-playing DOM line | the h1; the label turning with title and author (E12 is read off the label) |
| CONTACT | `CONTACT` four times (the choice, the place block, the card's title, the 联系 Side); two ways to close | the card's title and Player; the place block's change | the pointer on `CONTACT 联系`; the rows; the card's `ESC CLOSE` |
| ASK | 问 or `ASK` five times; `ON Alex Xiong` | the h1 (kept for assistive technology only), that line, the single | the gourd's 问; the pointer on `ASK 问`; the place block |
| NOTES | the record itself among its neighbours | the middle neighbour | previous and next |

The records index stands in the bar only where the crate is out of view: DECK and NOTES. No state gains a caption in exchange. **Tests.** Script: no node with the cue's text or role in any state; in each state above the named string occurs once in the visible DOM. Reviewer, MAIN with no caption: "What would you do first?" Passes on a record, the crate or the player.

## 7. Components in the site's material: mist, not a shade

Owner: "we can still use UI components when needed ... instead of shades, it could be like a chinese fog, like those chinese traditional paintings."
- **Mist is paper showing through:** `topShade` by night, `sheet` by day. Never black, never a dimming of the page; by night the frame grows lighter where it lies.
- **Form.** Two or three level bands that overlap, soft at every edge (a feather of 80c or more: with the scene's light, the one place a gradient and alpha are allowed), solid behind the component and for 48c round its lettering, thinning to nothing. One lit thing of the scene (lantern or disc) still shows above or through it, as a peak above cloud. No straight edge, vignette, noise texture or blur of what lies behind.
- **Motion.** It arrives from both sides in 600 ms, the bands at different speeds, and leaves the same way; held, it drifts at 8c a second at most. Reduced motion: there at once, still.
- **Behaviour** is the ordinary overlay's: what lies under it is inert; a click on it or Escape closes.
- **Used by** the contact card; the gourd's interface (with a clearing held round gourd and figure from the scene's anchors); a lightbox on a project's artwork if the pages have one (none is added). One DOM layer on every route, so it works without the canvas.
- **Tests.** Script: 7:1 under the component's lettering at the worst pixel; by night the frame's mean luminance does not fall when an overlay opens; no mist edge straight for over 200c. Reviewer: "What covers the page behind the card?" Passes on mist, fog or cloud; fails on shade, dim, overlay or blur.

## 8. The gourd and its figure

Owner: "the user clicks on the 问 ? chinese gourd ... imagine a genie (like from Aladdin) coming out of the gourd (but with the animation of the animus guide ...), with the appropriate camera angle moves, etc, and new interface."
- **The gourd** stands on the table between player and tea: two bulbs, an `ink` stopper and stand, a cord at the waist as line. Body `top` by night, `sheet` by day; 问 on the upper bulb in the Chinese face, 24 px or taller in MAIN, `letter` by night, `ink` by day. No drawing on it, no second gourd, no other glyph. At rest it does not glow, pulse or move. Hover: the jade outline and the tag `ASK`, as any scene object.
- **Opens** on a click or Enter on the gourd, on `ASK 问`, or on a load of `/?ask=1`. The beats, in ms, overlapping; any key or click cuts to ready.
  1. 0 to 250: the stopper lifts and hangs by its cord; the bar's pointer slides to `ASK 问`; the URL becomes `/?ask=1`. 0 to 600: the lantern dims to 40% and the room's surfaces answer.
  2. 150 to 1350: the camera travels in one eased move, no cut, to the ASK pose: lower and nearer, level or up to 5° upward, the gourd's mouth at 60% of the frame's width and 72% of its height, the screen and the dark above it behind.
  3. 300 to 1100: fragments leave the mouth in a column no wider than 1.5 × the mouth, rising and widening. 900 to 1900: they take their places from the bottom up: tail, body, shoulders, head last and brightest.
  4. 1300 to 1900: the mist arrives. 1900 to 2300: the questions write in, a row every 80 ms. Ready at 2300.
- **The figure** is the screen's glass, broken small: 1,200 to 2,400 flat upright shards, each a rectangle 3 to 9 mm wide in the panes' proportions, in `rain`, `jade` and `glass`, glowing; with a `rain` light of its own on the table, gourd and floor (no shadow). Its form is a head and shoulders on a body that narrows to a tail entering the mouth, 2.4 × the gourd's height, its top under the bar. **Never:** a face, hands, hair, clothing, legs, or the outline of any game's or film's character; blossom trees, reticle marks, a grid floor, a caption bar, a name for it.
- **Held,** it shifts: each shard drifts 6 mm at most about its place; 3 to 5% are loose at any time and fall back within 1.2 s. When a question is chosen a third of them scatter 80 mm at most and re-form in 500 ms as the answer writes in.
- **Interface,** DOM on the mist in the left column; not a chat panel. The ready questions as numbered rows, as built. The chosen row's numeral turns `jade` and its answer opens beneath it under 答, body text, 60 characters wide at most; one row open at a time; the others keep their places below. Answers are the fact files' own strings, unchanged, with their `data-fact`.
- **Unavailable.** One last row, quiet: `ASK YOUR OWN`. Chosen, the figure breaks to a loose cloud for 600 ms and re-forms, and the row's label line reads `NOT AVAILABLE YET`. Nothing else is promised.
- **Closes** on Escape, `BACK TO THE DESK`, a click on the gourd or on the mist: the shards drain into the mouth in 600 ms, the stopper drops, the mist parts, the lantern returns, the camera travels back, the URL returns to `/`.
- **Reduced motion:** one cut to ready; the figure formed and still. **`/?ask=1` loaded directly** shows ready with no rise. **Without WebGL** the rows and answers stand on the mist with no figure.
- **Tests.** Script: ready 2,300 ms or less after the click; a key during the rise gives ready within one frame; every answer string equals its fact string; the shard count; E11's four frames exist (dark, for the checkpoint). Reviewer, the four frames in order: "What happened, and what is the figure made of?" Passes on something rising out of the gourd, made of glass, light or fragments; fails if it names a game, a film or a chat window.

## 9. The pages: only what §5 to §8 force

Owner: "this is fine for now, change it to fit the new design interactions though if needed."
- A Player is a Plinth and a Side with no Arm; hover and focus are the Side's `jade` rim and the square outline, as now.
- NOTES: neighbours are previous and next. The scroll gutter's Side and Arm go; the scrollbar is `row` on `bed`.
- The contact card: straight edges (its wavering border is chrome under H11), no title, no Player, on mist, where it stands now.
- `/summary`, `/about`, `/projects`: the bar and the Arm, nothing else. The plates are re-rendered from the new scene.
- **Tests.** Script: no Arm node outside the bar on any route; L3 empty.

## 10. The checkpoint set

Twelve stills, dark and V16 unless said, on one sheet with his reference beside each where named. No scored round comes before he has answered.

| # | Still | Meant to prove |
|---|---|---|
| C1 | MAIN at rest, 10 s idle, with its 320 px copy inset; beside `owner-6` | spare; four strokes; the screen; the floor; the spacing; no cue |
| C2 | MAIN twice, the lantern pushed left and right (E13); beside `owner-8` | the light is computed: pool, highlight and shadows moved |
| C3 | 100% crop: disc, lantern, table top, with L2's number; beside `owner-1` | what glows; nothing clipped |
| C4 | The bar alone, twice: pointer at the desk, pointer on `ABOUT`; the label at two angles | one pointer, a turning record, clean edges, the window |
| C5 | CRATE, one sleeve lifted | the boxes off the ground and smaller; the title said once |
| C6 | DECK, Song of Maka's record | the player's size beside gourd and tea; no object cut |
| C7 | The contact card open over MAIN | mist, not a shade |
| C8 | ASK at about 1,000 ms | the rise and the camera on its way |
| C9 | ASK ready | the figure and its interface |
| C10 | ASK, one question answered | the answer; the figure's shift |
| C11 | NOTES, Song of Maka, first screen | the pages fit: no Arm, one pointer |
| C12 | MAIN, light theme | the same design re-toned; not yet tuned |

**Live:** `/`, `/?view=crate`, `/?record=<slug>`, `/?ask=1`, `/projects/<slug>`. To try: push the lantern, run the pointer along the bar, switch the window, click the gourd, open contact.

**Five questions for him.**
1. The strokes are four: lantern post, under the player, under the crate, the table's edge. Right ones, right amount, or fewer, more, elsewhere?
2. Is this your jazz bar (C1 to C3 beside the red lantern and the glass turntable)? If not: warmer, darker, or more glow on which object?
3. Is a tilted, turning record with one needle sliding on a rail the "vinyl header angle" you meant, and is the window (Night/Day, with the weather under it) the separate display you wanted?
4. The boxes on the table's left end, player and boxes smaller, the table longer: right place, right sizes, enough air?
5. The gourd: is the figure (glass shards, head and shoulders on a tail, no face) and the length of its rise right, and does mist work for you as the ground of its interface and of the contact card?

**The first cut leaves out:** tuning the light theme; V21 and V32 beyond not breaking; rain and the awning (weather held clear, the control present); mist in the scene's own depth (it is DOM only); improvised answers; audio; the figure's answer to hover; any change to the NOTES opening, the track shots or Arrive beyond re-anchoring; the pages beyond §9; rewriting DESIGN.md (after the checkpoint, from the built picture); a scored round.

## Order

Scene engineer, `components/feed/scene/**`, one turn, in this order so a cut loses the end: §4, §3, §2, §1, the gourd, the ASK pose, the figure (if short: the rise and the hold, no scatter). Stage engineer, one turn: §5, §6, §7, §8's interface, §9, the plates, the twelve stills. Then the orchestrator takes the set and the five questions to the owner. This ruling claims neither QA nor his approval.

## Not checked

No render of anything here. Opened, 19 images: the ten references the brief names, round 10's seven frames, `src-a` E3 in both themes. Not opened: any code (so every "as built", the anchors, the Arm as one component and "one turn each" are guesses, the scene engineer's turn most of all); DESIGN §11 to §13; direction-03 and amendments 01 to 10 (cited through 11 and DESIGN); `docs/responsive-system.md`; AGENTS.md; any 320 px, V21 or V32 frame; the light E5c, E6 and E11; his link. Unknown: whether a 1.5u line carries the objects by night once fills fall dark; whether smooth light on flat tokens still reads as ink beside `owner-6`, or as a 3D render; whether the player at a third of the table still wins the 320 px frame; whether warm light on jade tokens muddies; whether the bar's record at 128c reads as a record or a logo; whether a DOM clearing in the mist sits well round a figure in the canvas; whether shards read as a figure with no face.

## Assumed

The print pass can light per pixel from a moving point, hold one shadow map and blur an emission mask without a new package. The crate holds on a longer table without breaking the fan, the disc's flight or the NOTES opening. "Vinyl header angle" means the record seen tilted, as the rubric reads it (question 3). A turning label that carries title and author meets E12. "The vinyl boxes" are the one crate and its sleeves. `top` for the gourd by night keeps the disc the brightest thing. The interface words `ENTER PLAY · ARROWS NEXT`, `ASK YOUR OWN` and `NOT AVAILABLE YET` are mine and state no fact. The ratios in §3 and every contrast figure are my reading of the frames, not measurements.
