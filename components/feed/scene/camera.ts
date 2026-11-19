// Redesign v4 — the plate camera, solved in closed form. No three.js here.
//
// Stage 1b (reviews/03-stage1-review.md): the frontal yaw-0 camera of direction.md
// §2 is superseded by a turned one. Everything is in u (u = min(vh/1080, vw/1500)
// CSS px) and mm. The frame is 1080u tall with the principal point at (50% x,
// 540u). The camera is fixed by the paper, not by the desk: the last stretch of
// the 3D sheet faces the lens squarely (its plane is parallel to the image
// plane), so it projects as an exact rectangle, and the camera stands where that
// stretch is as wide as the DOM sheet and its end (join J) sits at `foldYU`.
// Because both scale with u, the pose in mm is the same at every viewport.

const RAD = Math.PI / 180

export type V3 = [number, number, number]

/**
 * FOV 46, yaw -33, pitch 31: frozen by amendment 01 §A0. The sheet's width fixes the scale
 * at the join, so the only lever left is where the camera stands, and that is solved from
 * the paper (below).
 */
export const FOV_DEG = 46
/**
 * Yaw -33 puts the camera off the desk's left (crate) end: the crate is the
 * nearest object, the end face shown is the lit one, the shadow lies on the
 * floor beyond the far end, and the near foot comes down on the side of the
 * sheet that carries no tabs. With pitch 31, X-parallel edges on screened faces
 * stay 12.5 degrees or more off horizontal on screen (§4's 1-12 degree wedge band;
 * a wider lens flattens them, so yaw and FOV move together).
 */
export const YAW_DEG = -33
export const PITCH_DEG = 31
export const FRAME_U = 1080
export const SHEET_U = 760
/** The paper's real width, mm; one width from the print bridge to the join (§A6: 1450 -> 1300, so the desk is larger on the plate). */
export const SHEET_W = 1300

export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

/** Camera axes in world space for a yaw about Y and a pitch down, both in degrees. */
export function viewBasis(yawDeg: number, pitchDeg: number) {
  const st = Math.sin(yawDeg * RAD)
  const ct = Math.cos(yawDeg * RAD)
  const sp = Math.sin(pitchDeg * RAD)
  const cp = Math.cos(pitchDeg * RAD)
  return {
    fwd: [-st * cp, -sp, -ct * cp] as V3,
    right: [ct, 0, -st] as V3,
    up: [-st * sp, cp, -ct * sp] as V3,
  }
}

export type Pose = ReturnType<typeof solvePose>

/**
 * `join` is the centre of join J in the world; the paper there is `SHEET_W` wide
 * and parallel to the image plane. It lands at (50% x, `foldYU`) spanning `sheetU`.
 */
export function solvePose(o: { yawDeg: number; pitchDeg: number; fovDeg: number; join: V3; foldYU: number; sheetU: number }) {
  const { fwd, right, up } = viewBasis(o.yawDeg, o.pitchDeg)
  /** focal length in u */
  const f = FRAME_U / 2 / Math.tan((o.fovDeg / 2) * RAD)
  /** view depth of J: SHEET_W mm must span sheetU */
  const d = (f * SHEET_W) / o.sheetU
  /** height of J above the optical axis, mm */
  const yv = ((FRAME_U / 2 - o.foldYU) * d) / f
  const pos = add(add(o.join, fwd, -d), up, -yv)

  /** x in u from the frame centre, y in u from the top, view depth in mm. */
  const project = (p: V3) => {
    const rel = add(p, pos, -1)
    const zv = dot(rel, fwd)
    return { x: (f * dot(rel, right)) / zv, y: FRAME_U / 2 - (f * dot(rel, up)) / zv, zv }
  }
  return { ...o, fwd, right, up, f, d, pos, project }
}

/**
 * Direction 02 spike (direction-02-spike.md §2): the pose fixed by the desk, not by the paper. `target` projects
 * to (`atU.x` u from the frame centre, `atU.y` u from its top), and the camera stands back along the frozen
 * view until the points of `span` are `widthU` wide. All in u and mm, so the pose is the same at every viewport.
 */
export function solveDeskPose(o: { yawDeg: number; pitchDeg: number; fovDeg: number; target: V3; atU: { x: number; y: number }; widthU: number; span: V3[] }) {
  const { fwd, right, up } = viewBasis(o.yawDeg, o.pitchDeg)
  const f = FRAME_U / 2 / Math.tan((o.fovDeg / 2) * RAD)
  const at = (d: number) => {
    const pos = add(add(add(o.target, fwd, -d), right, (-o.atU.x * d) / f), up, (-(FRAME_U / 2 - o.atU.y) * d) / f)
    const project = (p: V3) => {
      const rel = add(p, pos, -1)
      const zv = dot(rel, fwd)
      return { x: (f * dot(rel, right)) / zv, y: FRAME_U / 2 - (f * dot(rel, up)) / zv, zv }
    }
    const xs = o.span.map((p) => project(p).x)
    return { pos, project, width: Math.max(...xs) - Math.min(...xs) }
  }
  // the width falls as the camera backs off: bisect
  let [near, far] = [1500, 20000]
  for (let i = 0; i < 48; i++) {
    const mid = (near + far) / 2
    if (at(mid).width > o.widthU) near = mid
    else far = mid
  }
  const d = (near + far) / 2
  return { fwd, right, up, f, d, ...at(d) }
}
