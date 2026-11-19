// Redesign v4 — crate to record to deck (amendment 01 §A2, §A3): the fan, the
// lifted sleeve, the disc's flight, the arm and the platter. No rendering here:
// it moves objects through the clip list and says when a caster moved.
import type { buildCrate } from './crate'
import { SLEEVE } from './crate'
import type { buildDeck } from './deck'
import { ARM_IN, PLATTER, RECORD } from './deck'
import type { Clip, createTimeline } from './motion'
import { easeIn, easeInOut, easeOut } from './motion'

/** §A2 fan heights, mm; the highlight height is capped per sleeve by the camera (feed-scene). */
const fanLift = (k: number) => 10 + 12 * k
export const LIFT = { max: 150, min: 110, ms: 120, steps: 3, stagger: 30 }
/** §A3 timings, ms. The return is the same path backwards in 250 ms after the arm's 150. */
export const PLAY = { out: 200, over: 300, drop: 100, arm: 300, armOut: 150, back: 250, swapAt: 300 }
/** Platter periods, ms per turn. */
export const TURN = { loaded: 1800, empty: 6000 }
// the disc slides this far out of the sleeve's mouth, rising a little up the sleeve's plane to clear the tray's lip
const SLIDE = 190
const RISE = 45
const BUMP = 26
/**
 * The sleeve of the record that plays stands this far out of the row, mm: its cover's head band shows which
 * record is out. Only while the fan is down: in the fan every sleeve keeps its own step, or it hides the next ones.
 */
const PULL = 44

type Deps = {
  crate: ReturnType<typeof buildCrate>
  deck: ReturnType<typeof buildDeck>
  timeline: ReturnType<typeof createTimeline>
  reduced: boolean
  now: () => number
  onBusy: (busy: boolean) => void
  /** something changed outside the clip list: print a frame (and bake the shadows) */
  invalidate: (cast: boolean) => void
}

export function createVinyl({ crate, deck, timeline, reduced, now, onBusy, invalidate }: Deps) {
  const { sleeves, up, normal } = crate
  const tilt = Math.PI / 2 - (SLEEVE.lean * Math.PI) / 180
  let loaded: number | null = null
  /** which of the two record objects is on the platter, or -1 */
  let cur = -1
  let landed = false
  /** the sleeve whose record is out: its cover shows an empty window and it stands proud of the row */
  let out: number | null = null
  /** the sleeve a record is sliding out of: it stays where it is until the record has left */
  let hold: number | null = null
  let fan = false
  let highlight: number | null = null
  let angle = 0
  const caps = sleeves.map(() => LIFT.max)
  const goal = sleeves.map(() => 0)

  /** A record's place on its way: u 0 in sleeve `i`, 1 slid out of its mouth, 2 flat above the spindle, 3 on the platter. */
  const place = (slot: number, i: number, u: number) => {
    const g = deck.records[slot].group
    const s = sleeves[i].group.position
    const half = SLEEVE.size / 2
    const back = RECORD.h / 2 // the group's origin is the disc's underside
    const p0 = [s.x + up[0] * half - normal[0] * back, s.y + up[1] * half - normal[1] * back, s.z + up[2] * half - normal[2] * back]
    const p1 = [p0[0] + SLIDE + up[0] * RISE, p0[1] + up[1] * RISE, p0[2] + up[2] * RISE]
    const p2 = [PLATTER.x, PLATTER.top + 10, PLATTER.z]
    const mix = (a: number[], b: number[], k: number, lift = 0) => g.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + lift, a[2] + (b[2] - a[2]) * k)
    if (u <= 1) {
      mix(p0, p1, u)
      g.rotation.set(tilt, 0, 0)
    } else if (u <= 2) {
      mix(p1, p2, u - 1, BUMP * Math.sin(Math.PI * (u - 1)))
      g.rotation.set(tilt * (1 - easeInOut(u - 1)), 0, 0)
    } else {
      g.position.set(PLATTER.x, PLATTER.top + 10 * (3 - u), PLATTER.z)
      g.rotation.set(0, -angle, 0)
    }
  }

  const show = (slot: number, i: number) => {
    const record = deck.records[slot]
    record.tMap.value = crate.textures[i]
    record.label.visible = !!crate.textures[i]
    record.group.visible = true
  }
  const land = (on: boolean, slot: number) => {
    landed = on
    cur = on ? slot : -1
    deck.notch.visible = !on
  }

  const empty = (k: number | null, instant = false) => {
    out = k
    sleeves.forEach((s, i) => s.setEmpty(i === k))
    retarget(false, instant)
  }

  /** The end state for `loaded`, at once. */
  const settle = () => {
    hold = null
    deck.records.forEach((r) => (r.group.visible = false))
    empty(loaded, true)
    deck.arm.rotation.y = loaded === null ? 0 : ARM_IN
    if (loaded === null) return land(false, -1)
    show(0, loaded)
    land(true, 0)
    place(0, loaded, 3)
  }

  const move = (at: number, dur: number, run: Clip['run'], ease?: Clip['ease']): Clip => ({ at, dur, run, ease, group: 'move', cast: true })

  const setRecord = (next: number | null, instant: boolean) => {
    const skipped = timeline.finish('move') // a new state during a move: the old one jumps to its end first
    if (next === loaded) {
      if (skipped) invalidate(true)
      return
    }
    const prev = loaded
    loaded = next
    if (instant || reduced) {
      settle()
      return invalidate(true)
    }
    const clips: Clip[] = []
    let end = 0
    if (prev !== null) {
      const slot = cur
      const { armOut, back } = PLAY
      clips.push(
        move(0, armOut, (k) => (deck.arm.rotation.y = ARM_IN * (1 - k)), easeInOut),
        move(armOut, back * 0.16, (k) => (land(false, -1), place(slot, prev, 3 - k)), easeOut),
        move(armOut + back * 0.16, back * 0.56, (k) => place(slot, prev, 2 - k), easeInOut),
        move(armOut + back * 0.72, back * 0.28, (k) => {
          place(slot, prev, 1 - k)
          if (k < 1) return
          deck.records[slot].group.visible = false
          if (out === prev) empty(null)
        }, easeIn),
      )
      end = armOut + back
    }
    if (next !== null) {
      const slot = prev !== null ? 1 - cur : 0
      const t0 = prev !== null ? PLAY.swapAt : 0
      const { out: slide, over, drop, arm } = PLAY
      // the sleeve stops wherever the fan or the highlight has it, and waits for its record to leave
      hold = next
      goal[next] = sleeves[next].lift
      clips.push({ at: 0, dur: 0, key: `lift-${next}`, group: 'fx', run: () => {} })
      clips.push(
        move(t0, slide, (k) => {
          show(slot, next)
          place(slot, next, k)
          if (k < 1) return
          hold = null
          empty(next)
        }, easeOut),
        move(t0 + slide, over, (k) => place(slot, next, 1 + k)),
        move(t0 + slide + over, drop, (k) => {
          if (k === 1) land(true, slot)
          place(slot, next, 2 + k)
        }, easeIn),
        move(t0 + slide + over + drop, arm, (k) => (deck.arm.rotation.y = ARM_IN * k), easeInOut),
      )
      end = t0 + slide + over + drop + arm
    }
    clips.push({ at: end, dur: 0, group: 'move', run: () => onBusy(false) })
    onBusy(true)
    timeline.add(now(), clips)
    invalidate(true)
  }

  /** Sleeve k's seat, mm: where it stands when it is not the highlighted one. Picking reads these, so a lift never moves a hit region. */
  const seat = (k: number) => (fan ? fanLift(k) : out === k ? PULL : 0)

  /** Send every sleeve to where the fan, the highlight and the record that is out want it. */
  function retarget(stagger: boolean, instant = false) {
    sleeves.forEach((s, k) => {
      if (k === hold) return
      const to = highlight === k ? caps[k] : seat(k)
      if (to === goal[k] && !instant) return
      goal[k] = to
      if (instant || reduced) {
        timeline.add(now(), [{ at: 0, dur: 0, key: `lift-${k}`, group: 'fx', cast: true, run: () => s.setLift(to) }])
        return
      }
      let from = NaN
      const run = (v: number) => {
        if (Number.isNaN(from)) from = s.lift
        s.setLift(from + (to - from) * v)
      }
      // back to front, 30 ms apart; each rise prints in three steps
      timeline.add(now(), [{ at: stagger ? (SLEEVE.count - 1 - k) * LIFT.stagger : 0, dur: LIFT.ms, steps: LIFT.steps, key: `lift-${k}`, group: 'fx', cast: true, run }])
    })
    invalidate(true)
  }

  return {
    setRecord,
    setFan(on: boolean, instant = false) {
      if (on === fan && !instant) return
      fan = on
      retarget(true, instant)
    },
    setHighlight(index: number | null) {
      const next = index !== null && sleeves[index] ? index : null
      if (next === highlight) return
      if (highlight !== null) sleeves[highlight].setJade(false)
      highlight = next
      if (next !== null) sleeves[next].setJade(true)
      retarget(false)
    },
    /** highlight heights that keep each sleeve's top clear of the bail from this camera */
    setCaps(next: number[]) {
      next.forEach((v, k) => (caps[k] = v))
      if (highlight !== null) retarget(false, true)
    },
    /** Turn the platter by `ms` of time; true if it moved. */
    spin(ms: number) {
      if (reduced) return false
      angle = (angle + (ms / (landed ? TURN.loaded : TURN.empty)) * Math.PI * 2) % (Math.PI * 2)
      deck.platter.rotation.y = -angle
      if (landed && cur >= 0) deck.records[cur].group.rotation.y = -angle
      return true
    },
    seat,
    get fan() {
      return fan
    },
    get highlight() {
      return highlight
    },
    get loaded() {
      return loaded
    },
    get caps() {
      return caps
    },
  }
}
