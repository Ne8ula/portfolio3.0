# Redesign v4 — scoring rubric

**Revision 3**, written on 2026-11-23 at the owner's direction
(`owner-direction-06.md`, `owner-direction-07.md`: "a fresh new round of
rubrics"; asked whether he would approve a draft, "Yes, approval not
necessary"). It replaces revision 2.3, kept as `rubric-2.3.md`, which
scored rounds 3 to 9; those scores are not comparable with scores under
this revision. What changed is listed at the end. It does not change
afterwards except by his word. Revision 2.3 was fixed on 2026-11-19
(`owner-direction-02.md`). Revision 1
(2026-11-18, commit `6ba81f1`) scored the baseline and rounds 1 and 2;
those scores are not comparable with scores under this revision.
Revisions 2.1 and 2.2 reword H6 for the owner's later decisions that the
model object writes freely and draws on his resumes; revision 2.3 adds
his placeholder records to the sources; nothing else differs from
revision 2. Finish
line (owner): every axis at 9 or above. References are the captures in
`docs/redesign-v4/refs/`, cited below by file name without `.jpg`. The
owner's own pictures in `refs/owner/` are cited the same way where a
clause names them; the reviewer opens them.

## Owner's sources (revision 3)

Set by the owner on 2026-11-19 and made exact on 2026-11-23 (direction 07). They are what "this site's own" means
wherever an anchor or a cap says so.

- **Subject:** vinyl records and the record player are the main emphasis.
  The record boxes do not sit on the ground, and neither they nor the
  player are oversized; the objects have space between them.
- **Place:** Chongqing: bamboo (a bamboo screen behind the desk, not a
  few leaves), tea, and a city fused with technology.
- **Music and tech:** jazz on the records; technology, language models
  above all, in the look and as a working object on the desk that answers
  questions about the projects: a 问 gourd (d07-6-gourd) from which, when
  clicked, a figure rises as a genie leaves a lamp, made of glowing
  fragments that form and shift (d07-2 to d07-5), with its own camera
  move and its own interface.
- **Rendering:** the ink shader, kept, and made minimal and modern: ink
  line "with ink strokes at the important stuff", "just some of them
  placed strategically"; the reference is chiefly
  owner-6-glass-pagoda-silhouette. "Too busy" is the fault to avoid.
- **Light:** dark by default, lit in real time, not "baked in": the jazz
  bar of owner-8-red-lantern-interior, "with the objects" glowing as
  owner-1-glass-turntable does. The floor is not "weirdly colored and
  shadowed".
- **Interface:** minimal, with the glass detail of owner-6. The top bar
  is a record seen at an angle, turning, with one big pointer that moves
  between the choices; Night/Day is its own display, apart from them.
  The tonearm is not repeated on every control. No idle cue. The same
  information is not repeated where it is already in view. Ordinary
  components may be used where they serve, made of this site's material:
  an overlay's scrim is mist, as in Chinese traditional painting, not a
  shade.
- **Removed:** the printing idea. No print bridge, hanging sheet, pin-feed
  paper, sprocket holes, perforations or punch-card furniture. Also removed (direction 07):
  wavering or squiggly edges on the chrome, and `PICK A RECORD`.
- **Themes:** light and dark, both required; dark is the default and the
  light theme is tuned second.
- **Sound:** a record on the deck shows a title and author that loop; audio
  itself may come later and is not scored.
- **Audience:** people who look at inventive portfolio design, and
  recruiters judging the owner as a product designer and creative
  technologist.
- **Placeholder records:** the crate may hold records for projects the
  owner has yet to add. Each is visibly marked as not yet available,
  states no fact and opens no page. "The six" below means the six
  catalogue projects; a placeholder is neither counted among them nor a
  break in the vinyl road under H1.

## Scale

Integers 1–10. An anchor is awarded only when every clause in it is visible
in the evidence; 4, 6 and 8 mean the lower anchor is fully met and the upper
one partly. **9 means: placed beside the five references, the candidate does
not look weaker on this axis.** 10 means it would join the reference set. A
clause that cannot apply (no reference shows such a view, say) is marked n/a, not failed.

## Evidence set

V16 = 1920×1080, V21 = 3440×1440, V32 = 3840×1080. "Themes" = light and
dark; both are required (H9). A manifest maps capture files to these IDs each round. A
view the build does not have is recorded as absent and scored as absent; a
view that exists but was not captured gives no score.

| ID | Capture | Viewports | Themes |
|----|---------|-----------|--------|
| E1 | First paint, and the loading screen at its ready state | V16 | one |
| E2 | Entry transition: start, middle, end frames | V16 | one |
| E3 | Main view at rest, 10 s idle, pointer outside the window | V16 V21 V32 | all |
| E4 | Main view, pointer over a primary interactive object | V16 | one |
| E5a–d | Vinyl: crate browse / record chosen / record on deck with project info / project opened from the deck | V16; E5c also V21 V32 | E5c all |
| E6 | Project page, first and one scrolled screen, two different projects | V16; first screen also V21 | first screen all |
| E7 | The view where all six projects can be seen or counted | V16 | one |
| E8 | Every other destination in the navigation (about, contact, …) | V16 | one |
| E9 | Recruiter version, renderer failure forced: first and one scrolled screen | V16 V32 | all |
| E10 | The frame after going back from E5d/E6 to the main view | V16 | one |
| E11 | The model object: the gourd at rest on the desk, the figure part-risen, the figure risen with its interface, and one question answered (four ordered frames) | V16 | all |
| E12 | A record on the deck: two frames about 2 s apart showing its title and author looping | V16 | one |
| E13 | Light in real time: two frames of the main view between which a light has moved or changed (the lantern swung, lit or dimmed), nothing else changed | V16 | dark |
| L1 | Input log E3 → E5d → E10: each input and what visibly changed | — | — |
| L2 | Lamp measurement on E3 V16, each theme (method under H3) | — | — |
| L3 | `git diff main -- lib/projects/catalog.ts lib/portfolio/profile.ts` | — | — |
| L4 | Baseline E3, E5c, E6, E9 beside the candidate's, same viewport | — | — |
| L5 | Three questions put to the model object and its answers, verbatim, beside the catalogue text they draw on | — | — |

## 1. Impact

What the first five seconds do: the way in (E1–E2) and the first interactive
frame (E3) — one idea, one subject, a name. Not craft across all views
(axis 6) and not the originality of the chrome (axis 3).

- **3** — No focal subject: E3 is a page of text or its parts compete
  equally; at 320 px wide nothing is identifiable.
- **5** — A subject exists, but the frame is filled edge to edge or evenly
  lit and needs a caption; E1 is a stock spinner or progress bar.
- **7** — Clear subject and mood, but the idea takes more than a sentence,
  or clutter shares the frame, or name and role are unreadable in E3, or
  E1–E2 are unrelated to what follows.
- **9** — E3 is one idea statable in under ten words, as "a desk on a disc
  in blue" (robin-a), "a signpost is the menu" (hirotos-a), "a glowing
  handheld on black" (contra-a), "a name in ASCII on a desktop" (garnier-a).
  One subject on an uncluttered field, silhouette identifiable at 320 px;
  beside owner-6-glass-pagoda-silhouette the frame is as spare: nothing in
  it a viewer would call busy, the objects with space between them, the
  record boxes off the ground, neither they nor the player out of scale
  with the tea set;
  name and role readable in the same frame (hirotos-a and robin-a top left,
  garnier-a `me.md`). E1–E2 set up the same idea. For the candidate the
  subject is the record player and its records: nothing in E3 outweighs
  them, and at 320 px the frame reads as a turntable with records. Holds
  at V21 and V32 (robin-3440x1440, robin-3840x1080).
- **10** — As 9, and the frame is alive before any input in a way that is
  the idea itself (hirotos-a→b: the light changes, the sign text runs;
  garnier-a→b→c: the wordmark resets to new words), and at 320 px E3 cannot
  be mistaken for any reference or for the baseline.

Evidence: E1, E2, E3 (all viewports and themes), E3 downscaled to 320 px.

## 2. UI flow

How clearly and cheaply a first-time visitor gets from first paint to a
project and back: cues, steps, orientation, return. Ease only — a plain nav
bar can score 9 here; whether the mechanism is original is axis 4.

- **3** — A dead end or trap: a state with no visible way back, an entry
  that cannot be skipped and exceeds 10 s, or projects reachable only by
  finding an unlabelled hotspot.
- **5** — Everything reachable, but by guessing: no sign in E3 of what can be done, no sign of
  current place, return only by browser back, or more than five inputs from
  E3 to project content.
- **7** — Cue and return exist, but L1 has an ambiguous step (an input with
  no visible change, or no signal of the next action), or projects and
  contact have no direct route that skips the 3D path.
- **9** — E3 needs no caption to start: the owner removed the idle cue,
  so the first action is evident from the picture and the bar alone
  (hirotos-a: the signs are the menu), and interactive things signal on
  hover with the action named (E4). The vinyl path reaches project content in at most four
  inputs, each with a visible change (L1). Current place is always shown
  (contra-c "STEP 01 — 04"; hirotos-a HOME highlighted). Every non-home
  state has a labelled return (robin-c "Back to desk"). Contact and the
  project list are each one input from E3 without the 3D path (robin-a
  Contact, hirotos-a text nav, garnier-a icon column). E10 lands where the
  visitor left.
- **10** — As 9, and first paint to interactive E3 needs at most one input
  and about five seconds; the next project is reachable from a project
  page; E10 restores the exact prior state (same record selected).

Evidence: E1–E6, E8, E10, L1.

## 3. UI uniqueness

How far the interface furniture — headers, navigation, labels, cards,
buttons, cursor, page layouts — is this site's own, **judged from stills
only**. What happens in use is axis 4; how well it is made is axis 6.

- **3** — Template furniture: top nav bar, rounded cards, pill buttons,
  stock icons; a cropped header could belong to any site.
- **5** — Own colours and fonts on conventional components, or the standard
  3D-portfolio kit unchanged (floating tags, glass panels, corner brackets,
  terminal boot text).
- **7** — One distinctive device (a label system, a card form) in the main
  view while project pages, dialogs or the recruiter version fall back to
  conventional furniture; or the idiom is plainly borrowed from one
  reference (an OS desktop after garnier-a or robin-c).
- **9** — One idiom of the site's own covers all chrome in E3–E9, as each
  reference does with its own: garnier-a (menu bar, `me.md` window, icon
  column, start button are one OS); hirotos-a (destinations printed on the
  signs; ruled BASE / FOCUS / INDEX metadata); contra-c (the form lives on
  the device screen; bracketed [ON] [OFF] [DIAL] [SPEAKER] legends on the
  body); robin-c (taskbar and "Back to desk" inside the CRT); collectui-a
  (monospace labels as solid chips). For the candidate the idiom comes from the
  owner's sources (records and the player, minimal ink and glass after
  owner-6, Chongqing, the language model), each chrome device traceable
  to one of them. The top bar is one record at an angle, turning, with
  one pointer that moves between the choices; Night/Day stands apart as
  its own display; chrome edges are clean. An ordinary component (an
  overlay, a list, a tooltip) may be used where it serves, made of this
  site's material: an overlay's scrim is mist, not a shade. Crop
  test: any 400×300 crop containing interface furniture (a control,
  label, header, index, frame or divider) from E3, E5c, E6, E9 and E11 is
  attributable to this site and to no reference. One standard for every
  reviewer: the crop is judged with E3 and E6 in view; it passes when its
  forms, type roles and palette are this site's and no reference's. A
  crop that holds only words, rules or dividers of the bar is judged as
  running text is. A crop of running text
  alone is judged on type roles and palette only; the test never requires
  hardware or ornament inside a paragraph, row or cell.
- **10** — As 9, and the idiom reaches states usually left default
  (loading, hover, focus, scrollbars, empty, error) and is outside the
  references' families (OS desktop, street signage, handheld device, hex or
  flow-field poster).

Evidence: E1, E3, E4, E5c, E6, E8, E9, E11 at V16, chrome regions at 100%
zoom.

## 4. Website flow / interaction uniqueness

Whether the way the site is operated over time — entry, navigation
mechanic, object responses, transitions — is original, **judged from
ordered sequences only**. Ignores how easy the path is (axis 2) and how the
chrome looks in a still (axis 3).

- **3** — Scroll and links; any 3D is background.
- **5** — Objects are hotspots: a click opens a standard overlay, modal or
  route, and the same handler could sit behind any object. Entry is a
  generic loader and a fade.
- **7** — One bespoke physical mechanic (the vinyl sequence) works and is
  distinct, but it is a side attraction beside ordinary navigation, or the
  entry and other objects are generic hotspots, or state changes are cuts.
- **9** — The subject is the navigation and answers in kind, as in
  hirotos-a→c→d (the post turns to present the CONTACT sign, the light
  cycles, eyes appear on the round sign), contra-c→d (the dial on the body
  moves the selection on its own screen; ACCEPT advances), robin-a→c
  (entering the computer puts the visitor inside its desktop, where the
  work is), garnier-c/d (the pointer disturbs the ASCII wordmark in green).
  For the candidate: crate → record → deck → project is the main road to a
  project and E5a–d each show a different physical response; E1–E2 belong
  to the same fiction; the model object is the 问 gourd: clicking it lets a
  figure of glowing fragments rise out of it with its own camera move
  (the manner of d07-2 to d07-5, not their content), and that figure
  answers (E11), not a chat widget laid over the scene; an overlay
  arrives on mist, not on a shade; a record on the deck shows its title and author looping
  (E12); at least one further response beyond these is specific to this
  site.
- **10** — As 9, and the core mechanic is statable in one sentence that
  fits none of the five references, with no step in E1–E10 falling back to
  a generic page transition.

Evidence: E2, E3→E4, E5a–d, E10, E11, E12 as ordered frames or video, and
L1.
Unordered stills are not evidence for this axis.

## 5. How the projects are presented

What the visitor sees of the six projects: as a set, on the way in, and on
their own pages, including legibility of the approved facts. The mechanics
of getting there belong to axes 2 and 4.

- **3** — Titles and paragraphs with no per-project identity; or facts
  readable only inside a canvas or texture; or fewer than six reachable.
- **5** — One template with swapped text; covers are placeholders or near
  identical; the project page reads as a different site from the scene.
- **7** — Each project has its own cover and a page with clear hierarchy,
  but the page is a conventional article, or the record-to-page handoff is
  a hard cut that drops the cover's identity, or the six are never seen
  together.
- **9** — (a) Set: all six visible or countable in one view with distinct
  covers and names, as garnier-a's column of eight named thumbnails or
  robin-c's Works / Personal projects folders. (b) Identity: covers are
  different compositions in one language, as collectui-a–d are four posters
  in one type and palette. (c) Handoff: the chosen record's art, colour or
  title is on screen in E5c and still on the first screen of E5d/E6.
  (d) Page: the first screen of E6 gives title, what it is, role, date and
  a link in the catalogue's words, in the site's idiom rather than a bare
  article (robin-c keeps the work inside the CRT; contra-c keeps content on
  the device). (e) Next or previous project from the page.
- **10** — As 9, and each captured project page has a composed element
  particular to that project while staying of the set (collectui-a against
  collectui-c), and E7 lets the six be compared by title, role and one line
  on a single screen.

Evidence: E5b–d, E6, E7, E9 (projects section), L3, and the catalogue text
for the two captured projects. No reference capture shows a project detail
page, so clause (d) and the 10 anchor are absolute criteria.

## 6. Overall aesthetics

Craft visible in each still, frame by frame: composition, palette, type
setting, rendering and light, finish. Whether the first frame has an idea
is axis 1; whether frames match each other is axis 7.

- **3** — Defects in the main view: blown or clipped light, muddy contrast,
  aliasing, z-fighting, text collisions, intersecting or floating geometry,
  five or more competing hues.
- **5** — Clean but default: stock PBR under even light, no decided palette,
  type in one size band, frame filled rather than composed.
- **7** — Decided palette and light and a good main view, but a secondary
  view or theme is a tier below, or two to three finish flaws show at 100%,
  or type has no display scale.
- **9** — Every required capture stands as a still. Neutrals plus at most
  three hues, jade doing visible work (robin-a: two tones; contra-a: one
  purple family on black; hirotos-a: yellow, blue, red on white and chrome;
  collectui-a: indigo, periwinkle, grey). A nameable rendering treatment
  (robin-a ink line and grain; contra-a gloss with a soft screen glow); for
  the candidate, ink line with a few ink strokes placed where they
  matter, minimal and modern: a viewer shown E3 beside
  owner-6-glass-pagoda-silhouette places them together and calls nothing
  in E3 busy, wobbly or overworked; no halftone or line screen; the
  bamboo screen stands behind the desk as a screen; the floor is one
  clean ground.
  Light has one readable direction and nothing clips (robin-a: the cone is
  drawn in the air and the desk under it is not hot; contra-a: the screen
  glows without blowing out). Dark is the default and its light is the
  jazz bar's: warm light from the red lantern falling off across the
  scene as in owner-8-red-lantern-interior, glass and records glowing as
  in owner-1-glass-turntable, computed in real time (E13: when the light
  moves, the lit surfaces answer). Type at two clearly separated scales
  (contra-a headline against its small-caps cue; hirotos-a name against
  metadata). Subject in deliberate empty field. No finish defect at 100% in
  the cited regions. True in dark; the light theme, tuned second, shows
  no defect and is the same design re-toned.
- **10** — As 9, and E3 or E5c with the chrome ignored holds as a poster
  beside collectui-a–d, and edges and materials hold at 200% on E3 V21.

Evidence: E3 (all viewports and themes), E5c, E6, E9 at 100% zoom; E13;
L2; owner-6, owner-8 and owner-1.

## 7. Visual consistency

Whether every view, state, theme and viewport belongs to one system:
palette, type roles, label style, texture, edge treatment, spacing. It does
not ask whether the system is good (axis 6): uniformly plain scores high
here and low there.

- **3** — Views look like different sites (a 3D scene, then a default
  document page); palette or type changes between views.
- **5** — Shared colours and fonts, but headings, buttons and labels are
  built differently per view; themes are two designs, not one re-toned;
  project or recruiter pages are a plainer tier.
- **7** — One token set everywhere with one or two outliers: an off-system
  view or state (loading, a dialog, recruiter), DOM colours that do not
  match the 3D materials, or chrome margins and scale drifting at V21/V32.
- **9** — A contact sheet of all required captures reads as one set, as
  robin-a beside robin-c (same blue, bone, grain and typeface in scene and
  desktop), contra-a beside contra-c (same headline type, purple and pill
  forms across steps), hirotos-a/c/d (sign lettering agrees with page
  lettering from every angle), collectui-a–d (four compositions, one
  language). At most three type families; one label style; 3D and DOM share
  the palette; E9 passes axis 3's crop test; at V21 and V32 the chrome
  keeps its V16 margins and the subject keeps its composition in a wider
  field (robin-3440x1440, robin-3840x1080).
- **10** — As 9, and the reviewer names three places searched for a break
  (focus states, scrollbars, loading or error states, the smallest label)
  and cites the capture showing the system holds in each.

Evidence: E1–E12 on one contact sheet; E3, E5c, E9 at V21, V32, all themes.

## Hard caps

Applied after the anchors, whatever they say. Record raw and capped scores.

| # | Condition and test | Caps |
|---|--------------------|------|
| H1 | **Vinyl broken.** In E5a–d and L1 from a browser run of this round, any of crate → record → deck → project is missing, does not respond, or does not end on that record's project. | Axes 4, 5 at 4; axis 2 at 5 |
| H2 | **Desk or ultrawide unfinished.** At V21 or V32 (E3, E5c, E9): no desk, or a desk without modelled sides, back, supports and ground contact (robin-3440x1440 shows drawers, legs, chair, cast shadow); an open or missing face; a floor or backdrop edge ending inside the frame; a clipped object or chrome; stretched content; or a blank unlit region the V16 frame does not have. A deliberate field around a grounded subject (robin-3840x1080) is not a void. A form drawn to run off the frame's edge in the same way at V16, V21 and V32 is a bleed, not a clip; a form whole at V16 and cut at V21 or V32 is clipped. | Axes 1, 6, 7 at 6 |
| H3 | **Hot light pool.** L2, on linear luminance: A = mean of the brightest patch covering about 5% of the visible desk top; B = median of the desk top excluding objects and their shadows. A:B above 3:1 in any theme (the old pool was about 8:1; revision 2.3 allowed 2:1, raised here for the owner's real-time jazz-bar light), or any desk-top region clipped with surface detail lost; or the lamp object is the baseline model. | Axis 6 at 6; axis 1 at 7 |
| H4 | **Restyle, not redesign.** In L4, three or more of these five are unchanged from the baseline: camera position and framing; object set and arrangement; entry sequence structure; chrome and HUD layout; material and type look. Not applied when scoring the baseline itself. | Axes 1, 3, 4 at 6 |
| H5 | **Recruiter version plain.** E9 is an unstyled or default document: it fails axis 3's crop test, by the one standard written there, or lacks the system's palette, type roles and label style. If E9 is blank, an error, or absent, axis 2 is also capped at 5. | Axis 7 at 6; axes 3, 5 at 7 |
| H6 | **Facts altered or invented.** L3 shows a changed public string, or any capture shows a project or profile fact (title, role, date, client, metric, outcome, link, description wording) that differs from or is not in `catalog.ts` / `profile.ts`. An answer from the model object (E11, L5) is free prose in its own wording by the owner's decision, so its wording is not tested; any title, role, date, client, metric, outcome or link it states must still be in the two files or in the resume text the owner supplied as the model's source. In-world decoration that cannot be read as a claim about the owner or a project is not a fact. | Axis 5 at 3 |
| H7 | **Jade absent.** No green of the jade family (one the reviewer would name jade or green, hue roughly 110°–170°) doing a job in E3, E6 and E9 in every theme. | Axes 6, 7 at 6 |
| H8 | **Unrelated idiom.** The reviewer states the site's idiom in one sentence and names the owner's source behind each chrome device in E3, E6 and E9. Trips when a governing device has no such source (printer paper, punch cards, an OS desktop), or when a print bridge, hanging sheet, pin-feed paper, sprocket holes or perforations appear in any capture. | Axes 1, 3 at 6 |
| H9 | **One theme.** Light or dark is missing, is not reachable by a visible control, or is a second design rather than a re-toning of the first. Dark is the default; the light theme may be the plainer of the two. | Axes 6, 7 at 7 |
| H10 | **Model object absent or dead.** E11 is missing; or the model object is not the gourd and the figure that rises from it; or it is a generic chat panel outside the scene's fiction; or a question in L5 gets neither an answer nor a designed unavailable state. | Axes 3, 4 at 7 |
| H11 | **Too busy** (owner, directions 06 and 07). Any of: an idle cue caption in E3; more than one tonearm or pointer in the chrome of one view; a wavering or squiggly edge on any chrome; ink strokes or washes on every face of the table or the player, or a wobble on every edge, in E3; the record boxes on the ground. | Axes 1, 6 at 7 |

For H6 in Round 16 and subsequent reviews, retain the full L3 comparison against main and apply [owner direction 24](owner-direction-24.md). The two exceptions are the previously authorized Chinese name and Draft B About text. Every other change remains subject to H6.

## Reviewer rules

1. Every score cites capture file and region ("E3 V32 dark, right third")
   and the reference capture it was placed beside; without both it is void.
2. Scores are absolute against the references, never relative to an earlier
   round; effort and improvement earn nothing.
3. Open the captures. A builder's description, a file name or a manifest
   entry is not evidence; where a claim and a capture disagree, the capture
   wins.
4. If a required capture cannot be opened, or an L item an axis or cap
   depends on is missing, give no score for that axis and name the missing
   item. Do not estimate.
5. One observation moves one axis, unless both definitions name it.
6. Check every hard cap each round; state pass or fail with evidence.
7. The overall result is the minimum capped axis, not the mean.
8. For any 9 or 10, name the weakest point found on that axis and why it
   does not leave the candidate looking weaker than the references.
9. Where a clause names one of the owner's pictures, open it and place
   the capture beside it. His pictures fix a look (how spare, what light,
   what manner of motion), never a layout or a subject to copy.

## Limits of the reference set

The references are stills of first screens. None shows a project detail
page, a loading or entry sequence, a fallback version or (robin aside) an
ultrawide frame, and none shows more than two frames of motion. Anchors for
those parts are absolute criteria written here; do not infer what a
reference "probably" does outside its captures. No reference shows a model
object, a now-playing line or a second theme either; E11, E12 and the theme
clauses are absolute criteria too.

## What revision 3 changed from 2.3

- Owner's sources: the scale and spacing of the objects; the bamboo
  screen; the gourd and its figure in place of the question single; the
  rendering, light and interface paragraphs; two more things removed.
- Evidence: E11 is four frames of the gourd and its figure; E13 is new.
- Axis 1: "as spare" as owner-6, spacing and scale. Axis 2: no idle cue.
  Axis 3: the bar's form, clean edges, ordinary components in the site's
  material, and one standard for the crop test. Axis 4: the gourd and
  mist. Axis 6: the ink clause (was "an ink treatment a viewer would
  place with Chinese ink painting"), the bamboo screen, the floor, the
  jazz-bar light in real time, dark first.
- Caps: H2 tells a bleed from a clip; H3 allows 3:1 (was 2:1); H5 uses
  the one crop standard; H9 names dark the default; H10 names the gourd;
  H11 is new.
- Reviewer rule 9 is new. Everything else is revision 2.3's, word for
  word. The finish line is unchanged: every axis at 9 or above.
