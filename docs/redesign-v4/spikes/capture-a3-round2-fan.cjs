// Redesign v4 round 2 — Engineer A: the opened crate (amendment 02 §B5, measurement M3) and its picking.
// Run through capture-a3-round2.cjs (`fan`, `disc`, `sweep`). The harness has no stage, so the script plays the
// stage's part: a sleeve hover becomes setHighlight(index), exactly as feed-stage.tsx does in S1.
const { call, nn, crop200, harness, jpg } = require('./capture-a3-round2.cjs');

const info = (page) => page.evaluate(() => window.__feedScene.info());
/** y on the line through a and b at x; x on it at y. */
const yAt = (a, b, x) => a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
const xAt = (a, b, y) => a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
const f1 = (n) => n.toFixed(1);

/**
 * M3 from the drawn geometry (CSS px), sleeves 02..06. `band`: the cover showing between the sleeve's top edge
 * and the back of the top edge of the sleeve in front, at the sleeve's mid-width. `strip`: how far its right
 * edge stands right of the right edge of the sleeve in front, 20 px under that one's top corner. `cap`: the
 * spine label's cap height. `label`: the band at the label's left end minus the label's depth (0.075 of the
 * cover): positive, the label shows whole.
 */
function m3(sleeves) {
  return sleeves.slice(1).map((s, i) => {
    const p = sleeves[i];
    const mid = (s.left.x + s.right.x) / 2;
    const band = yAt(p.backLeft, p.backRight, mid) - yAt(s.left, s.right, mid);
    const y = p.right.y + 20;
    const strip = xAt(s.right, s.bottomRight, y) - xAt(p.right, p.bottomRight, y);
    const cap = Math.hypot(s.capBase.x - s.capTop.x, s.capBase.y - s.capTop.y);
    const depth = ((s.capBase.y - s.capTop.y) / (0.06 * 0.698)) * 0.075;
    const label = yAt(p.backLeft, p.backRight, s.capTop.x) - yAt(s.left, s.right, s.capTop.x) - depth;
    const step = yAt(p.left, p.right, mid) - yAt(s.left, s.right, mid); // top edge to top edge: the band plus the front sleeve's top face
    return { band, step, strip, cap, label };
  });
}
function reportM3(tag, i) {
  const m = m3(i.sleeves);
  const top = Math.min(...['left', 'right', 'backLeft', 'backRight'].map((k) => i.sleeves[5][k].y));
  const cap0 = Math.hypot(i.sleeves[0].capBase.x - i.sleeves[0].capTop.x, i.sleeves[0].capBase.y - i.sleeves[0].capTop.y);
  console.log(`   M3 ${tag}: band at mid-width 02..06 ${m.map((x) => f1(x.band)).join(' / ')} px (top edge to top edge ${m.map((x) => f1(x.step)).join(' / ')}); right strip ${m.map((x) => f1(x.strip)).join(' / ')} px`);
  console.log(`      label cap height 01..06 ${[cap0, ...m.map((x) => x.cap)].map(f1).join(' / ')} px; band left over under the label 02..06 ${m.map((x) => f1(x.label)).join(' / ')} px (negative: the label is cut)`);
  console.log(`      sleeve 06 highest top corner y ${f1(top)} px (bail 48 px + 16 = 64); width of 01's top edge ${f1(i.sleeves[0].right.x - i.sleeves[0].left.x)} px`);
  return top;
}

async function fanUp(page) {
  await call(page, 'setFan', true);
  await page.waitForTimeout(700);
}

async function fan(browser) {
  for (const [w, h] of [[1920, 1080], [1280, 720]]) {
    const { ctx, page, info: first } = await harness(browser, w, h);
    await fanUp(page);
    const i = await info(page);
    console.log(`== fan ${w}x${h} (renderer ${first.renderer}): rise R ${i.fan.riseMm} mm, slide S ${i.fan.slideMm} mm, highlight draw ${i.fan.drawMm} mm; highlight caps with the fan down ${i.fan.liftCapsMm.join(' ')} mm`);
    console.log(`   poses: ${i.sleeves.map((s, k) => `${nn(k)} lift ${s.lift} x ${s.x}`).join('; ')}`);
    const top = reportM3('no highlight', i);
    await page.screenshot(jpg(`a-fan-${w}x${h}`));
    const o = i.anchors.objects;
    const box = { left: o.crateMin.x - 20, top: Math.max(0, top - 30), width: 400, height: 300 };
    if (w === 1920) await crop200(await page.screenshot({ type: 'png' }), box, 'a-fan-crop200');
    for (const k of w === 1920 ? [0, 1, 3, 5] : [0, 3]) {
      await call(page, 'setHighlight', k);
      await page.waitForTimeout(400);
      const hi = await info(page);
      if (k === 0) { reportM3('sleeve 01 highlighted', hi); continue; }
      const stem = w === 1920 ? `a-fan-highlight-${w}x${h}-${nn(k)}` : `a-fan-highlight-${w}x${h}`;
      await page.screenshot(jpg(stem));
      if (k === 3) await crop200(await page.screenshot({ type: 'png' }), { ...box, width: 480 }, `a-fan-highlight-crop200-${w}x${h}`);
      const s = hi.sleeves[k];
      console.log(`   ${stem}.jpg: sleeve ${nn(k)} at x ${s.x} mm (seat ${i.sleeves[k].x} + ${hi.fan.drawMm}), lift ${s.lift} (its seat's ${i.sleeves[k].lift}), top edge ${f1(s.left.x)},${f1(s.left.y)} to ${f1(s.right.x)},${f1(s.right.y)}`);
    }
    // the fan down again: a highlight lifts that one sleeve to its cap, as before
    await call(page, 'setFan', false);
    await call(page, 'setHighlight', 2);
    await page.waitForTimeout(700);
    const down = await info(page);
    console.log(`   fan down, highlight 03: lifts ${down.sleeves.map((s) => s.lift).join(' ')} mm, x ${down.sleeves.map((s) => s.x).join(' ')}`);
    if (w === 1920) await page.screenshot(jpg('a-fan-down-highlight-1920x1080'));
    await ctx.close();
  }
}

// A record leaving the fanned back sleeve (06, highlighted) and coming back, in real time (under Playwright's
// frozen clock the scene's frames arrive out of step with its own clock): three stills, and the disc's box
// against the lamp's and the bail on every animation frame of both flights, sampled in the page.
async function disc(browser) {
  const { ctx, page, info: first } = await harness(browser, 1920, 1080);
  await fanUp(page);
  await call(page, 'setHighlight', 5);
  await page.waitForTimeout(400);
  const lamp = first.anchors.objects;
  // start a flight and sample every frame of it for `ms`
  const fly = (record, ms) => page.evaluate(([rec, dur]) => {
    const w = window;
    w.__track = { t0: performance.now(), frames: [] };
    w.__feedScene.scene.setState({ view: 'crate', record: rec });
    const frame = () => {
      const t = performance.now() - w.__track.t0;
      w.__track.frames.push({ t, records: w.__feedScene.info().records });
      if (t < dur) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }, [record, ms]);
  const elapsed = () => page.evaluate(() => Math.round(performance.now() - window.__track.t0));
  const summary = async () => {
    const frames = await page.evaluate(() => window.__track.frames);
    let top = Infinity, gap = Infinity;
    for (const f of frames) for (const r of f.records) {
      top = Math.min(top, r.top);
      // level with the lamp's box (shade and chain): how far left of it the disc ends
      if (r.bottom > lamp.lampMin.y && r.top < lamp.lampMax.y) gap = Math.min(gap, lamp.lampMin.x - r.right);
    }
    return `${frames.length} frames; the disc's highest point y ${f1(top)} px (bail 48); nearest the lamp's box (x from ${f1(lamp.lampMin.x)}, y ${f1(lamp.lampMin.y)}..${f1(lamp.lampMax.y)}) while level with it: ${gap === Infinity ? 'never level with it' : f1(gap) + ' px to its left'}`;
  };
  await fly(5, 1300);
  for (const [at, name] of [[60, '1-leaving-the-sleeve'], [300, '2-over-the-deck'], [450, '3-landing']]) {
    const now = await elapsed();
    if (now < at) await page.waitForTimeout(at - now);
    const before = await elapsed();
    await page.screenshot(jpg(`a-disc-from-fan-${name}-1920x1080`));
    console.log(`   a-disc-from-fan-${name}: taken between ${before} and ${await elapsed()} ms after the pick`);
  }
  await page.waitForTimeout(1300);
  const played = await info(page);
  await page.screenshot(jpg('a-disc-from-fan-4-playing-1920x1080'));
  console.log(`== disc from the fanned back sleeve (1920x1080): state ${JSON.stringify(played.state)}`);
  console.log(`   out: ${await summary()}`);
  // and back into the fanned sleeve
  await fly(null, 900);
  await page.waitForTimeout(1200);
  const back = await info(page);
  await page.screenshot(jpg('a-disc-from-fan-5-returned-1920x1080'));
  console.log(`   back: ${await summary()}; records left in the air ${back.records.length}, state ${JSON.stringify(back.state)}`);
  const ev = await page.evaluate(() => window.__feedScene.events.filter((e) => e.type === 'busy').map((e) => e.busy));
  console.log(`   busy events: ${ev.join(' ')}`);
  await ctx.close();
}

module.exports = { modes: { fan, disc }, info, fanUp };
