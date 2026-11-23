// Redesign v4 — crate to record to deck (amendment 01 §A2, §A3): the fan, the
// lifted sleeve, the disc's flight, the arm and the platter. No rendering here:
// it moves objects through the clip list and says when a caster moved.
import type { buildCrate, SleevePose } from './crate'
import { NORMAL, REST, SLEEVE, UP } from './crate'
import type { buildDeck } from './deck'
import { ARM_IN, PLATTER, RECORD } from './deck'
import type { Clip, createTimeline } from './motion'
import { easeIn, easeInOut, easeOut } from './motion'

/**
 * The opened crate (amendment 02 §B5): a stair. Sleeve k (0 front) stands `rise x k` mm out of the tray in its
 * own plane and `slide x k` mm toward the deck; the front one does not move. `rise` is the most the viewport
 * allows, `floor` at the least (feed-scene solves it against the bail). The highlighted sleeve is drawn `draw`
 * mm further toward the deck: sideways, so it hides no band behind it.
 */
export const FAN = { rise: 30, floor: 16, slide: 30, draw: 36 }
/** Sleeve moves: 120 ms in three steps, 30 ms apart back to front. `max`/`min`: the highlight's lift while the fan is down (§A2). */
// `whole` (direction 04 §3): in the open crate the highlighted sleeve lifts until its cover is whole: this far over the sleeve before it (a sleeve's height and the line)
export const LIFT = { max: 150, min: 110, ms: 120, steps: 3, stagger: 30, whole: SLEEVE.size + 8 }
/** §A3 timings, ms. The return is the same path backwards in 250 ms after the arm's 150. */
export const PLAY = { out: 200, over: 300, drop: 100, arm: 300, armOut: 150, back: 250, swapAt: 300 }
/** Platter periods, ms per turn. */
export const TURN = { loaded: 1800, empty: 6000 }
// the disc slides this far out of the sleeve's mouth, rising a little up the sleeve's plane to clear the tray's lip
// (a sleeve that already stands that far out of the tray needs no rise: from the fan's back steps the disc leaves level)
const SLIDE = 190
const RISE = 45
const BUMP = 26
/**
 * The sleeve of the record that plays stands this far out of the row, mm: its cover's head band shows which
 * record is out. Only while the fan is down: in the fan every sleeve keeps its own step, or it hides the next ones.
 */
const PULLED: SleevePose = { ...REST, lift: 44 }
const same = (a: SleevePose, b: SleevePose) => a.lift === b.lift && a.x === b.x

type Deps = {
  crate: ReturnType<typeof buildCrate>
  deck: ReturnType<typeof buildDeck>
  timeline: ReturnType<typeof createTimeline>
  reduced: boolean
  now: () => number
  onBusy: (busy: boolean) => void
  /** something changed outside the clip list: print a frame (and bake the shadows) */
  invalidate: (cast: boolean) => void
  /**
   * Ink look (direction-02.md §4, §5): the arm is the cursor and only `setBand` moves it, and the
   * highlighted sleeve of an open crate lifts in place (`LIFT`) where the print look draws it out sideways.
   */
  needle?: boolean
}

export function createVinyl({ crate, deck, timeline, reduced, now, onBusy, invalidate, needle }: Deps) {
  /** the arm, k = 0 parked to 1 playing; in the ink look it is not this file's to move */
  const swing = (k: number) => {
    if (!needle) deck.arm.rotation.y = ARM_IN * k
  }
  const { sleeves } = crate
  // ink look (direction-02.md §4 Choose): the flight lasts the whip's 0.7 s and no arm follows it; the way home is the flight alone
  const PLAY_NOW = needle ? { ...PLAY, over: 400, arm: 0, armOut: 0 } : PLAY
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
  let mark: number | null = null
  /** amendment 08 §6(b): the record last on the deck: at rest its cover is the platter's label and its sleeve the row's front */
  let played: number | null = null
  let angle = 0
  /** amendment 01 §A3 groove slip: the record's turn on top of the platter's, rad */
  let extra = 0
  /** the fan's rise per sleeve, and each sleeve's highlight lift while the fan is down: both fitted to the viewport (setFit) */
  let rise = FAN.rise
  const caps = sleeves.map(() => LIFT.max)
  const goal: SleevePose[] = sleeves.map(() => REST)

  /** A record's place on its way: u 0 in sleeve `i`, 1 slid out of its mouth, 2 flat above the spindle, 3 on the platter. */
  const place = (slot: number, i: number, u: number) => {
    const g = deck.records[slot].group
    const s = sleeves[i].group.position
    const [up, normal] = [UP, NORMAL]
    const half = SLEEVE.size / 2
    const back = RECORD.h / 2 // the group's origin is the disc's underside
    // from the sleeve as it stands now, fanned or not
    const lift = Math.max(0, RISE - sleeves[i].pose.lift)
    const p0 = [s.x + up[0] * half - normal[0] * back, s.y + up[1] * half - normal[1] * back, s.z + up[2] * half - normal[2] * back]
    const p1 = [p0[0] + SLIDE + up[0] * lift, p0[1] + up[1] * lift, p0[2] + up[2] * lift]
    const at = deck.platter.position // where the deck was built
    const p2 = [at.x, PLATTER.top + 10, at.z]
    const mix = (a: number[], b: number[], k: number, lift = 0) => g.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + lift, a[2] + (b[2] - a[2]) * k)
    if (u <= 1) {
      mix(p0, p1, u)
      g.rotation.set(tilt, 0, 0)
    } else if (u <= 2) {
      mix(p1, p2, u - 1, BUMP * Math.sin(Math.PI * (u - 1)))
      g.rotation.set(tilt * (1 - easeInOut(u - 1)), 0, 0)
    } else {
      g.position.set(at.x, PLATTER.top + 10 * (3 - u), at.z)
      g.rotation.set(0, -angle, 0)
    }
  }

  const show = (slot: number, i: number) => {
    const record = deck.records[slot]
    record.tMap.value = deck.label(i) ?? crate.textures[i]
    record.label.visible = !!record.tMap.value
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
    swing(loaded === null ? 0 : 1)
    // Rest-state ruling: the marked pressing sits on the platter without taking a sleeve out.
    if (loaded === null && !needle) return land(false, -1)
    const label = loaded ?? mark ?? played ?? 0
    show(0, label)
    land(true, 0)
    place(0, label, 3)
  }

  const move = (at: number, dur: number, run: Clip['run'], ease?: Clip['ease']): Clip => ({ at, dur, run, ease, group: 'move', cast: true })

  const setRecord = (next: number | null, instant: boolean) => {
    const skipped = timeline.finish('move') // a new state during a move: the old one jumps to its end first
    if (next === loaded) {
      if (instant || !deck.records.some(r => r.group.visible)) settle()
      if (skipped || instant) invalidate(true)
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
      const { armOut, back } = PLAY_NOW
      clips.push(
        move(0, armOut, (k) => swing(1 - k), easeInOut),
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
      const t0 = prev !== null ? PLAY_NOW.swapAt : 0
      const { out: slide, over, drop, arm } = PLAY_NOW
      // the sleeve stops wherever the fan or the highlight has it, and waits for its record to leave
      hold = next
      goal[next] = { ...sleeves[next].pose }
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
        move(t0 + slide + over + drop, arm, swing, easeInOut),
      )
      end = t0 + slide + over + drop + arm
    }
    clips.push({ at: end, dur: 0, group: 'move', run: () => { if (loaded === null) settle(); onBusy(false) } })
    onBusy(true)
    timeline.add(now(), clips)
    invalidate(true)
  }

  /** Sleeve k's seat: where it stands when it is not the highlighted one. Picking reads these, so a highlight never moves a hit region. */
  // ink look: 28 mm a step, so the open crate's box (tray and stair) stays inside direction-02.md §3's 660u in CRATE
  const slide = needle ? 28 : FAN.slide
  const seat = (k: number): SleevePose => (fan ? { lift: rise * sleeves[k].slot, x: slide * sleeves[k].slot } : out === k ? PULLED : mark === k ? { lift: 20, x: 0 } : REST)
  /**
   * Where sleeve k is going: its seat, or, when it is the highlighted one, drawn out toward the deck (fan up:
   * no extra rise, §B5) or lifted to its cap (fan down, §A2).
   */
  const target = (k: number): SleevePose => {
    const s = seat(k)
    if (highlight !== k) return s
    if (fan && !needle) return { lift: s.lift, x: s.x + FAN.draw }
    // direction 04 §3: in the open crate it rises clear of the sleeve before it; the front one's cover is whole as it stands
    return { lift: Math.max(s.lift, fan && sleeves[k].slot > 0 ? rise * (sleeves[k].slot - 1) + LIFT.whole : caps[k]), x: s.x }
  }

  /** Send every sleeve to where the fan, the highlight and the record that is out want it. */
  function retarget(stagger: boolean, instant = false) {
    sleeves.forEach((s, k) => {
      if (k === hold) return
      const to = target(k)
      if (same(to, goal[k]) && !instant) return
      goal[k] = to
      if (instant || reduced) {
        timeline.add(now(), [{ at: 0, dur: 0, key: `lift-${k}`, group: 'fx', cast: true, run: () => s.setPose(to) }])
        return
      }
      let from: SleevePose | null = null
      const run = (v: number) => {
        from ??= { ...s.pose }
        s.setPose({ lift: from.lift + (to.lift - from.lift) * v, x: from.x + (to.x - from.x) * v })
      }
      // back to front, 30 ms apart; each move prints in three steps
      timeline.add(now(), [{ at: stagger ? (SLEEVE.count - 1 - k) * LIFT.stagger : 0, dur: LIFT.ms, steps: LIFT.steps, key: `lift-${k}`, group: 'fx', cast: true, run }])
    })
    invalidate(true)
  }

  return {
    setRecord,
    setPlayed(index: number | null) {
      played = index !== null && index >= 0 && index < sleeves.length ? Math.floor(index) : null
      crate.order(played)
      if (loaded === null && !timeline.active('move')) settle()
      retarget(false, true)
    },
    setMark(index: number | null) {
      mark = index !== null && sleeves[index] ? index : null
      if (loaded === null && !timeline.active('move')) settle()
      sleeves.forEach((s, i) => s.setJade(i === highlight || i === mark))
      retarget(false)
    },
    setFan(on: boolean, instant = false) {
      if (on === fan && !instant) return
      fan = on
      retarget(true, instant)
    },
    setHighlight(index: number | null) {
      const next = index !== null && sleeves[index] ? index : null
      if (next === highlight) return
      highlight = next
      sleeves.forEach((s, i) => s.setJade(i === highlight || i === mark))
      retarget(false)
    },
    /** The fan's rise and the highlight caps that keep the sleeves' tops clear of the bail from this camera; sleeves that stand on either go there at once. */
    setFit(nextRise: number, nextCaps: number[]) {
      if (nextRise === rise && nextCaps.every((v, k) => v === caps[k])) return
      rise = nextRise
      nextCaps.forEach((v, k) => (caps[k] = v))
      if (fan || highlight !== null) retarget(false, true)
    },
    /** Turn the platter by `ms` of time; true if it moved. */
    spin(ms: number) {
      if (reduced) return false
      angle = (angle + (ms / (landed ? TURN.loaded : TURN.empty)) * Math.PI * 2) % (Math.PI * 2)
      deck.platter.rotation.y = -angle
      if (landed && cur >= 0) deck.records[cur].group.rotation.y = -angle - extra
      return true
    },
    /** §A3 groove slip: turn the record on the platter `a` rad further than the platter (0: with it again). */
    turn(a: number) {
      extra = a
      if (landed && cur >= 0) deck.records[cur].group.rotation.y = -angle - extra
    },
    /** the record in the air or on the platter, if any */
    get disc() {
      return deck.records.find((r) => r.group.visible)?.group ?? null
    },
    seat,
    target,
    get fan() {
      return fan
    },
    get highlight() {
      return highlight
    },
    get loaded() {
      return loaded
    },
    get rise() {
      return rise
    },
    get caps() {
      return caps
    },
  }
}
