# Treatment spike — engineer report, 2026-11-18

Condensed by the orchestrator. Route `/v4-spike?t=screen|line|hybrid|lit`
(throwaway, `app/v4-spike/`), captures in `captures/spike-b/` (local only),
real GPU (RTX 5080, D3D11). Subject was concept B's office desk as written.

Orchestrator's look at `hybrid-1920x1080`, `line-1920x1080`,
`hybrid-crop100`: hybrid (line screen plus a 1 px outline) reads as an
engraved catalogue plate and is the only one with a look of its own; line
(flat tints under outline) is clean but generic and closest to robin-a. The
48 px bars are too loud behind the plate. The record is a thin sliver at
12 degrees pitch.

## Findings that constrain the spec
- **Hybrid fixes** silhouette, sleeve separation, the top's edge against
  the bars, and tube edges. It keeps ribbing inside thin tubes and wedge
  artefacts where near-horizontal edges (drawer gaps at ~5 degrees) meet the
  horizontal screen, and adds double lines where a crease is within ~4 px
  of a silhouette.
- Thin parts (under ~2 screen periods) must be authored as **solid ink**.
  No cylinder under ~6 periods wide gets a clean screened edge.
- Avoid long near-horizontal edges on screened faces; avoid creases within
  ~4 px of a silhouette.
- Objects must **knock the bars out** (print opaque paper under the screen)
  or the bars band the faces.
- `#CFE4D5` top on `#DCEBDD` bar is 1.08:1: the top vanishes where a bar
  passes behind it without an outline.
- The printed lamp light `#E1EFE3` on `#CFE4D5` is 1.13:1 and barely
  visible; a flat-tint top with no screen also means no contact shadows on
  the top.
- At 12 degrees pitch the record is ~150x30 px and its jade label ~50x10 px
  at 1920x1080: the vinyl story is absent at rest and at 320 px. All three
  treatments are near-identical at 320 px; the desk stays identifiable.
- The desk scales with viewport height and a 132 px name does not: at
  1280x720 CSS the name overlaps the lamp. Size type and plate together.
- Pixel-grid lock works with period = round(4 x dpr) rows and a backing
  store equal to device pixels (crisp at 125% and 150%). Browser zoom untested.
- No moire at JPEG q80 or in the 320 px downscale.
- **Motion untested.** The screen is locked to the viewport, so a turning
  object slides through fixed lines and artefacts crawl. Prefer few, short,
  authored moves; avoid free 360 degree drag unless proven.
- 45 degree hatch shadows break into dots on thin shadows; the screened
  ground shadow needs a soft taper.

## Reuse in the real scene
- Per frame: shadow map, lit pass (luminance only), aux pass (normal+depth;
  tone / part id / ink family), one full-screen print pass. 12-18 ms on the
  RTX 5080 in a noisy single run; renders on demand, so a static plate is
  free at rest. Production: fold lit+aux into one MRT pass, bake or half-res
  the ground shadow, supersample only the id/edge buffer.
- Materials: per mesh a tone scalar, a part id and an ink family (screened,
  flat tint, spot, solid, hole). Opaque geometry only: no transmission,
  alpha blending or additive glow. "Reprint in jade" is a one-uniform
  family flip. Cover art needs a luminance texture into the tone channel
  (not built).
- `app/**` lint forbids importing `three`; the spike used one
  eslint-disable. Scene code belongs under `components/`.
