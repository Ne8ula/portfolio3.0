# Redesign v4 — direction 02: Needle Drop, build spec

2026-11-19 · design lead · for the scene and stage engineers. Replaces `direction-02-spike.md` §2, §3 and §7–9; its palette (§1), ink (§4) and light (§5) stand except where §1 below changes them. Nothing here is approved: the owner approves look and feel from the working spike (§9).

Units: mm, axes as `desk.ts` (X right, Y up, Z to the front). u = min(vh/1080, vw/1500) CSS px. Block = 1776u × 1080u centred in the viewport; block points are (x from its left, y from its top). P = platter centre on the record's top, (−40, 649, 30). R = record radius, 151.

## 1. Corrections to the first spike

Tested on MAIN (§3), 1920×1080, dark, unless said.

| Item | First spike (F1) | Target | Test |
|---|---|---|---|
| Deck share | about 17% of frame width | deck box (plinth, platter, arm) 30–33% of frame width, its centre at 45–55% x, wider than every other object's box | `info()` boxes |
| Warm light | one patch behind the lantern | lantern hangs over the deck; warm rim line on deck, tea set and crate; warm floor wash under the desk; H3 ratio 1.6:1 or less | L2 method; rim pixels per object |
| Bamboo glass | 2.8% of the frame, five blurred marks | lit glass 7% of frame area or more; 5–7 leaf clusters in two layers (edge blur 2u and 14u); leaf luminance at most 0.65 × the glass; sway ±6 mm at 4 steps/s | clusters counted on the frame scaled to 320 px wide |
| Tea set | pot about 60 px wide | pot r100 × 128, cup r48 × 58, front right corner; three steam strokes rising 190 mm or more | boxes; stroke count |
| Glow | glaze by distance to a box: soft rectangles | glaze from a blurred silhouette mask of the lit parts; two flat steps (k and k/2); edge displaced ±12u by noise; ends within half the part's shorter side | no straight glow edge over 40 px |
| Line | sample point wobbles ±0.6 px | no wobble: a straight edge stays within 0.5 px of its fitted line; weight 1.0–3.2 px swelling and tapering over 200u or more, to 0 at free ends | 400% crop |
| Desk mass | Pi table with apron | §2; no one-token region of the desk over 12% of the frame | pixel count |
| Name | 山城 | 熊浩辰 | DOM |

The glow mask is one 480×270 target, baked when a shot is cut to or a lit part moves, and read by the existing print shader. It is not a bloom pass: no full-size target, no per-frame blur.

## 2. The desk

A tea table: one lit glass blade and two cantilevers stepping down from it. Ink look only: the floor plane moves to Y 270 and `TOP_Y` stays 570, so deck, crate and flight maths are untouched. 11 parts, boxes unless said.

| Part | Size and place | Tone |
|---|---|---|
| Blade | 560 × 740 × 36; x −290..270, y 270..1010, z −266..−230 | glass: front face above y 586 lit jade with the leaf shadow, below it jadeDeep; edges one jade line |
| Slab | 890 × 16 × 540; x −330..560, y 554..570, z −230..310; back edge let into the blade | edges ink with a jade rim line, top wash3 |
| Reflection | decal on the slab top, x −290..270, z −230..−60 | wash2: the lacquer's one flat reflection of the glass |
| Brackets × 2 | triangular fins 12 thick, 280 along Z, 120 deep, under the slab at x −200 and 180 | ink |
| Foot, contact | 700 × 20 × 420; x −360..340, y 270..290, z −330..90; contact shadow let out 22 | ink |
| Crate shelf | 470 × 12 × 360; x −780..−310, top y 450, z −190..170; tucked 20 under the slab's end | ink, top wash3 |
| Hangers × 2 | 20 × 104 × 20 at x −320, z −150 and 130, shelf to slab | ink |
| Lantern rod | 14 × 14 × 290 on the blade's top at x 200, reaching +Z: a second tonearm | ink |

On it: the deck where the first spike put it (plinth x −225..225, z −150..210), nothing else within 60 mm. Crate on the shelf (`buildCrate` gains dx 55, dy −120, dz 110, as `buildDeck` has). Lantern shade r80 × 120, warm, centre (200, 900, 40), on a 44 cord from the rod's end; its tassel toggles the theme. Tea tray 280 × 10 × 190 at x 250..530, z 100..290.

Freestanding: every shot's pose is in mm and the same at every viewport, so 21:9 and 32:9 add field only. No floor or backdrop geometry: the floor is contact shadow plus the warm wash, an ellipse 1500u × 420u ending inside the block.

## 3. Shot list

One shot per state. C = camera, T = target, mm; FOV vertical, f = 540u / tan(FOV/2). Poses are computed by hand from §2 and `deck.ts`, not rendered: the scene engineer may move C or T up to 80 mm to pass the frame test and records the result in `shots.ts`. Rect = the text rect in block points; under it every pixel is the field token (the wash of §4 covers what the shot does not leave empty).

| Shot · state | C | T | FOV | Frame test (V16) | Rect |
|---|---|---|---|---|---|
| MAIN · `/` | −929, 1344, 1528 | −48, 632, 2 | 30 | §1 deck row; the whole desk inside the block | 48,110–520,470 |
| CRATE · `?view=crate` | −796, 985, 1303 | −796, 660, 0 | 30 | crate box 600–660u wide, left edge at block x 900 or more; raised cover 440u or more; the deck's left end at the right edge | 48,110–860,970 |
| DECK · `?record=` | −40, 1450, 206 | −40, 649, 206, up −X | 30 | disc a circle 760 ± 10u, centre block (1330, 540); parked arm along the top, pointing left at the text | 48,110–600,970 |
| 壹 GROOVE | 230, 700, 60 | −40, 655, 170 | 40 | label an ellipse 420u or wider on the far rim, right of 55% x; sleeves on the horizon | 48,110–700,930 |
| 贰 GLASS | 40, 668, 300 | −150, 800, −248 | 40 | lit glass 45% of the frame or more; arm an ink silhouette on its left edge | 980,150–1728,800: ink text on the glass, no wash, leaves held clear |
| 叁 OVERHEAD | −129, 1149, 182 | −129, 649, 182, up −X | 30 | quarter disc, P at block (1500, 900); band arcs 64u wide; stylus in frame | 48,110–780,970 |
| 肆 LANTERN | −300, 690, 360 | 110, 790, 30 | 40 | shade 300u or taller in the right third; its warm rim line on the record | 48,110–700,930 |
| 伍 TEA | 640, 700, 330 | 150, 650, 120 | 40 | pot and steam in the right foreground, disc beyond | 48,110–700,930 |
| ASK | −40, 1348, 173 | −40, 649, 173, up −X | 30 | jade disc 870 ± 10u, centre block (1300, 540) | 48,110–560,970 |

Tests, per shot, lettering hidden: `info()` reports the shot name, pose and object boxes; the pose is equal in mm at V16, V21 and V32, and nothing trips H2's "a clipped object or chrome"; the frame test holds; 99% or more of the rect is the field token (GLASS: 97% jade); the record or the deck is the largest lit thing. With lettering: body text 7:1 or more on its ground (GLASS in light: 4.5:1).

## 4. Transitions

No change of shot is a bare cut. Three devices, flat and hard-edged:

- **Iris.** The next shot opens through a circle growing from a named scene point in 6 steps, its edge a 10u jade line trailed by three 2u grooves at 14u pitch: a groove crossing the frame. One full-size target holds the outgoing frame for the cut only. Back closes it.
- **Whip.** C and T travel in mm on `easeOut`; the object followed stays within 200u of the frame centre.
- **Wash.** A field-token shape drawn last by the print shader: the rect let out 32u, its scene-side edge displaced ±14u by the line noise. It brushes in from the frame edge in 4 steps, 160 ms. No alpha.

| Change · input | What moves | Time |
|---|---|---|
| Arrive · none | MAIN, platter turning; name slams at 0.4 s, 熊浩辰 0.9, role 1.2, cue `PICK A RECORD` on the crate 1.6. Input is live from frame 1 | 2.0 s |
| Crate open · click the crate | sleeves fan; iris from the crate to CRATE. Browsing: the sleeve lifts (`LIFT`), numeral and title cut | 0.3 s |
| Choose · click, Enter, 1–6 | whip CRATE to DECK behind the flying disc, landing with it; 渝 stamps | 0.7 s |
| Arm cursor · pointer, ↑ ↓ | arm to the band in 3 steps; on the third the band lights and its name cuts in | 0.12 s |
| Needle drop · click, Enter | stylus dips 100 ms; iris from its tip to the track's shot; wash; slate, then text (§6) | 0.4 s; text by 0.8 s |
| Track to track · ← → | text struck out in 2 steps; iris from P; then as needle drop | 0.4 s |
| Ask · `Q`, the jade disc | jade disc flies from its slot to the platter; whip to ASK; 问 sets | 0.6 s |
| Next record · `N` | iris to DECK as the disc flies home, crossing the next in the air | 0.7 s |
| Back · Esc, the labelled control | the same, closing: track to DECK 0.3 s; DECK to CRATE with that sleeve up 0.5 s; CRATE to MAIN 0.3 s; ASK to the shot it left 0.4 s | 0.5 s or less |

Tests on `info()` (`shot`, `busy`) and frames:

- Skip: fire each change and press a key 50 ms later; the next frame gives the target shot, `busy` false and the key's effect.
- Time: `busy` lasts the Time cell plus one frame at most.
- Reduced motion: every row is one cut; the next frame equals the frame 1 s later.

## 5. The disc as menu

Radii in mm from P: lead-in 151–146, five bands of 16, run-out 66–59, label 59. Names are working labels; fields are the catalogue's, in order; an absent field leaves no row.

| Band | r | Name | Fields |
|---|---|---|---|
| 壹 | 146–130 | WHAT IT IS | title, category, date, status, tagline, summary |
| 贰 | 130–114 | THE PROBLEM | problem, constraints, team |
| 叁 | 114–98 | THE WORK | role, contributions |
| 肆 | 98–82 | OUTCOMES | outcomes |
| 伍 | 82–66 | MADE WITH | tools, skills, links |

- **Bands.** Wash2, parted by 1 mm ink grooves; under the stylus flat jade, no glaze.
- **Arm.** One yaw per band, the stylus tip within 2 mm of the band's mid radius (`info().stylusR`).
- **Mouse.** The pointer's distance from P picks the band, 2 mm hysteresis; a click drops on it.
- **Keys.** ↑ ↓ step a band, 1–5 jump, Enter or Space drops. In a track: ← → track, ↓ ↑ bar; `F`, `N`, `Q`, Esc as §4 and §8.
- **Touch, assistive.** The rect lists the five tracks as real buttons, rows 56u and never under 44 CSS px: focus or a tap moves the arm, a second tap drops. Test at 1024×768.
- **Drop.** Track and bar go into `history.state` under the same URL, so browser back equals Esc.
- **Bars.** A section that overfills its rect splits at field, item or sentence ends. Per bar the stylus steps 14/n mm inward; the counter reads `2/3`. Test: no bar of the six projects overflows its rect at V16.
- **柒 捌 玖.** Blank sleeves: numeral and `NOT YET PRESSED`. Keys 7–9 or a click shake the sleeve ±8 mm three times in 240 ms; URL and shot hold.

## 6. Lettering

All text is selectable DOM inside the shot's rect; it arrives, then rests still. Families as DESIGN.md plus `--font-han`.

| Role | Size | Use | Arrives |
|---|---|---|---|
| Display | 96u heavy caps; the name 120u | name, record title, track name | slam: 140% for one step, then 100% over a 6u rule drawn in 3 steps |
| Numeral | 96u han, jade | record and track numbers | slate: 720u tall in wash2 for 2 steps, then cut to rest |
| Body | 24u on 36u, 16 px or more | catalogue text, answers | a line per 30 ms step, no fade |
| Label | 14u caps, 11 px or more | controls, counters, English labels | cut |

- **Tie.** A 1.5u jade leader from the stylus tip (`anchors().objects.stylus`) to the track name's baseline.
- **Chrome.** Top edge, block y 40, right: `RECORDS`, `CONTACT`, theme. The way back at (48, 64), named for where it leads: `BACK TO THE CRATE · ESC`. `SLEEVE BACK · F` at the rect's foot.
- **Loop.** The label texture carries the title on its upper arc and `ALEX XIONG` on its lower. A DOM line under the track name, with a warm dot, cuts between the title and `Alex Xiong` each turn; both at once under reduced motion.
- **Seal.** Warm square 56u, 渝 knocked out in field; stamps in 2 steps beside the title in DECK.

Chinese text, each beside its English label: 壹–陆 on sleeves, spines, the `RECORDS` index and the CRATE slate; 壹–伍 on track buttons and slates; 柒 捌 玖 on placeholder sleeves; 问 on the jade disc and in ASK; 答 over each answer; 渝 the seal; 熊浩辰 at 40u beside the name on MAIN and the §8 sheets. Test: every han code point in DOM and textures is in this set.

## 7. The model disc

- **Rest.** A clear jade disc, r 151, label 问, standing in a slot in the slab behind the tea tray: centre (440, 715, −150), facing +Z. Hover: jade outline, `ASK · Q`.
- **Ask.** In ASK it lies on the platter: over a record it answers on that project, on an empty platter on Alex. Its five bands (§5) are the ready questions; the needle drop asks. While the model writes the leaves sway at 8 steps/s; the answer sets under 答.
- **Pressed.** Fields word for word, no model call, headed `PRESSED · WORD FOR WORD`. Test: equal to the source string.
- **Improvised.** The model's prose from `catalog.ts`, `profile.ts` and the settled resume text, every bar headed `IMPROVISED · WRITTEN BY THE MODEL`. `DREW ON` names its sources; over a record those bands light through the disc. Test (H6, L5): every number, link and title occurs in the source, or the pressed fields show instead.
- **Unavailable** (no key, error, 8 s): the disc lies unlit, leaves still: `NOT CUT YET — THE PRESSED TRACKS STILL PLAY`. Pressed questions still answer. Test (H10): force each failure and capture it.

**DRAFT ready questions, not approved: the owner edits them.**

1–3 pressed, 4–5 improvised; sources in brackets.

| | Over a record | Empty platter |
|---|---|---|
| 1 | What is this, in one line? (tagline) | Who is Alex? (`summary`) |
| 2 | What did Alex do on it? (contributions) | What does he do? (`capabilities`) |
| 3 | What came of it? (outcomes) | How do I reach him? (`links`) |
| 4 | What made it hard? (problem, constraints, team) | How did he get from games to HCI? (`about`) |
| 5 | What does it show a hiring team? (contributions, skills) | Where has he studied? (resume education lines, no GPA) |

## 8. Sleeve back and phones

One sheet: cover, title, 渝, the five tracks in order, next and previous record; it alone may scroll. `F` or `SLEEVE BACK` turns the sleeve over in 4 steps, 0.4 s, and pushes `/projects/<slug>`; Esc turns it back. Opened directly it is server-rendered, no canvas. The recruiter version is the profile over the six sheets. Under 768 CSS px every route is its sheet under a still of the desk 56vw tall (MAIN over the recruiter sheet on `/`, DECK with its record over a project). Test at 390 px: the first screen gives axis 5's "title, what it is, role, date and a link".

## 9. Motion spike scope

`/v4-scene?look=ink`, `songofmaka` only. Real: MAIN, CRATE, DECK, 壹, 叁 and every §4 row between them, with skip and reduced motion. Stubbed: 贰 肆 伍 use 壹's shot; ASK gives one pressed answer; other sleeves shake; no `F`, theme or phones.

- Stage: `contract.ts` first (`setShot`, `setBand`, `info`), then new `stage/lettering.tsx`, `stage/disc-menu.ts`.
- Scene: new `scene/shots.ts`, `scene/iris.ts`; `feed-scene.ts`, `deck.ts`, `desk.ts`, `shaders.ts`; the harness mounts the lettering.

Accept: §3 tests for those shots, §4 tests, §5 bars test, lint, build.

## 10. Open points

For the owner: look and feel, from the spike; the draft questions; the track names; whether resume education lines may be shown; the five unsettled resume points, left out until then; facts for 柒 捌 玖; the OpenAI key and a spending cap.
