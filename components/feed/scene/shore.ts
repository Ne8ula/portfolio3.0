// Redesign v4, R42: the shore's lettering in the water. The stage paints each inscription's mirror image as it would lie on
// calm water (unwarped, already upside down, transparent round the ink) and gives it with its rectangle on the frame
// (contract.ts `setShoreInk`); this is the program that lays it on the water as the water lies: at every water pixel the
// mask is read where the bent surface sends the mirrored ray, by the water pass's own measure.
// The owner accepted the water ("Water is perfect."): its pass (light.ts waterPassFrag) is not edited. This program IS that
// pass's own text up to the point where the bent ray is known: the waves, their phases and clock, the calm and ruffled
// patches, the rings round the sleds, the leaves, the poles and the rain's drops, the lens. So the ink can never ride a
// different surface from the reflections beside it. From there it differs: the offset is taken for a thing that stands on
// the screen's foot (nothing at the shore itself, so the contact is pinned; more with every mm toward the lens), and what
// is read is the ink's mask instead of the printed frame. Blended over the water after it, in the water's own draw.
// No three.js here.
import type { InkTheme, Palette } from './inks'
import type { JadeSwitch } from './jade'
import { waterSurfaceFrag } from './light'

/** the three inscriptions, in the order of the program's samplers: 熊, the name, the right shore's label */
export const SHORE_SLOTS = ['han', 'name', 'label'] as const
export type ShoreSlot = (typeof SHORE_SLOTS)[number]
/** how far the surface can carry a mirrored thing on the frame, u (the water pass's own cap): the program is drawn over the inscriptions' rectangles let out by this much */
export const SHORE_REACH = 48

const DECL = /* glsl */ `
uniform sampler2D tInk0;
uniform sampler2D tInk1;
uniform sampler2D tInk2;
uniform vec4 uInkBox[3]; // each inscription's rectangle on the frame, device px from the bottom left: left, foot, right, top (its top is the shore); none: nothing wide
// an inscription's ink at a place of the frame (its colour times its cover, and its cover: the canvas is uploaded so)
vec4 inkTap(sampler2D t, vec4 box, vec2 at) {
  vec2 q = (at - box.xy) / max(box.zw - box.xy, vec2(1e-3));
  if (box.z <= box.x || q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return vec4(0.0);
  return textureLod(t, q, 0.0);
}
vec4 inkAt(vec2 at) {
  vec4 k = inkTap(tInk0, uInkBox[0], at);
  k += inkTap(tInk1, uInkBox[1], at) * (1.0 - k.a);
  return k + inkTap(tInk2, uInkBox[2], at) * (1.0 - k.a);
}
`
const BODY = /* glsl */ `  // the inscriptions stand on the screen's foot: what the water mirrors of them lies as far behind it as the wall does along the mirrored ray, whatever else is
  // mirrored at this pixel: nothing at the shore (the glyph's foot and its image meet there and stay), growing toward the lens
  float Lw = dw.z < -1e-5 ? max((WALL_Z - toWall(e).z) / dw.z - far, 0.0) : 6000.0;
  float rI = Lw / (far + Lw);
  vec2 off = rI * pxr * vec2(dot(a, toWall(normalize(uRayX))), dot(a, toWall(normalize(uRayY))));
  off.x *= 1.4;
  off *= min(1.0, ${SHORE_REACH.toFixed(1)} * uU / max(length(off), 1e-3));
  // a mirrored thing that stands before the screen (the table, a pole) hides the screen's foot in the water: its own image is what is drawn here
  if (nd.z < 0.0) discard;
  // softer with distance from the shore, least in a calm patch: the pass's own five taps down the frame
  float b = clamp((0.004 + 0.014 * amp) * rI * pxr, 0.75, 6.0 * uU);
  vec4 ink = vec4(0.0);
  for (int j = -2; j <= 2; j++) {
    float fj = float(j);
    ink += (3.0 - abs(fj)) * inkAt(p + off + b * vec2(abs(fj) > 1.5 ? -0.25 * fj : 0.5 * fj, fj));
  }
  ink /= 9.0;
  if (ink.a < 0.003) discard;
  gl_FragColor = vec4(ink.rgb / ink.a, ink.a * f * (1.0 - textureLod(tLine, uv, 0.0).r));
}
`
export const shoreInkFrag = (pal: Palette, theme: InkTheme, floorY: number, jade: JadeSwitch = '0'): string => {
  // (the pass's own two sections up to its composition point, light.ts `waterSurfaceFrag`: given, not searched for)
  const { head, surface } = waterSurfaceFrag(pal, theme, floorY, jade)
  return head + DECL + surface + BODY
}
