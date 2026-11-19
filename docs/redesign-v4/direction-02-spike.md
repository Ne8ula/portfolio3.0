# Redesign v4 — direction 02, visual spike (main scene)

2026-11-19 · design lead · for one scene engineer. Build on `/v4-scene` and `components/feed/scene/` only. Nothing here is approved: the owner approves from the captures. u = min(vh/1080, vw/1500) CSS px; mm and axes as in `desk.ts`.

## 1. Palette

Nine tokens per theme, same roles, dark is the default. They replace `HEX` in `inks.ts` one for one (scene only; the DOM copies are a later batch).

| Token | Dark | Light | Replaces | Use |
|---|---|---|---|---|
| field | `#0A1310` | `#EAE5D6` | bed | the empty field |
| paper | `#CFCBB8` | `#FAF7EE` | sheet | sleeves, labels, cup; text and steam in dark |
| wash1 | `#435A4D` | `#DDE5D9` | row | lit ends (faces now `SHEET` on desk, tray, plinth); rim line in dark |
| wash2 | `#2F4439` | `#C3D6C7` | top | tops |
| wash3 | `#1B2A24` | `#9DB6A5` | topShade | shade faces, cast shadow; steam in light |
| ink | `#040807` | `#13251E` | ink | masses, line; text in light |
| jade | `#58D9A0` | `#0E9F6E` | jade | lit glass |
| jadeDeep | `#0F7F5A` | `#0A6B4B` | jadeDeep | unlit glass, glass edges, leaf shadow |
| warm | `#F0622E` | `#D4502A` | rule (retired; its faces take wash3) | see below |

- **Jade** is glass with light in it: platter mat, screen, tea; also the hover and highlight outline.
- **Warm** marks what is switched on: lantern shade and tassel, stylus head, now-playing dot.
- The only mixing allowed is the glaze of §4. No tenth colour, no `#000`, no `#FFF`.

## 2. Composition

Everything sits in one block, 1776u x 1080u, centred in the viewport. Block coordinates below (x from its left, y from its top). Field left and right of the block: 72 px at 1920x1080 (u 1), 536 px at 3440x1440 (u 1.333), 1032 px at 3840x1080 (u 1).

- **Camera.** Yaw −33°, pitch 31°, FOV 46° unchanged. Replace the paper solve in `solvePose`: slab-top centre (0, 570, 0) projects to block (1003u, 340u); depth set so the desk (slab, supports, rails) is 1000u ± 10 wide. Same pose in mm at every viewport, so ultrawide only adds field.
- **Limits.** Lowest foot no lower than y 860u; highest point no higher than y 48u; nothing clipped.
- **On the slab** (x ±900, z ±310): crate unchanged (x −820..−400, z −280..60). Deck plinth moves to x −225..225, z −150..210, platter centre (−40, 30), arm pivot moved by the same (+30, +120): the deck is central and nearest the front. Screen along the back edge behind it, x −340..360, z −300..−276. Lantern stand back right, base x 720..830, z −290..−180. Tea tray front right, x 520..820, z 30..210.
- **Biggest.** Crate with sleeves, then deck. The deck's screen box (plinth, platter, arm) is at least 1.25x the box of every object except the crate.
- **Name.** DOM label, `profile.ts` name, present display face: left edge at block x 0, cap height 96u, baseline 988u. Role: mono caps 16u, baseline 1024u. Paper in dark, ink in light.
- **Loop.** DOM label, right edge at block x 1776u, baseline 988u, a 420u window, mono 16u: warm dot, project title, a 24u gap, `profile.ts` name. It runs right to left in 4u steps, 12 a second; static under reduced motion; hidden when no record plays.
- **Field.** Nothing stands in it: only contact shadows and the floor glazes of §5. No field panel: at pitch 31° anything behind the desk taller than about 730 mm leaves the frame top. The bamboo glass is the low screen on the desk (§3).

## 3. Objects

Sizes in mm, x by y by z; round forms at 32 segments or more (no crease lines).

| Object | Action | Construction |
|---|---|---|
| Desk | re-tone | Shapes kept, including the front apron (the former supply box). |
| Crate, sleeves | re-tone | Covers repainted from the theme's tokens. |
| Deck, record, arm | re-tone | Platter top is lit jade. One new part: stylus head 12x8x10, warm, at the arm tip. |
| Lamp | redesign | Lantern on a stand, 9 parts. Ink: base 110x24x110; post 22x330x22 at the base's right end; arm 250x18x18 from the post top toward −X; cord r2 x 40; cap r34 x 14; foot ring r40 x 12. Lit warm: shade, a lathe of 9 profile points, widest r95 at mid height, 140 tall, centre (580, 800, −235). Tassel (the pull chain): cord 4x90x4 ink, block 12x46x12 warm. Shorten the post if the 48u limit fails. |
| Teapot | new | 6 parts, ink: lathe body r62 x 80; lid r34 x 12; knob sphere r8; spout cylinder r9 to r6 x 60, tilted 40°; bail handle, half torus R36 r5 over the lid. On a tray 300x10x180, ink with a wash3 top. |
| Teacup | new | 2 parts: lathe cup r30 at the rim, r18 at the foot, 36 tall, paper; tea disc r26, jade. |
| Steam | new | §4. |
| Model object | new | A table screen, 6 parts. Ink: two feet 30x20x70; bottom rail 700x16x24; top rail 700x10x16; caret decal 5x40 at the face's lower left. Lit jade: glass slab 680x300x10; front face carries the bamboo shadow (§4), edges jadeDeep. |
| Bridge, carriage, sheet | remove | `buildSheetStrip`, gantry, carriage, `tPrint`, sheet marks, the join. |

## 4. Ink treatment

**Pass.**
- Tone: `FAM_SCR` draws no lines. Weight 0, 1, 2, 3 becomes flat wash1, wash2, wash3, ink.
- Line: silhouettes and part boundaries 2 px x (0.5 + 1.1n), so 1.0 to 3.2 px; n is value noise 0..1, period 90u, keyed on screen position and part id, never on time. Creases 1 px x the same factor, dropped where n < 0.25 (dry break). The sample point wobbles ±0.6 px, period 40u.
- Line colour: ink. In dark, where both sides are wash3 or darker, a rim line instead: wash1, or the part's rim colour set at build (warm for parts within 450 mm of the shade, jade for the deck and the screen rails).
- Pooling: inside a wash face, the 3 px beside a line mix 35% toward the next darker token.
- Shadow: cast shadow on tops is wash3, its edge bled over 6 px (smoothstep on the filtered mask). Floor shadow is wash3 in light, ink in dark, bled over 10u.
- Grain: one static screen-anchored paper noise, ±3% luminance, over everything.
- Must not appear: line screen, dots, regular hatching, specular highlights, drop shadows, line noise that changes over time.

**Lit glass.** Three lit parts: shade, screen, platter. A lit face is its token, never brighter. Glow is a glaze in the print shader: pixels of field or a wash (never ink, paper or a lit face, so silhouettes stay hard) mix toward the part's colour by k = kmax x (1 − smoothstep(0, R, d)), d the screen distance to the part's projected box, R 1.2x its longer side, both passed as uniforms. No bloom pass and no extra target. Dark: kmax 0.30 on field; on the desk top 0.20 warm, 0.12 jade. Light: kmax x 0.4, and each lit face carries one 12 mm paper stripe.

**Steam.** Three ribbons per source (spout, cup): camera-facing strips of 12 segments, 160 tall, width 0–14–0, S-curve amplitude 18, cut into dry strokes by a noise threshold (hard edge, no alpha). Eight baked phases at 6 steps a second; one phase under reduced motion.

**Bamboo shadow.** One canvas-2D mask, 1024x512, baked at build: 5 clusters of 3 to 5 lanceolate leaves, 60–110 long, 12–18 wide, fanned 25°–70°, blurred 12 px. Face = mix(jade, jadeDeep, 0.55 x mask). Two copies of the mask drift ±5 mm on a 6 s cycle at 4 steps a second; static under reduced motion. No stems, no leaf geometry.

## 5. Light

- **Dark.** Lantern (warm, back right, above): glaze on the desk top under it, warm rim lines, and a floor glaze, kmax 0.14, an ellipse 1.5x the desk's length centred under the shade: this is the warm light around the scene. Screen (jade, behind the deck): glaze on the top between screen and deck, jade rim lines on the deck, floor glaze behind the desk, kmax 0.10. Platter (jade): glaze on the plinth top while a record plays. The shadow light moves to the lantern side, direction (0.45, 0.80, −0.40), so shadows fall toward the viewer's left.
- **Light.** `KEY` as now (upper left front), shadows wash3, floor glazes off, lit parts flat with glaze x 0.4.
- **H3.** Computed on linear luminance against wash2: warm at 0.20 gives 1.42:1, jade at 0.12 gives 1.55:1. Measured target 1.6:1 or less in every theme; 2:1 fails. If it fails, lower kmax first.

## 6. Chinese text

Typeface: Noto Serif SC, weight 900, SIL Open Font License 1.1, from Google Fonts (`next/font/google`), subset to the glyphs used. DOM text only in the spike.

Available now: 楚雨虹, the Chinese title in the Chu Yu Hong summary in `catalog.ts`. It follows the Latin title in the loop label at 20u when that record plays, and appears nowhere else.

OWNER TEXT slots, empty in the spike:
- **T1 name seal.** His name in Chinese, 2 to 4 characters. Warm 60x60 mm square at the screen glass's lower right. Spike: a 1 px warm keyline square.
- **T2 lantern.** The city's name in Chinese, ink, 60 mm tall, centred on the shade's front. Spike: nothing.
- **T3 display name.** His name in Chinese after the Latin name, same cap height, 32u gap. Spike: 220u kept clear.

## 7. Frames

Into `docs/redesign-v4/captures/spike-02/`:

1. `F1-dark-rest-1920x1080`
2. `F2-light-rest-1920x1080`
3. `F3-dark-playing-1920x1080`: Chu Yu Hong on the platter, arm in, loop label showing title, 楚雨虹 and name.
4. `F4-dark-rest-3440x1440`
5. `F5-crop-lantern-tea`: 800x800 px of F1 at 100%.
6. `F6-crop-deck-record`: 800x600 px of F3 at 100%.

## 8. Acceptance checks

Report each number; none is a rubric score.

1. **Lamp ratio** (H3 method) in F1, F2, F3: 1.6:1 or less.
2. **Tokens.** With grain off, count pixels in F1 and F2 that are not a token or a glaze of two tokens: 0 outside antialiased edges.
3. **Removed.** No bridge, carriage, sheet, holes, perforations or line screen in any frame; `uPeriod` and `tPrint` gone.
4. **Camera.** `info()` gives yaw −33, pitch 31, FOV 46 and the same pose in mm at F1 and F4; desk 1000u ± 10 wide in both.
5. **Subject.** Screen boxes in px for crate, deck, screen, lantern, teapot; deck at least 1.25x each of the last three. Attach F1 scaled to 320 px wide.
6. **Glow.** No channel above 245 in dark; no banding at 100% in F5; leaf mask visible on the screen face.
7. **Jade.** A hue of 110°–170° on the platter, screen and tea in F1 and F2.
8. `npm run lint` and `npm run build` pass.

## 9. Open points

- The model object and the bamboo glass are one object, the screen. If the owner wants them apart, the model needs its own object; none is designed here.
- No field panel and no tall light box (owner-4, owner-7): the frozen pitch and H2 rule them out.
- Steam and leaf drift move, and the brief lets only flat-ink parts move. Both are stepped flat shapes; confirm they count.
- Dark moves the shadow light to the lantern side; check that against H9 (a re-toning, not a second design).
- The lit platter brightens one token on a deck the owner asked to keep.
- The loop's author wording is undecided: the label shows the name with no added word.
- `paintCover` holds its own palette copy: pass the theme in, or the sleeves stay light in dark.
