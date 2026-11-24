// Direction 04 amendment 09 §8: where the chosen record's closed sleeve and its disc stand on the frame at the sleeve
// view's first beat. Plain arithmetic, no three.js and no scene: the stage calls it on `/projects`, before any canvas
// exists, and the scene answers `coverBox()` and `discBox()` with the same functions. The numbers are sleeve-view.ts's
// own (SLEEVE_VIEW takes home, side, card and panel from here), crate.ts's SLEEVE.size, deck.ts's RECORD and the lens's
// field (MAIN's, shots.ts, which holds no three.js either); the mesh's own corners are measured against these boxes (captures/b9-scene/checks.txt).
import type { AnchorBox } from '../contract'

import { shotPose } from './shots'

/** u: the page's box (x, y from the frame's left and top, its side); mm: the sleeve, the cover card and the back panel; the lens */
export const COVER_BOX = { home: [136, 260], side: 776, mm: 315, card: 1.5, panel: 3, disc: { r: 157.5, thin: 3, gap: 1 }, fov: shotPose('MAIN').fov } as const
const C = COVER_BOX

/** the frame a canvas of `width` by `height` CSS px shows: px a u, its principal point (px), the rig's depth before the lens (mm) */
const frame = (width: number, height: number) => {
  const u = Math.min(height / 1080, width / 1500)
  return { u, cx: width / 2, cy: 540 * u, depth: (C.mm * (540 / Math.tan((C.fov * Math.PI) / 360))) / C.side }
}

/**
 * The closed sleeve's cover (the printed face of the mesh, facing the lens) at the sleeve view's first beat, CSS px of a
 * canvas `width` by `height`. It is the page's box (136u, 260u, 776u square) seen 1.5 mm nearer the lens, so about 2u
 * larger and not quite square to the u grid: never derive it from the `sleeve*` anchors.
 */
export function coverBoxAt(width: number, height: number): AnchorBox {
  const { u, cx, cy, depth } = frame(width, height)
  const k = depth / (depth - C.card)
  const at = (x: number, y: number) => ({ x: cx + (x * u - cx) * k, y: cy + (y * u - cy) * k })
  const [a, b] = [at(C.home[0], C.home[1]), at(C.home[0] + C.side, C.home[1] + C.side)]
  return { left: a.x, top: a.y, right: b.x, bottom: b.y }
}

/**
 * The disc at that beat: the box of its circle (a true circle: it faces the lens), CSS px. `out`: the share of its
 * diameter that stands past the sleeve's right edge, its mouth (0.18 by default); it lies behind the whole sleeve, level
 * with the cover's middle, so the cover hides the rest of it.
 */
export function discBoxAt(width: number, height: number, out = 0.18): AnchorBox {
  const { u, cx, cy, depth } = frame(width, height)
  const k = depth / (depth + C.panel + C.disc.gap)
  const px = (C.side / C.mm) * u * k // CSS px a mm at the disc's face
  const x = cx + ((C.home[0] + C.side / 2) * u - cx) * k + (C.mm / 2 - C.disc.r + out * 2 * C.disc.r) * px
  const y = cy + ((C.home[1] + C.side / 2) * u - cy) * k
  return { left: x - C.disc.r * px, top: y - C.disc.r * px, right: x + C.disc.r * px, bottom: y + C.disc.r * px }
}
