import { BLOCK, CRATE_VIEW, shotPose } from './shots'

/** Six exposed places fit between the open tray and the bar. Its closed row spans 220 mm. */
export const FAN_CAPACITY = 6
export const RING = { front: 20, rise: 36, slide: 22, clear: 120, lift: 180, fly: 460, from: 120, step: 240, apart: 40, lean: 240 }
export type FanVariant = 'a' | 'b' | 'c'

export function rowPitch(n: number) {
  return Math.min(44, 220 / Math.max(1, n - 1))
}

export function fanPlace(k: number, n: number, variant: FanVariant = 'c', packedScale = 1) {
  const lastStep = FAN_CAPACITY - 1
  const packed = k > lastStep
  const step = variant === 'b' && n > FAN_CAPACITY ? k * lastStep / (n - 1) : Math.min(k, lastStep)
  const edge = variant === 'a' ? Math.max(0, k - lastStep) * packedScale : 0
  const overflow = Math.max(1, n - FAN_CAPACITY)
  return {
    lift: RING.front + RING.rise * step + edge * Math.min(6, 30 / overflow),
    x: RING.slide * step + edge * Math.min(4, 20 / overflow),
    packed,
  }
}

/** Project the rear top through the open-crate lens. Halve the packed step if it crosses the bar's 24c margin. */
export function packedStepScale(n: number, sleeveSize: number) {
  if (n <= FAN_CAPACITY) return 1
  const radians = Math.PI / 180
  const angle = CRATE_VIEW.pitch * radians
  const scale = CRATE_VIEW.cover / sleeveSize
  const focal = BLOCK.h / 2 / Math.tan(shotPose('CRATE').fov * radians / 2)
  const depth = 220
  const rearDistance = focal / scale + depth * Math.cos(angle)
  const cameraUp = (CRATE_VIEW.y - .5) * BLOCK.h / scale
  const minTop = 144 + 24
  for (const packedScale of [1, .5]) {
    const place = fanPlace(n - 1, n, 'a', packedScale)
    const height = depth * Math.sin(angle) + place.lift - RING.front + sleeveSize / 2
    if (BLOCK.h / 2 - focal * (height - cameraUp) / rearDistance >= minTop) return packedScale
  }
  return 0
}

export function sleeveStagger(gap: number, n: number) {
  return Math.min(gap, gap * (FAN_CAPACITY - 1) / Math.max(1, n - 1))
}

export function dealGap(n: number) {
  return sleeveStagger(80, n)
}
