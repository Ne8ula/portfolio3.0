import type { SceneTarget } from '../contract'

export const MAIN_LABELS: Partial<Record<NonNullable<SceneTarget>, string>> = {
  crate: 'CRATE · OPEN', slot: 'CONTACT', tea: 'ABOUT', gourd: 'ASK', single: 'ASK', ask: 'ASK', lantern: 'PUSH', tassel: 'NIGHT · DAY',
}

/** A moving scene cannot steal a keyboard label; a real pointer movement can. */
export function createIdentification() {
  let pointer: SceneTarget = null, focus: SceneTarget = null, input: 'pointer' | 'focus' = 'pointer'
  return {
    set(source: 'pointer' | 'focus' | 'scene', target: SceneTarget) {
      if (source === 'focus') { focus = target; if (target) input = 'focus' }
      else { pointer = target; if (source === 'pointer') input = 'pointer' }
      return input === 'focus' && focus ? focus : pointer
    },
    reset() { pointer = focus = null; input = 'pointer' },
  }
}
