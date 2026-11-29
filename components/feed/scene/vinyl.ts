// Redesign v4 — crate to record to deck (amendment 01 §A2, §A3): the fan, the
// lifted sleeve, the disc's flight, the arm and the platter. No rendering here:
// it moves objects through the clip list and says when a caster moved.
import type { buildCrate, SleevePose } from './crate'
import { NORMAL, REST, SLEEVE, UP } from './crate'
import type { buildDeck } from './deck'
import { ARM_IN, PLATTER, RECORD } from './deck'
import type { Clip, createTimeline } from './motion'
import { easeIn, easeInOut, easeOut } from './motion'
import { fanPlace, FAN_CAPACITY, packedStepScale, RING, sleeveStagger } from './record-layout'
import { CRATE_VIEW } from './shots'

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
/**
 * Direction 04 amendment 01 §6, the open crate of the ink look: every sleeve stands at the lens's pitch (parallel to the
 * lens plane), the front one `front` mm out of the tray (until the lip covers none of it: the lip is 12 mm, so 20, not the
 * 110 the amendment estimated: at 110 the tray's foot left a 1080u frame), each one behind it `rise` up and `slide` right (36, not the 30 asked: at 30 the strip cut its numeral through the middle).
 * The order is a ring (`setHighlight` turns it). A sleeve that goes round lifts `clear` mm in `lift` ms and is in its new
 * place by `fly`; the others step a place each, `step` ms, `apart` ms apart, from `from` ms.
 */
export { RING }
/** §A3 timings, ms. The return is the same path backwards in 250 ms after the arm's 150. */
export const PLAY = { out: 200, over: 300, drop: 100, arm: 300, armOut: 150, back: 250, swapAt: 300 }
/** Platter periods, ms per turn. */
export const TURN = { loaded: 1800, empty: 6000 }
// the disc slides this far out of the sleeve's mouth, rising a little up the sleeve's plane to clear the tray's lip
// (a sleeve that already stands that far out of the tray needs no rise: from the fan's back steps the disc leaves level)
const SLIDE = 190
/**
 * Direction 04 amendment 05 §3, ink look: one record is out of its sleeve at a time and it is the only disc in the scene.
 * Its sleeve rises `lift` mm in its own plane (`up` ms: its foot clears the parked arm), the disc slides out of the right
 * mouth in the sleeve's plane until its trailing edge is `clear` mm past it (`out`), only then turns level about its own
 * diameter, rising `rise` (`flat`), is carried level to `hover` mm over the mat (`carry`) and lowered down the spindle
 * (`down`). Going home is the same backwards at `home` of the times.
 */
export const DRAW = { lift: 120, up: 180, out: 280, flat: 180, carry: 320, down: 140, clear: 20, rise: 30, hover: 40, home: 0.6 }
/** the pick, from the sleeve's rise to the disc on the mat, ms */
export const DRAW_MS = DRAW.up + DRAW.out + DRAW.flat + DRAW.carry + DRAW.down
/** the way home, ms (amendment 05's P) */
export const DRAW_HOME = (DRAW.out + DRAW.flat + DRAW.carry + DRAW.down) * DRAW.home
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
  const edgeScale = packedStepScale(sleeves.length, SLEEVE.size)
  // ink look (direction-02.md §4 Choose): the flight lasts the whip's 0.7 s and no arm follows it; the way home is the flight alone
  const PLAY_NOW = needle ? { ...PLAY, over: 400, arm: 0, armOut: 0 } : PLAY
  /** a disc in its sleeve stands as the sleeve leans now (crate.ts `setLean`) */
  const tiltNow = () => Math.atan2(UP[1], -UP[2])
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
  /** amendment 01 §6: the ring: each sleeve's place in the row (0 the front) once every move has landed, and the sleeve in front */
  const slots = sleeves.map((s) => s.slot)
  let front = 0
  /** amendment 03 §1: the sleeve drawn out to the lens (the sleeve view): it is out of the row and the next one stands in front */
  let drawn: number | null = null
  /** amendment 05 §3: the record whose disc is shown (on the platter or in the air), the sleeves standing in their picked-up pose, the one whose disc is on its way home */
  let on: number | null = null
  const raised = new Set<number>()
  let homing: number | null = null
  /** the platter's turn when the disc last landed: it starts turning from where it was set down */
  let phase = 0
  /** the last pick as planned, ms from the call: when the picked sleeve begins to rise (after the way home), and whether a disc flies at all */
  const plan = { p: 0, flies: false }
  const raise = (k: number, up: boolean) => {
    sleeves[k].setPickedUp(up)
    if (up) raised.add(k)
    else raised.delete(k)
    retarget(false)
  }
  const ringTo = (to: number) => {
    front = to
    sleeves.forEach((_, k) => (slots[k] = (k - to + sleeves.length) % sleeves.length))
  }

  /** A record's place on its way: u 0 in sleeve `i`, 1 slid out of its mouth, 2 flat above the spindle, 3 on the platter. */
  const place = (slot: number, i: number, u: number) => {
    const g = deck.records[slot].group
    const s = sleeves[i].group.position
    const [up, normal] = [UP, NORMAL]
    const half = SLEEVE.size / 2
    const back = RECORD.thin / 2 // the group's origin is the disc's underside
    // from the sleeve as it stands now, fanned or not
    const lift = Math.max(0, RISE - sleeves[i].pose.lift)
    const p0 = [s.x + up[0] * half - normal[0] * back, s.y + up[1] * half - normal[1] * back, s.z + up[2] * half - normal[2] * back]
    const p1 = [p0[0] + SLIDE + up[0] * lift, p0[1] + up[1] * lift, p0[2] + up[2] * lift]
    const at = deck.platter.position // where the deck was built
    const p2 = [at.x, PLATTER.top + 10, at.z]
    const mix = (a: number[], b: number[], k: number, lift = 0) => g.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + lift, a[2] + (b[2] - a[2]) * k)
    if (u <= 1) {
      mix(p0, p1, u)
      g.rotation.set(tiltNow(), 0, 0)
    } else if (u <= 2) {
      mix(p1, p2, u - 1, BUMP * Math.sin(Math.PI * (u - 1)))
      g.rotation.set(tiltNow() * (1 - easeInOut(u - 1)), 0, 0)
    } else {
      g.position.set(at.x, PLATTER.top + 10 * (3 - u), at.z)
      g.rotation.set(0, -angle, 0)
    }
  }

  /**
   * Amendment 05 §3, a record's place on its way: u 0 in sleeve `i`, 1 drawn clear of its mouth (in the sleeve's plane, no
   * tilt), 2 turned level, 3 over the spindle, 4 on the mat. `spin`: its turn about its own axis, held all the way.
   */
  const fly = (slot: number, i: number, u: number, spin = 0) => {
    const g = deck.records[slot].group
    const s = sleeves[i].group.position
    const half = SLEEVE.size / 2
    const back = RECORD.thin / 2
    const at = deck.platter.position
    const p0 = [s.x + UP[0] * half - NORMAL[0] * back, s.y + UP[1] * half - NORMAL[1] * back, s.z + UP[2] * half - NORMAL[2] * back]
    const x1 = p0[0] + half + DRAW.clear + RECORD.r
    if (u <= 1) {
      g.position.set(p0[0] + (x1 - p0[0]) * u, p0[1], p0[2])
      g.rotation.set(tiltNow(), spin, 0)
      // run 3 (amendment 05 §4(2)): not shown until its edge stands 4 mm past the mouth (a crescent under a pixel wide read as a second piece)
      if (u < 1) g.visible = (x1 - p0[0]) * u + RECORD.r >= half + 4
    } else if (u <= 2) {
      const e = easeInOut(u - 1)
      g.position.set(x1, p0[1] + DRAW.rise * e, p0[2])
      g.rotation.set(tiltNow() * (1 - e), spin, 0)
    } else if (u <= 3) {
      // level, on one shallow arc: across first, down as it comes over the mat
      const e = easeInOut(u - 2)
      g.position.set(x1 + (at.x - x1) * e, p0[1] + DRAW.rise + (PLATTER.top + DRAW.hover - p0[1] - DRAW.rise) * e * e, p0[2] + (at.z - p0[2]) * e)
      g.rotation.set(0, spin, 0)
    } else {
      g.position.set(at.x, PLATTER.top + DRAW.hover * (4 - u), at.z)
      g.rotation.set(0, spin, 0)
    }
  }

  /** R43: the record each disc last wore (its label is a theme's print: `retone` gives it the theme's again) */
  const worn = new Map<number, number>()
  const show = (slot: number, i: number) => {
    on = i
    worn.set(slot, i)
    const record = deck.records[slot]
    record.tMap.value = deck.label(i) ?? crate.textures[i]
    // (run 8: a label without a picture is hidden; one with a picture is not forced into view: the layout hides the whole player where a lens would cut it,
    // CRATE's, and this line stood the label back up alone, an oval in the air over the table: round 13's "detached floating oval")
    if (!record.tMap.value) record.label.visible = false
    record.group.visible = true
  }
  const land = (on: boolean, slot: number) => {
    landed = on
    cur = on ? slot : -1
    deck.notch.visible = !on
    deck.setSeated(on) // (amendment 05 §3: a bare mat is no second disc)
  }

  const empty = (k: number | null, instant = false) => {
    out = k
    sleeves.forEach((s, i) => s.setEmpty(i === k))
    retarget(false, instant)
  }

  /** The end state for `loaded`, at once. */
  const settle = () => {
    hold = homing = null
    for (const k of raised) sleeves[k].setPickedUp(false)
    raised.clear()
    phase = 0
    plan.p = 0
    plan.flies = false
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

  const setRecord = (next: number | null, instant: boolean, lead = 0) => {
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
    if (needle) {
      // amendment 05 §3. Back to the crate: the disc stays on the platter (it is the record last played).
      plan.p = 0
      plan.flies = false
      if (next === null) { empty(null); return invalidate(true) }
      const old = landed ? on : null
      // the picked record is the one on the platter: nothing flies
      // (no die-cut window opens on its cover: the sleeve at the lens is this cover, whole)
      if (old === next) return invalidate(true)
      const list: Clip[] = []
      let t = lead
      if (old !== null) {
        // another record is on the platter: it goes home first: lifted, carried, turned upright and slid into its sleeve's mouth
        const [slot, h, spin] = [cur, DRAW.home, deck.records[cur].group.rotation.y]
        homing = old
        list.push(
          { at: 0, dur: 0, group: 'move', run: () => raise(old, true) },
          move(t, DRAW.down * h, (k) => { if (landed) land(false, -1); fly(slot, old, 4 - k, spin) }, easeIn),
          move(t + DRAW.down * h, DRAW.carry * h, (k) => fly(slot, old, 3 - k, spin)),
          move(t + (DRAW.down + DRAW.carry) * h, DRAW.flat * h, (k) => fly(slot, old, 2 - k, spin)),
          move(t + (DRAW.down + DRAW.carry + DRAW.flat) * h, DRAW.out * h, (k) => {
            fly(slot, old, 1 - k, spin)
            if (k < 1) return
            deck.records[slot].group.visible = false
            homing = null
            raise(old, false)
          }, easeInOut),
        )
        t += DRAW_HOME
      }
      const slot = old !== null ? 1 - cur : 0
      plan.p = t
      plan.flies = true
      list.push(
        { at: t, dur: 0, group: 'move', run: () => raise(next, true) },
        move(t + DRAW.up, DRAW.out, (k) => {
          show(slot, next)
          fly(slot, next, k)
        }, easeInOut),
        move(t + DRAW.up + DRAW.out, DRAW.flat, (k) => fly(slot, next, 1 + k)),
        move(t + DRAW.up + DRAW.out + DRAW.flat, DRAW.carry, (k) => fly(slot, next, 2 + k)),
        move(t + DRAW.up + DRAW.out + DRAW.flat + DRAW.carry, DRAW.down, (k) => {
          fly(slot, next, 3 + k)
          if (k < 1) return
          phase = angle
          land(true, slot)
        }, easeOut),
      )
      timeline.add(now(), list)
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
  const seat = (k: number): SleevePose => (fan ? needle ? fanPlace(slots[k], sleeves.length, crate.fanVariant, edgeScale) : { lift: rise * slots[k], x: FAN.slide * slots[k] } : out === k ? PULLED : mark === k ? { lift: 20, x: 0 } : REST)
  /**
   * Where sleeve k is going: its seat, or, when it is the highlighted one, drawn out toward the deck (fan up:
   * no extra rise, §B5) or lifted to its cap (fan down, §A2).
   */
  const target = (k: number): SleevePose => {
    const s = seat(k)
    // amendment 05 §3: picked up: its foot above the parked arm, so its disc is drawn level over the player
    if (raised.has(k)) return { lift: Math.max(s.lift, DRAW.lift), x: s.x }
    // amendment 01 §6: in the open crate of the ink look the chosen sleeve is the front one: it stands in its seat
    if (highlight !== k || (fan && needle)) return s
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
        timeline.add(now(), [{ at: 0, dur: 0, key: `lift-${k}`, group: 'fx', cast: true, run: () => (s.setSlot(slots[k]), s.setPose(to)) }])
        return
      }
      let from: (SleevePose & { slot: number }) | null = null
      const run = (v: number) => {
        from ??= { ...s.pose, slot: s.slot }
        if (from.slot !== slots[k]) s.setSlot(from.slot + (slots[k] - from.slot) * v) // a ring turn was cut short: it lands here
        s.setPose({ lift: from.lift + (to.lift - from.lift) * v, x: from.x + (to.x - from.x) * v })
      }
      // back to front, 30 ms apart; each move prints in three steps
      // (a sleeve picked up rises in one move, amendment 05 §3: no steps)
      timeline.add(now(), [{ at: stagger && !raised.has(k) ? (sleeves.length - 1 - k) * sleeveStagger(LIFT.stagger, sleeves.length) : 0, dur: raised.has(k) ? DRAW.up : LIFT.ms, steps: raised.has(k) ? undefined : LIFT.steps, ease: raised.has(k) ? easeOut : undefined, key: `lift-${k}`, group: 'fx', cast: true, run }])
    })
    invalidate(true)
  }

  /**
   * Amendment 01 §6 Browse: turn the ring until sleeve `to` is the front one. A sleeve whose place changes by more than
   * one goes round (the front one to the back on Next, the back one to the front on Previous, a group on a jump): it lifts
   * clear, passes over the row and drops in. The others step one place each, front first. 580 ms at the most.
   */
  const turnRing = (to: number) => {
    const was = [...slots]
    const reverse = to === (front + sleeves.length - 1) % sleeves.length
    ringTo(to)
    if (reduced) return retarget(false, true)
    const t0 = now()
    sleeves.forEach((s, k) => {
      if (k === hold || slots[k] === was[k]) return
      const end = (goal[k] = target(k))
      // In a forward jump only the preceding block travels over the top.
      // Previous brings the rear sleeve back over the stack, reversing Next.
      const round = sleeves.length > FAN_CAPACITY && crate.fanVariant === 'c'
        ? reverse ? slots[k] < was[k] : slots[k] > was[k]
        : Math.abs(slots[k] - was[k]) > 1
      let from: (SleevePose & { slot: number }) | null = null
      const run = (v: number) => {
        from ??= { ...s.pose, slot: s.slot }
        // going round: up in the first `lift` ms where it stands, then across; a step: straight to its place
        const [up, e] = round ? [easeOut(Math.min(1, (v * RING.fly) / RING.lift)), easeInOut(Math.max(0, (v * RING.fly - RING.lift) / (RING.fly - RING.lift)))] : [0, easeInOut(v)]
        s.setSlot(from.slot + (slots[k] - from.slot) * e)
        s.setPose({ lift: from.lift + (end.lift - from.lift) * e + RING.clear * up * (1 - e * e), x: from.x + (end.x - from.x) * e })
      }
      timeline.add(t0, [{ at: round ? 0 : RING.from + RING.apart * Math.min(slots[k], was[k], FAN_CAPACITY - 2), dur: round ? RING.fly : RING.step, key: `lift-${k}`, group: 'fx', cast: true, run }])
    })
    invalidate(true)
  }
  /** amendment 01 §6: the sleeves lean to the lens's pitch as the crate opens, and back into the row as it shuts */
  const leanTo = (deg: number, instant: boolean) => {
    const from = crate.lean
    if (from === deg) return
    timeline.add(now(), [{ at: 0, dur: instant || reduced ? 0 : RING.lean, key: 'lean', group: 'fx', cast: true, ease: easeInOut, run: (v) => crate.setLean(from + (deg - from) * v) }])
  }

  return {
    setRecord,
    /** R43: the theme changed: each disc's label is the theme's print of its record */
    retone() { for (const [slot, i] of worn) deck.records[slot].tMap.value = deck.label(i) ?? crate.textures[i] },
    setPlayed(index: number | null) {
      played = index !== null && index >= 0 && index < sleeves.length ? Math.floor(index) : null
      ringTo(drawn !== null ? (drawn + 1) % sleeves.length : played ?? 0)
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
      if (needle) leanTo(on ? CRATE_VIEW.pitch : SLEEVE.lean, instant)
      if (needle && on && highlight !== null && highlight !== front) ringTo(highlight) // the sleeve chosen before it opened: in front as it opens
      retarget(true, instant)
    },
    setHighlight(index: number | null) {
      const next = index !== null && sleeves[index] ? index : null
      if (next === highlight) return
      highlight = next
      sleeves.forEach((s, i) => s.setJade(i === highlight || i === mark))
      // amendment 01 §6: in the open crate the chosen sleeve is always the front one: the ring turns to it
      if (needle && fan && next !== null && next !== front) turnRing(next)
      else retarget(false)
    },
    /** amendment 03 §1: sleeve `k` is at the lens (null: it is home): the ring steps until the next one stands in front, and back */
    setDrawn(k: number | null, instant = false) {
      const to = k !== null ? (k + 1) % sleeves.length : drawn ?? front
      // it comes home: it sits back in the row, unless its own disc is still on its way into it
      if (k === null && drawn !== null && drawn !== homing) { raised.delete(drawn); sleeves[drawn].setPickedUp(false) }
      drawn = k
      if (to === front) return
      if (instant || reduced) { ringTo(to); retarget(false, true) } else turnRing(to)
    },
    /** the catalogue index of the sleeve in front (amendment 01 §6) */
    get front() {
      return front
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
      if (landed && cur >= 0) deck.records[cur].group.rotation.y = phase - angle - extra
      return true
    },
    /** §A3 groove slip: turn the record on the platter `a` rad further than the platter (0: with it again). */
    turn(a: number) {
      extra = a
      if (landed && cur >= 0) deck.records[cur].group.rotation.y = phase - angle - extra
    },
    /**
     * Amendment 09 §8: the disc that lies on the platter is handed to the caller, who places it itself (true: it is off the
     * mat and no longer turns with it; its group is returned), or set down on the mat turned `yaw` rad (false).
     */
    hand(off: boolean, yaw = 0) {
      const slot = Math.max(cur, 0)
      const g = deck.records[slot].group
      if (off) land(false, -1)
      else {
        g.position.set(deck.platter.position.x, PLATTER.top, deck.platter.position.z)
        g.rotation.set(0, yaw, 0)
        phase = yaw + angle + extra
        land(true, slot)
      }
      return g
    },
    /** the record in the air or on the platter, if any */
    get disc() {
      return deck.records.find((r) => r.group.visible)?.group ?? null
    },
    seat,
    target,
    /** amendment 05 §3: the last pick: `p` ms until the picked sleeve begins to rise (the way home of the record that was on the platter), `flies` whether a disc is drawn at all */
    plan,
    /** the sleeve a disc is on its way home to, if any */
    get homing() {
      return homing
    },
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
