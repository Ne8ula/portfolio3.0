# Redesign v4 — concept candidates (step 5a)

Three directions for a fresh reviewer to attack against `refs/` and
`rubric.md`. Not a spec: `DESIGN.md` follows once one survives. Author:
`portfolio-design`, 2026-11-18. Nothing here is built, captured, scored or
approved; every score below is the author's prediction.

## Common to all three

- **Objects.** Desk, lamp, crate of six records, deck. Everything else in the
  baseline goes: AX-01 and keyboard, tablet, coffee and tea sets, incense,
  shaker, plant, bamboo wall, the room, the boot terminal, the doors and warp.
- **One theme.** No light/dark toggle; the rubric marks theme clauses n/a.
  Half the captures and no second design to keep in step (axis 7).
- **Routes.** `/` main view, `/projects`, `/projects/[slug]`, `/about`.
  Contact is a panel, never a route. A project opened from the deck is laid
  over the live canvas and the URL set with `history.pushState`; loading that
  URL directly renders the same page component without the scene. Back
  therefore finds the scene as it was left, same record on the deck (E10).
- **Always in the DOM.** `PROFILE.name` and `PROFILE.targetRole` top left as
  real text; Projects, About, Contact and Summary top right; one cue line.
  Summary is the recruiter version: one input for anyone, and what `/`
  renders when the existing WebGL probe fails.
- **Vinyl road = three inputs** (crate, record, open), each with its own
  physical response; Back plays the exact reverse of the step it undoes.
- **Facts.** Only strings from `catalog.ts` and `profile.ts`, using `date`,
  not `visual.dateLabel`. No invented years, places, edition numbers,
  durations or counts other than the six projects. Part codes, sheet numbers
  and rulers are in-world decoration (H6).
- **H4.** Each concept changes all five: camera, object set, entry, chrome,
  material and type.

## A. SPRUE — bold departure: the desk is a model kit

1. **Idea.** "A desk snapped out of its model-kit frame." **Mechanic:** the
   site is worked like its own instruction leaflet: each input performs one
   numbered assembly step in front of you (a part leaves its seat along a
   dashed line and press-fits somewhere else), and Back undoes that step.
2. **E3, 1920×1080.** Orthographic true isometric from the front left (yaw
   45°, pitch 35°), no free-look: a miniature seen from outside, not a seat.
   Subject: the assembled desk standing inside its emptied runner frame, a
   flat lattice of round rods on the ground that still shows the vacated
   outlines and gate stubs of the parts clipped from it. Frame about 1180 px
   wide, centred at 54% x, 58% y. Field: flat paper grey, no floor or
   horizon; grounding is the frame plus flat 45° hatch shadows. Name in a
   title block top left: "ALEX XIONG" 120 px, role 14 px caps under a
   hairline. Palette: paper `#E9E7E1`, ink `#16181A`, bone plastic `#D8D1C2`
   (desk, frame), jade plastic `#1FA77A` (lamp, deck, crate), black records,
   vermilion `#EE4B2B` for dashed lines, step numerals and cursor only. Light:
   one soft directional from upper front left. Treatment: unpainted injection
   plastic under ink line (one flat satin colour per runner, 1.5 px outline
   from a depth-and-normal edge pass, hatch shadows, no grain). Type: Archivo
   alone across its widths; Black Extra Condensed at 120–200 px for name and
   step numerals against 13 px notes.
3. **3440×1440, 3840×1080.** A leaflet unfolds sideways, so a wider one shows
   more panels: faint fold creases every 640 px, mirrored outward from a
   centre panel, with small panel numbers along the bottom. The kit stays in
   the centre panel at the same height fraction; chrome keeps 48 px margins.
4. **Desk and lamp.** A trestle desk in seven parts: A1 top slab with
   radiused corners and a cable notch, A2/A3 A-frame trestles, A4 back
   stretcher, A5 hanging two-drawer box with A6/A7 fronts. Every part is a
   closed solid with gate stubs and its code moulded underneath, so there is
   no unmodelled face; dragging the field turns kit and frame in 90° detents
   to the other three isometric views. Lamp B7 is a hoop: one half-torus tube
   springing from the back edge over the deck with a flat strip under its
   apex. It adds no measurable light; exposure comes from the single key, and
   "on" is drawn the way a leaflet draws it, five short jade tick rays under
   the strip. A:B is about 1.0 by construction.
5. **Vinyl road.** (1) Click crate B3: camera pushes in 1.8×; the six sleeves
   rise out in a staggered exploded column on dashed lines, tagged C1–C6 with
   titles on leaders. (2) Click a sleeve: the rest drop back; it tips to face
   the camera, the disc slides out sideways along a dashed arc to the spindle
   and press-fits with a 2 mm dip; tonearm B5 swings in, platter turns, lamp
   ticks on. The sleeve stands upright beside the deck and a step panel prints
   lower left: title, category, date, role, tagline, boxed "3 ▸ Open". (3)
   Open: the sleeve lifts to the camera, lies flat as panel 1, and the page
   unfolds from its right edge. Identity carried: the cover as panel 1, the
   title lettering, the record's label colour as the panel tint.
6. **Entry.** E1 is the box contents seen from directly above: runners A
   (bone), B (jade) and C (black, six discs) on the grey field, parts filling
   in as modules load. When ready, with no input, parts twist off, travel
   dashed paths and assemble while the camera tilts to isometric; B and C
   leave the frame, A stays as the ground. 4.5 s; any key or click skips;
   return visits start assembled.
7. **Chrome.** Leaflet furniture throughout. Header: title block left;
   right, a contents row of circled letters (Ⓐ Projects ×6, Ⓑ About, Ⓒ
   Contact, Ⓓ Summary). Labels: part callouts, a circled code on a hairline
   leader with a dot terminus. Buttons: a boxed step numeral, caption and
   arrow. Cursor: an ink ring; over a part, a vermilion "press" arrow. Hover:
   the part lifts 10 mm along its assembly axis with a dashed line to its
   seat. Place: a step strip bottom centre, "1 Desk — 2 Crate — 3 Record — 4
   Page", current step solid; "◂ Undo 3" sits beside it in every non-home
   state. Contact (Ⓒ, one input) slides in a cut-along-the-dashes coupon with
   the four profile links. Focus is a dashed vermilion box; the scrollbar is
   a step ruler; a failed load is a "part missing" panel.
8. **Pages.** Project: a leaflet strip. Panel 1 cover, title 140 px,
   category · date · status, role, tagline, link. Then "You will need"
   (tools, skills), "Steps" (contributions under boxed numerals), "Result"
   (outcomes), team and constraints verbatim as caution-triangle notes, last
   panel previous/next as C-codes with titles. Six-projects view: runner C
   drawn flat, six discs with their covers, over a parts list (code, title,
   role, tagline). Recruiter version: "Quick start", four numbered panels in
   one viewport (who; capabilities; six projects with links; contact) with a
   static SVG isometric of the desk as panel art.
9. **Further response.** Drawer A6 slides out on its dashed line holding the
   contact coupon; the hoop lamp toggles its rays; every 8 s at idle one part
   lifts, shows its code and reseats, so the frame is alive as a kit.
10. **Risks.** An isometric desk on a flat field is robin-a's camera and
    subject; the ink line is half of robin's "ink line and grain". Cute
    flat plastic is the commonest three.js portfolio look, so axis 6 can read
    "clean but default". The toy register may undersell producer and research
    work, and long catalogue sentences sit awkwardly in step boxes (axis 5).
    Build: about 22 parts each needing two transforms and a path, plus a
    custom edge pass that must not alias on thin rods. It lands at 7 if the
    outline shimmers, or if the pages read as a flat-pack parody.

## B. GREEN-BAR — the site is one live printout

1. **Idea.** "A desk printed live on green-bar paper." **Mechanic:** the
   whole site is one continuous sheet coming off a line printer: the desk is
   printed on it and stays live, playing a record prints that project's page
   onto the paper below it, and every move between views is the paper feeding.
2. **E3, 1920×1080.** The viewport is the sheet: paper `#F3F0E4`, pale jade
   bars `#DCEBDD` 48 px on, 48 px off across the full width, a 44 px
   sprocket-hole strip down each edge, a 10 px column ruler along the top.
   Subject: the desk as a catalogue plate, three-quarter front elevation
   (perspective, 24° FOV, yaw 24°, pitch 12°), about 900 px wide, centred at
   50% x, 56% y. Treatment: single-ink horizontal line screen, 4 px period
   locked to the pixel grid, line weight carrying tone, ink `#13251E`; solid
   jade `#0E9F6E` as a spot ink on exactly three things (lamp shade, record
   labels, whatever is selected). The desk top is a flat tint `#CFE4D5` with
   no screen. Light from upper left; the contact shadow is denser line to the
   lower right. Name top left inside the margin: "ALEX XIONG" in Doto Black
   132 px (dot-matrix), "CREATIVE TECHNOLOGIST" in IBM Plex Mono 14 px caps;
   nav as one printed line top right; cue bottom centre, "PICK A RECORD — OR
   SCROLL TO FEED". Two families (Doto to be confirmed on Google Fonts,
   fallback Archivo Black); scales 132 px against 13–14 px. Palette: paper,
   ink, one jade in two strengths. Nothing else.
3. **3440×1440, 3840×1080.** Wide-carriage paper is this idiom's native
   format. Bars and ruler span the width (the ruler simply counts further),
   sprocket strips stay on the viewport edges, the header keeps its 64 px
   inset, the plate stays centred at the same height fraction. Nothing is
   added; the sheet is wider, which is what a wider printer produces.
4. **Desk and lamp.** A steel office desk, single pedestal, so its outline
   is not robin's twin-pedestal: linoleum top with 60 mm corner radii and a
   steel edge band; right pedestal of three drawers with recessed slot pulls
   on a recessed plinth; left, an inverted-U tube sled leg; a full modesty
   panel behind with a row of twelve vent slots and a cable port; stiffening
   ribs under the top. A horizontal drag turns it through 360° with inertia
   and it settles back after 3 s, so back and both ends must hold. Lamp: a
   banker's-lamp descendant, a 360 mm half-cylinder jade shade on one offset
   stem with a lathed base and a bead pull-chain; at rest it is the only
   solid-jade object in the frame. Its light is printed, not added: a paler
   trapezoid `#E1EFE3` on the desk-top tint with a soft-screened edge, a step
   of about 1.2:1. The flat tint also keeps H3's per-pixel median from
   falling on an ink line.
5. **Vinyl road.** (1) Click the crate: the plate enlarges 1.6× and
   re-rasters top to bottom in 0.5 s; the crate tilts 12° forward and the
   sleeves riffle into an even fan; six lines (number, title) print in the
   right margin, and the line under the pointer goes solid jade while its
   sleeve stands up. (2) Click a sleeve or its line: the sleeve lifts, the
   disc slides out, crosses to the platter and settles 1 cm; the arm swings
   over and lowers; the label turns jade. At the same moment the paper
   advances 300 px and the head of that project's sheet prints below the
   desk, line by line: cover, title in Doto, category · date · status, role,
   tagline, stub "FEED ▾ OPEN". The tonearm tracks inward as the lines print
   (E5c). (3) Scroll or click the stub: the paper feeds up, a perforation
   passes, the desk leaves over the top edge and the sheet is the page
   (E5d). "▴ FEED BACK TO DESK" is printed on that perforation and in the
   left margin; it reverses the feed and the record is still turning.
   Identity carried: the same cover raster and the same Doto title never
   leave the screen between E5c and E5d; they scroll.
6. **Entry.** First paint is the server-rendered blank sheet with the header
   line already printed, so name, role and nav work at once. A jade
   print-head line sweeps down the sheet rastering the desk row by row; its
   position is load progress and it waits on a row if assets are late. About
   3 s, then the sheet advances one hole pitch and the platter starts. No
   input. Lines print whole, as a line printer does: no typewriter text, no
   prompt glyphs, no blinking cursor, so it cannot read as the old boot.
7. **Chrome.** Header and nav are the printed job header; the current
   destination is set inverse (jade block, paper text). Labels are margin
   callouts: a hairline from the object to the right sprocket strip and the
   label printed there. Buttons are tear-off stubs, a box with one perforated
   side and a half-round notch; hover turns the bar under it solid jade with
   paper text, press tilts it 2° as if torn, focus is a double-struck ink box
   plus ▸ in the left margin on that row. Cursor: a jade carriage tick one
   row tall that snaps to the row grid over text, a registration cross over
   the plate. Hover on an object reprints it in jade and draws its callout.
   Place: the left sprocket strip lists the sheets ("1 DESK", "2 SONG OF
   MAKA") with the current row's hole filled; that strip is also the
   scrollbar. Contact (one input) feeds a narrow tear-off slip in from the
   right edge: Email, LinkedIn, Instagram, Résumé (PDF). Projects (one input)
   feeds to the listing. Empty is bare bars and "— END OF LISTING —"; a
   failure is a strip reading "3D VIEW OFFLINE — SUMMARY SHEET".
8. **Pages.** Project sheet, first screen: cover 420 px square in that
   project's own screen (six patterns in one ink: horizontal, vertical, 45°,
   cross, dot, concentric; Tencent Games, which has no image, gets its title
   as banner type through its screen); title in Doto 112 px; one record row
   on a bar with category · date · status · role, and team where the
   catalogue has one; tagline; the stub "PROJECT PAGE ↗". Below, forms
   divided by perforations: Summary, Problem, Contributions as numbered
   lines, Outcomes, Tools and Skills in two columns, Constraints where
   present, Links, and a last form of PREV and NEXT stubs carrying those
   titles. Six-projects view ("LISTING"): a strip of the six covers at
   264 px over a six-row table on the bars (number, title, category, date,
   status, role, tagline); the row under the pointer goes solid and the whole
   row is the link; it fits one 1080 screen. Recruiter version ("SUMMARY
   SHEET"): one form of at most two screens with the name in Doto 132 px,
   role, `PROFILE.summary`, capabilities as one printed line, the same
   six-row table with 96 px covers, contact stubs, and a static pre-rastered
   plate of the desk top right so it is not a plainer tier.
9. **Further response.** The pull-chain: click the lamp, the bead dips, the
   shade drops from solid jade to outline and the light tint is un-printed on
   the next head sweep. The top drawer slides out with the contact slip lying
   in it. At idle the head sweeps every 10 s and re-inks the plate one pixel
   out of phase, so the image visibly belongs to a printer still running.
10. **Risks.** A desk with drawers in an empty field is robin-a's subject;
    only the treatment and elevation separate them, and at 320 px a line
    screen may average to a grey blob. Computer-text nostalgia sits near
    garnier-a; banner lettering made of characters would be his ASCII
    wordmark, so Doto is the limit. A feed is a vertical slide: without the
    perforation, hole advance and line-by-line print the reviewer can call it
    a generic transition. Mono body type is the baseline's habit. Single-ink
    covers give up the colour of the owner's artwork. Build is the lightest
    of the three (one full-screen effect, four objects in plain lit
    materials, the paper in CSS), but the line screen must survive JPEG q80,
    100% and 200%. It lands at 7 if the screen looks like a cheap filter or
    the bars fight the plate.

## C. DEAD WAX — the site plays like a record

1. **Idea.** "A lacquered listening desk; the needle marks your place."
   **Mechanic:** a project is a record you play: its sections are the bands
   on the disc, the needle tracks across them as you read, dragging the arm
   moves you through the page, and lifting it returns you to the crate.
2. **E3, 1920×1080.** Field near-black green `#0A1512` easing to `#111E1A`
   under the subject. Perspective, 30° FOV, from the front right with the eye
   20 cm above the top: long and low. Subject: a 2.4 m console desk in deep
   jade piano lacquer `#0E6B50`, capsule in plan, matte black inlaid top
   `#161918`, about 1250 px wide, centred at 56% x, 60% y, with a mirror
   reflection in the floor that fades within a quarter of its height. Name
   bottom left, "Alex Xiong" in Bricolage Grotesque ExtraBold Condensed
   150 px, bone `#EDE6D6`; role above it in Geist Mono 13 px caps. Second
   hue: lamp amber `#FFB45A` (lamp glow, needle tip, current-band marker).
   Light: one large soft key from upper left, seen as a single long highlight
   along the lacquer front; a cool rim from behind right. Treatment: lacquer
   gloss and one soft practical glow on black.
3. **3440×1440, 3840×1080.** The console is about 4:1 in elevation and is at
   home in a letterbox: same height fraction, more dark field either side,
   the floor falloff widening with the viewport. Name and cue keep their
   bottom-left margin; a vertical spine line sits on the left edge.
4. **Desk and lamp.** A monocoque: stadium extrusion with closed half-round
   ends on a recessed plinth and two blade legs. Left, the deck inset flush
   under a rear-hinged lid. Right, the record bay: a trough open at the top
   holding the six sleeves, with a window cut in the front fascia showing the
   front cover. The back has a louvre strip and a cable door. Lamp: a "stylus
   lamp", a second, larger tonearm on a gimbal post at the back rail carrying
   a 90 mm luminous disc. It reads by its own glow and a small bloom; the
   matte inlay takes no specular, and its light on the top is held under
   1.4:1 with a 1.2 m falloff.
5. **Vinyl road.** (1) Click the bay: the sleeves rise 15 cm on a lift and
   the camera comes round to the fascia; hover parts the neighbours. (2)
   Click a sleeve: the lid opens, the disc leaves the sleeve on a short arc
   to the platter, the lamp arm swings across to light the label, the tonearm
   drops at the lead-in. A round label card shows title, category, date,
   role, tagline and "OPEN SLEEVE". (3) Open: the sleeve leaves the bay, comes
   to the camera and opens as a gatefold, cover on the left panel, notes on
   the right; a top view of the disc sits in the corner with its bands and
   the needle on band 1. Identity carried: the full-colour cover stays as the
   left panel; the label takes the project's `visual` colours.
6. **Entry.** E1 is a macro of a label turning, the name set around its ring
   and repeated as DOM text, the needle hovering; loading moves the needle
   toward the lead-in. When ready it drops and the camera pulls back and up
   along the arm to E3 in 4 s. No input; one click skips.
7. **Chrome.** Sleeve and label print. Header: name and role as a sleeve
   spine top left; nav as a track list top right (A1 Projects, A2 About, B1
   Contact, B2 Summary), the current track marked by an amber needle dot.
   Labels: runout etchings, thin mono text on hairline arcs beside objects.
   Buttons: round paper stickers with two lines of type. Cursor: a 6 px
   amber stylus dot with an 18 px hairline tail. Hover: a highlight sweeps
   the lacquer under the pointer and the sticker appears. Place: the band
   disc bottom right in every non-home view ("BAND 3 OF 7 · CONTRIBUTIONS");
   it is the scrollbar. Back: "LIFT THE ARM ◂ CRATE". Contact (one input)
   slides an obi strip in from the right.
8. **Pages.** Project: the gatefold; right panel gives title 132 px,
   category · date · status, role, tagline and link, then the sections as
   bands with previous/next as "flip" stickers. Six-projects view: the back
   cover, six sleeves face-out on a rail over a track listing (title, role,
   tagline). Recruiter version: a "promo one-sheet", one sleeve-sized panel
   with summary, capabilities, six tracks and contact.
9. **Further response.** The lamp arm follows the pointer's azimuth within
   ±25° and settles on whatever is hovered; the lid lifts on click; the band
   disc can be dragged.
10. **Risks.** Gloss on dark with large type bottom left and a small-caps cue
    is contra-a's frame; the reviewer will say so on axes 1 and 6. A
    record-sleeve idiom is the expected answer for a vinyl site (axis 3 at
    7–8). Full-colour covers bring more than three hues. A name on a turning
    label is unreadable in E1. Build is the most material-sensitive:
    environment map, clearcoat, floor reflection and bloom all have to be
    right, and a specular streak on the top fails H3. It lands at 7 if the
    lacquer reads as stock PBR.

## Recommendation: B, GREEN-BAR

Why. It is the only one whose idiom is strongest exactly where redesigns
usually fall a tier: project pages, the six-up, the recruiter version, and
loading, error and scrollbar states are all native to a printout, so axes 3,
5 and 7 and cap H5 are met by the system instead of by extra work. Jade is
structural (bars, spot ink), so H7 cannot fail quietly. Its treatment hides
the plainness of procedural geometry rather than exposing it, and it asks for
one effect and four objects. Wide-carriage paper gives the ultrawide frames a
reason. The handoff is a scroll, so the cover never leaves the screen and the
return state is free.

Predicted scores (author's guess; expect the reviewer to cut the soft ones).

| Axis | A | B | C | Where B is soft |
|------|---|---|---|-----------------|
| 1 Impact | 9 | 8 | 8 | 320 px silhouette through a line screen; the subject is a desk with drawers, as in robin-a |
| 2 UI flow | 9 | 9 | 9 | "scroll to feed" and click-to-open must both be cued without two cues |
| 3 UI uniqueness | 9 | 9 | 7 | adjacency to garnier-a's text-computing family |
| 4 Interaction | 9 | 9 | 9 | a feed can be read as a slide; the vinyl steps carry it |
| 5 Projects | 8 | 9 | 9 | single-ink covers; long summaries in mono |
| 6 Aesthetics | 7 | 8 | 8 | line-screen finish at 100% and 200%; bars against plate |
| 7 Consistency | 9 | 9 | 8 | the 3D plate and CSS paper must match to the hex |

Predicted minimum: B 8, A 7, C 7. None is at the finish line on paper. B
reaches 9 on axes 1 and 6 only if the line screen is handsome; that is the bet.

Steal into B:

- From C, the band disc: print a small top view of the record in each project
  sheet's header, its bands the sheet's sections and its needle the scroll
  position, draggable. It makes "playing a record prints its page" visible on
  the page as well as on the desk.
- From C, the lamp that attends: the banker's shade turns a few degrees
  toward the hovered object before the object reprints in jade.
- From A, exact undo: every transition has one authored reverse and Back
  plays it; no state is left by a cut.
- From A, the idle self-demonstration (the front sleeve lifts a centimetre
  and settles). Not stolen: A's vermilion, C's amber. B stays one hue.

Decisions the orchestrator must take before a spec is written:

1. One theme only (assumed above).
2. Covers in single ink everywhere, or full colour on the project sheet only.
   The first is safer on axes 6 and 7; the second is kinder to the artwork.
3. A spike before commitment: the desk as boxes under the line screen at the
   three viewports, saved as JPEG q80, plus the 320 px downscale. If it is
   muddy, keep B's paper system and swap the plate's treatment to flat tint
   under ink outline (A's), accepting a step toward robin-a.

Next role: a fresh `portfolio-reviewer` to attack all three.
