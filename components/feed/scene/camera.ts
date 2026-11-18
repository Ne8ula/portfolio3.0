// Redesign v4 — camera A, solved in closed form (direction.md §2). No three.js here.
//
// Everything is in u (u = min(vh/1080, vw/1500) CSS px) and mm. The frame is
// 1080u tall with the principal point at (50% x, 540u); vertical FOV 22 deg over
// those 1080u, pitch 36 deg down, yaw 0. Two constraints fix the camera:
// the desk-top front edge (X +-900, Y 680, Z 310) spans 900u and sits at y = 396u.
// Because both scale with u, the pose in mm is the same at every viewport.

const RAD = Math.PI / 180

export const FOV_DEG = 22
export const PITCH_DEG = 36
export const FRAME_U = 1080
export const EDGE = { halfX: 900, y: 680, z: 310, spanU: 900, screenYU: 396 }
export const FOLD_YU = 744
export const SHEET_U = 760
/** §2: the strip is ~725u wide at the desk and 760u at J. */
export const SHEET_DESK_RATIO = 725 / 760
/** The floor run of the strip lies 1 mm above the floor. */
export const SHEET_FLOOR_Y = 1

export type CameraA = ReturnType<typeof solveCameraA>

export function solveCameraA(pitchDeg = PITCH_DEG) {
  const p = pitchDeg * RAD
  const sin = Math.sin(p)
  const cos = Math.cos(p)
  /** focal length in u */
  const f = FRAME_U / 2 / Math.tan((FOV_DEG / 2) * RAD)
  /** view depth of the front edge: 1800 mm must span 900u */
  const d = (2 * EDGE.halfX * f) / EDGE.spanU
  /** height of the front edge above the optical axis, mm */
  const yv = ((FRAME_U / 2 - EDGE.screenYU) * d) / f
  // forward = (0, -sin, -cos), up = (0, cos, -sin)
  const pos = { x: 0, y: EDGE.y + d * sin - yv * cos, z: EDGE.z + d * cos + yv * sin }

  /** Project a world point (yaw 0): x in u from the frame centre, y in u from the top, view depth in mm. */
  const project = (x: number, y: number, z: number) => {
    const ry = y - pos.y
    const rz = z - pos.z
    const zv = -ry * sin - rz * cos
    const up = ry * cos - rz * sin
    return { x: (f * x) / zv, y: FRAME_U / 2 - (f * up) / zv, zv }
  }

  /** Z of the point at height `floorY` that projects to screen y (u). */
  const floorZ = (screenYU: number, floorY = SHEET_FLOOR_Y) => {
    const t = (FRAME_U / 2 - screenYU) / f // tan of the ray's angle above the axis
    const dy = -sin + t * cos
    const dz = -cos - t * sin
    return pos.z + ((floorY - pos.y) / dy) * dz
  }

  const foldZ = floorZ(FOLD_YU)
  return { pitchDeg, f, d, yv, pos, project, floorZ, foldZ }
}

/**
 * Half-width of the sheet strip, in u on screen and mm in the world, at a
 * point of its YZ profile. Straight on screen from the desk edge (ratio x the
 * width at J) to J (the DOM sheet's width), constant above and below.
 */
export function stripHalfWidth(cam: CameraA, y: number, z: number, sheetU: number, taper: boolean) {
  const at = cam.project(0, y, z)
  if (!taper) {
    // one world width (the spec's literal "one extruded profile"), exact at J
    const half = ((sheetU / 2) * cam.project(0, SHEET_FLOOR_Y, cam.foldZ).zv) / cam.f
    return { halfU: (half * cam.f) / at.zv, half }
  }
  const k = Math.min(1, Math.max(0, (at.y - EDGE.screenYU) / (FOLD_YU - EDGE.screenYU)))
  const halfU = (sheetU / 2) * (SHEET_DESK_RATIO + (1 - SHEET_DESK_RATIO) * k)
  return { halfU, half: (halfU * at.zv) / cam.f }
}
