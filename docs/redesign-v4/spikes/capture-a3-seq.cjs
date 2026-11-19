// Redesign v4 build stage 3 — Engineer A: ordered frames of the real motion, and the join.
// Run through capture-a3.cjs (`seq`, `join`). The page's clock is Playwright's: the scene's own
// clips run on it, and each frame is taken at a stated time after the call that started the move.
const { harness, open, jpg, OUT, SOFTWARE, sharp, path } = require('./capture-a3.cjs');

const call = (page, fn, ...args) => page.evaluate(([f, a]) => { const s = window.__feedScene.scene; return s[f](...a); }, [fn, args]);
const state = (page) => page.evaluate(() => window.__feedScene.info().state);
const events = (page) => page.evaluate(() => window.__feedScene.events.filter((e) => e.type !== 'ready').map((e) => e.type + (e.busy !== undefined ? ':' + e.busy : '') + (e.target !== undefined ? ':' + e.target : '') + (e.index !== undefined ? ':' + e.index : '')));

async function shot(page, stem, note) {
  await page.screenshot(jpg(stem));
  console.log(`  ${stem}.jpg  ${note}`);
}

async function run(browser, w, h, full) {
  const tag = full ? '' : `-${w}x${h}`;
  const { ctx, page, info } = await harness(browser, w, h);
  console.log(`== sequence ${w}x${h}  renderer: ${info.renderer}`);
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
  const at = async (ms) => page.clock.runFor(ms);
  await at(200);

  // hover and pick through real pointer events
  if (full) {
    const o = info.anchors.objects;
    await page.mouse.move(o.crate.x + 60, o.crate.y);
    await at(50);
    await shot(page, 'a-seq-00-hover-crate', 'pointer on the crate: its outline prints jade');
    await page.mouse.move(o.deck.x, o.deck.y);
    await at(50);
    await page.mouse.move((o.lampMin.x + o.lampMax.x) / 2, o.lampMin.y + (o.lampMax.y - o.lampMin.y) * 0.22); // on the shade
    await at(50);
    await shot(page, 'a-seq-00-hover-lamp', 'pointer on the lamp: chain and bead print jade');
    await page.mouse.move(o.sheet.x, o.sheet.y);
    await at(50);
    await page.mouse.click(o.crate.x + 60, o.crate.y);
    await at(50);
    await page.mouse.move(5, 5);
    await at(50);
    console.log('  events (pointer):', (await events(page)).join(' '));
  }

  // fan (§A2): 120 ms per sleeve in 3 steps, 30 ms apart, back to front
  await call(page, 'setFan', true);
  await at(20);
  if (full) await shot(page, 'a-seq-01-fan-start', 'setFan(true) + 20 ms');
  await at(110);
  if (full) await shot(page, 'a-seq-02-fan-mid', '+ 130 ms');
  await at(200);
  await shot(page, `a-seq-03-fan-end${tag}`, '+ 330 ms: the fan is up');

  // highlight
  await call(page, 'setHighlight', 2);
  await at(200);
  await shot(page, `a-seq-04-highlight${tag}`, 'setHighlight(2) + 200 ms: lifted, outline and top edge jade');
  if (full) {
    const o = (await page.evaluate(() => window.__feedScene.scene.anchors())).objects;
    await page.mouse.move(o['sleeveTop-4'].x, o['sleeveTop-4'].y + 6);
    await at(30);
    await page.mouse.click(o['sleeveTop-4'].x, o['sleeveTop-4'].y + 6);
    await at(30);
    await page.mouse.move(5, 5);
    await at(30);
    console.log('  events (fan up, pointer on sleeve 05):', (await events(page)).slice(-4).join(' '));
  }

  // pick: the stage lowers the fan and clears the highlight as the record leaves (§A3)
  await call(page, 'setHighlight', null);
  await call(page, 'setFan', false);
  await call(page, 'setState', { view: 'desk', record: 2 });
  await at(130);
  if (full) await shot(page, 'a-seq-05-disc-leaving', 'setState(record 2) + 130 ms: sliding out of the sleeve mouth');
  await at(230);
  if (full) await shot(page, 'a-seq-06-disc-over', '+ 360 ms: tipping flat over the tray lip');
  await at(260);
  if (full) await shot(page, 'a-seq-07-disc-landed', '+ 620 ms: on the platter, arm still parked');
  await at(400);
  await page.evaluate(() => window.__feedScene.panel(2)); // the stage's feed has finished by now
  await at(100);
  await shot(page, `a-seq-08-arm-in${tag}`, '+ 1120 ms: arm in, the project head on the fall');
  await at(450);
  if (full) await shot(page, 'a-seq-09-platter-turning', '+ 450 ms more: a quarter turn at 1.8 s per turn');
  console.log('  state:', JSON.stringify(await state(page)), ' events:', (await events(page)).slice(-2).join(' '));

  if (full) {
    // swap, then a new state mid-move (the old move jumps to its end first), then return
    await call(page, 'setState', { view: 'desk', record: 4 });
    await at(350);
    await shot(page, 'a-seq-10-swap', 'setState(record 4) + 350 ms: old disc going home, new one leaving');
    await call(page, 'setState', { view: 'desk', record: null });
    await at(30);
    await shot(page, 'a-seq-11-interrupt', 'setState(null) during the swap + 30 ms: swap jumped to its end, arm lifting');
    await at(600);
    await page.evaluate(() => window.__feedScene.panel(null));
    await at(200);
    await shot(page, 'a-seq-12-returned', 'record back in its sleeve, name on the fall');
    console.log('  events (swap, interrupt, return):', (await events(page)).slice(-6).join(' '));
    // carriage: the stage calls carriage(step) once per feed step
    for (const step of [1, 2, 3, 4, 5, 6]) await call(page, 'carriage', step);
    await at(50);
    await shot(page, 'a-seq-13-carriage', 'carriage(6): second crossing, halfway back');
    await call(page, 'carriage', 0);
    await call(page, 'setState', { view: 'desk', record: 2 }, { instant: true });
    await page.evaluate(() => window.__feedScene.panel(2));
    await at(100);
  }

  // lamp chain (§A7)
  await call(page, 'setLamp', false);
  await at(60);
  if (full) await shot(page, 'a-seq-14-lamp-pull', 'setLamp(false) + 60 ms: bead at the bottom of its 12 mm dip');
  await at(200);
  await shot(page, `a-seq-15-lamp-off${tag}`, '+ 260 ms: the light plate is off');
  if (full) {
    await call(page, 'setLamp', true);
    await at(300);
    await shot(page, 'a-seq-16-lamp-on', 'setLamp(true) + 300 ms');
  }
  await ctx.close();
}

async function seq(browser) {
  await run(browser, 1920, 1080, true);
  await run(browser, 1280, 720, false);
}

// The join, from `/`: the 3D rows just above J against the DOM rows one mark period below (capture-1b's check).
async function join(browser) {
  for (const [w, h] of [[1920, 1080], [1280, 720], [3440, 1440]]) {
    const { ctx, page } = await open(browser, w, h, '', '/');
    const ready = await page.waitForSelector('[data-feed-ready="true"]', { timeout: 30000 }).then(() => true, () => false);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(6000); // the entry print-in
    const m = await page.evaluate(() => {
      const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, r: b.right }; };
      const stage = document.querySelector('[data-feed-stage]');
      const gl = document.createElement('canvas').getContext('webgl2');
      const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
      return { renderer: gl && dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'no webgl', scene: stage && stage.dataset.scene, print: stage && stage.dataset.print, anchors: stage && stage.dataset.anchors ? JSON.parse(stage.dataset.anchors) : null, sheet: r(document.querySelector('[data-feed-sheet]')) };
    });
    if (SOFTWARE.test(m.renderer)) { console.error('Software/absent WebGL renderer:', m.renderer); process.exit(2); }
    if (!m.anchors || !m.sheet) { console.log(`== join ${w}x${h}: the stage did not publish anchors (ready=${ready}, scene=${m.scene}); skipped`); await ctx.close(); continue; }
    const png = await page.screenshot({ type: 'png' });
    const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const code = (x, y) => {
      const i = (y * info.width + x) * 3;
      const [r, g, b] = data.subarray(i, i + 3);
      const near = (hex) => Math.abs(r - parseInt(hex.slice(0, 2), 16)) + Math.abs(g - parseInt(hex.slice(2, 4), 16)) + Math.abs(b - parseInt(hex.slice(4, 6), 16)) <= 3;
      return near('FAF8F0') ? '.' : near('E9E5D6') ? 'o' : near('13251E') ? '#' : near('B9C2B4') ? '|' : '?';
    };
    const u = m.sheet.w / 760;
    const J = Math.round(m.anchors.foldY + (await page.evaluate(() => document.querySelector('[data-feed-stage] canvas').getBoundingClientRect().top)));
    const span = Math.ceil(34 * u) + 4;
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    const pitch = Math.round(24 * u);
    const period = (pitch * 10) / gcd(pitch, 10);
    const N = Math.floor(13 * u);
    const row = (y) => { let left = '', right = ''; for (let x = Math.round(m.sheet.x); x < Math.round(m.sheet.x) + span; x++) left += code(x, y); for (let x = Math.round(m.sheet.r) - span; x < Math.round(m.sheet.r); x++) right += code(x, y); return left + '   ' + right; };
    let bad = 0, badInside = 0;
    const sample = [];
    // Round 2 (amendment 02 §B2): the DOM's tab block starts 1.5 px left of the sheet's right cut edge and covers
    // it, so a DOM row inside the block has no ink edge there by design. Counted apart: rows that differ anywhere
    // else than the right edge's last 2 px.
    const tabs = await page.evaluate(() => { const el = document.querySelector('nav[aria-label="Sheets"]'); if (!el) return null; const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left }; });
    for (let y = J - N; y < J; y++) {
      const [a, b] = [row(y), row(y + period)];
      if (a.slice(0, -2) !== b.slice(0, -2)) badInside++;
      if (a !== b) { bad++; if (sample.length < 3) sample.push(`   row ${y} (3D) vs ${y + period} (DOM)\n     3D  ${a}\n     DOM ${b}`); }
    }
    console.log(`== join ${w}x${h}: scene=${m.scene} print=${m.print} renderer: ${m.renderer}`);
    console.log(`   sheet x ${m.sheet.x}..${m.sheet.r}; J at y ${J}; anchors dL ${(m.anchors.sheetLeft - m.sheet.x).toFixed(2)} dR ${(m.anchors.sheetRight - m.sheet.r).toFixed(2)}; rows ${JSON.stringify(m.anchors.rows)}`);
    console.log(`   join continuity: ${bad} of the ${N} 3D rows above J differ from the DOM row one period (${period} px) below; ${badInside} differ anywhere but the right cut edge's last 2 px`);
    if (tabs) console.log(`   DOM tab block: y ${tabs.top.toFixed(1)}..${tabs.bottom.toFixed(1)}, from x ${tabs.left.toFixed(1)} (sheet's right edge ${m.sheet.r}); DOM rows compared: y ${J - N + period}..${J - 1 + period}`);
    if (sample.length) console.log(sample.join('\n'));
    if (w === 1920) {
      await sharp(png).jpeg({ quality: 80 }).toFile(path.join(OUT, 'a-home-1920x1080.jpg'));
      const c = { left: Math.max(0, Math.round(m.sheet.x) - 120), top: Math.max(0, J - 150), width: 400, height: 300 };
      await sharp(await sharp(png).extract(c).toBuffer()).resize({ width: 800, kernel: 'nearest' }).jpeg({ quality: 80 }).toFile(path.join(OUT, 'a-join-crop200.jpg'));
      console.log(`   a-join-crop200.jpg: origin ${c.left},${c.top} (400x300 -> 800x600), J at crop y ${(J - c.top) * 2}`);
    }
    await ctx.close();
  }
}

module.exports = { seq, join };
