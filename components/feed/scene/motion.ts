// Redesign v4 — a clip list for the scene's moves (amendment 01 §A2, §A3, §A7).
// Clips are plain time windows applied in order every frame; nothing here knows
// three.js. `finish` jumps a group to its end state (skip, instant, reduced motion).

export type Clip = {
  /** ms after the clip was added */
  at: number
  dur: number
  /** k runs 0..1 (after `ease`, and snapped to `steps` equal steps when given) */
  run: (k: number) => void
  ease?: (k: number) => number
  /** print-like stepping: the value jumps at once and lands on k = 1 one step before the end */
  steps?: number
  /** a later clip with the same key replaces this one without finishing it */
  key?: string
  /** 'move' clips are the record's and the arm's: they set `busy` and are finished by a new state; 'cut' clips are a change of shot or of band in the ink look (direction-02.md §4) */
  group?: 'move' | 'fx' | 'cut'
  /** the clip moves something that casts a shadow */
  cast?: boolean
}

export const easeOut = (k: number) => 1 - (1 - k) * (1 - k)
export const easeIn = (k: number) => k * k
export const easeInOut = (k: number) => k * k * (3 - 2 * k)

export function createTimeline() {
  let clips: (Clip & { start: number })[] = []

  const value = (clip: Clip, p: number) => {
    const k = Math.min(1, Math.max(0, p))
    if (clip.steps) return Math.min(1, (Math.floor(k * clip.steps) + 1) / clip.steps)
    return clip.ease ? clip.ease(k) : k
  }

  return {
    add(now: number, list: Clip[]) {
      for (const clip of list) {
        if (clip.key) clips = clips.filter((c) => c.key !== clip.key)
        clips.push({ ...clip, start: now + clip.at })
      }
      clips.sort((a, b) => a.start - b.start)
    },
    /** Apply every started clip; returns what moved this frame. A clip may add clips while it runs. */
    tick(now: number) {
      let moved = false
      let cast = false
      const current = clips
      clips = []
      const rest: typeof clips = []
      for (const clip of current) {
        if (now < clip.start) {
          rest.push(clip)
          continue
        }
        const p = clip.dur > 0 ? (now - clip.start) / clip.dur : 1
        clip.run(p >= 1 ? 1 : value(clip, p))
        moved = true
        cast ||= !!clip.cast
        if (p < 1) rest.push(clip)
      }
      // what was added meanwhile replaces its key among the survivors
      const replaced = new Set(clips.map((c) => c.key).filter(Boolean))
      clips = [...rest.filter((c) => !c.key || !replaced.has(c.key)), ...clips].sort((a, b) => a.start - b.start)
      return { moved, cast }
    },
    /** Jump a group's clips (all, if none is named) to their end, in order. */
    finish(group?: Clip['group']) {
      const hit = clips.filter((c) => !group || c.group === group)
      clips = clips.filter((c) => group && c.group !== group)
      for (const clip of hit.sort((a, b) => a.start + a.dur - (b.start + b.dur))) clip.run(1)
      return hit.length > 0
    },
    /** Take a keyed clip off the list without finishing it. */
    drop(key: string) {
      clips = clips.filter((c) => c.key !== key)
    },
    active: (group?: Clip['group']) => clips.some((c) => !group || c.group === group),
  }
}
